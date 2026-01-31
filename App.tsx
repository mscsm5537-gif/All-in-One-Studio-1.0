
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Clapperboard, 
  Settings, 
  Plus, 
  LayoutGrid, 
  ChevronLeft, 
  ChevronRight, 
  FileText, 
  Database, 
  X,
  UserPlus,
  Key,
  Loader2, 
  FileSpreadsheet, 
  Sparkles,
  Wand2,
  PanelLeftClose,
  PanelLeftOpen,
  Cpu,
  BrainCircuit,
  Save,
  ImageDown,
  Edit2,
  Check,
  Link2,
  CloudCheck,
  RotateCcw,
  Minus,
  ArrowDownToLine,
  FileArchive,
  Images,
  BookOpen,
  Share2,
  Copy,
  ChevronDown,
  Download,
  ExternalLink,
  RefreshCcw,
  Type as LucideType,
  Languages,
  FastForward,
  FileJson,
  PackageCheck,
  HardDriveDownload,
  Zap,
  Trash2,
  MessageSquareText,
  Monitor,
  Smartphone,
  Layers,
  Focus,
  Camera,
  Palette,
  Users,
  Clock,
  Timer,
  Calendar,
  Music,
  Youtube,
  GripHorizontal,
  ChevronRight as ChevronRightIcon,
  Maximize2,
  Minimize2,
  StickyNote,
  Bot,
  AlertCircle,
  Info,
  MonitorPlay,
  ScrollText,
  Eraser,
  ToggleLeft,
  ToggleRight,
  Video,
  FileX,
  CheckCircle,
  Image as ImageLucide,
  Volume2
} from 'lucide-react';
import * as XLSX from "xlsx";
import JSZip from "jszip";
import { GoogleGenAI, Modality } from "@google/genai";
import { Scene, Character, Duration, SCENE_INTERVAL } from './types';
import { generateSceneImage, generateVideoPrompt, parseScenarioFromText, generateFullStoryFromTopic, summarizeFullStory, generateNextScene, refineStoryTopic, refineGeneralText } from './services/geminiService';
import { saveProject, loadProject, clearProject } from './services/dbService';
import { fileToBase64, downloadFile, formatTime } from './utils/fileUtils';
import StoryboardCard from './components/StoryboardCard';
import CharacterCard from './components/CharacterCard';
import TimelineNavigator from './components/TimelineNavigator';
import ProductionStudioModal from './components/ProductionStudioModal';
import SidebarMusicPlayer from './components/SidebarMusicPlayer';
import SidebarVideoPlayer from './components/SidebarVideoPlayer';
import UserGuideModal from './components/UserGuideModal';
import SimpleNotepadModal from './components/SimpleNotepadModal';
import BuildChatbotModal from './components/BuildChatbotModal';
import QuickImageGenModal from './components/QuickImageGenModal';
import QuickVideoGenModal from './components/QuickVideoGenModal';

