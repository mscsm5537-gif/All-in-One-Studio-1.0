import React, { useState, useEffect } from 'react';
import { Youtube, Link2, Play, X } from 'lucide-react';

interface SidebarVideoPlayerProps {
  url: string;
  onUrlChange: (url: string) => void;
  onClose?: () => void;
}

const SidebarVideoPlayer: React.FC<SidebarVideoPlayerProps> = ({ url, onUrlChange, onClose }) => {
  const [inputValue, setInputValue] = useState(url);

  useEffect(() => {
    setInputValue(url);
  }, [url]);

  const handlePlayClick = (targetUrl?: string) => {
    const playUrl = targetUrl || inputValue.trim();
    if (!playUrl) {
      alert("유투브 보기 또는 영상 URL을 입력해주세요.");
      return;
    }

    let finalUrl = playUrl;
    // 프로토콜이 없는 경우 추가
    if (!/^https?:\/\//i.test(finalUrl)) {
      finalUrl = 'https://' + finalUrl;
    }

    if (!targetUrl) onUrlChange(finalUrl);
    
    // 새로운 팝업 창으로 열기
    const width = 1200;
    const height = 720;
    const left = (window.screen.width / 2) - (width / 2);
    const top = (window.screen.height / 2) - (height / 2);
    
    window.open(
      finalUrl, 
      'videoPopup', 
      `width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`
    );
  };

  return (
    <div className="flex flex-col space-y-4 bg-stone-950/40 p-4 rounded-3xl border border-stone-800/50 shadow-inner">
      <div className="flex items-center justify-between px-1 mb-1">
        <div className="flex items-center space-x-2 text-amber-400">
          <Youtube size={16} />
          <h2 className="text-[12px] font-black uppercase tracking-widest text-white">유투브 보기</h2>
        </div>
        {onClose && (
          <button 
            onClick={onClose} 
            className="p-1.5 bg-stone-800 hover:bg-red-600 text-white hover:text-white rounded-lg transition-all" 
            title="닫기"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="space-y-3">
        <div className="relative group">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-600 group-focus-within:text-amber-500 transition-colors">
            <Link2 size={16} />
          </div>
          <input 
            type="text" 
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handlePlayClick()}
            placeholder="유투브 URL 입력 후 Enter..."
            className="w-full pl-11 pr-6 py-4 bg-stone-900 border-2 border-stone-800 rounded-2xl text-[13px] font-bold outline-none focus:border-amber-500 transition-all placeholder:text-stone-700 shadow-inner text-white"
          />
        </div>

        <button 
          onClick={() => handlePlayClick()}
          className="w-full py-4 bg-amber-600 text-white rounded-2xl font-black text-[12px] uppercase flex items-center justify-center space-x-2 hover:bg-amber-500 transition-all shadow-lg active:scale-95 shadow-amber-600/20"
        >
          <Play size={16} fill="currentColor" />
          <span>유튜브 재생</span>
        </button>
      </div>
    </div>
  );
};

export default SidebarVideoPlayer;