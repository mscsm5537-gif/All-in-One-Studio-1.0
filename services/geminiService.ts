
import { GoogleGenAI, Type } from "@google/genai";
import { Character, Scene } from "../types";

// JSON 응답에서 마크다운 코드 블록을 제거하는 헬퍼 함수
const cleanJsonString = (str: string) => {
  return str.replace(/```json\n?|```/g, "").replace(/^JSON\n?/, "").trim();
};

// [ICIP: Intelligent Character Identity Protocol]
const IDENTITY_PROTECTION_DIRECTIVE = `
[IDENTITY PROTECTION PROTOCOL - CRITICAL]
1. FACE DNA SYNC: Analyze the provided Actor Reference images meticulously. Extract and replicate facial geometry (eyes, nose, jawline, skin tone) with 100% precision.
2. WARDROBE CONTINUITY: Follow the 'Outfit' and 'Hair' descriptions exactly as defined for each actor. This is vital for serial consistency across the timeline.
3. PHYSICAL PERMANENCE: The actors' physical identity and clothing MUST NOT change between scenes unless explicitly directed. 
4. NO EXTRAS: Do not add any extra people or random background faces. Focus only on the assigned cast.
5. CLEAN CINEMATICS: Strictly NO TEXT, NO SUBTITLES, NO CAPTIONS, NO LOGOS, or WATERMARKS. The output must be a pure visual frame without any overlaid typography.
`;

const K_DRAMA_VISUAL_ENGINE = `
[VISUAL ENGINE: 2025 K-DRAMA REALISM]
- AESTHETIC: Premium 4K cinematic realism, modern Seoul production look.
- LIGHTING: High-end production lighting, realistic skin textures, sophisticated color grading.
- PHYSICS: Realistic physics and human movement. Match real-world scale.
`;

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * 대화용 문장의 오타와 띄어쓰기를 교정합니다.
 */
export const refineGeneralText = async (text: string): Promise<string> => {
  if (!text.trim()) return text;
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `다음 문장의 오타, 맞춤법, 띄어쓰기를 자연스럽게 교정하세요. 
      문장의 원래 의미를 유지하되, 채팅 대화에 어울리는 자연스러운 한국어로 다듬어주세요.
      설명이나 따옴표 없이 '교정된 결과만' 출력하세요.
      
      입력: "${text}"`,
    });
    return response.text?.trim().replace(/^"|"$/g, '') || text;
  } catch (error) {
    console.error("Text refinement failed:", error);
    return text;
  }
};

/**
 * 주제의 오타와 띄어쓰기를 교정하여 반환합니다.
 */
export const refineStoryTopic = async (topic: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `드라마 시나리오의 주제를 분석하여 한글 오타, 맞춤법, 띄어쓰기를 완벽하게 교정하세요.
      입력된 주제가 불완전하다면 드라마 시놉시스에 어울리는 세련된 문장으로 다듬어주세요.
      설명이나 따옴표 없이 '교정된 문장만' 결과로 출력하세요.
      
      주제: "${topic}"`,
    });
    return response.text?.trim().replace(/^"|"$/g, '') || topic;
  } catch (error) {
    console.error("Topic refinement failed:", error);
    return topic;
  }
};

