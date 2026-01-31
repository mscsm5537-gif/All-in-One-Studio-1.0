
import React, { useState, useRef, useEffect } from 'react';
import { 
  Music, Play, Pause, SkipForward, SkipBack, Square,
  Volume2, Volume1, VolumeX, ListMusic, Plus, Trash2, Disc, FolderPlus, X,
  Repeat, Repeat1
} from 'lucide-react';
import { MusicTrack } from '../types';

interface SidebarMusicPlayerProps {
  onClose?: () => void;
}

type RepeatMode = 'none' | 'all' | 'one';

const SidebarMusicPlayer: React.FC<SidebarMusicPlayerProps> = ({ onClose }) => {
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const prevVolumeRef = useRef(0.7);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const toggleMute = () => {
    if (isMuted) {
      setVolume(prevVolumeRef.current);
      setIsMuted(false);
    } else {
      prevVolumeRef.current = volume;
      setIsMuted(true);
    }
  };

  const toggleRepeatMode = () => {
    setRepeatMode(prev => {
      if (prev === 'none') return 'all';
      if (prev === 'all') return 'one';
      return 'none';
    });
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = parseFloat(e.target.value);
    setVolume(newVol);
    if (newVol > 0) setIsMuted(false);
    else setIsMuted(true);
  };

  const getVolumeIcon = () => {
    if (isMuted || volume === 0) return <VolumeX size={14} className="text-red-500" />;
    if (volume < 0.5) return <Volume1 size={14} className="text-stone-400" />;
    return <Volume2 size={14} className="text-emerald-400" />;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newTracks: MusicTrack[] = (Array.from(files) as File[])
      .filter(file => file.type.startsWith('audio/'))
      .map((file: File) => ({
        id: `track-${Date.now()}-${Math.random()}`,
        name: file.name.replace(/\.[^/.]+$/, ""),
        url: URL.createObjectURL(file),
        file: file
      }));

    if (newTracks.length === 0) return;

    setTracks(prev => {
      const updated = [...prev, ...newTracks];
      if (currentIdx === -1) setCurrentIdx(prev.length);
      return updated;
    });
    e.target.value = '';
  };

  const handlePlay = () => {
    if (currentIdx === -1 && tracks.length > 0) setCurrentIdx(0);
    audioRef.current?.play();
    setIsPlaying(true);
  };

  const handlePause = () => {
    audioRef.current?.pause();
    setIsPlaying(false);
  };

  const handleStop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setProgress(0);
  };

  const playTrack = (idx: number) => {
    setCurrentIdx(idx);
    setIsPlaying(true);
  };

  const handleNext = () => {
    if (tracks.length === 0) return;
    const nextIdx = (currentIdx + 1) % tracks.length;
    
    // 반복 안 함 모드일 때 마지막 곡이면 정지
    if (repeatMode === 'none' && currentIdx === tracks.length - 1) {
      handleStop();
      return;
    }
    
    setCurrentIdx(nextIdx);
    setIsPlaying(true);
  };

  const handlePrev = () => {
    if (tracks.length === 0) return;
    const prevIdx = (currentIdx - 1 + tracks.length) % tracks.length;
    setCurrentIdx(prevIdx);
    setIsPlaying(true);
  };

  const handleEnded = () => {
    if (repeatMode === 'one') {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play();
      }
    } else {
      handleNext();
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const p = (audioRef.current.currentTime / audioRef.current.duration) * 100;
      setProgress(p || 0);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const seekTo = (parseFloat(e.target.value) / 100) * (audioRef.current?.duration || 0);
    if (audioRef.current) audioRef.current.currentTime = seekTo;
  };

  const removeTrack = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTracks(prev => {
      const filtered = prev.filter(t => t.id !== id);
      if (filtered.length === 0) {
        setCurrentIdx(-1);
        setIsPlaying(false);
      } else if (tracks[currentIdx]?.id === id) {
        setCurrentIdx(filtered.length > 0 ? Math.max(0, currentIdx - 1) : -1);
      }
      return filtered;
    });
  };

  return (
    <div className="flex flex-col space-y-4 bg-stone-950/40 p-4 rounded-3xl border border-stone-800/50 shadow-inner">
      <div className="flex items-center justify-between px-1 mb-1">
        <div className="flex items-center space-x-2 text-emerald-400">
          <Music size={16} />
          <h2 className="text-[12px] font-black uppercase tracking-widest text-white">뮤직</h2>
        </div>
        <div className="flex items-center space-x-1">
          <button 
            onClick={toggleRepeatMode}
            className={`p-1.5 rounded-lg transition-all border ${
              repeatMode !== 'none' 
                ? 'bg-emerald-600/20 border-emerald-500/30 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.2)]' 
                : 'bg-stone-900 border-stone-800 text-stone-600 hover:text-stone-400'
            }`}
            title={repeatMode === 'none' ? '반복 안 함' : repeatMode === 'all' ? '전체 반복' : '한 곡 반복'}
          >
            {repeatMode === 'one' ? <Repeat1 size={14} /> : <Repeat size={14} />}
          </button>
          <button onClick={() => folderInputRef.current?.click()} className="p-1.5 bg-stone-900 hover:bg-emerald-600 text-white hover:text-white rounded-lg transition-all border border-stone-800" title="폴더 추가"><FolderPlus size={14} /></button>
          <button onClick={() => fileInputRef.current?.click()} className="p-1.5 bg-stone-800 hover:bg-emerald-600 text-white hover:text-white rounded-lg transition-all" title="파일 추가"><Plus size={16} /></button>
          {onClose && (
            <button onClick={onClose} className="p-1.5 bg-stone-800 hover:bg-red-600 text-white hover:text-white rounded-lg transition-all ml-1" title="닫기"><X size={14} /></button>
          )}
        </div>
        <input type="file" ref={fileInputRef} multiple accept="audio/*" className="hidden" onChange={handleFileUpload} />
        <input 
          type="file" 
          ref={folderInputRef} 
          {...({ webkitdirectory: "", directory: "" } as any)} 
          multiple 
          className="hidden" 
          onChange={handleFileUpload} 
        />
      </div>

      {tracks.length > 0 ? (
        <div className="space-y-4">
          <div className="bg-stone-900 rounded-2xl p-4 border border-stone-800 shadow-inner">
            <div className="flex items-center space-x-3 mb-4">
              <div className={`w-10 h-10 rounded-full bg-emerald-600/20 flex items-center justify-center text-emerald-400 ${isPlaying ? 'animate-spin-slow' : ''}`}>
                <Disc size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-black text-white truncate uppercase tracking-tight">
                  {currentIdx !== -1 ? tracks[currentIdx].name : "재생 준비 완료"}
                </p>
                <div className="flex items-center space-x-3 mt-1.5">
                  <button onClick={toggleMute} className="transition-all active:scale-90">{getVolumeIcon()}</button>
                  <input type="range" min="0" max="1" step="0.01" value={isMuted ? 0 : volume} onChange={handleVolumeChange} className="flex-1 h-1 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-emerald-500" />
                  <span className="text-[9px] font-black text-white w-6 tabular-nums">{Math.round((isMuted ? 0 : volume) * 100)}%</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <input type="range" min="0" max="100" value={progress} onChange={handleSeek} className="w-full h-1 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-emerald-500" />
              <div className="flex items-center justify-center space-x-3">
                <button onClick={handlePrev} className="p-1.5 text-white hover:text-emerald-400 transition-colors"><SkipBack size={16} /></button>
                <div className="flex items-center bg-stone-950 rounded-full p-1 border border-stone-800 shadow-xl">
                  {isPlaying ? (
                    <button onClick={handlePause} className="w-9 h-9 bg-stone-800 text-white rounded-full flex items-center justify-center hover:bg-stone-700 transition-all active:scale-90"><Pause size={16} fill="currentColor" /></button>
                  ) : (
                    <button onClick={handlePlay} className="w-9 h-9 bg-emerald-600 text-white rounded-full flex items-center justify-center hover:bg-emerald-500 transition-all active:scale-90 shadow-lg shadow-emerald-600/20"><Play size={16} fill="currentColor" className="ml-0.5" /></button>
                  )}
                  <button onClick={handleStop} className="w-9 h-9 text-stone-500 hover:text-red-500 rounded-full flex items-center justify-center transition-all active:scale-90"><Square size={14} fill="currentColor" /></button>
                </div>
                <button onClick={handleNext} className="p-1.5 text-white hover:text-emerald-400 transition-colors"><SkipForward size={16} /></button>
              </div>
            </div>
          </div>

          <div className="max-h-40 overflow-y-auto custom-scrollbar space-y-1 pr-1 border-t border-stone-800/30 pt-3">
            {tracks.map((track, idx) => (
              <div key={track.id} onClick={() => playTrack(idx)} className={`group flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all border ${currentIdx === idx ? 'bg-emerald-600/10 border-emerald-500/30' : 'hover:bg-stone-800/50 border-transparent'}`}>
                <div className="flex items-center space-x-3 min-w-0">
                  <div className={`w-5 h-5 flex items-center justify-center rounded-md text-[9px] font-black ${currentIdx === idx ? 'bg-emerald-600 text-white' : 'bg-stone-900 text-stone-600'}`}>{idx + 1}</div>
                  <p className={`text-[11px] font-bold truncate ${currentIdx === idx ? 'text-emerald-400' : 'text-stone-500 group-hover:text-white'}`}>{track.name}</p>
                </div>
                <button onClick={(e) => removeTrack(track.id, e)} className="opacity-0 group-hover:opacity-100 p-1 text-stone-600 hover:text-red-500 transition-all"><Trash2 size={12} /></button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div onClick={() => folderInputRef.current?.click()} className="border-2 border-dashed border-stone-800 rounded-3xl p-8 flex flex-col items-center justify-center space-y-3 cursor-pointer hover:border-emerald-500/50 hover:bg-emerald-600/5 transition-all group shadow-inner">
          <div className="p-4 bg-stone-900 rounded-full text-stone-700 group-hover:text-emerald-400 transition-all group-hover:scale-110 shadow-lg"><ListMusic size={32} /></div>
          <div className="text-center">
            <p className="text-[11px] font-black text-white uppercase tracking-widest">배경 음악 폴더 업로드</p>
            <p className="text-[9px] text-stone-700 font-bold mt-1.5 uppercase">MP3, WAV, AAC 지원됨</p>
          </div>
        </div>
      )}

      <audio 
        ref={audioRef} 
        src={currentIdx !== -1 ? tracks[currentIdx].url : undefined} 
        onTimeUpdate={handleTimeUpdate} 
        onEnded={handleEnded} 
        autoPlay={isPlaying} 
      />

      <style>{`
        .animate-spin-slow { animation: spin 12s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

export default SidebarMusicPlayer;
