
import React, { useState, useEffect, useRef } from 'react';
import { 
  ImageIcon, Play, Loader2, Maximize2, Trash2, Wand2, Languages, 
  CheckSquare, Square, Users, Camera, Focus, Upload, Palette, RefreshCcw, 
  Sparkles, UserPlus, CheckCircle2, Copy, Check, FastForward, UserCheck, BrainCircuit,
  Film, ShieldCheck, Layers, Layers2, X, Monitor, Zap, Cpu, Shirt, Scissors, Briefcase,
  MonitorPlay, ChevronDown, ChevronUp, CheckCircle, Eraser
} from 'lucide-react';
import { Scene, Character } from '../types';
import { formatTime, fileToBase64 } from '../utils/fileUtils';

interface StoryboardCardProps {
  index: number;
  scene: Scene;
  characters: Character[];
  isSelected: boolean;
  onSelect: (event: React.MouseEvent) => void;
  onChange: (id: string, updates: Partial<Scene>) => void;
  onUpdateCharacterGlobal: (id: string, updates: Partial<Character>) => void;
  onGenerate: (scene: Scene, synthesize?: boolean) => void;
  onCancelGenerate?: (sceneId: string) => void;
  onUploadBackground: (id: string, base64: string) => void;
  onAnalyzePrompt: (scene: Scene) => void;
  onZoom: (scene: Scene) => void;
  onRemoveImage: (id: string) => void;
  onRecommendNext?: (scene: Scene) => void;
  onOpenStudio?: (scene: Scene) => void;
  isGeneratingNext?: boolean;
  isTargetOfRecommendation?: boolean;
  onRefineText?: (sceneId: string, field: 'topic' | 'direction' | 'dialogue', originalText: string) => void;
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
  { value: '', label: '자동 설정 (Auto)' },
  { value: 'Eye Level', label: '눈높이 (Eye Level)' },
  { value: 'Low Angle', label: '앙각 (Low Angle)' },
  { value: 'High Angle', label: '부각 (High Angle)' },
  { value: 'Bird Eye View', label: '조감도 (Bird Eye)' },
  { value: 'Dutch Angle', label: '경사각 (Dutch Angle)' },
  { value: 'Over the Shoulder', label: '어깨너머 (Over Shoulder)' },
];

const VISUAL_STYLES = [
  { value: 'High-end K-Drama (Ultra-HD, glamorous lighting, vibrant skin tones, shallow depth of field, expensive production look)', label: 'K-드라마 (프리미엄 시네마틱)' },
  { value: '', label: '표준 시네마틱' },
  { value: 'Soft Glow Melodrama (Warm pastel tones, soft focus, dreamy lighting)', label: '정통 멜로 (애틋함/따뜻함)' },
  { value: 'Vivid Fantasy (Highly saturated, magical glow, ethereal atmosphere)', label: '판타지 (화려함/신비로움)' },
  { value: 'Gritty Realism (Desaturated, sharp textures, natural lighting)', label: '리얼리즘 (날 것의 느낌)' },
  { value: 'Modern Thriller (Cold blue/green tint, high contrast, dramatic shadows)', label: '스릴러 (긴장감/공포)' },
  { value: 'Romantic Comedy (Bright, cheerful, warm skin tones, high key lighting)', label: '로코 (발랄함/화사함)' },
  { value: 'Historical Sageuk (Traditional palette, authentic textures, soft natural light)', label: '사극 (고전미/우아함)' },
  { value: 'Neo-Noir (Deep blacks, neon accents, 화려한 조명, silhouette heavy)', label: '느와르 (비장미/어두움)' },
  { value: 'Analog Film (Grainy texture, vintage color grading, 90s aesthetic)', label: '아날로그 필름 (레트로)' },
];