export const generateSceneImage = async (
  scene: Scene,
  characters: Character[],
  synthesize: boolean = false,
  retries: number = 3,
  signal?: AbortSignal,
  modelName: string = 'gemini-2.5-flash-image',
  imageSize: string = '1K'
): Promise<string | undefined> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const activeChars = characters.filter(c => scene.characterIds?.includes(c.id));
  const parts: any[] = [];
  
  activeChars.forEach((char) => {
    parts.push({
      inlineData: {
        mimeType: 'image/png',
        data: char.base64Data?.split(',')[1] || char.imageUrl.split(',')[1]
      }
    });
    
    let charPrompt = `[CHARACTER REFERENCE: ${char.name}]
    - IDENTITY: Preserve the facial features from the attached image exactly.
    - HAIR: ${char.hair || 'As shown in reference'}
    - OUTFIT: ${char.outfit || 'Standard cinematic wardrobe'}
    - CONTINUITY: Ensure this actor is instantly recognizable as the same person in every scene.`;
    
    parts.push({ text: charPrompt });
  });

  if (synthesize && scene.imageUrl) {
    parts.push({
      inlineData: {
        mimeType: 'image/png',
        data: scene.imageUrl.split(',')[1],
      }
    });
    parts.push({ 
      text: `[ENVIRONMENT REFERENCE] 
      - Use this exact background image. 
      - Composite the characters into this 3D space with matching environmental lighting and shadows.` 
    });
  }

  // 자막 절대 금지 지침 고정
  const textRenderingDirective = `[MANDATORY RULE: ABSOLUTELY NO TEXT] 
  - DO NOT render any subtitles, dialogue text, or watermarks. 
  - Pure cinematic visual only. 
  - Ensure the frame is completely free of overlaid text.`;

  const finalPrompt = `
    ${IDENTITY_PROTECTION_DIRECTIVE}
    ${K_DRAMA_VISUAL_ENGINE}
    
    [PRODUCTION SPECIFICATION]
    - SHOT TYPE: ${scene.cameraShot || 'Standard'}
    - ANGLE: ${scene.cameraAngle || 'Eye Level'}
    - THEME: ${scene.visualStyle || 'Modern K-Drama'}

    [ACTION DESCRIPTION]
    - SCENE TOPIC: ${scene.topic}
    - DIRECTION: ${scene.direction}
    - DIALOGUE CONTEXT (for expression only, NO TEXT): ${scene.dialogue}
    
    ${textRenderingDirective}
    - High-quality cinematic production.
    - EXACT WARDROBE CONSISTENCY FOR ALL ACTORS.
  `;

  parts.push({ text: finalPrompt });

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) throw new Error("Request Aborted");

    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: { parts },
        config: {
          imageConfig: {
            aspectRatio: scene.aspectRatio || "16:9",
            ...(modelName === 'gemini-3-pro-image-preview' ? { imageSize } : {})
          }
        }
      });
      
      const candidate = response.candidates?.[0];
      if (candidate?.content?.parts) {
        for (const part of candidate.content.parts) {
          if (part.inlineData) {
            return `data:image/png;base64,${part.inlineData.data}`;
          }
        }
      }
      return undefined;
    } catch (e: any) {
      if (signal?.aborted || e.message?.includes("Aborted")) throw new Error("Request Aborted");

      const isQuotaExceeded = e.message?.includes("429") || e.status === 429 || e.message?.includes("RESOURCE_EXHAUSTED");
      const isRetryableError = isQuotaExceeded || e.status >= 500;

      if (isRetryableError && attempt < retries) {
        const waitTime = Math.pow(2, attempt) * 2000 + Math.random() * 1000;
        await sleep(waitTime);
        continue;
      }
      throw e;
    }
  }
  return undefined;
};

export const summarizeFullStory = async (
  scenes: Scene[],
  characters: Character[]
): Promise<string | undefined> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const validScenes = scenes.filter(s => s.topic.trim() || s.direction.trim());
  if (validScenes.length === 0) return "작성된 내용이 없습니다.";

  const storyFlow = validScenes.map((s, i) => `Cut ${i+1}: ${s.topic} - ${s.direction}`).join("\n");

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `다음 씬들을 바탕으로 매끄러운 줄거리를 작성해줘:\n\n${storyFlow}`,
      config: {
        systemInstruction: "당신은 전문 시나리오 작가입니다. 모든 요약문은 반드시 한국어로 작성하며, 등장인물들의 관계와 서사가 잘 드러나게 자연스러운 문장으로 요약하세요.",
      },
    });
    return response.text;
  } catch (error) {
    return undefined;
  }
};

