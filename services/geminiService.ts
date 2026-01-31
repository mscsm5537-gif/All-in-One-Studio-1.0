
import { GoogleGenAI, Type } from "@google/genai";
import { Character, Scene } from "../types";

const cleanJsonString = (str: string) => {
  return str.replace(/```json\n?|```/g, "").replace(/^JSON\n?/, "").trim();
};

const IDENTITY_PROTECTION_DIRECTIVE = `
[IDENTITY PROTECTION PROTOCOL - CRITICAL]
1. FACE DNA SYNC: Analyze the provided Actor Reference images meticulously. Extract and replicate facial geometry (eyes, nose, jawline, skin tone) with 100% precision.
2. WARDROBE CONTINUITY: Follow the 'Outfit' and 'Hair' descriptions exactly as defined for each actor.
3. NO EXTRAS: Focus only on the assigned cast.
4. CLEAN CINEMATICS: Strictly NO TEXT, NO SUBTITLES, NO CAPTIONS, NO LOGOS, or WATERMARKS.
`;

const K_DRAMA_VISUAL_ENGINE = `
[VISUAL ENGINE: 2025 K-DRAMA REALISM]
- AESTHETIC: Premium 4K cinematic realism, modern production look.
- LIGHTING: High-end lighting, realistic skin textures.
`;

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const refineGeneralText = async (text: string): Promise<string> => {
  if (!text.trim()) return text;
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `다음 문장의 오타, 맞춤법, 띄어쓰기를 자연스럽게 교정하세요. 설명 없이 '교정된 결과만' 출력하세요: "${text}"`,
    });
    return response.text?.trim() || text;
  } catch (error) {
    return text;
  }
};

export const refineStoryTopic = async (topic: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `드라마 시나리오 주제를 완벽한 한국어로 다듬으세요. 결과만 출력: "${topic}"`,
    });
    return response.text?.trim() || topic;
  } catch (error) {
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
    parts.push({ text: `[CHARACTER REFERENCE: ${char.name}] Face DNA, Hair: ${char.hair}, Outfit: ${char.outfit}` });
  });

  if (synthesize && scene.imageUrl) {
    parts.push({ inlineData: { mimeType: 'image/png', data: scene.imageUrl.split(',')[1] } });
    parts.push({ text: `[ENVIRONMENT REFERENCE] Use this exact background.` });
  }

  const finalPrompt = `${IDENTITY_PROTECTION_DIRECTIVE}${K_DRAMA_VISUAL_ENGINE}
    [PRODUCTION] Shot: ${scene.cameraShot}, Angle: ${scene.cameraAngle}, Style: ${scene.visualStyle}
    [ACTION] Topic: ${scene.topic}, Direction: ${scene.direction}
    [MANDATORY] ABSOLUTELY NO TEXT OR SUBTITLES.`;

  parts.push({ text: finalPrompt });

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) throw new Error("Request Aborted");
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: { parts },
        config: { imageConfig: { aspectRatio: scene.aspectRatio || "16:9", ...(modelName.includes('pro') ? { imageSize } : {}) } }
      });
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
      }
    } catch (e: any) {
      if (attempt === retries) throw e;
      await sleep(1000 * Math.pow(2, attempt));
    }
  }
  return undefined;
};

// Fixed: Completed summarizeFullStory
export const summarizeFullStory = async (scenes: Scene[], characters: Character[]): Promise<string | undefined> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const storyFlow = scenes.map((s, i) => `Cut ${i+1}: ${s.topic} - ${s.direction}`).join("\n");
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `줄거리 요약 (한국어): \n\n${storyFlow}`,
    });
    return response.text;
  } catch (error) {
    return undefined;
  }
};

// Fixed: Added generateVideoPrompt
export const generateVideoPrompt = async (scene: Scene, characters: Character[]): Promise<{ kr: string, en: string } | undefined> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const charNames = characters.filter(c => scene.characterIds?.includes(c.id)).map(c => c.name).join(', ');
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `다음 장면을 바탕으로 AI 영상 생성을 위한 시네마틱 프롬프트를 작성하세요. 
      장면 주제: ${scene.topic}
      연출 지문: ${scene.direction}
      대사: ${scene.dialogue}
      출연 인물: ${charNames}
      카메라 샷: ${scene.cameraShot}
      카메라 앵글: ${scene.cameraAngle}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            kr: { type: Type.STRING },
            en: { type: Type.STRING },
          },
          required: ['kr', 'en']
        }
      }
    });
    return JSON.parse(response.text || '{}');
  } catch (error) {
    return undefined;
  }
};

// Fixed: Added parseScenarioFromText
export const parseScenarioFromText = async (text: string, sceneCount: number): Promise<any[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `시나리오를 ${sceneCount}개의 씬으로 분석하세요: \n\n${text}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              topic: { type: Type.STRING },
              direction: { type: Type.STRING },
              dialogue: { type: Type.STRING },
            },
            required: ['topic', 'direction', 'dialogue']
          }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  } catch (error) {
    return [];
  }
};

// Fixed: Added generateFullStoryFromTopic
export const generateFullStoryFromTopic = async (topic: string, sceneCount: number, characters: Character[], auto: boolean): Promise<any[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const charNames = characters.map(c => c.name).join(', ');
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `주제 "${topic}"를 바탕으로 ${sceneCount}개 씬의 시나리오를 작성하세요. 배우: ${charNames}`,
      config: {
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
            },
            required: ['topic', 'direction', 'dialogue', 'cameraShot', 'cameraAngle', 'characterIds']
          }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  } catch (error) {
    return [];
  }
};

// Fixed: Added generateNextScene
export const generateNextScene = async (context: Scene[], characters: Character[], story: string, auto: boolean): Promise<any> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const contextText = context.slice(-3).map(s => `Topic: ${s.topic}`).join('\n');
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `이전 상황:\n${contextText}\n\n스토리: ${story}\n\n이어지는 씬 창작:`,
      config: {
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
          },
          required: ['topic', 'direction', 'dialogue', 'cameraShot', 'cameraAngle', 'characterIds']
        }
      }
    });
    return JSON.parse(response.text || '{}');
  } catch (error) {
    return undefined;
  }
};
