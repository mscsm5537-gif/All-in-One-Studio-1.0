
import React, { useState, useRef, useEffect } from 'react';
import { 
  X, Upload, Sparkles, Image as ImageIcon, Loader2, 
  Download, RefreshCcw, CheckCircle, Cpu, Zap, 
  Trash2, Wand2, Info, Camera, Palette, Maximize2, Search,
  Video, Play, Film, ShieldCheck
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { fileToBase64 } from '../utils/fileUtils';

interface QuickImageGenModalProps {
  onClose: () => void;
}

const QuickImageGenModal: React.FC<QuickImageGenModalProps> = ({ onClose }) => {
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isVideoGenerating, setIsVideoGenerating] = useState(false);
  const [renderPercent, setRenderPercent] = useState(0);
  const [progressMsg, setProgressMsg] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [model, setModel] = useState('gemini-2.5-flash-image');
  const [isZoomed, setIsZoomed] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const progressIntervalRef = useRef<number | null>(null);

  const startProgress = (target: number = 99, duration: number = 10000) => {
    setRenderPercent(0);
    const startTime = Date.now();
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    progressIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(target, Math.floor((elapsed / duration) * target));
      setRenderPercent(progress);
    }, 150);
  };

  const stopProgress = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  const checkKeyBeforeAction = async () => {
    // @ts-ignore
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      // @ts-ignore
      await window.aistudio.openSelectKey();
      return false;
    }
    return true;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const base64 = await fileToBase64(file);
      setSourceImage(base64);
    }
  };

  const handleGenerate = async () => {
    if (model.includes('pro')) {
      const ok = await checkKeyBeforeAction();
      if (!ok) return;
    }

    if (!prompt.trim() && !sourceImage) {
      alert("참조 이미지(가이드)를 업로드하거나 상세 명령어를 입력해주세요.");
      return;
    }

    setIsGenerating(true);
    setGeneratedImage(null);
    setGeneratedVideoUrl(null);
    setProgressMsg('AI 시각화 엔진 렌더링 중...');
    startProgress(99, 8000);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const parts: any[] = [];

      if (sourceImage) {
        parts.push({
          inlineData: {
            mimeType: 'image/png',
            data: sourceImage.split(',')[1]
          }
        });
        parts.push({ 
          text: `[IDENTITY PROTECTION PROTOCOL] 
          Strictly maintain the facial features (eyes, nose, jawline) of the person in this reference image. 
          Use this image as the 100% accurate DNA source for the character's face. 
          The output must be the same person in a new cinematic context.` 
        });
      }

      parts.push({ text: `
        [스타일: 2025 시네마틱 리얼리즘]
        [지시사항: ${prompt || '참조 이미지의 인물을 주인공으로 시네마틱한 고화질 장면을 구성하세요.'}]
        [필수조건: 텍스트 및 자막 절대 금지, 고성능 사진 조명(High-end Lighting), 4K 텍스처, 전문가용 심도 효과.]
      ` });

      const response = await ai.models.generateContent({
        model: model,
        contents: { parts },
        config: {
          imageConfig: {
            aspectRatio: aspectRatio as any,
          }
        }
      });

      const candidate = response.candidates?.[0];
      if (candidate?.content?.parts) {
        for (const part of candidate.content.parts) {
          if (part.inlineData) {
            setGeneratedImage(`data:image/png;base64,${part.inlineData.data}`);
            setRenderPercent(100);
            break;
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("Requested entity was not found")) {
        // @ts-ignore
        await window.aistudio.openSelectKey();
      } else {
        alert("이미지 생성 엔진 오류가 발생했습니다. API 키나 인터넷 연결을 확인하세요.");
      }
    } finally {
      setIsGenerating(false);
      stopProgress();
    }
  };

  const handleGenerateVideoFromImage = async () => {
    if (!generatedImage) return;
    
    const ok = await checkKeyBeforeAction();
    if (!ok) return;

    setIsVideoGenerating(true);
    setGeneratedVideoUrl(null);
    setProgressMsg('시네마틱 영상 엔진 연동 중...');
    startProgress(99, 45000);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const videoPrompt = `[CINEMATIC ANIMATION] Animated scene based on the provided frame. High-end cinematic movement, realistic lighting. No text. No subtitles. Action: ${prompt || 'Dynamic cinematic motion'}`;

      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: videoPrompt,
        image: {
          imageBytes: generatedImage.split(',')[1],
          mimeType: 'image/png'
        },
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: aspectRatio === '16:9' || aspectRatio === '9:16' ? aspectRatio : '16:9'
        }
      });

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 8000));
        const pollingAi = new GoogleGenAI({ apiKey: process.env.API_KEY });
        operation = await pollingAi.operations.getVideosOperation({ operation: operation });
      }

      if (operation.done && operation.response) {
        const downloadLink = operation.response.generatedVideos?.[0]?.video?.uri;
        if (downloadLink) {
          const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
          const blob = await response.blob();
          const url = URL.createObjectURL(blob);
          setGeneratedVideoUrl(url);
          setRenderPercent(100);
        }
      }
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("Requested entity was not found")) {
        // @ts-ignore
        await window.aistudio.openSelectKey();
      } else {
        alert("영상 제작 중 오류가 발생했습니다.");
      }
    } finally {
      setIsVideoGenerating(false);
      stopProgress();
    }
  };

  const downloadResult = () => {
    const dataUrl = generatedVideoUrl || generatedImage;
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `AI_Production_${Date.now()}.${generatedVideoUrl ? 'mp4' : 'png'}`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-[600] bg-black/98 backdrop-blur-3xl flex items-center justify-center p-4 animate-in fade-in duration-300" onClick={onClose}>
      {isZoomed && (generatedImage || generatedVideoUrl) && (
        <div className="fixed inset-0 z-[700] bg-black flex items-center justify-center p-4 cursor-zoom-out animate-in zoom-in duration-200" onClick={() => setIsZoomed(false)}>
          {generatedVideoUrl ? (
            <video src={generatedVideoUrl} controls autoPlay loop className="max-w-full max-h-full rounded-2xl shadow-2xl" />
          ) : (
            <img src={generatedImage!} className="max-w-full max-h-full rounded-2xl shadow-2xl object-contain" alt="Enlarged" />
          )}
          <div className="absolute top-10 right-10 flex space-x-4">
             <button onClick={(e) => { e.stopPropagation(); downloadResult(); }} className="p-4 bg-white/10 hover:bg-orange-600 text-white rounded-full backdrop-blur-md transition-all shadow-2xl border border-white/10"><Download size={28} /></button>
             <button onClick={() => setIsZoomed(false)} className="p-4 bg-white/10 hover:bg-red-600 text-white rounded-full backdrop-blur-md transition-all shadow-2xl border border-white/10"><X size={28} /></button>
          </div>
        </div>
      )}

      <div className="w-full max-w-[1550px] bg-stone-900 border border-stone-800 rounded-[56px] shadow-[0_0_200px_rgba(0,0,0,1)] overflow-hidden flex flex-col md:flex-row h-[90vh] animate-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
        {/* 왼쪽 영역 */}
        <div className="flex-1 bg-black flex flex-col border-r border-stone-800 relative">
          <div className="flex-1 flex flex-col items-center justify-center p-12 space-y-10 overflow-y-auto custom-scrollbar">
            
            <div className="w-full max-w-lg">
              <div className="flex items-center justify-between mb-4 ml-2">
                <p className="text-[11px] font-black text-stone-500 uppercase tracking-[0.3em]">얼굴 가이드 (Face DNA Anchor)</p>
                {sourceImage && <button onClick={() => setSourceImage(null)} className="text-[10px] font-black text-red-500 uppercase hover:underline">삭제</button>}
              </div>
              <div onClick={() => fileInputRef.current?.click()} className={`aspect-video rounded-[32px] border-2 border-dashed transition-all flex flex-col items-center justify-center cursor-pointer group relative overflow-hidden ${sourceImage ? 'border-emerald-500/50' : 'border-stone-800 hover:border-emerald-500/30 bg-stone-950/40'}`}>
                {sourceImage ? (
                  <><img src={sourceImage} className="w-full h-full object-cover" alt="Guide" /><div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center space-y-2"><RefreshCcw size={32} className="text-white animate-spin-slow" /><span className="text-white text-[10px] font-black uppercase">사진 변경</span></div></>
                ) : (
                  <div className="flex flex-col items-center space-y-5"><div className="p-6 bg-stone-900 rounded-3xl text-stone-600 group-hover:text-emerald-400 transition-all shadow-xl"><Upload size={36} /></div><div className="text-center"><p className="text-[15px] font-black text-stone-300">얼굴 사진 업로드</p><p className="text-[11px] text-stone-600 font-bold mt-1.5 leading-relaxed">AI가 인물의 얼굴을 정밀 분석합니다.</p></div></div>
                )}
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
              </div>
            </div>

            <div className="flex items-center justify-center"><Zap size={32} className={`${isGenerating || isVideoGenerating ? 'animate-pulse text-emerald-400' : 'text-stone-800'}`} /></div>

            <div className="w-full max-w-lg">
              <p className="text-[11px] font-black text-stone-500 uppercase tracking-[0.3em] mb-4 ml-2">프로덕션 결과물 (Output Preview)</p>
              <div className={`aspect-video rounded-[32px] bg-stone-950/60 border-2 border-stone-800 flex flex-col items-center justify-center relative overflow-hidden transition-all duration-500 ${generatedImage ? 'border-emerald-500/30 shadow-[0_0_50px_rgba(16,185,129,0.15)] group/result' : ''}`}>
                {(isGenerating || isVideoGenerating) ? (
                  <div className="flex flex-col items-center space-y-6 w-full px-12">
                    <div className="relative">
                      <Loader2 size={80} className={`${isVideoGenerating ? 'text-orange-500' : 'text-emerald-500'} animate-spin opacity-20`} />
                      <div className="absolute inset-0 m-auto flex items-center justify-center"><span className="text-2xl font-black text-white italic tabular-nums">{renderPercent}%</span></div>
                    </div>
                    <div className="w-full space-y-3">
                       <div className="h-2 bg-stone-900 rounded-full overflow-hidden border border-white/5"><div className={`h-full bg-gradient-to-r ${isVideoGenerating ? 'from-orange-600 to-orange-400' : 'from-emerald-600 to-emerald-400'} transition-all duration-300 shadow-[0_0_15px_rgba(249,115,22,0.8)]`} style={{ width: `${renderPercent}%` }} /></div>
                       <p className={`text-[12px] font-black ${isVideoGenerating ? 'text-orange-500' : 'text-emerald-500'} uppercase tracking-widest animate-pulse text-center`}>{progressMsg}</p>
                    </div>
                  </div>
                ) : generatedVideoUrl ? (
                  <video src={generatedVideoUrl} controls autoPlay loop className="w-full h-full object-contain cursor-zoom-in" onClick={() => setIsZoomed(true)} />
                ) : generatedImage ? (
                  <><img src={generatedImage} className="w-full h-full object-contain cursor-zoom-in" alt="Output" onClick={() => setIsZoomed(true)} /><div className="absolute top-4 right-4 flex space-x-2 opacity-0 group-hover/result:opacity-100 transition-opacity"><button onClick={() => setIsZoomed(true)} className="p-3 bg-black/60 hover:bg-emerald-600 text-white rounded-xl backdrop-blur-md transition-all"><Search size={20} /></button><button onClick={downloadResult} className="p-3 bg-black/60 hover:bg-emerald-600 text-white rounded-xl backdrop-blur-md transition-all"><Download size={20} /></button></div></>
                ) : (
                  <div className="flex flex-col items-center space-y-4 opacity-10"><ImageIcon size={80} className="text-white" /><p className="text-[12px] font-black text-white uppercase tracking-widest italic">렌더링 대기 중</p></div>
                )}
              </div>
            </div>
          </div>
          <div className="absolute bottom-10 left-10"><div className="px-8 py-4 bg-black/60 backdrop-blur-2xl rounded-[28px] border border-white/10 flex items-center space-x-5 shadow-2xl"><div className={`w-3.5 h-3.5 rounded-full ${isVideoGenerating ? 'bg-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.8)]' : 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.8)]'} animate-pulse`} /><span className="text-[13px] font-black uppercase tracking-[0.3em] text-white italic">AI PRODUCTION HUB 1.0</span></div></div>
        </div>

        {/* 오른쪽 영역 */}
        <div className="w-full md:w-[480px] p-12 flex flex-col space-y-10 bg-stone-900 overflow-y-auto no-scrollbar shadow-[-50px_0_100px_rgba(0,0,0,0.6)] border-l border-white/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-emerald-600/20 rounded-2xl border border-emerald-500/20 shadow-inner"><Sparkles size={28} className="text-emerald-400" /></div>
              <div><h2 className="text-3xl font-black text-white italic uppercase tracking-tighter leading-none">퀵 이미지 빌더</h2><p className="text-[10px] text-emerald-500 font-bold uppercase tracking-widest mt-2">Cinematic Master Hub</p></div>
            </div>
            <button onClick={onClose} className="p-4 hover:bg-stone-800 rounded-full text-stone-500 transition-all"><X size={32} /></button>
          </div>

          <div className="space-y-10 flex-1">
            <div className="space-y-4">
              <label className="text-[13px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2 pl-1"><Cpu size={18} className="text-emerald-500" /><span>렌더링 모델 엔진</span></label>
              <div className="grid grid-cols-1 gap-3">
                <button onClick={() => setModel('gemini-2.5-flash-image')} className={`p-5 rounded-[24px] border-2 text-left transition-all ${model === 'gemini-2.5-flash-image' ? 'bg-emerald-600/10 border-emerald-500 text-emerald-400 shadow-lg' : 'bg-stone-950 border-stone-800 text-stone-500'}`}><p className="font-black">Flash 2.5 (빠른 시각화)</p><p className="text-[10px] font-bold mt-1 opacity-60">아이디어 스케치 및 초고속 생성</p></button>
                <button onClick={() => setModel('gemini-3-pro-image-preview')} className={`p-5 rounded-[24px] border-2 text-left transition-all ${model === 'gemini-3-pro-image-preview' ? 'bg-emerald-600/10 border-emerald-500 text-emerald-400 shadow-lg' : 'bg-stone-950 border-stone-800 text-stone-500'}`}><p className="font-black">Pro 3.0 (고화질 시네마틱)</p><p className="text-[10px] font-bold mt-1 opacity-60">전문가용 질감 및 얼굴 정밀 묘사</p></button>
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-[13px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2 pl-1"><Camera size={18} className="text-emerald-500" /><span>화면 비율</span></label>
              <div className="grid grid-cols-4 gap-2">
                {['16:9', '9:16', '1:1', '4:3'].map(r => (
                  <button key={r} onClick={() => setAspectRatio(r)} className={`py-4 rounded-[16px] border-2 font-black text-[13px] transition-all ${aspectRatio === r ? 'bg-emerald-600 border-emerald-500 text-white shadow-md' : 'bg-stone-950 border-stone-800 text-stone-600'}`}>{r}</button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-[13px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2 pl-1"><Wand2 size={18} className="text-emerald-500" /><span>이미지 묘사 명령어 (Prompt)</span></label>
              <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="인물의 상황, 표정, 배경의 분위기를 자유롭게 입력하세요..." className="w-full h-40 bg-stone-950 border-2 border-stone-800 rounded-[32px] p-8 text-[16px] font-bold text-white focus:border-emerald-500 outline-none resize-none leading-relaxed transition-all shadow-inner" />
            </div>
          </div>

          <div className="space-y-5 pt-4">
            <button onClick={handleGenerate} disabled={isGenerating || isVideoGenerating} className="w-full py-7 bg-emerald-600 hover:bg-emerald-500 text-white rounded-[32px] font-black text-2xl uppercase italic flex items-center justify-center space-x-5 transition-all shadow-2xl active:scale-95 disabled:opacity-40">
              {isGenerating ? <Loader2 size={32} className="animate-spin" /> : <Sparkles size={32} />}
              <span>AI 이미지 생성하기</span>
            </button>
            
            {generatedImage && !isGenerating && !isVideoGenerating && (
              <div className="flex flex-col space-y-4 animate-in slide-in-from-bottom-2">
                <button onClick={handleGenerateVideoFromImage} className="w-full py-6 bg-orange-600 hover:bg-orange-500 text-white rounded-[32px] font-black text-lg uppercase italic flex items-center justify-center space-x-4 transition-all shadow-xl active:scale-95 border border-orange-400/30">
                  <Film size={24} />
                  <span>시네마틱 영상 제작 (Veo 3.1)</span>
                </button>
                <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => setIsZoomed(true)} className="py-5 bg-stone-800 text-white rounded-[24px] font-black text-[14px] uppercase flex items-center justify-center space-x-3 transition-all border border-stone-700 shadow-lg"><Maximize2 size={18} /><span>확대 보기</span></button>
                  <button onClick={downloadResult} className="py-5 bg-white text-black rounded-[24px] font-black text-[14px] uppercase flex items-center justify-center space-x-3 transition-all shadow-lg"><Download size={18} /><span>저장하기</span></button>
                </div>
              </div>
            )}

            <button onClick={() => { setSourceImage(null); setGeneratedImage(null); setGeneratedVideoUrl(null); setPrompt(''); setRenderPercent(0); }} className="w-full py-3 text-stone-700 hover:text-red-500 font-black text-[11px] uppercase tracking-widest flex items-center justify-center space-x-3 transition-colors"><Trash2 size={14} /><span>모든 설정 초기화</span></button>
          </div>
        </div>
      </div>
      <style>{`.animate-spin-slow { animation: spin 4s linear infinite; } @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default QuickImageGenModal;