export const generateFullStoryFromTopic = async (
  topic: string,
  targetSceneCount: number,
  characters: Character[],
  limitDialogue: boolean = true
): Promise<Array<{ 
  topic: string; 
  direction: string; 
  dialogue: string; 
  cameraShot: string;
  cameraAngle: string;
  characterIds: string[];
  videoPrompt: { kr: string; en: string };
}> | undefined> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const charInfo = characters.map(c => `ID: ${c.id}, Name: ${c.name}`).join("\n");
  
  const dialogueLimitRule = limitDialogue ? 
    `5. DIALOGUE LIMIT: 각 씬의 'dialogue'는 5초 내에 말할 수 있는 아주 짧은 분량(짧은 한 문장 내외)으로만 작성하세요.` : 
    `5. DIALOGUE: 각 씬의 서사에 맞게 자연스러운 길이의 대사를 작성하세요.`;

  const systemInstruction = `
    You are a professional K-Drama storyboard scriptwriter.
    Generate EXACTLY ${targetSceneCount} scenes for the topic: "${topic}".
    
    CRITICAL RULE:
    1. All fields ("topic", "direction", "dialogue") MUST be written in natural, engaging, and professional KOREAN.
    2. Determine professional camera settings ("cameraShot", "cameraAngle") suitable for each scene.
    3. Use K-Drama terminology for direction.
    4. Only use the provided actors.
    ${dialogueLimitRule}

    Use these actors:
    ${charInfo}
    
    Output MUST be a JSON array.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Generate a full storyboard script for: ${topic}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              topic: { type: Type.STRING },
              direction: { type: Type.STRING },
              dialogue: { type: Type.STRING },
              cameraShot: { type: Type.STRING },
              cameraAngle: { type: Type.STRING },
              characterIds: { type: Type.ARRAY, items: { type: Type.STRING } },
              videoPrompt: {
                type: Type.OBJECT,
                properties: {
                  kr: { type: Type.STRING },
                  en: { type: Type.STRING }
                },
                required: ["kr", "en"]
              }
            },
            required: ["topic", "direction", "dialogue", "cameraShot", "cameraAngle", "characterIds", "videoPrompt"],
          },
        },
      },
    });
    return JSON.parse(cleanJsonString(response.text || '[]'));
  } catch (error) {
    console.error("Scenario generation failed:", error);
    return undefined;
  }
};

export const generateNextScene = async (
  previousScenes: Scene[],
  characters: Character[],
  mainTopic: string = '',
  limitDialogue: boolean = true
): Promise<{ 
  topic: string; 
  direction: string; 
  dialogue: string; 
  cameraShot: string; 
  cameraAngle: string;
  characterIds: string[];
  videoPrompt: { kr: string; en: string };
} | undefined> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const charInfo = characters.map(c => `ID: ${c.id}, Name: ${c.name}`).join("\n");
  const previousContext = previousScenes.slice(-3).map((s, i) => `Scene: ${s.topic} - ${s.direction}`).join("\n");
  
  const dialogueLimitRule = limitDialogue ? 
    `4. DIALOGUE LIMIT: 각 씬의 'dialogue'는 5초 내에 말할 수 있는 아주 짧은 분량(짧은 한 문장 내외)으로만 작성하세요.` : 
    `4. DIALOGUE: 자연스러운 호흡의 대사를 작성하세요.`;

  const systemInstruction = `
    Generate the next Natural scene in the storyboard sequence.
    
    CRITICAL RULES:
    1. All text content MUST be in professional KOREAN.
    2. CAST SELECTION: You MUST select the most appropriate characters from the list below.
    3. CAMERA: Recommend professional "cameraShot" and "cameraAngle".
    ${dialogueLimitRule}

    AVAILABLE CAST (Actors):
    ${charInfo}
    
    PREVIOUS CONTEXT:
    ${previousContext}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: "Generate one next scene content including appropriate characters from the cast.",
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topic: { type: Type.STRING },
            direction: { type: Type.STRING },
            dialogue: { type: Type.STRING },
            cameraShot: { type: Type.STRING },
            cameraAngle: { type: Type.STRING },
            characterIds: { type: Type.ARRAY, items: { type: Type.STRING } },
            videoPrompt: {
              type: Type.OBJECT,
              properties: {
                kr: { type: Type.STRING },
                en: { type: Type.STRING }
              },
              required: ["kr", "en"]
            }
          },
          required: ["topic", "direction", "dialogue", "cameraShot", "cameraAngle", "characterIds", "videoPrompt"],
        },
      },
    });
    return JSON.parse(cleanJsonString(response.text || '{}'));
  } catch (error) {
    console.error("Next scene generation failed:", error);
    return undefined;
  }
};

export const generateVideoPrompt = async (
  scene: Scene,
  characters: Character[]
): Promise<{ kr: string; en: string } | undefined> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const activeChars = characters.filter(c => scene.characterIds?.includes(c.id));
  const charNames = activeChars.map(c => `${c.name} (Hair: ${c.hair}, Outfit: ${c.outfit})`).join(", ");
  
  const systemInstruction = `
    Analyze the scene situation, direction, AND the dialogue to generate visual prompts for AI video generation.
    Maintain 2025 modern realism. 
    Crucially, consider the "Dialogue" only for lip-sync and facial expressions. 
    DO NOT INCLUDE ANY TEXT, SUBTITLES OR WATERMARKS in the visual prompt description. 
    The output must be a description of MOVEMENT, LIGHTING, and CINEMATOGRAPHY only.
    Included Characters: ${charNames}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Topic: ${scene.topic}, Direction: ${scene.direction}, Dialogue: ${scene.dialogue || 'No dialogue'}, Shot: ${scene.cameraShot}, Angle: ${scene.cameraAngle}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            kr: { type: Type.STRING },
            en: { type: Type.STRING }
          },
          required: ["kr", "en"]
        }
      }
    });
    
    return JSON.parse(cleanJsonString(response.text || '{}'));
  } catch (err) {
    console.error("Video prompt generation failed:", err);
    return undefined;
  }
};

export const parseScenarioFromText = async (
  text: string,
  targetSceneCount: number
): Promise<Array<{ topic: string; direction: string; dialogue: string }> | undefined> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: text,
      config: {
        systemInstruction: `Split the text into EXACTLY ${targetSceneCount} scenes. All output fields MUST be in KOREAN.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              topic: { type: Type.STRING },
              direction: { type: Type.STRING },
              dialogue: { type: Type.STRING }
            },
            required: ["topic", "direction", "dialogue"]
          }
        }
      }
    });
    return JSON.parse(cleanJsonString(response.text || '[]'));
  } catch (err) {
    console.error("Scenario parsing failed:", err);
    return undefined;
  }
};