const INITIAL_DEFAULT_SHORTCUTS = [
  { id: 'sc-allinone-build', name: '이미지빌드', url: 'https://aistudio.google.com/apps/drive/1TDJgRaeb9EWcmFcM-mG_aUruWz1EbKTr?showPreview=true&showAssistant=true&fullscreenApplet=true' },
  { id: 'sc-7', name: 'Grok', url: 'https://grok.com' },
  { id: 'sc-13', name: 'OPAL', url: 'https://opal.google/?flow=drive:/12r_u_ajdTfePupCKoMbWISxLgkBWm3D1&mode=canvas' },
  { id: 'sc-9', name: '챗지피티', url: 'https://chatgpt.com' },
  { id: 'sc-2', name: 'SUNO', url: 'https://suno.com/create' },
  { id: 'sc-5', name: '위히스크', url: 'https://labs.google/fx/ko/tools/whisk' },
  { id: 'sc-6', name: '믹스보드', url: 'https://labs.google/mixboard/welcome' },
  { id: 'sc-10', name: '자막제거', url: 'https://www.watermarkremover.io/ko/upload' },
  { id: 'sc-3', name: '업스케일', url: 'https://www.iloveimg.com/ko/upscale-image' },
  { id: 'sc-4', name: '화질개선', url: 'https://yupp.ai' },
  { id: 'sc-naver', name: '네이버', url: 'https://www.naver.com' },
  { id: 'sc-chrome', name: '크롬', url: 'https://www.google.com' }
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

const DEFAULT_K_DRAMA_STYLE = VISUAL_STYLES[0].value;

const DURATION_OPTIONS = [
  { value: Duration.THIRTY_SEC, label: '30초' },
  { value: Duration.ONE_MIN, label: '1분' },
  { value: Duration.THREE_MIN, label: '3분' },
  { value: Duration.FIVE_MIN, label: '5분' },
  { value: Duration.TEN_MIN, label: '10분' },
  { value: Duration.FIFTEEN_MIN, label: '15분' },
];

interface NotificationState {
  visible: boolean;
  type: 'error' | 'info';
  message: string;
  solution?: string;
}

// Audio Decode Utils
const decode = (base64: string) => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

const decodeAudioData = async (
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> => {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
};

const App: React.FC = () => {
  const [duration, setDuration] = useState<Duration>(Duration.ONE_MIN);
  const [globalAspectRatio, setGlobalAspectRatio] = useState<Scene['aspectRatio']>('16:9');
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [selectedSceneIds, setSelectedSceneIds] = useState<Set<string>>(new Set());
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'editor' | 'gallery'>('editor');
  const [zoomedScene, setZoomedScene] = useState<Scene | null>(null);
  const [studioScene, setStudioScene] = useState<Scene | null>(null);
  const [storyTopic, setStoryTopic] = useState('');
  const [storyMode, setStoryMode] = useState<'auto' | 'manual'>('auto');
  const [overallStory, setOverallStory] = useState(''); 
  const [showSynopsisPopup, setShowSynopsisPopup] = useState(false);
  const [showQuickImageModal, setShowQuickImageModal] = useState(false);
  const [showQuickVideoModal, setShowQuickVideoModal] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [hasApiKey, setHasApiKey] = useState(false);
  const [isParsingScenario, setIsParsingScenario] = useState(false);
  const [isGeneratingStory, setIsGeneratingStory] = useState(false);
  const [isRefiningMainTopic, setIsRefiningMainTopic] = useState(false);
  const [storyProgress, setStoryProgress] = useState(0);
  const [isContinuingStory, setIsContinuingStory] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);
  const [isDownloadingImages, setIsDownloadingImages] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [appZoom, setAppZoom] = useState(0.9); 
  const [isInitialized, setIsInitialized] = useState(false);
  const [isSynopsisCopied, setIsSynopsisCopied] = useState(false);
  const [isGeneratingNext, setIsGeneratingNext] = useState(false);
  const [recommendingTargetId, setRecommendingTargetId] = useState<string | null>(null);
  const [zoomSynthesis, setZoomSynthesis] = useState(true);
  const [showMusicPlayer, setShowMusicPlayer] = useState(false);
  const [showYoutubePlayer, setShowYoutubePlayer] = useState(false);
  const [showUserGuide, setShowUserGuide] = useState(false);
  const [showBuildChatbot, setShowBuildChatbot] = useState(false);
  const [showNotepad, setShowNotepad] = useState(false);
  
  const [notepadText, setNotepadText] = useState(() => {
    return localStorage.getItem('independent_notepad_temp_v5.5') || '';
  }); 

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [sessionStartTime] = useState(Date.now());
  const [elapsedTime, setElapsedTime] = useState(0);
  const audioContextRef = useRef<AudioContext | null>(null);

  const [limitDialogue, setLimitDialogue] = useState(() => {
    const saved = localStorage.getItem('persistent_limitDialogue');
    return saved !== null ? JSON.parse(saved) : true;
  });

  useEffect(() => {
    localStorage.setItem('persistent_limitDialogue', JSON.stringify(limitDialogue));
  }, [limitDialogue]);

  const [videoBatchQueue, setVideoBatchQueue] = useState<Scene[]>([]);
  const [videoBatchIndex, setVideoBatchIndex] = useState(-1);

  const [notification, setNotification] = useState<NotificationState>({ visible: false, type: 'info', message: '' });

  const [activeDropdown, setActiveDropdown] = useState<'data' | 'export' | null>(null);
  const [shortcuts, setShortcuts] = useState<any[]>(INITIAL_DEFAULT_SHORTCUTS);
  const [draggedShortcutIdx, setDraggedShortcutIdx] = useState<number | null>(null);

  const [renderMsgIdx, setRenderMsgIdx] = useState(0);
  const renderMessages = [
    "시나리오 주제 정밀 분석 중...",
    "입력 텍스트 오타 및 맞춤법 교정 중...",
    "K-Drama 서사 구조 설계 중...",
    "비어있는 문맥 파악 중...",
    "등장인물 성격 및 대사 Tone 매핑 중...",
    "카메라 워킹 및 조명 지문 최적화 중...",
    "최종 대본 렌더링 및 스토리보드 동기화 중..."
  ];

  // --- TTS 기능 구현 (여성 목소리 'Kore' 고정) ---
  const speakStatus = async (text: string) => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' }, 
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        const ctx = audioContextRef.current;
        if (ctx.state === 'suspended') await ctx.resume();
        
        const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        source.start();
      }
    } catch (e) {
      console.error("TTS failed", e);
    }
  };

  const getNowString = () => {
    const now = new Date();
    return `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
  };

  const showToast = useCallback((msg: string, type: 'error' | 'info' = 'info', sol?: string) => {
    setNotification({ visible: true, type, message: msg, solution: sol });
    setTimeout(() => {
      setNotification(prev => ({ ...prev, visible: false }));
    }, 5000);
  }, []);

  const createEmptyScenes = useCallback((dur: number, ratio: Scene['aspectRatio']): Scene[] => {
    const count = Math.max(1, Math.floor(dur / SCENE_INTERVAL));
    const timestamp = Date.now();
    return Array.from({ length: count }, (_, i) => ({
      id: `scene-${timestamp}-${i}`,
      timeIndex: i * SCENE_INTERVAL,
      topic: '',
      direction: '',
      dialogue: '',
      imageUrl: null,
      characterIds: [],
      visualStyle: DEFAULT_K_DRAMA_STYLE,
      aspectRatio: ratio
    }));
  }, []);

  const syncToDB = useCallback(async () => {
    if (!isInitialized) return;
    setIsSyncing(true);
    try {
      await saveProject({
        id: 'default_project',
        scenes, characters, shortcuts, duration, appZoom, overallStory, youtubeUrl, globalAspectRatio,
        lastUpdated: new Date().toISOString()
      });
    } catch (e) { console.error("DB Sync failed", e); } finally { setTimeout(() => setIsSyncing(false), 300); }
  }, [scenes, characters, shortcuts, duration, appZoom, overallStory, youtubeUrl, globalAspectRatio, isInitialized]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
      const newElapsedTime = Math.floor((Date.now() - sessionStartTime) / 1000);
      setElapsedTime(newElapsedTime);
    }, 1000);
    return () => clearInterval(timer);
  }, [sessionStartTime]);

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    const initFresh = async () => {
      try {
        const savedData = await loadProject();
        if (savedData) {
          setCharacters(savedData.characters || []);
          if (savedData.globalAspectRatio) setGlobalAspectRatio(savedData.globalAspectRatio);
          setScenes(savedData.scenes || createEmptyScenes(savedData.duration || Duration.ONE_MIN, savedData.globalAspectRatio || '16:9'));
          if (savedData.shortcuts) setShortcuts(savedData.shortcuts);
          if (savedData.duration) setDuration(savedData.duration);
          if (savedData.appZoom) setAppZoom(savedData.appZoom);
          if (savedData.overallStory) setOverallStory(savedData.overallStory);
          if (savedData.youtubeUrl) setYoutubeUrl(savedData.youtubeUrl);
        } else {
          setShortcuts(INITIAL_DEFAULT_SHORTCUTS);
          setAppZoom(0.9); 
          setDuration(Duration.ONE_MIN);
          setGlobalAspectRatio('16:9');
          setCharacters([]);
          setOverallStory('');
          setYoutubeUrl('');
          setScenes(createEmptyScenes(Duration.ONE_MIN, '16:9'));
        }
      } catch (e) {
        console.error("Project load failed", e);
        setScenes(createEmptyScenes(Duration.ONE_MIN, '16:9'));
      } finally { setIsInitialized(true); }
    };
    initFresh();
    const handleClickOutside = () => setActiveDropdown(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, [createEmptyScenes]);

  useEffect(() => {
    localStorage.setItem('independent_notepad_temp_v5.5', notepadText);
  }, [notepadText]);

  useEffect(() => {
    const checkApi = async () => {
      // @ts-ignore
      const ok = await window.aistudio.hasSelectedApiKey();
      setHasApiKey(ok);
    };
    checkApi();
    const apiInterval = setInterval(checkApi, 5000);
    return () => clearInterval(apiInterval);
  }, []);

  const [batchStatus, setBatchStatus] = useState<{ type: 'none' | 'image' | 'prompt' | 'synthesize' | 'video'; current: number; total: number; }>({ type: 'none', current: 0, total: 0 });
  const isBatchRunning = batchStatus.type !== 'none';
  const batchAbortController = useRef<AbortController | null>(null);
  const storyAbortController = useRef<AbortController | null>(null);
  const autoPromptTimers = useRef<{ [key: string]: number }>({});
  const txtInputRef = useRef<HTMLInputElement>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const sceneRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  const checkApiKeyStatus = async () => {
    try {
      // @ts-ignore
      const ok = await window.aistudio.hasSelectedApiKey();
      setHasApiKey(ok);
      return ok;
    } catch (e) {
      setHasApiKey(false);
      return false;
    }
  };

  const handleUpdateScene = (id: string, updates: Partial<Scene>) => {
    setScenes(prev => {
      const next = prev.map(s => s.id === id ? { ...s, ...updates } : s);
      const isContentUpdate = 'topic' in updates || 'direction' in updates || 'dialogue' in updates;
      if (isContentUpdate && !isBatchRunning) {
        if (autoPromptTimers.current[id]) window.clearTimeout(autoPromptTimers.current[id]);
        autoPromptTimers.current[id] = window.setTimeout(() => {
          const targetScene = next.find(s => s.id === id);
          if (targetScene && (targetScene.topic || targetScene.direction)) handleAnalyzePrompt(targetScene);
          delete autoPromptTimers.current[id];
        }, 2500);
      }
      return next;
    });
  };

  const handleRefineMainTopic = async () => {
    if (!storyTopic.trim() || isRefiningMainTopic) return;
    setIsRefiningMainTopic(true);
    try {
      const refined = await refineGeneralText(storyTopic);
      setStoryTopic(refined);
      showToast("입력된 텍스트의 맞춤법이 교정되었습니다.", "info");
    } catch (error) {
      console.error(error);
      showToast("맞춤법 교정 중 오류 발생", "error");
    } finally {
      setIsRefiningMainTopic(false);
    }
  };

  const handleRefineSceneText = async (sceneId: string, field: 'topic' | 'direction' | 'dialogue', originalText: string) => {
    if (!originalText.trim()) return;
    handleUpdateScene(sceneId, { isAnalyzingPrompt: true });
    try {
      let refined = '';
      if (field === 'topic') {
        refined = await refineStoryTopic(originalText);
      } else {
        refined = await refineGeneralText(originalText);
      }
      handleUpdateScene(sceneId, { [field]: refined, isAnalyzingPrompt: false });
    } catch (e) {
      console.error(e);
      handleUpdateScene(sceneId, { isAnalyzingPrompt: false });
    }
  };

  const handleClearAllTexts = () => {
    if (!confirm("모든 씬의 텍스트 내용(주제, 지문, 대사)을 삭제하시겠습니까? 이미지는 유지됩니다.")) return;
    setScenes(prev => prev.map(s => ({ ...s, topic: '', direction: '', dialogue: '', videoPrompt: undefined })));
    setOverallStory('');
    setStoryTopic('');
    showToast("모든 텍스트가 삭제되었습니다.");
  };

  const handleDeleteSelectedTexts = () => {
    if (selectedSceneIds.size === 0) return alert("글자를 삭제할 컷을 먼저 선택해주세요.");
    if (!confirm(`선택된 ${selectedSceneIds.size}개 컷의 텍스트(주제, 지문, 대사)만 삭제하시겠습니까? 이미지는 유지됩니다.`)) return;

    setScenes(prev => prev.map(s => 
      selectedSceneIds.has(s.id) 
        ? { ...s, topic: '', direction: '', dialogue: '', videoPrompt: undefined }
        : s
    ));
    showToast("선택된 컷의 글자만 삭제되었습니다.");
  };

  const handleDeleteSelectedScenes = () => {
    if (selectedSceneIds.size === 0) return alert("삭제할 컷을 먼저 선택해주세요.");
    if (!confirm(`선택된 ${selectedSceneIds.size}개의 컷을 완전히 삭제하시겠습니까? 삭제 후 타임라인이 재정렬됩니다.`)) return;

    setScenes(prev => {
      const next = prev.filter(s => !selectedSceneIds.has(s.id));
      return next.map((s, i) => ({ ...s, timeIndex: i * SCENE_INTERVAL }));
    });
    setSelectedSceneIds(new Set());
    setLastSelectedId(null);
    showToast("선택된 컷이 완전히 삭제되었습니다.");
  };

  const handleFullReset = async () => {
    if (!confirm("프로젝트의 모든 데이터(이미지, 출연진, 텍스트)를 초기화하고 초기 상태로 되돌리시겠습니까? 이 작업은 되돌릴 수 없습니다.")) return;
    
    setCharacters([]);
    setOverallStory('');
    setStoryTopic('');
    
    if (confirm("메모장의 내용도 함께 초기화하시겠습니까?")) {
      setNotepadText('');
      localStorage.removeItem('independent_notepad_temp_v5.5');
    }

    setDuration(Duration.ONE_MIN);
    setGlobalAspectRatio('16:9');
    setScenes(createEmptyScenes(Duration.ONE_MIN, '16:9'));
    setSelectedSceneIds(new Set());
    setLastSelectedId(null);
    
    await clearProject();
    showToast("프로젝트가 완전히 초기화되었습니다.");
  };

  const handleAnalyzePrompt = async (scene: Scene) => {
    if (!scene.topic && !scene.direction) return false;
    handleUpdateScene(scene.id, { isAnalyzingPrompt: true });
    try {
      const prompt = await generateVideoPrompt(scene, characters);
      if (prompt) {
        handleUpdateScene(scene.id, { videoPrompt: prompt, isAnalyzingPrompt: false });
        if (zoomedScene?.id === scene.id) setZoomedScene(prev => prev ? { ...prev, videoPrompt: prompt, isAnalyzingPrompt: false } : null);
        return true;
      }
      throw new Error("분석 실패");
    } catch (err) {
      console.error(err);
      handleUpdateScene(scene.id, { isAnalyzingPrompt: false });
      showToast("프롬프트 분석 중 오류 발생", "error", "텍스트 내용이 너무 짧거나 비어있는지 확인해 주세요.");
      return false;
    }
  };

  const handleDurationRevert = (newDur: Duration, forceRatio?: Scene['aspectRatio']) => {
    const activeRatio = forceRatio || globalAspectRatio;
    const hasContent = scenes.some(s => (s.topic && s.topic.trim()) || (s.direction && s.direction.trim()) || s.imageUrl);
    const selectedOption = DURATION_OPTIONS.find(opt => opt.value === newDur);
    const label = selectedOption ? selectedOption.label : `${newDur}초`;
    if (hasContent || duration === newDur) { 
      if (!confirm(`스토리보드를 ${label} 분량의 초기 상태로 되돌리시겠습니까?\n작성 중인 모든 데이터가 초기화됩니다.`)) return; 
    }
    setDuration(newDur);
    const nextScenes = createEmptyScenes(newDur, activeRatio);
    setScenes(nextScenes);
    setOverallStory('');
    setStoryTopic('');
    setSelectedSceneIds(new Set());
    setLastSelectedId(null);
  };

  const scrollToScene = (id: string) => {
    const el = sceneRefs.current[id];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setLastSelectedId(id);
  };

  const handleToggleSelect = (id: string, event?: React.MouseEvent) => {
    const next = new Set(selectedSceneIds);
    if (event?.shiftKey && lastSelectedId && lastSelectedId !== id) {
      const lastIndex = scenes.findIndex(s => lastSelectedId === s.id);
      const currentIndex = scenes.findIndex(s => id === s.id);
      if (lastIndex !== -1 && currentIndex !== -1) {
        const start = Math.min(lastIndex, currentIndex);
        const end = Math.max(lastIndex, currentIndex);
        for (let i = start; i <= end; i++) next.add(scenes[i].id);
      }
    } else {
      if (next.has(id)) next.delete(id);
      else next.add(id);
    }
    setSelectedSceneIds(next);
    setLastSelectedId(id);
  };

  const handleOpenKey = async () => {
    try {
      // @ts-ignore
      await window.aistudio.openSelectKey();
      setHasApiKey(true);
      // API 키 선택 후 자동 저장 실행
      await syncToDB();
      showToast("API 키가 선택되었으며 프로젝트가 저장되었습니다.", "info");
    } catch (e) { console.error(e); }
  };

  const handleBatchAction = async (type: 'image' | 'prompt' | 'synthesize' | 'video', skipConfirm: boolean = false, overrideScenes?: Scene[]) => {
    const baseScenes = overrideScenes || scenes;
    const targetScenes = selectedSceneIds.size > 0 ? baseScenes.filter(s => selectedSceneIds.has(s.id)) : baseScenes;
    
    if (type === 'video') {
      const ok = await checkApiKeyStatus();
      if (!ok) {
        // @ts-ignore
        await window.aistudio.openSelectKey();
        return;
      }

      if (!confirm(`선택된 ${targetScenes.length}개의 씬에 대해 영상 생성을 시작하시겠습니까?\n스튜디오가 순차적으로 열립니다.`)) return;
      
      setVideoBatchQueue(targetScenes);
      setVideoBatchIndex(0);
      setStudioScene(targetScenes[0]);
      return;
    }

    let filteredScenes: Scene[] = [];
    if (type === 'image') {
      filteredScenes = (skipConfirm || confirm("이미 이미지가 있는 컷도 새로 생성하시겠습니까?")) ? targetScenes : targetScenes.filter(s => !s.imageUrl);
      if (filteredScenes.length > 0) speakStatus("이미지 일괄 렌더링을 시작합니다.");
    } else if (type === 'synthesize') {
      filteredScenes = targetScenes.filter(s => !!s.imageUrl && s.characterIds && s.characterIds.length > 0);
      if (filteredScenes.length === 0) return alert("이미지가 있고 인물이 배정된 컷이 없습니다.");
      if (!confirm(`${filteredScenes.length}개의 컷에 대해 배경+인물 합성을 진행하시겠습니까?`)) return;
    } else filteredScenes = targetScenes;

    if (filteredScenes.length === 0) return;

    setBatchStatus({ type, current: 0, total: filteredScenes.length });
    batchAbortController.current = new AbortController();
    
    for (let i = 0; i < filteredScenes.length; i++) {
      if (batchAbortController.current?.signal.aborted) break;
      setBatchStatus(prev => ({ ...prev, current: i + 1 }));
      const scene = filteredScenes[i];
      try {
        if (type === 'image') await handleGenerate(scene, false, batchAbortController.current?.signal);
        else if (type === 'synthesize') await handleGenerate(scene, true, batchAbortController.current?.signal);
        else await handleAnalyzePrompt(scene);
      } catch (err: any) { 
        if (err.message === "Request Aborted") break; 
        console.error("Batch error at scene", scene.id, err); 
      }
      await new Promise(r => setTimeout(r, 800));
    }
    
    if (type === 'image') speakStatus("모든 이미지 생성이 완료되었습니다.");
    setBatchStatus({ type: 'none', current: 0, total: 0 });
    batchAbortController.current = null;
  };

  const handleStopBatchAction = () => {
    if (batchAbortController.current) {
        batchAbortController.current.abort();
        setBatchStatus({ type: 'none', current: 0, total: 0 });
        showToast("일괄 작업이 중단되었습니다.", "info");
        speakStatus("진행 중인 모든 작업을 중단합니다.");
    }
  };

  const handleFinishStudioTask = useCallback(() => {
    if (videoBatchIndex !== -1 && videoBatchQueue.length > 0) {
      const nextIndex = videoBatchIndex + 1;
      if (nextIndex < videoBatchQueue.length) {
        setVideoBatchIndex(nextIndex);
        setStudioScene(videoBatchQueue[nextIndex]);
      } else {
        setVideoBatchIndex(-1);
        setVideoBatchQueue([]);
        setStudioScene(null);
        showToast("모든 일괄 영상 생성 설정이 완료되었습니다.", "info");
      }
    } else {
      setStudioScene(null);
    }
  }, [videoBatchIndex, videoBatchQueue, showToast]);

  const handleGenerateSummary = async (overrideScenes?: Scene[]) => {
    const targetScenes = overrideScenes || scenes;
    if (targetScenes.length === 0) return;
    setIsSummarizing(true);
    try {
      const summary = await summarizeFullStory(targetScenes, characters);
      if (summary) {
          setOverallStory(summary);
      }
    } catch (err) { 
      console.error(err);
      showToast("줄거리 요약 실패", "error", "작성된 씬의 내용이 분석하기에 너무 부족합니다.");
    } finally { setIsSummarizing(false); }
  };

  const handleCopySynopsis = () => {
    if (!overallStory) return;
    navigator.clipboard.writeText(overallStory).then(() => {
      setIsSynopsisCopied(true);
      setTimeout(() => setIsSynopsisCopied(false), 2000);
    });
  };

  const handleStopStoryGen = () => {
    if (storyAbortController.current) {
        storyAbortController.current.abort();
        setIsGeneratingStory(false);
        setStoryProgress(0);
        showToast("AI 창작이 중단되었습니다.", "info");
        speakStatus("에이아이 시나리오 창작을 중단합니다.");
    }
  };

  const handleGenerateFullStory = async () => {
    if (!storyTopic.trim()) return alert("스토리 주제를 입력해주세요.");
    setIsGeneratingStory(true);
    setStoryProgress(5);
    setRenderMsgIdx(0);
    speakStatus("에이아이 시나리오 창작 엔진을 가동합니다.");
    storyAbortController.current = new AbortController();

    try {
      setStoryProgress(15);
      const refinedTopic = await refineStoryTopic(storyTopic);
      setStoryTopic(refinedTopic); 
      setRenderMsgIdx(1); 
      setStoryProgress(25);
      await new Promise(r => setTimeout(r, 800));
      setStoryProgress(40);
      setRenderMsgIdx(2); 

      if (storyAbortController.current.signal.aborted) throw new Error("Request Aborted");

      const sceneCount = Math.max(1, Math.floor(duration / SCENE_INTERVAL));
      const progressTimer = setInterval(() => {
        setStoryProgress(prev => prev < 75 ? prev + 1 : prev);
      }, 500);

      const generated = await generateFullStoryFromTopic(refinedTopic, sceneCount, characters, true);
      
      clearInterval(progressTimer);
      if (storyAbortController.current.signal.aborted) throw new Error("Request Aborted");

      setStoryProgress(80);
      setRenderMsgIdx(6); 
      if (generated && Array.isArray(generated) && generated.length > 0) {
        const newScenes: Scene[] = scenes.map((s, i) => {
          const item = generated[i] || { topic: '', direction: '', dialogue: '', cameraShot: '', cameraAngle: '', characterIds: [], videoPrompt: undefined };
          return { 
            ...s, 
            topic: item.topic || '', 
            direction: storyMode === 'auto' ? (item.direction || '') : '', 
            dialogue: storyMode === 'auto' ? (item.dialogue || '') : '', 
            cameraShot: item.cameraShot || '', 
            cameraAngle: item.cameraAngle || '', 
            imageUrl: null, 
            videoPrompt: item.videoPrompt, 
            characterIds: item.characterIds || [], 
            visualStyle: DEFAULT_K_DRAMA_STYLE, 
            aspectRatio: globalAspectRatio 
          };
        });
        setScenes(newScenes);
        setStoryProgress(90);
        await handleGenerateSummary(newScenes);
        setStoryProgress(100);
        speakStatus("시나리오 작성이 모두 완료되었습니다.");
        setTimeout(() => { 
          setIsGeneratingStory(false); 
          setStoryProgress(0);
          setShowSynopsisPopup(true); 
        }, 500);
      } else throw new Error("결과 없음");
    } catch (err: any) { 
      if (err.message === "Request Aborted") return;
      console.error(err); 
      setIsGeneratingStory(false);
      setStoryProgress(0);
      showToast("시나리오 생성 엔진 오류", "error", "네트워크 불안정 또는 일시적인 서버 부하입니다. 잠시 후 다시 생성해 보세요.");
    } finally {
      storyAbortController.current = null;
    }
  };

  const handleAddManualScene = () => {
    const lastScene = scenes[scenes.length - 1];
    const newTimeIndex = (lastScene?.timeIndex ?? -SCENE_INTERVAL) + SCENE_INTERVAL;
    const newId = `scene-manual-${Date.now()}`;
    const newScene: Scene = { id: newId, timeIndex: newTimeIndex, topic: '', direction: '', dialogue: '', imageUrl: null, characterIds: [], visualStyle: DEFAULT_K_DRAMA_STYLE, aspectRatio: globalAspectRatio };
    setScenes(prev => [...prev, newScene]);
    setTimeout(() => scrollToScene(newId), 100);
  };

  const handleGenerateFollowingScene = async (currentScene: Scene) => {
    const currentIndex = scenes.findIndex(s => s.id === currentScene.id);
    if (currentIndex === -1) return;
    let nextScene: Scene;
    const isLastScene = currentIndex === scenes.length - 1;
    if (isLastScene) {
      if (!confirm("현재 타임라인의 마지막입니다. 새로운 5초 분량의 씬을 추가하고 내용을 추천받으시겠습니까?")) return;
      const newId = `scene-extra-${Date.now()}`;
      nextScene = { 
        id: newId, timeIndex: (currentIndex + 1) * SCENE_INTERVAL, topic: '', direction: '', dialogue: '', imageUrl: null, characterIds: [], visualStyle: DEFAULT_K_DRAMA_STYLE, aspectRatio: globalAspectRatio 
      };
      setScenes(prev => [...prev, nextScene]);
    } else {
      nextScene = scenes[currentIndex + 1];
      if ((nextScene.topic || nextScene.direction || nextScene.dialogue) && !confirm("다음 씬에 이미 내용이 있습니다. AI 추천 내용으로 덮어쓰시겠습니까?")) return;
    }
    setIsGeneratingNext(true);
    setRecommendingTargetId(nextScene.id);
    try {
      const contextScenes = scenes.slice(Math.max(0, currentIndex - 4), currentIndex + 1);
      const suggested = await generateNextScene(contextScenes, characters, overallStory || storyTopic, true);
      if (suggested) {
        const updatedNextScene: Scene = { 
          ...nextScene, topic: suggested.topic, direction: suggested.direction, dialogue: suggested.dialogue, cameraShot: suggested.cameraShot, cameraAngle: suggested.cameraAngle, characterIds: suggested.characterIds, videoPrompt: suggested.videoPrompt 
        };
        handleUpdateScene(nextScene.id, updatedNextScene);
        if (zoomedScene?.id === nextScene.id) setZoomedScene(updatedNextScene);
        await handleGenerate(updatedNextScene, false);
      }
    } catch (error) { 
      console.error(error); 
      showToast("스토리 확장 추천 실패", "error", "이전 장면들의 데이터가 분석하기에 부족하거나 API 오류가 발생했습니다.");
    } finally { 
      setIsGeneratingNext(false); 
      setRecommendingTargetId(null); 
    }
  };

  const cardAbortControllers = useRef<{ [key: string]: AbortController }>({});
  const handleGenerate = async (scene: Scene, synthesize: boolean = false, signal?: AbortSignal) => {
    handleUpdateScene(scene.id, { isGenerating: true });
    if (zoomedScene?.id === scene.id) setZoomedScene(prev => prev ? { ...prev, isGenerating: true } : null);
    if (!signal) {
      const controller = new AbortController();
      cardAbortControllers.current[scene.id] = controller;
      signal = controller.signal;
    }
    try {
      // includeKoreanSubtitles 매개변수 제거
      const imageUrl = await generateSceneImage(scene, characters, synthesize, 3, signal, 'gemini-2.5-flash-image', '1K');
      if (imageUrl) {
        handleUpdateScene(scene.id, { imageUrl, isGenerating: false });
        if (zoomedScene?.id === scene.id) setZoomedScene(prev => prev ? { ...prev, imageUrl, isGenerating: false } : null);
        if (studioScene?.id === scene.id) setStudioScene(prev => prev ? { ...prev, imageUrl, isGenerating: false } : null);
        delete cardAbortControllers.current[scene.id];
        return true;
      }
      throw new Error("이미지 데이터가 생성되지 않았습니다.");
    } catch (err: any) {
      if (err.message === "Request Aborted") {
        handleUpdateScene(scene.id, { isGenerating: false });
        if (zoomedScene?.id === scene.id) setZoomedScene(prev => prev ? { ...prev, isGenerating: false } : null);
        delete cardAbortControllers.current[scene.id];
        return false;
      }
      console.error(err);
      handleUpdateScene(scene.id, { isGenerating: false });
      if (zoomedScene?.id === scene.id) setZoomedScene(prev => prev ? { ...prev, isGenerating: false } : null);
      delete cardAbortControllers.current[scene.id];
      
      const status = err.status || (err.message?.includes("429") ? 429 : 500);
      if (status === 429) showToast("이미지 생성 할당량 초과", "error", "단기간에 너무 많은 요청을 보냈습니다. 약 1분 후 다시 시도해 주세요.");
      else if (status === 400) showToast("이미지 생성 옵션 오류", "error", "선택된 스타일이나 설정이 모델과 호환되지 않을 수 있습니다.");
      else showToast("렌더링 엔진 일시적 오류", "error", "이미지 생성 중 네트워크 불안정 혹은 엔진 오류가 발생했습니다. 다시 시도해 보세요.");
      
      return false;
    }
  };

  const handleCancelGenerate = (sceneId: string) => {
    if (cardAbortControllers.current[sceneId]) {
      cardAbortControllers.current[sceneId].abort();
      handleUpdateScene(sceneId, { isGenerating: false });
      if (zoomedScene?.id === sceneId) setZoomedScene(prev => prev ? { ...prev, isGenerating: false } : null);
      delete cardAbortControllers.current[sceneId];
    }
  };

  const handleUploadBackground = async (sceneId: string, base64: string) => {
    const updatedScenes = scenes.map(s => s.id === sceneId ? { ...s, imageUrl: base64 } : s);
    setScenes(updatedScenes);
    if (zoomedScene?.id === sceneId) setZoomedScene(prev => prev ? { ...prev, imageUrl: base64 } : null);
  };

  const handleAddCharacter = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newChars: Character[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const name = file.name.split('.')[0].replace(/[^a-zA-Z0-9가-힣 ]/g, ' ').trim() || `배우 ${characters.length + i + 1}`;
      const base64Data = await fileToBase64(file);
      newChars.push({ 
        id: `char-${Date.now()}-${i}`, name, imageUrl: base64Data, base64Data, outfit: '', hair: '', props: '' 
      });
    }
    setCharacters(prev => [...prev, ...newChars]);
    e.target.value = '';
  };

  const handleEditCharacterImage = async (id: string, file: File) => {
    const base64Data = await fileToBase64(file);
    setCharacters(prev => prev.map(c => c.id === id ? { ...c, imageUrl: base64Data, base64Data } : c));
  };

  const handleUpdateCharacter = (id: string, updates: Partial<Character>) => {
    setCharacters(prev => prev.map(c => id === c.id ? { ...c, ...updates } : c));
  };

  const handleImportTxtScenario = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsParsingScenario(true);
    try {
      const text = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => resolve(event.target?.result as string);
        reader.onerror = reject;
        reader.readAsText(file);
      });
      const sceneCount = Math.max(1, Math.floor(duration / SCENE_INTERVAL));
      const parsed = await parseScenarioFromText(text, sceneCount);
      if (parsed && Array.isArray(parsed)) {
        setScenes(prev => prev.map((s, i) => {
          const item = parsed[i];
          if (!item) return s;
          return { ...s, topic: item.topic || s.topic, direction: item.direction || s.direction, dialogue: item.dialogue || s.dialogue, aspectRatio: globalAspectRatio };
        }));
        setOverallStory(text.substring(0, 1000) + (text.length > 1000 ? "..." : ""));
        setShowSynopsisPopup(true);
      } else throw new Error("분석 실패");
    } catch (err) { 
      console.error(err); 
      showToast("텍스트 파일 분석 실패", "error", "파일 형식이 올바르지 않거나 너무 긴 텍스트입니다.");
    } finally { setIsParsingScenario(false); e.target.value = ''; }
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => resolve(event.target?.result as ArrayBuffer);
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
      });
      const workbook = XLSX.read(new Uint8Array(data), { type: 'array' });
      const worksheets = workbook.Sheets[workbook.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json(worksheets) as any[];
      if (json.length > 0) {
        setScenes(prev => prev.map((s, i) => {
          const row = json[i];
          if (!row) return s;
          return { ...s, topic: row.topic || row['주제'] || row['장면 주제'] || s.topic, direction: row.direction || row['지문'] || row['연출 지문'] || s.topic, dialogue: row.dialogue || row['대사'] || row['대본'] || s.dialogue, aspectRatio: globalAspectRatio };
        }));
      }
    } catch (err) { 
      console.error(err); 
      showToast("엑셀 가져오기 실패", "error", "지원하지 않는 엑셀 형식이거나 시트 이름이 다릅니다.");
    } finally { e.target.value = ''; }
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.scenes) setScenes(data.scenes);
        if (data.characters) setCharacters(data.characters);
        if (data.duration) setDuration(data.duration);
        if (data.shortcuts) setShortcuts(data.shortcuts);
        if (data.appZoom) setAppZoom(data.appZoom);
        if (data.overallStory) setOverallStory(data.overallStory);
        if (data.youtubeUrl) setYoutubeUrl(data.youtubeUrl);
        if (data.globalAspectRatio) setGlobalAspectRatio(data.globalAspectRatio);
      } catch (err) { 
        console.error(err); 
        showToast("프로젝트 복원 실패", "error", "파일이 손상되었거나 유효하지 않은 JSON 데이터입니다.");
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const exportAsJson = () => {
    const projectData = {
      scenes,
      characters,
      duration,
      shortcuts,
      appZoom,
      overallStory,
      youtubeUrl,
      globalAspectRatio,
      exportedAt: new Date().toISOString()
    };
    const json = JSON.stringify(projectData, null, 2);
    downloadFile(json, `프로젝트_데이터_${getNowString()}.json`, 'application/json');
  };

  const exportAsScriptOnlyTxt = () => {
    const text = scenes.map((s, i) => 
      `컷 #${i + 1} (${formatTime(s.timeIndex)})\n` +
      `[연출 지문]\n${s.direction || '-'}\n\n` +
      `[등장인물 대사]\n${s.dialogue || '-'}\n\n` +
      `[AI 영상 프롬프트]\n한글: ${s.videoPrompt?.kr || '-'}\n영문: ${s.videoPrompt?.en || '-'}\n` +
      `----------------------------------------`
    ).join('\n\n');
    downloadFile(text, `지문_대사_프롬프트_${getNowString()}.txt`, 'text/plain');
  };

  const downloadAllImages = async () => {
    const imagesToDownload = scenes.filter(s => !!s.imageUrl);
    if (imagesToDownload.length === 0) return alert("저장할 이미지가 없습니다.");
    
    setIsDownloadingImages(true);
    setDownloadProgress(0);
    speakStatus("이미지 리소스 일괄 압축을 시작합니다.");
    
    const zip = new JSZip();
    const imgFolder = zip.folder("images");
    
    imagesToDownload.forEach((s, i) => {
      if (s.imageUrl) {
        const base64Data = s.imageUrl.split(',')[1];
        const extension = s.imageUrl.split(';')[0].split('/')[1] || 'png';
        imgFolder?.file(`scene_${i + 1}_${formatTime(s.timeIndex).replace(':', '-')}.${extension}`, base64Data, { base64: true });
      }
    });

    try {
      const content = await zip.generateAsync({ type: "blob" }, (metadata) => {
        setDownloadProgress(metadata.percent);
      });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(content);
      a.download = `프로젝트_이미지팩_${getNowString()}.zip`;
      a.click();
      speakStatus("이미지 압축 및 다운로드가 완료되었습니다.");
    } catch (err) {
      console.error(err);
      alert("이미지 압축 중 오류가 발생했습니다.");
    } finally {
      setIsDownloadingImages(false);
      setDownloadProgress(0);
    }
  };

  const removeCharacter = (id: string) => {
    setCharacters(prev => prev.filter(c => c.id !== id));
    setScenes(prev => prev.map(s => ({ ...s, characterIds: s.characterIds?.filter(cid => cid !== id) })));
  };
  const handleRemoveImage = (id: string) => {
    handleUpdateScene(id, { imageUrl: null, videoUrl: null });
  };

  const exportAsTxt = () => {
    const text = `[AI 자동스토리 내용]\n${overallStory || 'N/A'}\n\n` + scenes.map((s, i) => `컷 #${i + 1} (${formatTime(s.timeIndex)})\n장면 주제: ${s.topic || '-'}\n연출 지문: ${s.direction || '-'}\n대사: ${s.dialogue || '-'}\n프롬프트 (한글): ${s.videoPrompt?.kr || '-'}\n프롬프트 (영문): ${s.videoPrompt?.en || '-'}\n----------------------------------------`).join('\n\n');
    downloadFile(text, `프로젝트_시나리오_${getNowString()}.txt`, 'text/plain');
  };

  const exportAsExcel = () => {
    const data = scenes.map((s, i) => ({ "번호": i + 1, "시간": formatTime(s.timeIndex), "장면 주제": s.topic, "연출 지문": s.direction, "대사": s.dialogue, "프롬프트(한글)": s.videoPrompt?.kr || "", "프롬프트(영문)": s.videoPrompt?.en || "" }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Storyboard");
    const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `프로젝트_스토리보드_${getNowString()}.xlsx`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleSystemFullBackup = async () => {
    setIsZipping(true);
    setZipProgress(0);
    speakStatus("프로젝트 데이터 통합 백업을 시작합니다.");
    const zip = new JSZip();
    const ts = getNowString();
    try {
      const projectData = { scenes, characters, duration, shortcuts, appZoom, overallStory, youtubeUrl, globalAspectRatio, exportedAt: new Date().toISOString() };
      zip.file("project.json", JSON.stringify(projectData, null, 2));
      const text = `[AI 자동스토리 내용]\n${overallStory || 'N/A'}\n\n` + scenes.map((s, i) => `컷 #${i + 1} (${formatTime(s.timeIndex)})\n장면 주제: ${s.topic || '-'}\n연출 지문: ${s.direction || '-'}\n대사: ${s.dialogue || '-'}\n프롬프트 (한글): ${s.videoPrompt?.kr || '-'}\n프롬프트 (영문): ${s.videoPrompt?.en || '-'}\n----------------------------------------`).join('\n\n');
      zip.file("scenario.txt", text);
      const dataForExcel = scenes.map((s, i) => ({ 
        "번호": i + 1, "시간": formatTime(s.timeIndex), "장면 주제": s.topic, "연출 지문": s.direction, "대사": s.dialogue, "프롬프트(한글)": s.videoPrompt?.kr || "", "프롬프트(영문)": s.videoPrompt?.en || "" 
      }));
      const worksheet = XLSX.utils.json_to_sheet(dataForExcel);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Storyboard");
      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      zip.file("storyboard.xlsx", excelBuffer);
      const imgFolder = zip.folder("images");
      scenes.forEach((s, i) => { if (s.imageUrl) { const base64Data = s.imageUrl.split(',')[1]; imgFolder?.file(`scene_${i + 1}_${formatTime(s.timeIndex).replace(':', '-')}.png`, base64Data, { base64: true }); } });
      const content = await zip.generateAsync({ type: "blob" }, (metadata) => setZipProgress(metadata.percent));
      const a = document.createElement("a"); a.href = URL.createObjectURL(content); a.download = `프로젝트_통합백업_${ts}.zip`; a.click();
      speakStatus("파일 압축 및 다운로드가 완료되었습니다.");
    } catch (err) { console.error(err); alert("압축 파일 생성 중 오류가 발생했습니다."); } finally { setIsZipping(false); setZipProgress(0); }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        alert(`Error: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
    }
  };

  const handleOpenTranslate = () => {
    const width = 1000;
    const height = 800;
    const left = (window.screen.width / 2) - (width / 2);
    const top = (window.screen.height / 2) - (height / 2);
    window.open('https://translate.google.com/', 'translatePopup', `width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`);
  };

  const goToPrevScene = (e?: React.MouseEvent) => { if (e) e.stopPropagation(); if (!zoomedScene || !scenes) return; const idx = scenes.findIndex(s => s.id === zoomedScene.id); if (idx > 0) setZoomedScene(scenes[idx - 1]); };
  const goToNextScene = (e?: React.MouseEvent) => { if (e) e.stopPropagation(); if (!zoomedScene || !scenes) return; const idx = scenes.findIndex(s => s.id === zoomedScene.id); if (idx < scenes.length - 1) setZoomedScene(scenes[idx + 1]); };
  const toggleSidebar = () => setIsSidebarOpen(prev => !prev);
  const handleLaunchShortcut = (url: string) => { let finalUrl = url; if (!url.startsWith('http://') && !url.startsWith('https://')) finalUrl = 'https://' + url; window.open(finalUrl, '_blank'); };
  const handleZoomIn = () => setAppZoom(prev => Math.min(prev + 0.1, 1.3));
  const handleZoomOut = () => setAppZoom(prev => Math.max(prev - 0.1, 0.7));
  const formatElapsedTime = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleShortcutDragStart = (e: React.DragEvent, index: number) => {
    setDraggedShortcutIdx(index);
    e.dataTransfer.effectAllowed = "move";
  };
  const handleShortcutDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };
  const handleShortcutDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedShortcutIdx === null || draggedShortcutIdx === targetIndex) return;
    const nextShortcuts = [...shortcuts];
    const [draggedItem] = nextShortcuts.splice(draggedShortcutIdx, 1);
    nextShortcuts.splice(targetIndex, 0, draggedItem);
    setShortcuts(nextShortcuts);
    setDraggedShortcutIdx(null);
    setTimeout(() => syncToDB(), 100);
  };

  const getZoomedAspectRatioClass = (scene: Scene) => {
    switch (scene.aspectRatio) {
      case '9:16': return 'aspect-[9/16] h-[85vh]';
      case '3:4': return 'aspect-[3/4] h-[85vh]';
      case '4:3': return 'aspect-[4/3] w-[85%]';
      case '1:1': return 'aspect-square h-[75vh]';
      default: return 'aspect-video w-full';
    }
  };

  const activeCompression = isZipping || isDownloadingImages;
  const compressionProgress = isZipping ? zipProgress : downloadProgress;
  const compressionMsg = isZipping ? "프로젝트 데이터 통합 백업 중..." : "이미지 리소스 일괄 압축 중...";
  
  const batchProgress = isBatchRunning ? Math.round((batchStatus.current / batchStatus.total) * 100) : 0;
  const getBatchTypeName = (type: typeof batchStatus.type) => {
    switch (type) {
      case 'image': return '이미지 일괄 렌더링';
      case 'synthesize': return '배경 합성 작업';
      case 'prompt': return '프롬프트 분석 중';
      default: return '일괄 작업 수행 중';
    }
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-stone-950 text-white relative">
      {isBatchRunning && (
        <div className="fixed inset-0 z-[1100] bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-6 animate-in fade-in duration-300">
           <div className="w-full max-w-xl bg-stone-900 border border-stone-800 rounded-[48px] p-12 shadow-[0_0_100px_rgba(0,0,0,1)] flex flex-col items-center space-y-10 animate-in zoom-in duration-300">
              <div className="relative">
                <div className="w-48 h-48 rounded-full border-8 border-emerald-500/10 flex items-center justify-center relative">
                  <div className="absolute inset-0 border-t-8 border-emerald-500 rounded-full animate-spin shadow-[0_0_20px_rgba(16,185,129,0.4)]" />
                  <span className="text-5xl font-black text-white italic tabular-nums">{batchProgress}%</span>
                </div>
                <div className="absolute -top-2 -right-2">
                   <div className="p-3 bg-emerald-600 rounded-2xl shadow-xl animate-bounce">
                     <Zap size={24} className="text-white fill-white" />
                   </div>
                </div>
              </div>
              <div className="text-center space-y-4 w-full">
                <h3 className="text-2xl font-black text-white uppercase tracking-tighter italic">{getBatchTypeName(batchStatus.type)}</h3>
                <p className="text-emerald-400 font-bold text-lg">{batchStatus.current} / {batchStatus.total} 컷 완료</p>
                <div className="w-full h-3 bg-stone-950 rounded-full mt-6 overflow-hidden border border-white/5 p-0.5 shadow-inner">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-emerald-600 transition-all duration-500 shadow-[0_0_15px_rgba(16,185,129,0.6)]" 
                    style={{ width: `${batchProgress}%` }} 
                  />
                </div>
              </div>
              <button 
                onClick={handleStopBatchAction}
                className="group w-full py-5 bg-stone-800 hover:bg-red-600 text-white rounded-[24px] text-[15px] font-black uppercase tracking-widest transition-all active:scale-95 border border-stone-700 hover:border-red-500/50 shadow-xl flex items-center justify-center space-x-3"
              >
                <X size={20} className="group-hover:rotate-90 transition-transform" />
                <span>전체 작업 중단 (STOP)</span>
              </button>
           </div>
        </div>
      )}

      {isGeneratingStory && (
        <div className="fixed inset-0 z-[1000] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 animate-in fade-in duration-500">
          <div className="w-full max-w-2xl flex flex-col items-center space-y-12">
            <div className="relative">
              <div className="w-64 h-64 rounded-full border-8 border-emerald-500/10 flex items-center justify-center relative">
                <div className="absolute inset-0 border-t-8 border-emerald-500 rounded-full animate-spin shadow-[0_0_40px_rgba(16,185,129,0.4)]" />
                <span className="text-7xl font-black text-white italic tabular-nums">{Math.round(storyProgress)}%</span>
              </div>
              <div className="absolute -top-4 -right-4">
                <div className="p-4 bg-emerald-600 rounded-2xl shadow-2xl animate-bounce">
                  <BrainCircuit size={32} className="text-white" />
                </div>
              </div>
            </div>
            <div className="text-center space-y-6 w-full">
              <h2 className="text-4xl font-black text-white uppercase tracking-tighter italic">AI 스토리보드 창작 엔진 가동 중</h2>
              <div className="flex flex-col items-center space-y-3">
                <p className="text-emerald-400 text-xl font-bold animate-pulse">{renderMessages[renderMsgIdx]}</p>
                <div className="w-full max-w-md h-2.5 bg-stone-900 rounded-full mt-4 overflow-hidden border border-white/5 p-0.5">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-emerald-600 transition-all duration-500 shadow-[0_0_20px_rgba(16,185,129,0.8)]" 
                    style={{ width: `${storyProgress}%` }} 
                  />
                </div>
              </div>
            </div>
            <button 
              onClick={handleStopStoryGen}
              className="group px-12 py-5 bg-stone-900 hover:bg-red-600 text-white rounded-[24px] text-[15px] font-black uppercase tracking-widest transition-all active:scale-95 border border-stone-800 hover:border-red-500/50 shadow-2xl flex items-center space-x-4"
            >
              <X size={24} className="group-hover:rotate-90 transition-transform" />
              <span>생성 중단 (ABORT)</span>
            </button>
          </div>
          <div className="absolute bottom-12 flex flex-col items-center space-y-2 opacity-30">
             <p className="text-[10px] font-black text-white uppercase tracking-[0.5em]">Gemini 3 Pro Multi-Stage Narrative Engine</p>
             <div className="flex items-center space-x-4">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping delay-75" />
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping delay-150" />
             </div>
          </div>
        </div>
      )}

      {showQuickImageModal && (
        <QuickImageGenModal onClose={() => setShowQuickImageModal(false)} />
      )}
      
      {showQuickVideoModal && (
        <QuickVideoGenModal onClose={() => setShowQuickVideoModal(false)} />
      )}

      {showUserGuide && (
        <UserGuideModal onClose={() => setShowUserGuide(false)} />
      )}

      {showNotepad && (
        <SimpleNotepadModal 
          text={notepadText} 
          onTextChange={setNotepadText} 
          onClose={() => {
            setShowNotepad(false);
            setNotepadText(''); 
            localStorage.removeItem('independent_notepad_temp_v5.5');
          }} 
        />
      )}

      {showBuildChatbot && (
        <BuildChatbotModal onClose={() => setShowBuildChatbot(false)} />
      )}

      {showSynopsisPopup && (
        <div className="fixed inset-0 z-[600] bg-black/90 backdrop-blur-2xl flex items-center justify-center p-4 animate-in fade-in duration-300" onClick={() => setShowSynopsisPopup(false)}>
          <div className="w-full max-w-4xl bg-stone-900 border border-stone-800 rounded-[48px] shadow-[0_0_150px_rgba(16,185,129,0.25)] overflow-hidden flex flex-col animate-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
            <div className="p-10 border-b border-stone-800 flex items-center justify-between bg-stone-900/50">
              <div className="flex items-center space-x-5">
                <div className="p-3.5 bg-emerald-600/20 rounded-2xl text-emerald-400 border border-emerald-500/30">
                  <BookOpen size={32} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-white uppercase tracking-tighter italic">AI 서사 렌더링 결과</h3>
                  <p className="text-[12px] text-emerald-500 font-bold uppercase tracking-widest mt-1">AI Generated Storyboard Synopsis</p>
                </div>
              </div>
              <button onClick={() => setShowSynopsisPopup(false)} className="p-4 hover:bg-stone-800 rounded-full text-stone-500 transition-all active:scale-90"><X size={28} /></button>
            </div>
            <div className="p-12 overflow-y-auto max-h-[60vh] custom-scrollbar space-y-8">
               <div className="space-y-4">
                  <div className="flex items-center space-x-2 text-[11px] font-black text-emerald-500 uppercase tracking-[0.3em] mb-2 border-l-2 border-emerald-500 pl-3">
                    Synopsis Content
                  </div>
                  <div className="p-8 bg-black/40 border border-stone-800 rounded-[32px] shadow-inner">
                    <p className="text-xl font-bold text-stone-100 leading-relaxed whitespace-pre-wrap italic">
                      {overallStory || "생성된 내용이 없습니다. 먼저 주제를 입력하고 스토리를 생성하세요."}
                    </p>
                  </div>
               </div>
               <div className="grid grid-cols-2 gap-6">
                  <div className="p-6 bg-stone-950/60 rounded-[28px] border border-stone-800/50">
                     <p className="text-[10px] font-black text-stone-500 uppercase tracking-widest mb-2">총 구성 컷 수</p>
                     <p className="text-2xl font-black text-white italic">{scenes.length} <span className="text-sm font-bold text-stone-500 not-italic uppercase ml-1">Scenes</span></p>
                  </div>
                  <div className="p-6 bg-stone-950/60 rounded-[28px] border border-stone-800/50">
                     <p className="text-[10px] font-black text-stone-500 uppercase tracking-widest mb-2">프로젝트 분량</p>
                     <p className="text-2xl font-black text-white italic">{formatTime(duration)} <span className="text-sm font-bold text-stone-500 not-italic uppercase ml-1">Min</span></p>
                  </div>
               </div>
            </div>
            <div className="p-12 bg-stone-950/50 border-t border-stone-800 flex items-center justify-center space-x-4">
              <button 
                onClick={handleCopySynopsis}
                className={`flex-1 py-5 rounded-[24px] font-black text-lg uppercase flex items-center justify-center space-x-3 transition-all active:scale-95 shadow-xl ${isSynopsisCopied ? 'bg-emerald-600/20 text-white border-emerald-500/30' : 'bg-stone-800 hover:bg-stone-700 text-white border border-stone-700'}`}
              >
                {isSynopsisCopied ? <Check size={24} className="text-emerald-400" /> : <Copy size={24} />}
                <span>{isSynopsisCopied ? '텍스트 복사 완료' : '전체 요약 복사'}</span>
              </button>
              <button 
                onClick={() => setShowSynopsisPopup(false)}
                className="flex-1 py-5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-[24px] font-black text-lg uppercase flex items-center justify-center space-x-3 transition-all shadow-xl shadow-emerald-600/20 active:scale-95"
              >
                <CheckCircle size={24} />
                <span>확인 및 닫기</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden" style={{ zoom: appZoom } as any}>
        <aside className={`bg-stone-900 border-r border-stone-800 flex flex-col shadow-2xl transition-all duration-300 ${isSidebarOpen ? 'w-[350px]' : 'w-0 overflow-hidden border-none'}`}>
          <div className="p-6 border-b border-stone-800 flex items-center space-x-3 whitespace-nowrap relative flex-shrink-0">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white flex-shrink-0 shadow-lg shadow-emerald-600/20"><Clapperboard size={24} /></div>
            <div className="flex-1">
              <div className="flex items-center space-x-2"><h1 className="text-xl font-black text-white leading-tight tracking-tighter uppercase">올인원 스튜디오 1.0</h1></div>
              <p className="text-[11px] text-emerald-500 font-black uppercase tracking-[0.2em] italic">K-스토리보드 엔진</p>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-8 space-y-8 custom-scrollbar scroll-smooth">
            <div className="space-y-3">
              <button onClick={() => setShowUserGuide(true)} className="w-full bg-stone-950 border-2 border-orange-500/40 rounded-2xl p-4 flex items-center justify-between group hover:border-orange-500 transition-all shadow-[0_0_15px_rgba(249,115,22,0.1)] active:scale-[0.98]">
                <div className="flex items-center space-x-4"><div className="w-10 h-10 bg-orange-500 rounded-2xl flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform"><BookOpen size={20} /></div><span className="text-[15px] font-black text-white uppercase tracking-tight">사용자 가이드</span></div>
                <ChevronRightIcon size={20} className="text-orange-500 group-hover:translate-x-1 transition-transform" />
              </button>
              <button onClick={() => setShowBuildChatbot(true)} className="w-full bg-stone-950 border-2 border-emerald-500/30 rounded-2xl p-4 flex items-center justify-between group hover:border-emerald-500 transition-all shadow-[0_5px_15px_rgba(16,185,129,0.05)] active:scale-[0.98]">
                <div className="flex items-center space-x-4"><div className="w-10 h-10 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] group-hover:scale-110 transition-transform"><BrainCircuit size={20} /></div><span className="text-[15px] font-black text-white uppercase tracking-tight">AI채팅 Q/A</span></div>
                <div className="w-6 h-6 rounded-full bg-emerald-500/10 flex items-center justify-center group-hover:bg-emerald-500/20 transition-colors"><div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" /></div>
              </button>
            </div>
            <section className="bg-stone-950/50 border border-emerald-500/20 rounded-2xl p-4 shadow-inner space-y-3">
              <div className="flex items-center justify-between"><div className="flex items-center space-x-2 text-white"><Calendar size={14} className="text-emerald-500/70" /><span className="text-[11px] font-black uppercase tracking-widest text-stone-300">오늘 날짜</span></div><div className="text-[13px] font-black text-white">{currentTime.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' })}</div></div>
              <div className="flex items-center justify-between"><div className="flex items-center space-x-2 text-white"><Clock size={16} className="text-emerald-400" /><span className="text-[11px] font-black uppercase tracking-widest text-stone-300">실시간 시계</span></div><div className="text-xl font-black text-emerald-400 tabular-nums tracking-tighter flex items-center space-x-2"><span className="text-[11px] font-black bg-emerald-600/10 px-1.5 py-0.5 rounded-md text-emerald-500 border border-emerald-500/20">{currentTime.getHours() < 12 ? '오전' : '오후'}</span><span className="text-white">{currentTime.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }).split(' ').pop()}</span></div></div>
              <div className="h-[1px] bg-stone-800 w-full" /><div className="flex items-center justify-between"><div className="flex items-center space-x-2 text-white"><Timer size={16} className="text-white" /><span className="text-[11px] font-black uppercase tracking-widest text-stone-300">세션 작업시간</span></div><div className="text-[15px] font-black text-white tabular-nums">{formatElapsedTime(elapsedTime)}</div></div>
            </section>
            <section className="space-y-4 pt-2">
              <div className={!showMusicPlayer ? "block" : "hidden"}><div className="bg-stone-900/60 p-5 rounded-3xl border border-stone-800 flex items-center justify-between shadow-lg"><div className="flex items-center space-x-3"><div className="p-2.5 bg-emerald-500/10 rounded-xl"><Music size={18} className="text-emerald-400" /></div><span className="text-[15px] font-black text-white">뮤직 플레이어</span></div><button onClick={() => setShowMusicPlayer(true)} className="px-8 py-2.5 bg-emerald-600/20 text-emerald-400 rounded-xl text-[12px] font-black transition-all hover:bg-emerald-600 hover:text-white border border-emerald-500/20">열기</button></div></div>
              <div className={showMusicPlayer ? "block" : "hidden"}><SidebarMusicPlayer onClose={() => setShowMusicPlayer(false)} /></div>
              {!showYoutubePlayer ? (<div className="bg-stone-900/60 p-5 rounded-3xl border border-stone-800 flex items-center justify-between shadow-lg"><div className="flex items-center space-x-3"><div className="p-2.5 bg-amber-500/10 rounded-xl"><Youtube size={18} className="text-amber-400" /></div><span className="text-[15px] font-black text-white">유투브 보기</span></div><button onClick={() => setShowYoutubePlayer(true)} className="px-8 py-2.5 bg-amber-600/20 text-amber-400 rounded-xl text-[12px] font-black transition-all hover:bg-amber-600 hover:text-white border border-amber-500/20">열기</button></div>) : <SidebarVideoPlayer url={youtubeUrl} onUrlChange={setYoutubeUrl} onClose={() => setShowYoutubePlayer(false)} />}
              <div className="grid grid-cols-2 gap-3 mt-4">
                <button onClick={() => setShowQuickImageModal(true)} className="bg-emerald-600/20 border border-emerald-500/40 rounded-xl p-4 flex flex-col items-center justify-center space-y-2 hover:bg-emerald-600 hover:text-white transition-all group shadow-lg shadow-emerald-900/20"><ImageLucide size={22} className="text-emerald-400 group-hover:text-white transition-colors" /><span className="text-[13px] font-black uppercase tracking-tight">심플 이미지생성</span></button>
                <button onClick={() => setShowQuickVideoModal(true)} className="bg-orange-600/20 border border-orange-500/40 rounded-xl p-4 flex flex-col items-center justify-center space-y-2 hover:bg-orange-600 hover:text-white transition-all group shadow-lg shadow-orange-900/20"><Video size={22} className="text-orange-400 group-hover:text-white transition-colors" /><span className="text-[13px] font-black uppercase tracking-tight">심플 영상생성</span></button>
              </div>
            </section>
            <section className="space-y-6 pt-4 border-t border-stone-800/50">
              <div className="flex items-center justify-between"><div className="flex items-center space-x-2 text-white"><Settings size={20} className="text-emerald-500" /><h2 className="text-[15px] font-black text-white">유료 API 선택</h2></div><button onClick={handleOpenKey} className={`p-2 rounded-xl transition-all shadow-lg ${hasApiKey ? 'bg-emerald-500 text-white' : 'bg-orange-500 text-white'}`}><Key size={20} /></button></div>
              <div className="space-y-3"><p className="text-[15px] font-black text-white uppercase tracking-widest px-1">화면비율</p><div className="grid grid-cols-2 gap-2"><button onClick={() => { setGlobalAspectRatio('16:9'); setScenes(prev => prev.map(s => ({ ...s, aspectRatio: '16:9' }))); }} className={`py-3 rounded-2xl flex items-center justify-center space-x-2 transition-all border-2 ${globalAspectRatio === '16:9' ? 'bg-emerald-600/20 border-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.2)]' : 'bg-stone-800/40 border-stone-700/50 text-white hover:text-white'}`}><Monitor size={16} /><span className="text-sm font-black">16:9 가로</span></button><button onClick={() => { setGlobalAspectRatio('9:16'); setScenes(prev => prev.map(s => ({ ...s, aspectRatio: '9:16' }))); }} className={`py-3 rounded-2xl flex items-center justify-center space-x-2 transition-all border-2 ${globalAspectRatio === '9:16' ? 'bg-emerald-600/20 border-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.2)]' : 'bg-stone-800/40 border-stone-700/50 text-white hover:text-white'}`}><Smartphone size={16} /><span className="text-sm font-black">9:16 세로</span></button></div></div>
              <div className="grid grid-cols-3 gap-2">{DURATION_OPTIONS.map((opt) => (<button key={opt.value} onClick={() => handleDurationRevert(opt.value)} className={`py-3 text-[13px] font-black rounded-xl transition-all active:scale-95 border-2 ${duration === opt.value ? 'bg-emerald-600 text-white border-emerald-600 shadow-[0_5px_15px_rgba(16,185,129,0.3)]' : 'bg-stone-800/60 text-white border-stone-700/50 hover:bg-stone-700 hover:text-white hover:border-stone-600'}`}>{opt.label}</button>))}</div>
            </section>
            
            <section className="space-y-5">
              <div className="flex items-center justify-between border-b border-stone-800 pb-3"><div className="flex items-center space-x-2.5 text-white"><Users size={18} className="text-emerald-500" /><h2 className="text-[15px] font-black uppercase tracking-[0.15em] text-stone-200">출연진</h2></div></div>
              <div className="space-y-4">{characters.map(char => (<CharacterCard key={char.id} character={char} onRemove={removeCharacter} onEditImage={handleEditCharacterImage} onUpdateCharacter={handleUpdateCharacter} />))}<label className="flex flex-col items-center justify-center py-10 border-2 border-dashed border-stone-800 rounded-[32px] bg-stone-900/40 hover:bg-stone-800/60 hover:border-emerald-500/50 transition-all cursor-pointer group shadow-inner"><div className="w-12 h-12 rounded-full bg-stone-800 flex items-center justify-center text-emerald-500 group-hover:bg-emerald-600 group-hover:text-white transition-all shadow-xl"><Plus size={24} /></div><div className="mt-4 text-center"><p className="text-[13px] font-black text-white uppercase tracking-widest">배우 프로필 추가</p><p className="text-[11px] text-stone-600 font-bold mt-1">다중 선택 지원</p></div><input type="file" multiple accept="image/*" className="hidden" onChange={handleAddCharacter} /></label></div>
            </section>
          </div>
        </aside>

        <main className="flex-1 flex flex-col min-w-0 bg-stone-950">
          <header className="min-h-[220px] bg-stone-900/50 border-b border-stone-800/50 px-8 flex flex-col justify-center sticky top-0 z-20 backdrop-blur-xl space-y-4 flex-shrink-0 py-6">
            {activeCompression && (
              <div className="absolute top-0 left-0 right-0 z-[100] animate-in slide-in-from-top duration-300">
                <div className="bg-emerald-600/95 backdrop-blur-md h-12 flex items-center justify-between px-8 border-b border-emerald-500 shadow-xl">
                  <div className="flex items-center space-x-4">
                    <Loader2 size={16} className="animate-spin text-white" />
                    <span className="text-[11px] font-black uppercase tracking-widest text-white">{compressionMsg}</span>
                  </div>
                  <div className="flex items-center space-x-6">
                    <span className="text-[14px] font-black text-white tabular-nums">{Math.round(compressionProgress)}%</span>
                    <div className="w-64 h-2 bg-black/30 rounded-full overflow-hidden p-0.5 border border-white/10 shadow-inner">
                      <div className="h-full bg-white rounded-full transition-all duration-300" style={{ width: `${compressionProgress}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6">
                <div className="flex items-center space-x-2 bg-stone-950 border border-stone-800 p-1 rounded-xl shadow-inner overflow-hidden">
                  <button onClick={toggleSidebar} className="px-4 py-1.5 rounded-lg transition-all flex items-center space-x-2 text-white hover:bg-emerald-600/20 hover:text-emerald-400">{isSidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}<span className="text-[12px] font-black uppercase tracking-tight">사이드바</span></button>
                  <div className="w-[1px] h-4 bg-stone-800 mx-1" /><button onClick={() => setShowNotepad(true)} className="px-4 py-1.5 rounded-lg transition-all flex items-center space-x-2 text-white hover:bg-emerald-600/20 hover:text-emerald-400"><StickyNote size={16} /><span className="text-[12px] font-black uppercase tracking-tight">메모장</span></button>
                  <div className="w-[1px] h-4 bg-stone-800 mx-1" /><button onClick={handleOpenTranslate} className="px-4 py-1.5 rounded-lg transition-all flex items-center space-x-2 text-white hover:bg-emerald-600/20 hover:text-emerald-400"><Languages size={16} /><span className="text-[12px] font-black uppercase tracking-tight">번역기</span></button>
                  <div className="w-[1px] h-4 bg-stone-800 mx-1" /><button onClick={toggleFullscreen} className="px-4 py-1.5 rounded-lg transition-all flex items-center space-x-2 text-white hover:bg-emerald-600/20 hover:text-emerald-400">{isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}<span className="text-[12px] font-black uppercase tracking-tight">전체화면</span></button>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2 px-3 py-1.5 bg-emerald-500/5 border border-emerald-500/20 rounded-full"><CloudCheck size={12} className="text-emerald-500" /><span className="text-[11px] font-black text-emerald-500 uppercase tracking-tighter">세션 모드 활성 (Session Active)</span></div>
                  <button onClick={syncToDB} disabled={isSyncing} className="flex items-center space-x-1.5 px-6 py-2 bg-stone-800 border border-stone-800 rounded-xl text-white hover:bg-white/10 transition-all">{isSyncing ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}<span className="text-[12px] font-black uppercase tracking-tight">저장</span></button>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="flex bg-stone-950 border border-stone-800 p-1.5 rounded-2xl shadow-inner mr-4">
                  <button onClick={() => setActiveView('editor')} className={`px-8 py-2.5 rounded-xl transition-all flex items-center justify-center space-x-3 ${activeView === 'editor' ? 'bg-emerald-600 text-white shadow-lg' : 'text-stone-500 hover:text-emerald-400'}`}><LayoutGrid size={18} /><span className="text-[15px] font-black uppercase tracking-tight">에디터</span></button>
                  <button onClick={() => setActiveView('gallery')} className={`px-8 py-2.5 rounded-xl transition-all flex items-center justify-center space-x-3 ${activeView === 'gallery' ? 'bg-orange-600 text-white shadow-lg' : 'text-stone-500 hover:text-orange-400'}`}><Share2 size={18} /><span className="text-[15px] font-black uppercase tracking-tight">갤러리</span></button>
                </div>
                <div className="flex items-center space-x-3 border-l border-stone-800 pl-4">
                  {overallStory && (
                    <button onClick={() => setShowSynopsisPopup(true)} className="flex items-center space-x-2 px-6 py-2.5 bg-stone-900 border border-emerald-500/30 rounded-2xl text-white hover:bg-emerald-600/20 transition-all group">
                      <BookOpen size={16} className="text-emerald-500" />
                      <span className="text-[13px] font-black">줄거리 보기</span>
                    </button>
                  )}
                  <div className="relative"><button onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === 'data' ? null : 'data'); }} className={`flex items-center space-x-3 px-8 py-2.5 rounded-2xl transition-all border ${activeDropdown === 'data' ? 'bg-emerald-600 text-white shadow-lg' : 'bg-stone-900 text-white border-emerald-500/30'}`}><Database size={16} /><span className="text-[13px] font-black">데이터 관리</span><ChevronDown size={14} /></button>{activeDropdown === 'data' && (
                    <div className="absolute right-0 top-full mt-3 w-64 bg-stone-900 border border-stone-800 rounded-2xl shadow-2xl z-50 overflow-hidden divide-y divide-stone-800">
                      <div className="py-2">
                        <button onClick={() => { txtInputRef.current?.click(); setActiveDropdown(null); }} className="w-full px-5 py-3 text-left text-[13px] font-bold hover:bg-stone-800 text-stone-200 flex items-center space-x-3 transition-colors"><ArrowDownToLine size={16} className="text-emerald-500" /><span>TXT 시나리오 연동</span></button>
                        <button onClick={() => { excelInputRef.current?.click(); setActiveDropdown(null); }} className="w-full px-5 py-3 text-left text-[13px] font-bold hover:bg-stone-800 text-stone-200 flex items-center space-x-3 transition-colors"><FileSpreadsheet size={16} className="text-emerald-500" /><span>Excel 가져오기</span></button>
                        <button onClick={() => { jsonInputRef.current?.click(); setActiveDropdown(null); }} className="w-full px-5 py-3 text-left text-[13px] font-bold hover:bg-stone-800 text-stone-200 flex items-center space-x-3 transition-colors"><RotateCcw size={16} className="text-emerald-500" /><span>프로젝트 복원 (JSON)</span></button>
                      </div>
                    </div>
                  )}</div>
                  <div className="relative"><button onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === 'export' ? null : 'export'); }} className={`flex items-center space-x-3 px-8 py-2.5 rounded-2xl transition-all border ${activeDropdown === 'export' ? 'bg-emerald-700 text-white shadow-lg' : 'bg-stone-900 text-white border-emerald-500/30'}`}><Download size={16} /><span className="text-[13px] font-black">내보내기</span><ChevronDown size={14} /></button>{activeDropdown === 'export' && (<div className="absolute right-0 top-full mt-3 w-64 bg-stone-900 border border-stone-800 rounded-2xl shadow-2xl z-50 overflow-hidden">
                    <button onClick={() => { exportAsTxt(); setActiveDropdown(null); }} className="w-full px-5 py-4 text-left text-[13px] font-bold hover:bg-stone-800 text-white flex items-center space-x-3 border-b border-stone-800/50"><FileText size={16} className="text-emerald-500" /><span>시나리오 TXT</span></button>
                    <button onClick={() => { exportAsScriptOnlyTxt(); setActiveDropdown(null); }} className="w-full px-5 py-4 text-left text-[13px] font-bold hover:bg-stone-800 text-white flex items-center space-x-3 border-b border-stone-800/50"><ScrollText size={16} className="text-emerald-400" /><span>지문,대사,프롬프트 TXT</span></button>
                    <button onClick={() => { exportAsExcel(); setActiveDropdown(null); }} className="w-full px-5 py-4 text-left text-[13px] font-bold hover:bg-stone-800 text-white flex items-center space-x-3 border-b border-stone-800/50"><FileSpreadsheet size={16} className="text-emerald-500" /><span>스토리보드 Excel</span></button>
                    <button onClick={() => { exportAsJson(); setActiveDropdown(null); }} className="w-full px-5 py-4 text-left text-[13px] font-bold hover:bg-stone-800 text-white flex items-center space-x-3 border-b border-stone-800/50"><FileJson size={16} className="text-emerald-500" /><span>프로젝트 JSON</span></button>
                    <button onClick={() => { downloadAllImages(); setActiveDropdown(null); }} className="w-full px-5 py-4 text-left text-[13px] font-bold hover:bg-stone-800 text-white flex items-center space-x-3 border-b border-stone-800/50"><Images size={16} className="text-emerald-500" /><span>이미지 일괄 저장</span></button>
                    <button onClick={() => { handleSystemFullBackup(); setActiveDropdown(null); }} className="w-full px-5 py-4 text-left text-[13px] font-bold text-white hover:bg-stone-800 flex items-center space-x-3"><FileArchive size={16} className="text-emerald-500" /><span>통합 백업 (.zip)</span></button>
                  </div>)}</div>
                </div>
              </div>
            </div>
            <div className="flex flex-col space-y-3">
              <div className="flex items-center space-x-6">
                <div className="flex items-center space-x-2 bg-stone-950 border border-stone-800 p-1 rounded-xl shadow-inner overflow-hidden">
                  <button onClick={() => setStoryMode('auto')} className={`px-4 py-2.5 rounded-xl flex items-center space-x-2 transition-all ${storyMode === 'auto' ? 'bg-emerald-600 text-white shadow-md' : 'text-stone-500 hover:text-white'}`}><Bot size={16} /><span className="text-[12px] font-black uppercase">자동 창작</span></button>
                  <button onClick={() => setStoryMode('manual')} className={`px-4 py-2.5 rounded-xl flex items-center space-x-2 transition-all ${storyMode === 'manual' ? 'bg-amber-600 text-white shadow-md' : 'text-stone-500 hover:text-white'}`}><Edit2 size={16} /><span className="text-[12px] font-black uppercase">수동 구성</span></button>
                </div>
                <div className="relative flex-1 group">
                  <input type="text" placeholder={storyMode === 'auto' ? "AI가 시나리오를 자동 작성할 주제를 입력하세요..." : "드라마의 기본 구조(주제)를 설정하세요..."} value={storyTopic} onChange={(e) => setStoryTopic(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !isGeneratingStory && handleGenerateFullStory()} className="w-full pl-6 pr-44 py-3.5 bg-stone-950 border-2 border-stone-800 rounded-xl text-[14px] outline-none font-bold focus:border-orange-500 transition-all text-white shadow-inner" />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center space-x-1">
                    {storyTopic && !isGeneratingStory && (
                      <>
                        <button onClick={handleRefineMainTopic} disabled={isRefiningMainTopic} className={`p-2 transition-all ${isRefiningMainTopic ? 'text-orange-400' : 'text-stone-500 hover:text-orange-400'}`} title="일반 맞춤법 교정">{isRefiningMainTopic ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}</button>
                        <button onClick={() => setStoryTopic('')} className="p-2 text-stone-500 hover:text-red-400 transition-all" title="주제 초기화"><Eraser size={18} /></button>
                      </>
                    )}
                    {isGeneratingStory ? (
                      <button onClick={handleStopStoryGen} className="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white text-[12px] font-black rounded-lg transition-all flex items-center justify-center space-x-2 shadow-lg shadow-red-900/20 active:scale-95"><X size={16} className="text-white" /><span className="text-white">생성 중지</span></button>
                    ) : (
                      <button onClick={handleGenerateFullStory} disabled={isContinuingStory || !storyTopic.trim()} className="px-6 py-2.5 bg-orange-600 hover:bg-orange-500 text-white border border-orange-500/30 text-[12px] font-black rounded-lg disabled:opacity-50 flex items-center space-x-2 transition-all shadow-md shadow-orange-900/10"><Sparkles size={16} className="text-white" /><span className="text-white">스토리 생성</span></button>
                    )}
                  </div>
                </div>
                <button onClick={() => handleBatchAction('image')} disabled={isBatchRunning} className="px-6 py-3 bg-emerald-600/10 text-white hover:bg-emerald-600 text-[12px] font-black rounded-xl transition-all border border-emerald-500/20 shadow-md">일괄 이미지 렌더링</button>
                <div className="flex items-center space-x-1 bg-stone-900 border border-stone-800 px-2 py-2 rounded-xl shadow-inner"><button onClick={handleZoomOut} className="p-1 text-white hover:text-emerald-400"><Minus size={16} /></button><span className="text-[12px] font-black text-white w-12 text-center">{Math.round(appZoom * 100)}%</span><button onClick={handleZoomIn} className="p-1 text-white hover:text-emerald-400"><Plus size={16} /></button></div>
              </div>
            </div>
            
            {/* 바로가기: 헤더 하단에 8단 그리드로 배치 */}
            <div className="border-t border-stone-800/30 pt-3 mt-1">
              <div className="flex items-center space-x-2 mb-3 px-1">
                <Link2 size={14} className="text-emerald-500" />
                <span className="text-[11px] font-black text-stone-400 uppercase tracking-widest">바로가기 (8단 그리드)</span>
              </div>
              <div className="grid grid-cols-8 gap-2 max-h-[160px] overflow-y-auto custom-scrollbar pr-2">
                {shortcuts.map((sc, idx) => (
                  <div 
                    key={sc.id} 
                    draggable 
                    onDragStart={(e) => handleShortcutDragStart(e, idx)} 
                    onDragOver={handleShortcutDragOver} 
                    onDrop={(e) => handleShortcutDrop(e, idx)} 
                    className={`group flex items-center justify-between px-3 py-2.5 bg-stone-900/40 border border-stone-800 rounded-xl hover:border-emerald-500/40 hover:bg-stone-800/60 transition-all cursor-grab active:cursor-grabbing ${draggedShortcutIdx === idx ? 'opacity-30 scale-95 border-emerald-500 bg-emerald-500/10' : ''}`} 
                    onClick={() => handleLaunchShortcut(sc.url)}
                  >
                    <div className="flex items-center space-x-2 truncate">
                      <GripHorizontal size={10} className="text-stone-700 group-hover:text-emerald-500 flex-shrink-0" />
                      <span className="text-[11px] font-bold text-stone-200 truncate group-hover:text-white">{sc.name}</span>
                    </div>
                    <ExternalLink size={10} className="text-stone-700 flex-shrink-0" />
                  </div>
                ))}
              </div>
            </div>

            <input type="file" accept=".txt" className="hidden" ref={txtInputRef} onChange={handleImportTxtScenario} /><input type="file" accept=".xlsx, .xls, .csv" className="hidden" ref={excelInputRef} onChange={handleImportExcel} /><input type="file" accept=".json" className="hidden" ref={jsonInputRef} onChange={handleImportJson} />
          </header>
          <div className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-stone-950 relative scroll-smooth">
            {studioScene && (
              <ProductionStudioModal 
                scene={studioScene} 
                characters={characters} 
                onClose={handleFinishStudioTask} 
                onUpdateScene={handleUpdateScene} 
                batchInfo={videoBatchIndex !== -1 ? { current: videoBatchIndex + 1, total: videoBatchQueue.length } : undefined}
                onApplySuccess={handleFinishStudioTask}
              />
            )}
            {isGeneratingNext && <div className="fixed bottom-10 right-10 z-[70] bg-emerald-600 text-white px-8 py-5 rounded-3xl border-2 border-emerald-400 shadow-2xl flex items-center space-x-4 animate-in slide-in-from-bottom-10"><Loader2 size={26} className="animate-spin text-white/60" /><div className="flex flex-col"><span className="text-[12px] font-black uppercase tracking-widest text-emerald-100">서사 분석 AI (Narrative AI)</span><span className="text-base font-black text-white">다음 장면을 창작 중...</span></div></div>}
            {!isInitialized && <div className="absolute inset-0 z-[60] flex items-center justify-center bg-stone-950/90 backdrop-blur-sm"><div className="flex flex-col items-center space-y-4"><Loader2 size={40} className="animate-spin text-emerald-500" /><p className="text-[14px] font-black text-white uppercase tracking-widest">프로젝트를 복원하는 중...</p></div></div>}
            {activeView === 'editor' ? (
              <div className={`grid grid-cols-1 md:grid-cols-2 ${isSidebarOpen ? 'xl:grid-cols-3' : 'xl:grid-cols-4'} gap-8 max-w-[1900px] mx-auto pb-20 animate-in fade-in`}>
                {scenes.map((scene, index) => (
                  <div key={scene.id} ref={el => { sceneRefs.current[scene.id] = el; }} className="scroll-mt-24">
                    <StoryboardCard index={index} scene={scene} characters={characters} isSelected={selectedSceneIds.has(scene.id)} onSelect={(e) => handleToggleSelect(scene.id, e)} onChange={handleUpdateScene} onUpdateCharacterGlobal={handleUpdateCharacter} onGenerate={handleGenerate} onCancelGenerate={handleCancelGenerate} onUploadBackground={handleUploadBackground} onAnalyzePrompt={handleAnalyzePrompt} onZoom={setZoomedScene} onOpenStudio={setStudioScene} onRemoveImage={handleRemoveImage} onRecommendNext={handleGenerateFollowingScene} isGeneratingNext={isGeneratingNext && lastSelectedId === scene.id} isTargetOfRecommendation={recommendingTargetId === scene.id} onRefineText={handleRefineSceneText} />
                  </div>
                ))}
                <button onClick={handleAddManualScene} className="flex flex-col items-center justify-center h-full min-h-[450px] border-4 border-dashed border-stone-800 rounded-2xl bg-stone-900/20 hover:bg-stone-800/40 hover:border-emerald-500/50 transition-all group shadow-inner"><div className="p-6 bg-stone-800 rounded-full text-stone-600 group-hover:text-emerald-400 transition-all mb-4"><Plus size={56} /></div><p className="text-xl font-black text-stone-500 group-hover:text-white uppercase tracking-widest text-center">새로운 장면 추가</p></button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-8 max-w-[1900px] mx-auto pb-20">{scenes.filter(s => s.imageUrl || s.videoUrl).map((scene) => (
                  <div key={scene.id} className="aspect-video bg-stone-900 rounded-2xl overflow-hidden cursor-pointer group relative border-2 border-stone-800 shadow-2xl transition-all hover:border-emerald-500/50" onClick={() => setZoomedScene(scene)}>
                      {scene.imageUrl && <img src={scene.imageUrl} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />}
                      {scene.videoUrl && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                              <MonitorPlay size={32} className="text-white opacity-80 group-hover:scale-125 transition-transform" />
                          </div>
                      )}
                  </div>
              ))}</div>
            )}
          </div>
        </main>
        <TimelineNavigator scenes={scenes} activeSceneId={lastSelectedId} onJumpToScene={scrollToScene} />
        {zoomedScene && (
          <div className="fixed inset-0 z-[120] bg-black/98 flex items-center justify-center p-4 backdrop-blur-3xl" onClick={() => setZoomedScene(null)}>
            <button onClick={() => setZoomedScene(null)} className="absolute top-6 right-6 text-white hover:text-white p-3 z-[130] transition-all bg-black/40 rounded-full hover:bg-stone-800"><X size={32} /></button>
            <div className="w-full max-w-[1600px] h-[92vh] bg-stone-900 border border-stone-800 rounded-[48px] shadow-[0_0_200px_rgba(0,0,0,1)] flex flex-col md:flex-row overflow-hidden animate-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
              <div className="flex-1 bg-black flex items-center justify-center relative border-r border-stone-800 overflow-hidden group">
                <button onClick={goToPrevScene} disabled={scenes.findIndex(s => s.id === zoomedScene.id) === 0} className="absolute left-6 top-1/2 -translate-y-1/2 z-20 p-6 bg-black/40 hover:bg-emerald-600 rounded-full border border-white/5 text-white disabled:opacity-0 transition-all active:scale-90"><ChevronLeft size={48} /></button>
                {zoomedScene.isGenerating ? (
                   <div className="flex flex-col items-center justify-center space-y-16 animate-in fade-in duration-500 w-full h-full"><div className="relative"><div className="w-96 h-96 border-[12px] border-emerald-500/5 rounded-full animate-pulse" /><div className="absolute inset-0 w-96 h-96 border-[12px] border-emerald-500 border-t-transparent rounded-full animate-[spin_1.2s_linear_infinite]" /><Zap className="absolute inset-0 m-auto text-emerald-400 animate-pulse drop-shadow-[0_0_50px_rgba(16,185,129,0.8)]" size={100} /></div><p className="text-5xl font-black text-white uppercase italic tracking-widest drop-shadow-lg leading-tight">렌더링 중 (Rendering...)</p><button onClick={() => handleCancelGenerate(zoomedScene.id)} className="mt-12 px-14 py-6 bg-stone-800 hover:bg-red-600/90 text-white rounded-2xl text-lg font-black transition-all flex items-center space-x-4"><X size={24} /><span>중단</span></button></div>
                ) : (
                   <div className={`w-full h-full p-4 flex items-center justify-center ${getZoomedAspectRatioClass(zoomedScene)}`}>
                       {zoomedScene.videoUrl ? (
                           <video src={zoomedScene.videoUrl} controls autoPlay loop className="max-w-full max-h-full rounded-2xl shadow-2xl" />
                       ) : (
                           <img src={zoomedScene.imageUrl || ''} alt="Scene" className="max-w-full max-h-full object-contain rounded-2xl transition-all duration-700 shadow-2xl" />
                       )}
                   </div>
                )}
                <button onClick={goToNextScene} disabled={scenes.findIndex(s => s.id === zoomedScene.id) === scenes.length - 1} className="absolute right-6 top-1/2 -translate-y-1/2 z-20 p-6 bg-black/40 hover:bg-emerald-600 rounded-full border border-white/5 text-white disabled:opacity-0 transition-all active:scale-90"><ChevronRight size={48} /></button>
              </div>
              <div className="w-full md:w-[520px] bg-stone-900 p-12 flex flex-col space-y-8 overflow-y-auto no-scrollbar relative shadow-[-30px_0_60px_rgba(0,0,0,0.6)]">
                <div className="flex items-center space-x-3"><div className="p-2.5 bg-emerald-600/20 rounded-lg"><Clapperboard size={24} className="text-emerald-400" /></div><h2 className="text-4xl font-black text-white tracking-tighter italic uppercase leading-none">씬 마스터</h2></div><h2 className="text-[13px] text-emerald-500 font-black uppercase tracking-[0.3em] mt-3 pl-1">AI 프로덕션 (AI PRODUCTION)</h2>
                <div className="space-y-6">
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-5">
                      <div className="space-y-3"><label className="text-[13px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2 pl-1"><Focus size={16} className="text-emerald-400" /><span>샷 사이즈</span></label><select value={zoomedScene.cameraShot || ''} onChange={(e) => handleUpdateScene(zoomedScene.id, { cameraShot: e.target.value })} className="w-full text-base font-bold bg-stone-950 border-2 border-stone-800 rounded-[24px] px-6 py-5 outline-none focus:border-emerald-500 transition-all text-white shadow-inner">{SHOT_SIZES.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></div>
                      <div className="space-y-3"><label className="text-[13px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2 pl-1"><Camera size={16} className="text-emerald-400" /><span>카메라 앵글</span></label><select value={zoomedScene.cameraAngle || ''} onChange={(e) => handleUpdateScene(zoomedScene.id, { cameraAngle: e.target.value })} className="w-full text-base font-bold bg-stone-950 border-2 border-stone-800 rounded-[24px] px-6 py-5 outline-none focus:border-emerald-500 transition-all text-white shadow-inner">{CAMERA_ANGLES.map(opt => <option key={opt.value} value={opt.label}>{opt.label}</option>)}</select></div>
                    </div>
                    <div className="space-y-3"><label className="text-[13px] font-black text-emerald-400 uppercase tracking-widest flex items-center space-x-2 pl-1"><Palette size={16} /><span>비주얼 스타일 엔진</span></label><select value={zoomedScene.visualStyle || ''} onChange={(e) => handleUpdateScene(zoomedScene.id, { visualStyle: e.target.value })} className="w-full text-base font-bold bg-stone-950 border-2 border-emerald-500/30 rounded-[24px] px-6 py-6 outline-none focus:border-emerald-500 transition-all text-white shadow-2xl">{VISUAL_STYLES.map(opt => <option key={opt.value} value={opt.label}>{opt.label}</option>)}</select></div>
                    <button onClick={(e) => { e.stopPropagation(); handleGenerate(zoomedScene, zoomSynthesis); }} disabled={zoomedScene.isGenerating} className="w-full py-8 bg-emerald-600 hover:bg-emerald-500 text-white rounded-[32px] font-black text-2xl tracking-tighter uppercase italic flex items-center justify-center space-x-5 transition-all shadow-2xl disabled:opacity-50">{zoomedScene.isGenerating ? <Loader2 size={36} className="animate-spin text-white" /> : <Zap size={36} className="text-white" fill="currentColor" />}<span className="text-white">설정 적용 및 렌더링</span></button>
                  </div>
                  <div className="h-[1px] bg-stone-800 w-full" />
                  <div className="space-y-6 pt-2">
                    <div className="space-y-3"><label className="text-[13px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2 pl-1"><LucideType size={18} className="text-emerald-400" /><span>씬 주제</span></label><input type="text" value={zoomedScene.topic} onChange={(e) => handleUpdateScene(zoomedScene.id, { topic: e.target.value })} className="w-full text-xl font-bold text-white bg-stone-950 border-2 border-stone-800 focus:border-emerald-400 rounded-[24px] px-7 py-5 outline-none transition-all shadow-inner" placeholder="장면 상황..." /></div>
                    <div className="space-y-3"><label className="text-[13px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2 pl-1"><Sparkles size={18} className="text-emerald-400" /><span>연출 지문</span></label><textarea value={zoomedScene.direction} onChange={(e) => handleUpdateScene(zoomedScene.id, { direction: e.target.value })} rows={4} className="w-full bg-stone-950 border-2 border-stone-800 focus:border-emerald-400 rounded-[32px] p-7 text-[16px] font-semibold text-white leading-relaxed outline-none resize-none transition-all shadow-inner" placeholder="지시사항..." /></div>
                    <div className="space-y-3"><label className="text-[13px] font-black text-stone-200 uppercase tracking-widest flex items-center space-x-2 pl-1"><MessageSquareText size={18} className="text-emerald-400" /><span>캐릭터 대사</span></label><textarea value={zoomedScene.dialogue} onChange={(e) => handleUpdateScene(zoomedScene.id, { dialogue: e.target.value })} rows={3} className="w-full bg-stone-950 border-2 border-stone-800 focus:border-emerald-400 rounded-[32px] p-7 text-[16px] font-semibold text-white italic outline-none resize-none transition-all shadow-inner" placeholder="대사 입력..." /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-5 pt-6 pb-6">
                    <button onClick={(e) => { e.stopPropagation(); handleGenerateFollowingScene(zoomedScene); }} disabled={isGeneratingNext} className="py-7 bg-emerald-600/10 text-white border-2 border-emerald-600/30 rounded-[32px] font-black text-lg uppercase flex items-center justify-center space-x-3 transition-all active:scale-95 disabled:opacity-50">{isGeneratingNext ? <Loader2 size={24} className="animate-spin text-white" /> : <FastForward size={24} className="text-white" />}<span className="text-white">스토리 추천</span></button>
                    <a href={zoomedScene.videoUrl || zoomedScene.imageUrl || '#'} download={`scene_${formatTime(zoomedScene.timeIndex).replace(':', '-')}.${zoomedScene.videoUrl ? 'mp4' : 'png'}`} className="py-7 bg-white text-black rounded-[32px] font-black text-lg uppercase flex items-center justify-center space-x-3 active:scale-95 shadow-xl">
                        <ImageDown size={24} className="text-black" />
                        <span className="text-black">{zoomedScene.videoUrl ? '영상 저장' : '이미지 저장'}</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <style>{`
        @keyframes scroll { from { background-position: 0 0; } to { background-position: 40px 0; } }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};

export default App;
