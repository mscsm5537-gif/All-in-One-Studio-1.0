
import React from 'react';
import { Activity, ImageIcon, Sparkles, CheckCircle2, Check, Loader2 } from 'lucide-react';
import { Scene } from '../types';
import { formatTime } from '../utils/fileUtils';

interface TimelineNavigatorProps {
  scenes: Scene[];
  activeSceneId?: string | null;
  onJumpToScene: (id: string) => void;
}

const TimelineNavigator: React.FC<TimelineNavigatorProps> = ({ scenes, activeSceneId, onJumpToScene }) => {
  return (
    <div className="flex flex-col h-full bg-stone-900 border-l border-stone-800 w-[240px] shadow-2xl overflow-hidden flex-shrink-0">
      <div className="p-4 border-b border-stone-800 bg-stone-900/50 flex flex-col space-y-1 flex-shrink-0">
        <div className="flex items-center space-x-2 text-white">
          <Activity size={14} className="text-emerald-400" />
          <span className="text-[11px] font-black uppercase tracking-tight text-white">타임라인</span>
        </div>
        <div className="text-[10px] text-white font-black opacity-60">총 {scenes.length}개 컷 구성</div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 gap-4 content-start custom-scrollbar">
        {scenes.map((scene, index) => {
          const hasImage = !!scene.imageUrl;
          const hasCharacters = scene.characterIds && scene.characterIds.length > 0;
          const isStoryComplete = !!(scene.topic?.trim()) && !!(scene.direction?.trim());
          const isGenerating = scene.isGenerating;

          return (
            <button
              key={scene.id}
              onClick={() => onJumpToScene(scene.id)}
              className={`w-full group relative transition-all duration-300 ${
                activeSceneId === scene.id ? 'scale-[1.03] z-10' : 'hover:scale-[1.02]'
              }`}
            >
              <div className={`aspect-video rounded-xl overflow-hidden border-2 transition-all ${
                activeSceneId === scene.id ? 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]' : 'border-stone-800 group-hover:border-stone-700'
              } bg-stone-950 relative`}>
                
                {isGenerating ? (
                  <div className="absolute inset-0 z-20 bg-teal-600/20 backdrop-blur-[1px] flex items-center justify-center">
                    <Loader2 size={24} className="text-teal-400 animate-spin" />
                  </div>
                ) : null}

                {hasImage ? (
                  <img src={scene.imageUrl!} alt="" className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-stone-900">
                    <ImageIcon size={24} className="text-stone-800" />
                  </div>
                )}

                {/* 인덱스 배지 */}
                <div className="absolute top-2 left-2 z-10">
                  <div className={`px-2 py-0.5 rounded-md flex items-center justify-center text-[10px] font-black shadow-lg ${
                    activeSceneId === scene.id ? 'bg-red-500 text-white' : 'bg-stone-800/90 text-white border border-white/10 backdrop-blur-sm'
                  }`}>
                    {index + 1}
                  </div>
                </div>

                {/* 상태 아이콘들 */}
                <div className="absolute top-2 right-2 flex items-center space-x-1 z-10">
                   {isStoryComplete && !isGenerating && (
                    <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg border border-emerald-400/50">
                      <Check size={12} className="text-white stroke-[4]" />
                    </div>
                  )}
                </div>

                <div className="absolute bottom-2 right-2 flex items-center -space-x-1.5 z-10">
                  {hasImage && (
                    <div className="w-4.5 h-4.5 rounded-full bg-emerald-500 border border-stone-950 flex items-center justify-center shadow-md" title="이미지 완성">
                      <CheckCircle2 size={10} className="text-white" />
                    </div>
                  )}
                  {hasCharacters && (
                    <div className="w-4.5 h-4.5 rounded-full bg-emerald-700 border border-stone-950 flex items-center justify-center shadow-md" title="인물 배치됨">
                      <Sparkles size={10} className="text-white" />
                    </div>
                  )}
                </div>
                
                <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/90 via-black/40 to-transparent">
                  <div className="text-[10px] font-black text-white text-center truncate uppercase tracking-tighter opacity-90">
                    {formatTime(scene.timeIndex)}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
      
      <div className="p-3 bg-stone-950/50 border-t border-stone-800">
        <div className="text-[9px] font-black text-stone-500 uppercase tracking-widest text-center">
          SYSTEM STABLE
        </div>
      </div>
    </div>
  );
};

export default TimelineNavigator;