const StoryboardCard: React.FC<StoryboardCardProps> = ({ 
  index,
  scene, 
  characters,
  isSelected,
  onSelect,
  onChange, 
  onUpdateCharacterGlobal,
  onGenerate, 
  onCancelGenerate,
  onUploadBackground,
  onAnalyzePrompt,
  onZoom,
  onRemoveImage,
  onRecommendNext,
  onOpenStudio,
  isGeneratingNext,
  isTargetOfRecommendation,
  onRefineText
}) => {
  const isLoading = scene.isGenerating;
  const isAnalyzing = scene.isAnalyzingPrompt;
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [useSynthesis, setUseSynthesis] = useState<boolean>(true);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [showCastDetails, setShowCastDetails] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadingMessages = [
    "시각화 엔진 초기화 중...",
    "캐릭터 페르소나 분석 중...",
    "배경 및 조명 맵 렌더링 중...",
    "K-Drama 시네마틱 보정 중...",
    "최종 비주얼 합성 중..."
  ];

  useEffect(() => {
    let interval: number;
    if (isLoading) {
      interval = window.setInterval(() => {
        setLoadingMsgIdx(prev => (prev + 1) % loadingMessages.length);
      }, 2500);
    } else {
      setLoadingMsgIdx(0);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  const activeChars = characters.filter(c => scene.characterIds?.includes(c.id));

  const handleCopy = (text: string, field: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    });
  };

  const clearField = (field: 'topic' | 'direction' | 'dialogue') => {
    onChange(scene.id, { [field]: '' });
  };

  const toggleCharacter = (charId: string) => {
    const currentIds = scene.characterIds || [];
    const nextIds = currentIds.includes(charId)
      ? currentIds.filter(id => id !== charId)
      : [...currentIds, charId];
    onChange(scene.id, { characterIds: nextIds });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const base64 = await fileToBase64(file);
      onUploadBackground(scene.id, base64);
    }
    if (e.target) e.target.value = '';
  };

  const getAspectRatioClass = () => {
    switch (scene.aspectRatio) {
      case '9:16': return 'aspect-[9/16]';
      case '3:4': return 'aspect-[3/4]';
      case '4:3': return 'aspect-[4/3]';
      case '1:1': return 'aspect-square';
      default: return 'aspect-video'; 
    }
  };

  return (
    <div className={`bg-stone-900 rounded-[32px] shadow-2xl border-2 overflow-hidden flex flex-col h-full group transition-all relative ${isSelected ? 'border-red-500 ring-2 ring-red-500/40 shadow-[0_0_20px_rgba(239,68,68,0.4)]' : 'border-stone-800'} ${isTargetOfRecommendation ? 'ring-4 ring-emerald-500/50 scale-[1.01]' : ''}`}>
      
      {isTargetOfRecommendation && (
        <div className="absolute inset-0 z-[40] bg-emerald-500/5 backdrop-blur-[2px] flex flex-col items-center justify-center space-y-3 pointer-events-none animate-in fade-in duration-300">
           <div className="p-4 bg-emerald-500 text-white rounded-full shadow-[0_0_30px_rgba(16,185,129,0.5)] animate-bounce">
             <BrainCircuit size={32} className="text-white" />
           </div>
           <div className="bg-emerald-600/90 text-white px-4 py-1.5 rounded-full text-[12px] font-black uppercase tracking-widest shadow-xl">
             AI 창작 중...
           </div>
        </div>
      )}

      {/* 상단 썸네일 영역 */}
      <div className={`w-full ${getAspectRatioClass()} bg-black relative flex items-center justify-center border-b border-stone-800 overflow-hidden transition-all duration-500`}>
        {(scene.imageUrl || scene.videoUrl) && !isLoading ? (
          <>
            {scene.imageUrl && <img 
              src={scene.imageUrl} 
              alt="" 
              className={`w-full h-full object-contain transition-transform duration-500 group-hover:scale-105 ${scene.videoUrl ? 'opacity-70' : ''}`} 
            />}
            
            {scene.videoUrl && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none group-hover:opacity-0 transition-opacity">
                <div className="p-4 bg-orange-600/60 rounded-full shadow-2xl animate-pulse backdrop-blur-sm border border-orange-400/30">
                  <MonitorPlay size={40} className="text-white" />
                </div>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all flex flex-col justify-end p-6 space-y-4">
              <div className="flex items-center justify-center space-x-3">
                <button onClick={() => onZoom(scene)} className="p-3 bg-stone-800/90 hover:bg-stone-700 rounded-2xl text-white backdrop-blur-md transition-all active:scale-95 shadow-xl border border-white/10" title="확대/재생"><Maximize2 size={20} className="text-white" /></button>
                <button onClick={() => onOpenStudio?.(scene)} className="p-4 bg-orange-600/90 hover:bg-orange-500 rounded-2xl text-white backdrop-blur-md shadow-lg transition-all active:scale-95 border border-orange-500/30" title="AI 스튜디오"><Film size={22} className="text-white" /></button>
                <button onClick={() => onGenerate(scene, useSynthesis)} className="p-3 bg-emerald-900/90 hover:bg-emerald-800 rounded-2xl text-white backdrop-blur-md shadow-md transition-all active:scale-95 border border-emerald-700/50" title="이미지 재생성"><RefreshCcw size={20} className="text-white" /></button>
                <button onClick={() => fileInputRef.current?.click()} className="p-3 bg-stone-800/90 hover:bg-stone-700 rounded-2xl text-white backdrop-blur-md transition-all active:scale-90 border border-white/10 shadow-xl" title="배경 이미지 업로드"><Upload size={20} className="text-white" /></button>
                <button onClick={() => onRemoveImage(scene.id)} className="p-3 bg-red-900/60 hover:bg-red-800/80 rounded-2xl text-white backdrop-blur-md transition-all active:scale-90 border border-red-500/20 shadow-xl" title="이미지 삭제"><Trash2 size={20} className="text-white" /></button>
              </div>
            </div>
            
            {scene.videoUrl && (
              <div className="absolute bottom-4 right-4 z-10 group-hover:opacity-0 transition-opacity">
                <div className="px-3 py-1.5 bg-orange-600/90 backdrop-blur-md text-white rounded-lg text-[10px] font-black uppercase tracking-tighter shadow-lg flex items-center space-x-2 border border-orange-400/30">
                  <MonitorPlay size={12} />
                  <span>영상 생성됨 (ORANGE)</span>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center text-center w-full h-full bg-stone-950 p-4">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center w-full max-w-[320px] animate-in fade-in zoom-in duration-300">
                <div className="relative mb-4">
                  <div className="relative">
                    <Loader2 className="w-16 h-16 text-emerald-500 animate-spin opacity-20" />
                    <Cpu className="absolute inset-0 m-auto text-emerald-400 animate-pulse" size={20} />
                  </div>
                </div>
                
                <div className="w-full space-y-3 mb-4">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] text-emerald-400 font-bold uppercase tracking-wider animate-pulse">
                      {loadingMessages[loadingMsgIdx]}
                    </span>
                    <Zap size={12} className="text-emerald-500 animate-bounce" />
                  </div>
                  <div className="h-1.5 w-full bg-stone-900 rounded-full overflow-hidden border border-stone-800 p-0.5">
                    <div className="h-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-emerald-600 rounded-full animate-progress-indefinite shadow-[0_0_10px_rgba(16,185,129,0.6)]" />
                  </div>
                </div>

                <button onClick={() => onCancelGenerate?.(scene.id)} className="group px-6 py-2 bg-stone-900 hover:bg-red-600/20 text-white rounded-xl text-[11px] font-bold border border-stone-800 hover:border-red-500/30 transition-all flex items-center space-x-2 active:scale-95">
                  <X size={14} className="text-white" />
                  <span className="text-white">생성 중단 (Stop)</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col space-y-4 w-full max-w-[300px]">
                <button onClick={() => onGenerate(scene, useSynthesis)} className="w-full px-12 py-4 bg-emerald-600 text-white rounded-xl text-base font-black hover:bg-emerald-500 transition-all shadow-[0_10px_20px_rgba(16,185,129,0.2)] active:scale-95 flex items-center justify-center space-x-3">
                  <span className="text-white">AI 이미지 생성</span>
                </button>
                <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => onOpenStudio?.(scene)} className="px-6 py-3.5 bg-stone-900 text-white border border-orange-500/20 rounded-xl text-[12px] font-bold hover:bg-orange-600 hover:text-white transition-all flex items-center justify-center space-x-2 text-orange-400">
                    <Film size={14} />
                    <span className="text-white">스튜디오</span>
                  </button>
                  <button onClick={() => fileInputRef.current?.click()} className="px-6 py-3.5 bg-stone-900 text-white border border-stone-800 rounded-xl text-[12px] font-bold hover:bg-stone-800 hover:text-white transition-all flex items-center justify-center space-x-2">
                    <Upload size={14} className="text-white" />
                    <span className="text-white">업로드</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
        <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
        
        <div className="absolute top-4 left-4 flex items-center space-x-2">
          <div className={`px-4 py-1.5 rounded-lg text-[12px] font-black shadow-2xl flex items-center space-x-3 backdrop-blur-md ${isSelected ? 'bg-red-500 text-white' : 'bg-emerald-600/90 text-white border border-white/10'}`}>
            <span className="text-[14px] font-black leading-none text-white">{index + 1}</span>
            <span className="opacity-40 w-[1px] h-3 bg-white" />
            <span className="tabular-nums tracking-tight text-white">{formatTime(scene.timeIndex)}</span>
          </div>
        </div>

        <div className="absolute top-4 right-4 z-10 flex items-center space-x-2">
          {onRecommendNext && (
            <button 
              onClick={(e) => { e.stopPropagation(); onRecommendNext(scene); }}
              disabled={isGeneratingNext}
              className={`p-2 rounded-lg transition-all border shadow-2xl flex items-center space-x-2 backdrop-blur-md ${isGeneratingNext ? 'bg-emerald-500 text-white border-emerald-400 scale-105 shadow-[0_0_15px_rgba(16,185,129,0.5)]' : 'bg-black/40 text-white hover:bg-emerald-600/20 border-emerald-500/20'}`}
              title="다음 씬 내용 추천"
            >
              {isGeneratingNext ? <Loader2 size={16} className="animate-spin text-white" /> : <FastForward size={16} className="text-white" />}
              {isGeneratingNext && <span className="text-[10px] font-black mr-1 text-white">연산</span>}
            </button>
          )}
          <button onClick={(e) => { e.stopPropagation(); onSelect(e); }} className={`p-2 rounded-lg transition-all backdrop-blur-md ${isSelected ? 'bg-red-500 text-white shadow-2xl scale-105' : 'bg-black/40 text-white hover:text-white border border-stone-800'}`}>
            {isSelected ? <CheckSquare size={18} className="text-white" /> : <Square size={18} className="text-white" />}
          </button>
        </div>
      </div>

      <div className="w-full p-6 flex flex-col space-y-6 relative bg-stone-900/40">
        <div className="flex flex-col space-y-4">
          <div className="flex items-center justify-between border-b border-stone-800 pb-3">
            <label className="text-[12px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2">
              <Users size={14} className="text-emerald-400" />
              <span className="text-white">출연 배우 캐스팅</span>
            </label>
            <button 
              onClick={() => setShowCastDetails(!showCastDetails)}
              className={`flex items-center space-x-2 px-5 py-1.5 rounded-lg text-[11px] font-black uppercase transition-all ${showCastDetails ? 'bg-emerald-600 text-white shadow-lg' : 'bg-stone-800 text-stone-400 hover:text-white'}`}
            >
              <span>상세 설정</span>
              {showCastDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
          <div className="flex items-center space-x-3 overflow-x-auto py-1 no-scrollbar min-h-[50px]">
            {characters.length === 0 ? (
              <span className="text-[11px] text-stone-500 italic font-bold tracking-tight px-1">사이드바에서 배우를 먼저 추가하세요</span>
            ) : (
              characters.map(char => {
                const isActive = scene.characterIds?.includes(char.id);
                return (
                  <button key={char.id} onClick={() => toggleCharacter(char.id)} className={`relative w-11 h-11 rounded-full border-2 transition-all flex-shrink-0 ${isActive ? 'border-emerald-500 z-10 scale-110 shadow-[0_0_15px_rgba(16,185,129,0.4)]' : 'border-stone-800 opacity-40 grayscale hover:opacity-100 hover:grayscale-0'}`}>
                    <img src={char.imageUrl} alt={char.name} className="w-full h-full rounded-full object-cover" />
                    {isActive && <div className="absolute -top-1 -right-1 bg-emerald-500 rounded-full p-1 border-2 border-stone-900 shadow-md animate-in zoom-in duration-200"><Check size={7} className="text-white font-black stroke-[4]" /></div>}
                  </button>
                );
              })
            )}
          </div>

          {showCastDetails && activeChars.length > 0 && (
            <div className="space-y-4 pt-2 animate-in fade-in slide-in-from-top-2 duration-300">
              {activeChars.map(char => (
                <div key={`attr-${char.id}`} className="bg-stone-950/80 rounded-xl border border-stone-800 p-4 space-y-3 shadow-inner">
                  <div className="flex items-center space-x-2 mb-1 px-1">
                    <img src={char.imageUrl} alt="" className="w-6 h-6 rounded-full object-cover border border-stone-700 shadow-sm" />
                    <span className="text-[13px] font-bold text-white uppercase tracking-tight">{char.name} 셋팅</span>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2">
                    <div className="flex items-center space-x-2 bg-stone-900 px-3 py-2.5 rounded-lg border border-stone-800 focus-within:border-emerald-500/50 transition-all group/input shadow-sm">
                      <Shirt size={14} className="text-emerald-600 group-focus-within/input:text-emerald-400 flex-shrink-0" />
                      <input type="text" value={char.outfit || ''} onChange={(e) => onUpdateCharacterGlobal(char.id, { outfit: e.target.value })} placeholder="의상" className="w-full bg-transparent text-[12px] font-semibold text-white outline-none placeholder:text-stone-700" />
                    </div>
                    <div className="flex items-center space-x-2 bg-stone-900 px-3 py-2.5 rounded-lg border border-stone-800 focus-within:border-emerald-500/50 transition-all group/input shadow-sm">
                      <Scissors size={14} className="text-emerald-600 group-focus-within/input:text-emerald-400 flex-shrink-0" />
                      <input type="text" value={char.hair || ''} onChange={(e) => onUpdateCharacterGlobal(char.id, { hair: e.target.value })} placeholder="헤어" className="w-full bg-transparent text-[12px] font-semibold text-white outline-none placeholder:text-stone-700" />
                    </div>
                    <div className="flex items-center space-x-2 bg-stone-900 px-3 py-2.5 rounded-lg border border-stone-800 focus-within:border-emerald-500/50 transition-all group/input shadow-sm">
                      <Briefcase size={14} className="text-emerald-600 group-focus-within/input:text-emerald-400 flex-shrink-0" />
                      <input type="text" value={char.props || ''} onChange={(e) => onUpdateCharacterGlobal(char.id, { props: e.target.value })} placeholder="소품" className="w-full bg-transparent text-[12px] font-semibold text-white outline-none placeholder:text-stone-700" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between bg-stone-950/50 p-4 rounded-xl border border-stone-800">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-lg transition-all duration-300 ${useSynthesis ? 'bg-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'bg-stone-800 text-white'}`}>
              <Layers size={18} className="text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-[13px] font-bold uppercase tracking-tight text-white">배경 합성 모드 (SYNTHESIS)</span>
              <span className="text-[10px] text-emerald-500 font-bold uppercase tracking-widest mt-0.5">일관된 배경 유지 (CONSISTENCY)</span>
            </div>
          </div>
          <button onClick={() => setUseSynthesis(!useSynthesis)} className={`w-12 h-6 rounded-full relative transition-all duration-300 border-2 ${useSynthesis ? 'bg-emerald-600 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'bg-stone-800 border-stone-700'}`}>
            <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all duration-300 shadow-md ${useSynthesis ? 'left-7' : 'left-1'}`} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <label className="text-[12px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2"><Focus size={14} className="text-emerald-400" /><span>샷 사이즈</span></label>
            <select value={scene.cameraShot || ''} onChange={(e) => onChange(scene.id, { cameraShot: e.target.value })} className="w-full text-[13px] font-bold bg-stone-950 text-white border border-stone-800 rounded-xl px-4 py-3.5 outline-none focus:border-emerald-400 transition-all shadow-inner">
              {SHOT_SIZES.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[12px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2"><Camera size={14} className="text-emerald-400" /><span>카메라 앵글</span></label>
            <select value={scene.cameraAngle || ''} onChange={(e) => onChange(scene.id, { cameraAngle: e.target.value })} className="w-full text-[13px] font-bold bg-stone-950 text-white border border-stone-800 rounded-xl px-4 py-3.5 outline-none focus:border-emerald-400 transition-all shadow-inner">
              {CAMERA_ANGLES.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-2 relative">
          <label className="text-[12px] font-black text-emerald-400 uppercase tracking-widest flex items-center space-x-2"><Palette size={14} className="text-emerald-400" /><span>비주얼 테마 설정</span></label>
          <div className="relative group/style">
            <select value={scene.visualStyle || ''} onChange={(e) => onChange(scene.id, { visualStyle: e.target.value })} className="w-full text-[13px] font-bold bg-stone-950 text-white border border-stone-800 rounded-xl px-5 py-3.5 outline-none focus:border-emerald-400 transition-all shadow-inner">
              {VISUAL_STYLES.map(opt => <option key={opt.value} value={opt.value} className="bg-stone-900">{opt.label}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-2 group/field relative">
            <div className="flex items-center justify-between px-1">
              <label className="text-[11px] font-black text-stone-200 uppercase tracking-widest">장면 주제 (Scene Topic)</label>
              <div className="flex items-center space-x-2 opacity-0 group-hover/field:opacity-100 transition-opacity">
                <button 
                  onClick={() => onRefineText?.(scene.id, 'topic', scene.topic)}
                  className="flex items-center space-x-2 px-3 py-1 bg-stone-800 text-emerald-400 hover:text-white hover:bg-emerald-600 rounded-lg text-[10px] font-black transition-all shadow-lg border border-stone-700"
                >
                  <Sparkles size={10} />
                  <span>맞춤법</span>
                </button>
                <button onClick={() => clearField('topic')} className="p-1 text-stone-600 hover:text-red-400 transition-all bg-stone-800 rounded-lg" title="주제 초기화">
                  <Eraser size={12} />
                </button>
              </div>
            </div>
            <input type="text" value={scene.topic} onChange={(e) => onChange(scene.id, { topic: e.target.value })} placeholder="씬 상황..." className={`w-full text-[14px] font-bold text-white bg-stone-950 border border-stone-800 focus:border-emerald-400 rounded-xl px-4 py-4 outline-none transition-all shadow-inner ${isTargetOfRecommendation ? 'blur-sm grayscale opacity-30' : ''}`} />
          </div>
          
          <div className="space-y-2 group/field relative">
            <div className="flex items-center justify-between px-1">
              <label className="text-[11px] font-black text-stone-200 uppercase tracking-widest">연출 지문 (Direction)</label>
              <div className="flex items-center space-x-2 opacity-0 group-hover/field:opacity-100 transition-opacity">
                <button 
                  onClick={() => onRefineText?.(scene.id, 'direction', scene.direction)}
                  className="flex items-center space-x-2 px-3 py-1 bg-stone-800 text-emerald-400 hover:text-white hover:bg-emerald-600 rounded-lg text-[10px] font-black transition-all shadow-lg border border-stone-700"
                >
                  <Sparkles size={10} />
                  <span>맞춤법</span>
                </button>
                <button onClick={() => clearField('direction')} className="text-stone-600 hover:text-red-400 p-1 transition-all bg-stone-800 rounded-lg" title="지문 초기화">
                  <Eraser size={12} />
                </button>
              </div>
            </div>
            <textarea value={scene.direction} onChange={(e) => onChange(scene.id, { direction: e.target.value })} placeholder="연출 디테일..." rows={4} className={`w-full text-[14px] font-semibold text-white bg-stone-950 border border-stone-800 focus:border-emerald-400 rounded-xl px-4 py-4 outline-none resize-none transition-all shadow-inner leading-relaxed ${isTargetOfRecommendation ? 'blur-sm grayscale opacity-30' : ''}`} />
          </div>

          <div className="space-y-2 group/field relative">
            <div className="flex items-center justify-between px-1">
              <label className="text-[11px] font-black text-stone-200 uppercase tracking-widest">대사 (Script)</label>
              <div className="flex items-center space-x-2 opacity-0 group-hover/field:opacity-100 transition-opacity">
                <button 
                  onClick={() => onRefineText?.(scene.id, 'dialogue', scene.dialogue)}
                  className="flex items-center space-x-2 px-3 py-1 bg-stone-800 text-emerald-400 hover:text-white hover:bg-emerald-600 rounded-lg text-[10px] font-black transition-all shadow-lg border border-stone-700"
                >
                  <Sparkles size={10} />
                  <span>맞춤법</span>
                </button>
                <button onClick={() => clearField('dialogue')} className="text-stone-600 hover:text-red-400 p-1 transition-all bg-stone-800 rounded-lg" title="대사 초기화">
                  <Eraser size={12} />
                </button>
              </div>
            </div>
            <textarea value={scene.dialogue} onChange={(e) => onChange(scene.id, { dialogue: e.target.value })} placeholder="캐릭터 대사..." rows={3} className={`w-full text-[14px] font-semibold text-white bg-stone-950 border border-stone-800 focus:border-emerald-400 rounded-xl px-4 py-4 outline-none italic transition-all shadow-inner leading-relaxed ${isTargetOfRecommendation ? 'blur-sm grayscale opacity-30' : ''}`} />
          </div>
        </div>

        <div className="pt-4 border-t border-stone-800/50">
          <div className="flex items-center justify-between mb-3 px-1">
            <label className="text-[11px] font-black text-emerald-400 uppercase tracking-tighter flex items-center space-x-2">
              <Languages size={12} className="text-emerald-400" />
              <span className="text-white">AI 영상 생성 프롬프트</span>
            </label>
            <div className="flex items-center space-x-2">
              <button onClick={() => handleCopy(`${scene.videoPrompt?.kr}\n${scene.videoPrompt?.en}`, 'prompt')} title="프롬프트 복사" className="p-2 rounded-lg text-white hover:bg-stone-800 transition-all border border-transparent hover:border-stone-700">
                {copiedField === 'prompt' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} className="text-white" />}
              </button>
              <button onClick={() => onAnalyzePrompt(scene)} disabled={isAnalyzing} className="px-5 py-1.5 rounded-lg bg-emerald-600/10 text-white hover:bg-emerald-600/20 disabled:opacity-50 transition-all border border-emerald-500/20 flex items-center space-x-2">
                {isAnalyzing ? <Loader2 size={12} className="animate-spin text-white" /> : <Wand2 size={12} className="text-white" />}
                <span className="text-[10px] font-black uppercase tracking-widest text-white">업데이트</span>
              </button>
            </div>
          </div>
          {scene.videoPrompt ? (
            <div className="space-y-2">
              <div className="p-4 bg-stone-950 rounded-xl border border-stone-800/50 space-y-3 shadow-inner">
                <p className="text-[12px] text-stone-100 font-bold leading-snug"><span className="text-emerald-500 font-black mr-2">[한글]</span> {scene.videoPrompt.kr}</p>
                <div className="h-[1px] bg-stone-900 w-full" />
                <p className="text-[12px] text-stone-200 font-semibold leading-snug italic"><span className="text-emerald-500 font-black mr-2">[영문]</span> {scene.videoPrompt.en}</p>
              </div>
            </div>
          ) : (
            <div className="text-[11px] text-stone-400 italic font-medium px-4 py-4 flex items-center space-x-3 bg-stone-950/30 rounded-xl border border-dashed border-stone-800/50">
               <Sparkles size={12} className="opacity-30 text-white" />
               <span className="uppercase tracking-tight text-white">AI 연산을 통해 최적의 영상 생성 프롬프트를 추출할 수 있습니다.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StoryboardCard;
