
import React, { useState } from 'react';
import { X, Save, Download, Trash2, StickyNote, Copy, Check, FileText } from 'lucide-react';

interface SimpleNotepadModalProps {
  text: string;
  onTextChange: (text: string) => void;
  onClose: () => void;
}

const SimpleNotepadModal: React.FC<SimpleNotepadModalProps> = ({ text, onTextChange, onClose }) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleDownload = () => {
    if (!text.trim()) return alert("메모 내용이 없습니다.");
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const now = new Date();
    const ts = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
    a.download = `프로젝트_메모_${ts}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    if (!text.trim()) return;
    navigator.clipboard.writeText(text).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  return (
    <div className="fixed inset-0 z-[400] bg-black/70 backdrop-blur-md flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="w-full max-w-2xl bg-[#0c0a09] border border-stone-800 rounded-[32px] shadow-[0_0_100px_rgba(0,0,0,0.7)] overflow-hidden flex flex-col animate-in zoom-in duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 bg-[#1c1917] flex items-center justify-between border-b border-stone-800/50">
          <div className="flex items-center space-x-4">
            <div className="p-2.5 bg-emerald-500/10 rounded-xl border border-emerald-500/20 shadow-inner">
              <FileText size={24} className="text-emerald-500" />
            </div>
            <div className="flex flex-col">
              <h2 className="text-xl font-black text-white uppercase tracking-tighter leading-none">메모장</h2>
              <p className="text-[10px] text-stone-500 font-bold uppercase tracking-[0.2em] mt-1.5">내용이 자동으로 저장되어 안전하게 보관됩니다</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <button 
                onClick={handleCopy} 
                className="p-2.5 text-stone-400 hover:text-white transition-all active:scale-90" 
                title="복사"
              >
                {isCopied ? <Check size={20} className="text-emerald-500" /> : <Copy size={20} />}
              </button>
              <button 
                onClick={handleDownload} 
                className="p-2.5 text-stone-400 hover:text-white transition-all active:scale-90" 
                title="저장"
              >
                <Download size={20} />
              </button>
            </div>

            <div className="w-[1px] h-6 bg-stone-800 mx-1" />
            
            <button 
              onClick={onClose} 
              className="p-2.5 text-stone-500 hover:text-white transition-all active:scale-90"
            >
              <X size={28} />
            </button>
          </div>
        </div>
        
        {/* Content Body */}
        <div className="flex-1 p-10 bg-[#0c0a09]">
          <textarea
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder="아이디어나 씬 구상을 자유롭게 입력하세요. 내용은 자동으로 저장됩니다..."
            className="w-full h-[45vh] bg-transparent text-stone-100 text-lg font-bold leading-relaxed outline-none resize-none custom-scrollbar placeholder:text-stone-900 selection:bg-emerald-500/30"
            autoFocus
          />
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#1c1917]/30 border-t border-stone-800/50 flex justify-center">
          <div className="text-[11px] font-black text-stone-600 uppercase tracking-[0.3em]">
            현재 글자 수: <span className="text-stone-400">{text.length}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SimpleNotepadModal;
