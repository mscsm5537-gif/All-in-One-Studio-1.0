
import React, { useState, useRef, useEffect } from 'react';
import { 
  X, Sparkles, Video, Image as ImageIcon, Loader2, Play, 
  Download, Zap, AlertCircle, Info, RefreshCcw,
  CheckCircle, Layers, Camera, Focus, Monitor, Wand2,
  Settings2, Clapperboard, ChevronRight, Smartphone, MonitorPlay, HelpCircle,
  Cpu, Award, Activity, Image as ImageLucide, Maximize2, SkipForward, ShieldCheck
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { Scene, Character } from '../types';
import { generateSceneImage, generateVideoPrompt } from '../services/geminiService';

interface ProductionStudioModalProps {
  scene: Scene;
  characters: Character[];
  onClose: () => void;
  onUpdateScene: (id: string, updates: Partial<Scene>) => void;
  batchInfo?: { current: number; total: number };
  onApplySuccess?: () => void;
}

const SHOT_SIZES = [
  { value: '', label: '자동 설정 (Auto)' },
  { value: 'Extreme Close-up (ECU)', label: 'ECU (극클로즈업)' },
  { value: 'Close-up (CU)', label: 'CU (클로즈업)' },
  { value: 'Medium Close-up (MCU)', label: 'MCU (바스트샷)' },
  { value: 'Medium Shot (MS)', label: 'MS (미디엄샷)' },
  { value: 'Knee Shot (KS)', label: 'KS (니샷)' },
  { value: 'Full Shot (FS)', label: 'FS (풀샷)' },
  { value: 'Wide Shot (WS)', label: 'WS (와이드샷)' },
];

const CAMERA_ANGLES = [
  { value: '', label: '눈높이 (Auto)' },
  { value: 'Eye Level', label: '눈높이 (Eye Level)' },
  { value: 'Low Angle', label: '앙각 (Low Angle)' },
  { value: 'High Angle', label: '부각 (High Angle)' },
  { value: 'Bird Eye View', label: '조감도 (Bird Eye)' },
  { value: 'Dutch Angle', label: '경사각 (Dutch Angle)' },
  { value: 'Over the Shoulder', label: '어깨너머 (Over Shoulder)' },
];

const IMAGE_MODELS = [
  { id: 'gemini-2.5-flash-image', name: '나노바나나 (Flash)', desc: '표준 시각화 엔진 (Gemini 2.5 Flash)', icon: <ImageLucide size={14} /> },
  { id: 'gemini-3-pro-image-preview', name: '나노바나나 프로 (Pro)', desc: '초고화질 프로 엔진 (Gemini 3 Pro)', icon: <Award size={14} /> }
];

const VIDEO_MODELS = [
  { id: 'veo-3.1-fast-generate-preview', name: 'Veo 3.1 Fast', desc: '빠른 생성 속도 최적화', icon: <Zap size={14} /> },
  { id: 'veo-3.1-generate-preview', name: 'Veo 3.1 Standard', desc: '고품질 시네마틱 텍스처', icon: <Award size={14} /> }
];

const ProductionStudioModal: React.FC<ProductionStudioModalProps> = ({ 
  scene, characters, onClose, onUpdateScene, batchInfo, onApplySuccess
}) => {
  const [activeTab, setActiveTab] = useState<'image' | 'video'>(batchInfo ? 'video' : 'image');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const [renderPercent, setRenderPercent] = useState(0); 
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [tempVideoBase64, setTempVideoBase64] = useState<string | null>(null);
  const [tempImage, setTempImage] = useState<string | null>(null);
  const [previewDisplay, setPreviewDisplay] = useState<string | null>(scene.imageUrl);
  
  const [customPrompt, setCustomPrompt] = useState(() => {
    const base = scene.videoPrompt?.en || scene.direction || '';
    const dialogueSuffix = scene.dialogue ? ` [Dialogue: "${scene.dialogue}"]` : '';
    return `${base}${dialogueSuffix}`;
  });

  const [useSynthesis, setUseSynthesis] = useState(true);
  const [showResultPopup, setShowResultPopup] = useState(false);
  const [selectedImageModel, setSelectedImageModel] = useState(IMAGE_MODELS[0].id);
  const [selectedImageSize, setSelectedImageSize] = useState('1K');
  const [selectedVideoModel, setSelectedVideoModel] = useState(VIDEO_MODELS[0].id);
  const [selectedResolution, setSelectedResolution] = useState<'720p' | '1080p'>('720p');

  const abortControllerRef = useRef<AbortController | null>(null);
  const progressIntervalRef = useRef<number | null>(null);

  const [localShot, setLocalShot] = useState(scene.cameraShot || '');
  const [localAngle, setLocalAngle] = useState(scene.cameraAngle || '');
  const [localRatio, setLocalRatio] = useState<Scene['aspectRatio']>(scene.aspectRatio || '16:9');

  const startProgress = (target: number = 99, duration: number = 30000) => {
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

  const handleGenerateVideo = async () => {
    const ok = await checkKeyBeforeAction();
    if (!ok) return;

    setIsGenerating(true);
    setVideoUrl(null);
    setTempVideoBase64(null);
    setRenderPercent(0);
    setProgressMsg('시네마틱 영상 엔진 연결 중...');
    startProgress(99, 50000);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const startingImage = scene.imageUrl ? {
        imageBytes: scene.imageUrl.split(',')[1],
        mimeType: 'image/png'
      } : undefined;
      
      const activeChars = characters.filter(c => scene.characterIds?.includes(c.id));
      const characterPersistenceDirective = activeChars.map(c => 
        `Character [${c.name}] DNA: 100% facial features from the reference, Hair: ${c.hair || 'as shown'}, Outfit: ${c.outfit || 'as shown'}. Maintain this identity precisely throughout the animation.`
      ).join(' ');

      const finalVideoPrompt = `[IDENTITY_PROTECTION_PROTOCOL] ${characterPersistenceDirective} [ACTION] ${customPrompt} [STYLE] 2025 K-Drama Cinematic Realism, No Subtitles, No Text.`;

      let operation = await ai.models.generateVideos({
        model: selectedVideoModel as any,
        prompt: finalVideoPrompt,
        image: startingImage,
        config: {
          numberOfVideos: 1,
          resolution: selectedResolution as any,
          aspectRatio: (localRatio === '9:16' || localRatio === '16:9') ? localRatio : '16:9'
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
          if (!response.ok) throw new Error("영상 데이터를 불러올 수 없습니다.");
          
          const blob = await response.blob();
          const url = URL.createObjectURL(blob);
          setVideoUrl(url);
          
          const reader = new FileReader();
          reader.readAsDataURL(blob);
          reader.onloadend = () => {
              setTempVideoBase64(reader.result as string);
              setRenderPercent(100);
              setProgressMsg('영상 렌더링이 완료되었습니다.');
              setShowResultPopup(true);
          };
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

  const handleApplyVideo = () => {
    if (tempVideoBase64) {
      onUpdateScene(scene.id, { videoUrl: tempVideoBase64, cameraShot: localShot, cameraAngle: localAngle, aspectRatio: localRatio, direction: customPrompt });
      setShowResultPopup(false);
      if (onApplySuccess) onApplySuccess();
      else alert("영상이 스토리보드에 적용되었습니다.");
    }
  };

  const handleGenerateImage = async () => {
    if (selectedImageModel === 'gemini-3-pro-image-preview') {
      const ok = await checkKeyBeforeAction();
      if (!ok) return;
    }
    setIsGenerating(true);
    setRenderPercent(0);
    setProgressMsg('시각화 엔진 초기화 중...');
    startProgress(100, 5000); 
    abortControllerRef.current = new AbortController();
    try {
      const updatedScene: Scene = { ...scene, direction: customPrompt, cameraShot: localShot, cameraAngle: localAngle, aspectRatio: localRatio };
      const result = await generateSceneImage(updatedScene, characters, useSynthesis, 3, abortControllerRef.current.signal, selectedImageModel, selectedImageSize);
      if (result) {
        setTempImage(result);
        setPreviewDisplay(result);
        setRenderPercent(100);
      }
    } catch (err: any) {
      if (err.message !== "Request Aborted") alert("이미지 생성 중 오류가 발생했습니다.");
    } finally {
      setIsGenerating(false);
      stopProgress();
      abortControllerRef.current = null;
    }
  };

  const getAspectRatioClass = () => {
    switch (localRatio) {
      case '9:16': return 'aspect-[9/16] h-[78vh]';
      case '3:4': return 'aspect-[3/4] h-[78vh]';
      case '4:3': return 'aspect-[4/3] w-[85%]';
      case '1:1': return 'aspect-square h-[70vh]';
      default: return 'aspect-video w-full';
    }
  };

  return (
    <div className="fixed inset-0 z-[150] bg-black/98 backdrop-blur-3xl flex items-center justify-center p-4 sm:p-6" onClick={onClose}>
      {showResultPopup && videoUrl && (
        <div className="fixed inset-0 z-[300] bg-black/95 flex items-center justify-center p-4 sm:p-10 animate-in fade-in duration-300">
          <div className="w-full max-w-6xl bg-stone-900 border border-stone-800 rounded-[64px] shadow-[0_0_200px_rgba(249,115,22,0.3)] overflow-hidden flex flex-col animate-in zoom-in duration-500">
            <div className="p-10 border-b border-stone-800 flex items-center justify-between bg-stone-900/50">
              <div className="flex items-center space-x-6">
                <div className="w-16 h-16 bg-orange-600 rounded-3xl flex items-center justify-center text-white shadow-2xl shadow-orange-600/30"><MonitorPlay size={36} /></div>
                <div>
                  <h3 className="text-3xl font-black text-white uppercase tracking-tighter italic leading-none">시네마틱 렌더링 결과</h3>
                  <p className="text-[12px] text-orange-400 font-bold uppercase tracking-[0.2em] mt-3">Cinematic Engine Output Preview</p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                 <button onClick={() => { const a = document.createElement('a'); a.href = videoUrl; a.download = `Scene_${scene.id}_Video.mp4`; a.click(); }} className="p-5 bg-white text-black hover:bg-stone-200 rounded-full transition-all shadow-xl active:scale-90"><Download size={28} /></button>
                 <button onClick={() => setShowResultPopup(false)} className="p-5 bg-stone-800 hover:bg-stone-700 text-stone-500 hover:text-white rounded-full transition-all active:scale-90"><X size={28} /></button>
              </div>
            </div>
            <div className="flex-1 bg-black flex items-center justify-center p-6 relative overflow-hidden group">
               <div className="absolute inset-0 bg-gradient-to-b from-orange-500/5 to-transparent pointer-events-none" />
               <video src={videoUrl} controls autoPlay loop className="max-w-full max-h-[60vh] rounded-[40px] shadow-2xl border border-white/5" />
            </div>
            <div className="p-12 bg-stone-950/80 border-t border-stone-800 flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-8">
              <button onClick={handleApplyVideo} className="w-full sm:w-auto px-16 py-7 bg-orange-600 hover:bg-orange-500 text-white rounded-[32px] font-black text-2xl uppercase italic flex items-center justify-center space-x-4 transition-all shadow-2xl shadow-orange-600/20 active:scale-95 border border-orange-400/30"><CheckCircle size={32} /><span>스토리보드에 적용</span></button>
              <button onClick={() => setShowResultPopup(false)} className="w-full sm:w-auto px-12 py-7 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-[32px] font-black text-xl uppercase flex items-center justify-center transition-all active:scale-95"><span>취소 및 재설정</span></button>
            </div>
          </div>
        </div>
      )}

      <div className="w-full max-w-[1650px] bg-stone-900 border border-stone-800 rounded-[56px] shadow-[0_0_200px_rgba(0,0,0,1)] overflow-hidden flex flex-col md:flex-row h-[94vh] animate-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
        <div className="flex-1 bg-black flex items-center justify-center relative group overflow-hidden border-r border-stone-800 p-10">
          {isGenerating ? (
            <div className="flex flex-col items-center justify-center space-y-12 animate-in fade-in duration-500 w-full">
              <div className="relative flex flex-col items-center justify-center">
                 <div className={`w-64 h-64 rounded-full border-8 ${activeTab === 'video' ? 'border-orange-500/10' : 'border-emerald-500/10'} flex items-center justify-center relative`}>
                    <div className={`absolute inset-0 border-t-8 ${activeTab === 'video' ? 'border-orange-500 shadow-[0_0_40px_rgba(249,115,22,0.4)]' : 'border-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.4)]'} rounded-full animate-spin`} />
                    <span className="text-7xl font-black text-white italic tabular-nums">{renderPercent}%</span>
                 </div>
              </div>
              <div className="text-center space-y-6">
                <p className="text-4xl font-black text-white uppercase tracking-tighter italic">Cinema Studio Rendering</p>
                <p className={`${activeTab === 'video' ? 'text-orange-400' : 'text-emerald-400'} text-xl font-bold animate-pulse max-w-lg mx-auto`}>{progressMsg}</p>
                <div className="w-full max-w-md h-2 bg-stone-900 rounded-full mt-8 overflow-hidden border border-white/5">
                   <div className={`h-full bg-gradient-to-r ${activeTab === 'video' ? 'from-orange-600 to-orange-400' : 'from-emerald-600 to-emerald-400'} transition-all duration-300 shadow-[0_0_15px_rgba(249,115,22,0.8)]`} style={{ width: `${renderPercent}%` }} />
                </div>
              </div>
              <button onClick={() => { abortControllerRef.current?.abort(); setIsGenerating(false); stopProgress(); }} className="px-12 py-5 bg-stone-800 hover:bg-red-600 text-white rounded-3xl text-[14px] font-black uppercase tracking-widest transition-all active:scale-95 border border-stone-700 shadow-2xl">중단하기 (STOP)</button>
            </div>
          ) : videoUrl ? (
            <div className={`flex items-center justify-center ${getAspectRatioClass()} transition-all duration-700 relative`}>
              <video src={videoUrl} controls autoPlay loop className="w-full h-full object-cover rounded-[32px] shadow-2xl border border-white/5" />
              <button onClick={() => setShowResultPopup(true)} className="absolute top-8 right-8 p-5 bg-orange-600/80 hover:bg-orange-500 text-white rounded-[24px] backdrop-blur-md shadow-2xl transition-all active:scale-95 flex items-center space-x-3"><Maximize2 size={24} /><span className="text-sm font-black uppercase italic tracking-tight">결과 팝업 열기</span></button>
            </div>
          ) : previewDisplay ? (
            <div className={`flex items-center justify-center ${getAspectRatioClass()} transition-all duration-700`}><img src={previewDisplay} alt="미리보기" className="w-full h-full object-contain rounded-[32px] shadow-[0_0_150px_rgba(0,0,0,0.8)]" /></div>
          ) : (
            <div className="text-stone-800 flex flex-col items-center space-y-8"><Clapperboard size={180} className="opacity-5 text-white" /><p className="font-black uppercase tracking-[0.5em] text-xl opacity-20 text-white">데이터 대기 중</p></div>
          )}
          <div className="absolute bottom-10 left-10 flex items-center space-x-4"><div className="px-10 py-5 bg-black/60 backdrop-blur-3xl rounded-[32px] border border-white/10 flex items-center space-x-6 shadow-2xl"><div className={`w-4 h-4 rounded-full ${activeTab === 'video' ? 'bg-orange-500 shadow-[0_0_20px_rgba(249,115,22,1)]' : 'bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,1)]'} animate-pulse`} /><span className="text-[15px] font-black uppercase tracking-[0.3em] text-white italic">AI Cinema Build v5.5</span></div></div>
        </div>

        <div className="w-full md:w-[540px] p-12 flex flex-col space-y-10 overflow-y-auto no-scrollbar bg-stone-900 shadow-[-60px_0_120px_rgba(0,0,0,0.6)] border-l border-white/5">
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <div className="flex items-center space-x-4"><div className={`p-3 ${activeTab === 'video' ? 'bg-orange-600/20 border-orange-500/20' : 'bg-emerald-600/20 border-emerald-500/20'} rounded-2xl border shadow-inner`}><Settings2 size={28} className={activeTab === 'video' ? 'text-orange-400' : 'text-emerald-400'} /></div><h2 className="text-4xl font-black text-white tracking-tighter italic uppercase leading-none">프로덕션 허브</h2></div>
              <span className={`text-[12px] ${activeTab === 'video' ? 'text-orange-500' : 'text-emerald-500'} font-bold uppercase tracking-[0.3em] mt-4 pl-1`}>Cinematic Control Module</span>
            </div>
            <button onClick={onClose} className="p-4 hover:bg-stone-800 rounded-full text-stone-500 hover:text-white transition-all active:scale-90"><X size={36} /></button>
          </div>

          <div className="flex bg-stone-950 p-2.5 rounded-[40px] border border-stone-800 shadow-inner">
            <button disabled={!!batchInfo} onClick={() => setActiveTab('image')} className={`flex-1 py-7 rounded-[32px] flex items-center justify-center space-x-3 transition-all ${activeTab === 'image' ? 'bg-emerald-600 text-white shadow-xl scale-[1.02]' : 'text-stone-500 hover:text-stone-200'} disabled:opacity-20`}><ImageIcon size={22} /><span className="text-[15px] font-black uppercase tracking-widest">이미지 빌더</span></button>
            <button onClick={() => setActiveTab('video')} className={`flex-1 py-7 rounded-[32px] flex items-center justify-center space-x-3 transition-all ${activeTab === 'video' ? 'bg-orange-600 text-white shadow-xl scale-[1.02]' : 'text-stone-500 hover:text-stone-200'}`}><Video size={22} /><span className="text-[15px] font-black uppercase tracking-widest">비디오 빌더</span></button>
          </div>

          <div className="space-y-10 flex-1">
            {activeTab === 'image' ? (
              <div className="space-y-8 animate-in slide-in-from-top-2 duration-300">
                <div className="space-y-4">
                  <label className="text-[13px] font-black text-stone-300 uppercase tracking-widest flex items-center space-x-2 pl-1"><Cpu size={18} className="text-emerald-400" /><span>이미지 생성 모델</span></label>
                  <div className="grid grid-cols-1 gap-4">
                    {IMAGE_MODELS.map(model => (
                      <button key={model.id} onClick={() => setSelectedImageModel(model.id)} className={`p-6 rounded-[28px] border-2 transition-all flex items-center justify-between group ${selectedImageModel === model.id ? 'bg-emerald-600/10 border-emerald-500 shadow-lg' : 'bg-stone-950 border-stone-800 hover:border-stone-700'}`}>
                        <div className="flex items-center space-x-5">
                          <div className={`p-3.5 rounded-xl ${selectedImageModel === model.id ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-600/30' : 'bg-stone-800 text-stone-500'}`}>{model.icon}</div>
                          <div className="text-left"><p className={`text-[16px] font-black ${selectedImageModel === model.id ? 'text-emerald-400' : 'text-white'}`}>{model.name}</p><p className="text-[11px] text-stone-500 font-bold mt-1">{model.desc}</p></div>
                        </div>
                        {selectedImageModel === model.id && <CheckCircle size={22} className="text-emerald-500" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-8 animate-in slide-in-from-top-2 duration-300">
                <div className="space-y-4">
                  <label className="text-[13px] font-black text-stone-300 uppercase tracking-widest flex items-center space-x-2 pl-1"><Cpu size={18} className="text-orange-400" /><span>Veo 비디오 엔진 모델</span></label>
                  <div className="grid grid-cols-1 gap-4">
                    {VIDEO_MODELS.map(model => (
                      <button key={model.id} onClick={() => setSelectedVideoModel(model.id)} className={`p-6 rounded-[28px] border-2 transition-all flex items-center justify-between group ${selectedVideoModel === model.id ? 'bg-orange-600/10 border-orange-500 shadow-lg' : 'bg-stone-950 border-stone-800 hover:border-stone-700'}`}>
                        <div className="flex items-center space-x-5">
                          <div className={`p-3.5 rounded-xl ${selectedVideoModel === model.id ? 'bg-orange-500 text-white shadow-lg shadow-orange-600/30' : 'bg-stone-800 text-stone-500'}`}>{model.icon}</div>
                          <div className="text-left"><p className={`text-[16px] font-black ${selectedVideoModel === model.id ? 'text-orange-400' : 'text-white'}`}>{model.name}</p><p className="text-[11px] text-stone-500 font-bold mt-1">{model.desc}</p></div>
                        </div>
                        {selectedVideoModel === model.id && <CheckCircle size={22} className="text-orange-500" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-8 bg-stone-950/40 p-8 rounded-[40px] border border-stone-800/60 shadow-inner">
              <label className="text-[13px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-3 pl-1"><Monitor size={20} className={activeTab === 'video' ? 'text-orange-500' : 'text-emerald-500'} /><span>화면 및 프로덕션 옵션</span></label>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <label className="text-[11px] font-black text-stone-500 uppercase tracking-tighter pl-1 flex items-center space-x-2"><Focus size={14} /><span>샷 사이즈</span></label>
                  <select value={localShot} onChange={(e) => setLocalShot(e.target.value)} className={`w-full text-[15px] font-black bg-stone-950 border-2 border-stone-800 rounded-[20px] px-6 py-4 outline-none focus:border-${activeTab === 'video' ? 'orange' : 'emerald'}-500 text-white transition-all shadow-inner`}>{SHOT_SIZES.map(opt => <option key={opt.value} value={opt.label}>{opt.label}</option>)}</select>
                </div>
                <div className="space-y-4">
                  <label className="text-[11px] font-black text-stone-500 uppercase tracking-tighter pl-1 flex items-center space-x-2"><Camera size={14} /><span>카메라 앵글</span></label>
                  <select value={localAngle} onChange={(e) => setLocalAngle(e.target.value)} className={`w-full text-[15px] font-black bg-stone-950 border-2 border-stone-800 rounded-[20px] px-6 py-4 outline-none focus:border-${activeTab === 'video' ? 'orange' : 'emerald'}-500 text-white transition-all shadow-inner`}>{CAMERA_ANGLES.map(opt => <option key={opt.value} value={opt.label}>{opt.label}</option>)}</select>
                </div>
              </div>
              <div className="space-y-4">
                 <label className="text-[11px] font-black text-stone-500 uppercase tracking-tighter pl-1">화면 비율 (Aspect Ratio)</label>
                 <div className="grid grid-cols-2 gap-3">{(['16:9', '9:16'] as const).map(r => (<button key={r} onClick={() => setLocalRatio(r)} className={`py-4 rounded-[20px] border-2 font-black text-[13px] transition-all ${localRatio === r ? (activeTab === 'video' ? 'bg-orange-600/20 border-orange-500 text-orange-400' : 'bg-emerald-600/20 border-emerald-500 text-emerald-400') : 'bg-stone-950 border-stone-800 text-stone-600 hover:border-stone-700'}`}>{r === '16:9' ? '16:9 와이드' : '9:16 버티컬'}</button>))}</div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between px-1">
                <label className="text-[13px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-3"><Wand2 size={20} className={activeTab === 'video' ? 'text-orange-500' : 'text-emerald-500'} /><span>시네마틱 시나리오</span></label>
                <button onClick={async () => { setIsOptimizing(true); try { const optimized = await generateVideoPrompt({ ...scene, cameraShot: localShot, cameraAngle: localAngle }, characters); if (optimized) setCustomPrompt(optimized.en); } finally { setIsOptimizing(false); } }} disabled={isOptimizing} className={`text-[11px] font-black text-white ${activeTab === 'video' ? 'bg-orange-600/20 border-orange-500/30 hover:bg-orange-600' : 'bg-emerald-600/20 border-emerald-500/30 hover:bg-emerald-600'} px-4 py-2 rounded-xl border flex items-center space-x-2 transition-all`}>{isOptimizing ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}<span>AI 최적화</span></button>
              </div>
              <textarea value={customPrompt} onChange={(e) => setCustomPrompt(e.target.value)} placeholder="장면의 디테일한 움직임, 조명, 인물의 표정을 상세히 기술하세요..." className={`w-full h-44 bg-stone-950 border-2 border-stone-800 rounded-[32px] p-8 text-[16px] font-bold text-white focus:border-${activeTab === 'video' ? 'orange' : 'emerald'}-500 outline-none resize-none leading-relaxed transition-all shadow-inner`} />
            </div>

            <div className="space-y-6 pt-6">
              <button onClick={activeTab === 'image' ? handleGenerateImage : handleGenerateVideo} disabled={isGenerating} className={`w-full py-8 rounded-[40px] font-black text-3xl tracking-tighter uppercase italic flex items-center justify-center space-x-6 transition-all ${activeTab === 'image' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-orange-600 hover:bg-orange-500 shadow-orange-600/20'} shadow-2xl active:scale-95 disabled:opacity-40`}>
                {isGenerating ? <Loader2 size={40} className="animate-spin text-white" /> : (activeTab === 'image' ? <RefreshCcw size={40} /> : <Zap size={40} />)}
                <span>{activeTab === 'image' ? '고화질 이미지 렌더링' : '시네마틱 영상 생성'}</span>
              </button>
              {!batchInfo && tempImage && !isGenerating && activeTab === 'image' && (<button onClick={() => { onUpdateScene(scene.id, { imageUrl: tempImage, cameraShot: localShot, cameraAngle: localAngle, aspectRatio: localRatio, direction: customPrompt }); alert("적용되었습니다."); }} className="w-full py-7 bg-white text-black hover:bg-stone-200 rounded-[40px] font-black text-xl uppercase flex items-center justify-center space-x-5 shadow-xl transition-all active:scale-95"><CheckCircle size={32} /><span>스토리보드에 즉시 적용</span></button>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductionStudioModal;
