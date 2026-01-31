
import React, { useState, useRef, useEffect } from 'react';
import { 
  X, Upload, Sparkles, Video, Loader2, 
  Download, RefreshCcw, CheckCircle, Cpu, Zap, 
  Trash2, Wand2, Camera, MonitorPlay, Maximize2, ShieldCheck, Award
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { fileToBase64 } from '../utils/fileUtils';

interface QuickVideoGenModalProps {
  onClose: () => void;
}

const VIDEO_MODELS = [
  { id: 'veo-3.1-fast-generate-preview', name: 'Veo 3.1 Fast', desc: '빠른 생성 속도 최적화', icon: <Zap size={14} /> },
  { id: 'veo-3.1-generate-preview', name: 'Veo 3.1 Standard', desc: '고품질 시네마틱 텍스처', icon: <Award size={14} /> }
];

const QuickVideoGenModal: React.FC<QuickVideoGenModalProps> = ({ onClose }) => {
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [renderPercent, setRenderPercent] = useState(0);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [resolution, setResolution] = useState<'720p' | '1080p'>('720p');
  const [selectedVideoModel, setSelectedVideoModel] = useState(VIDEO_MODELS[0].id);
  const [progressMsg, setProgressMsg] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const progressIntervalRef = useRef<number | null>(null);

  const startProgress = (target: number = 99, duration: number = 60000) => {
    setRenderPercent(0);
    const startTime = Date.now();
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    progressIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(target, Math.floor((elapsed / duration) * target));
      setRenderPercent(progress);
    }, 200);
  };

  const stopProgress = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const base64 = await fileToBase64(file);
      setSourceImage(base64);
    }
  };

  const handleGenerate = async () => {
    // @ts-ignore
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      // @ts-ignore
      await window.aistudio.openSelectKey();
      return;
    }

    if (!prompt.trim()) {
      alert("영상 생성을 위한 시나리오 명령어를 입력해주세요.");
      return;
    }

    setIsGenerating(true);
    setVideoUrl(null);
    setProgressMsg('시네마틱 영상 엔진 연결 및 연산 중...');
    startProgress(99, 50000);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const faceConsistencyInstruction = sourceImage 
        ? `[Main Character ID Preservation] The person in this starting frame is the protagonist. Maintain consistent facial identity, hair color, and features. Action: ${prompt}`
        : prompt;

      const imageConfig = sourceImage ? {
        image: {
          imageBytes: sourceImage.split(',')[1],
          mimeType: 'image/png'
        }
      } : {};

      let operation = await ai.models.generateVideos({
        model: selectedVideoModel as any,
        prompt: faceConsistencyInstruction,
        ...imageConfig,
        config: {
          numberOfVideos: 1,
          resolution: resolution,
          aspectRatio: aspectRatio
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
          if (!response.ok) throw new Error("영상 데이터를 다운로드할 수 없습니다.");
          const blob = await response.blob();
          const url = URL.createObjectURL(blob);
          setVideoUrl(url);
          setRenderPercent(100);
        }
      }
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("Requested entity was not found")) {
        // @ts-ignore
        await window.aistudio.openSelectKey();
      } else {
        alert(`영상 생성 중 오류가 발생했습니다: ${err.message}`);
      }
    } finally {
      setIsGenerating(false);
      stopProgress();
    }
  };

  const downloadVideo = () => {
    if (!videoUrl) return;
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = `AI_Cinema_Video_${Date.now()}.mp4`;
    a.click();
  };

  const getAspectRatioClass = () => {
    return aspectRatio === '16:9' ? 'aspect-video w-full' : 'aspect-[9/16] h-[65vh]';
  };

  return (
    <div className="fixed inset-0 z-[600] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-4 animate-in fade-in duration-300" onClick={onClose}>
      <div className="w-full max-w-[1550px] bg-stone-900 border border-stone-800 rounded-[56px] shadow-[0_0_200px_rgba(249,115,22,0.15)] overflow-hidden flex flex-col md:flex-row h-[90vh] animate-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
        <div className="flex-1 bg-black flex flex-col border-r border-stone-800 relative">
          <div className="flex-1 flex flex-col items-center justify-center p-12 space-y-10 overflow-y-auto custom-scrollbar">
            <div className="w-full max-w-xl">
              <div className="flex items-center justify-between mb-4 ml-2">
                <p className="text-[11px] font-black text-stone-500 uppercase tracking-[0.3em]">시작 프레임 가이드 (Starting Frame)</p>
                {sourceImage && <ShieldCheck size={16} className="text-orange-500 animate-pulse" />}
              </div>
              <div onClick={() => fileInputRef.current?.click()} className={`aspect-video rounded-[32px] border-2 border-dashed transition-all flex flex-col items-center justify-center cursor-pointer group relative overflow-hidden ${sourceImage ? 'border-orange-500/50' : 'border-stone-800 hover:border-orange-500/30 bg-stone-950/40'}`}>
                {sourceImage ? (<><img src={sourceImage} className="w-full h-full object-cover" alt="Face Anchor" /><div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center space-y-2"><RefreshCcw size={40} className="text-white animate-spin-slow" /><span className="text-white text-[10px] font-black uppercase tracking-widest">사진 변경</span></div></>) : (
                  <div className="flex flex-col items-center space-y-5">
                    <div className="p-6 bg-stone-900 rounded-3xl text-stone-600 group-hover:text-orange-400 transition-all shadow-xl border border-stone-800"><Upload size={40} /></div>
                    <div className="text-center"><p className="text-[15px] font-black text-stone-300 uppercase tracking-tight">가이드 이미지 업로드</p><p className="text-[11px] text-stone-600 font-bold mt-1.5 leading-relaxed italic">사진을 업로드하면 더욱 일관된 결과물이 생성됩니다.</p></div>
                  </div>
                )}
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
              </div>
            </div>
            <div className="flex items-center justify-center"><Zap size={32} className={`${isGenerating ? 'animate-pulse text-orange-400' : 'text-stone-800'}`} /></div>
            <div className="w-full max-w-xl">
              <p className="text-[11px] font-black text-stone-500 uppercase tracking-[0.3em] mb-4 ml-2">시네마틱 영상 렌더링 (Video Output)</p>
              <div className={`rounded-[32px] bg-stone-950/60 border-2 border-stone-800 flex items-center justify-center relative overflow-hidden transition-all duration-500 ${getAspectRatioClass()} ${videoUrl ? 'border-orange-500/30 shadow-[0_0_50px_rgba(249,115,22,0.1)]' : ''}`}>
                {isGenerating ? (
                  <div className="flex flex-col items-center space-y-10 p-12 w-full animate-in fade-in duration-500">
                    <div className="relative flex items-center justify-center">
                      <Loader2 size={120} className="text-orange-500 animate-spin opacity-10" />
                      <div className="absolute flex flex-col items-center"><span className="text-6xl font-black text-white italic tabular-nums">{renderPercent}%</span></div>
                    </div>
                    <div className="w-full max-w-sm space-y-4">
                      <div className="h-2.5 bg-stone-900 rounded-full overflow-hidden border border-white/5 p-0.5"><div className="h-full bg-gradient-to-r from-orange-600 via-orange-400 to-orange-600 transition-all duration-500 shadow-[0_0_15px_rgba(249,115,22,0.8)]" style={{ width: `${renderPercent}%` }} /></div>
                      <div className="flex justify-between items-center px-1"><p className="text-[12px] font-black text-orange-400 uppercase tracking-[0.2em] animate-pulse italic">{progressMsg || 'Rendering Cinematic Engine...'}</p></div>
                    </div>
                  </div>
                ) : videoUrl ? (<video src={videoUrl} controls autoPlay loop className="w-full h-full object-contain" />) : (<div className="flex flex-col items-center space-y-4 opacity-10"><MonitorPlay size={100} className="text-white" /><p className="text-[14px] font-black text-white uppercase tracking-widest italic">제작 대기 중</p></div>)}
              </div>
            </div>
          </div>
          <div className="absolute top-10 left-10 flex items-center space-x-3"><div className="px-8 py-4 bg-black/60 backdrop-blur-2xl rounded-[28px] border border-white/10 flex items-center space-x-5 shadow-2xl"><div className="w-3.5 h-3.5 rounded-full bg-orange-500 animate-pulse shadow-[0_0_15px_rgba(249,115,22,0.8)]" /><span className="text-[13px] font-black uppercase tracking-[0.3em] text-white italic">AI VIDEO PRODUCTION 1.0</span></div></div>
        </div>
        <div className="w-full md:w-[480px] p-12 flex flex-col space-y-10 bg-stone-900 overflow-y-auto no-scrollbar shadow-[-40px_0_80px_rgba(0,0,0,0.5)] border-l border-white/5">
          <div className="flex items-center justify-between"><div className="flex items-center space-x-4"><div className="p-3 bg-orange-600/20 rounded-2xl border border-orange-500/20"><Video size={28} className="text-orange-400" /></div><div><h2 className="text-3xl font-black text-white italic uppercase tracking-tighter leading-none">비디오 빌더</h2><p className="text-[10px] text-orange-500 font-bold uppercase tracking-widest mt-2">Veo Cinematic Engine</p></div></div><button onClick={onClose} className="p-4 hover:bg-stone-800 rounded-full text-stone-500 transition-all"><X size={32} /></button></div>
          <div className="space-y-10 flex-1">
            <div className="space-y-4">
              <label className="text-[13px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2 pl-1"><Cpu size={18} className="text-orange-500" /><span>비디오 엔진 모델</span></label>
              <div className="grid grid-cols-1 gap-3">
                {VIDEO_MODELS.map(model => (
                  <button key={model.id} onClick={() => setSelectedVideoModel(model.id)} className={`p-6 rounded-[28px] border-2 transition-all flex items-center justify-between group ${selectedVideoModel === model.id ? 'bg-orange-600/10 border-orange-500 shadow-lg' : 'bg-stone-950 border-stone-800 text-stone-500'}`}>
                    <div className="flex items-center space-x-5">
                      <div className={`p-3.5 rounded-xl ${selectedVideoModel === model.id ? 'bg-orange-500 text-white shadow-lg shadow-orange-600/30' : 'bg-stone-800 text-stone-500'}`}>{model.icon}</div>
                      <div className="text-left"><p className={`text-[16px] font-black ${selectedVideoModel === model.id ? 'text-orange-400' : 'text-white'}`}>{model.name}</p><p className="text-[11px] text-stone-500 font-bold mt-1">{model.desc}</p></div>
                    </div>
                    {selectedVideoModel === model.id && <CheckCircle size={22} className="text-orange-500" />}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-4"><label className="text-[13px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2 pl-1"><Cpu size={18} className="text-orange-500" /><span>출력 해상도 선택</span></label><div className="grid grid-cols-2 gap-4">{(['720p', '1080p'] as const).map(res => (<button key={res} onClick={() => setResolution(res)} className={`py-5 rounded-[24px] border-2 font-black text-[14px] transition-all ${resolution === res ? 'bg-orange-600/20 border-orange-500 text-orange-400 shadow-lg scale-[1.02]' : 'bg-stone-950 border-stone-800 text-stone-500'}`}>{res.toUpperCase()}</button>))}</div></div>
            <div className="space-y-4"><label className="text-[13px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2 pl-1"><Camera size={18} className="text-orange-500" /><span>비디오 비율 설정</span></label><div className="grid grid-cols-2 gap-4">{(['16:9', '9:16'] as const).map(r => (<button key={r} onClick={() => setAspectRatio(r)} className={`py-5 rounded-[24px] border-2 font-black text-[14px] transition-all ${aspectRatio === r ? 'bg-orange-600/20 border-orange-500 text-orange-400 shadow-lg scale-[1.02]' : 'bg-stone-950 border-stone-800 text-stone-600'}`}>{r}</button>))}</div></div>
            <div className="space-y-4"><label className="text-[13px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2 pl-1"><Wand2 size={18} className="text-orange-500" /><span>영상 시나리오 지문 (영문 권장)</span></label><textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="영상의 역동적인 움직임과 카메라 워킹을 상세히 설명하세요..." className="w-full h-48 bg-stone-950 border-2 border-stone-800 rounded-[32px] p-8 text-[16px] font-bold text-white focus:border-orange-500 outline-none resize-none transition-all leading-relaxed placeholder:text-stone-800 shadow-inner" /></div>
          </div>
          <div className="space-y-5 pt-4">
            <button onClick={handleGenerate} disabled={isGenerating} className="w-full py-8 bg-orange-600 hover:bg-orange-500 text-white rounded-[32px] font-black text-3xl uppercase italic flex items-center justify-center space-x-6 transition-all shadow-2xl active:scale-95 disabled:opacity-40">
              {isGenerating ? <Loader2 size={36} className="animate-spin" /> : <Sparkles size={36} />}
              <span>AI 영상 생성하기</span>
            </button>
            {videoUrl && !isGenerating && (<button onClick={downloadVideo} className="w-full py-7 bg-white text-black hover:bg-stone-200 rounded-[32px] font-black text-xl uppercase flex items-center justify-center space-x-4 transition-all active:scale-95 shadow-xl"><Download size={28} /><span>영상 파일 저장하기</span></button>)}
            <button onClick={() => { setSourceImage(null); setVideoUrl(null); setPrompt(''); setRenderPercent(0); }} className="w-full py-4 text-stone-700 hover:text-red-500 transition-all font-black text-[12px] uppercase tracking-[0.3em] flex items-center justify-center space-x-3"><Trash2 size={16} /><span>작업 설정 초기화</span></button>
          </div>
        </div>
      </div>
      <style>{`.animate-spin-slow { animation: spin 4s linear infinite; } @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default QuickVideoGenModal;
