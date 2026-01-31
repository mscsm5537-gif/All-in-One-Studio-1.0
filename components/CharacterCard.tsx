
import React, { useState, useRef } from 'react';
import { User, X, Camera, Shirt, Scissors, Briefcase, ChevronDown, ChevronUp, Settings2 } from 'lucide-react';
import { Character } from '../types';

interface CharacterCardProps {
  character: Character;
  onRemove: (id: string) => void;
  onEditImage: (id: string, file: File) => void;
  onUpdateCharacter: (id: string, updates: Partial<Character>) => void;
}

const CharacterCard: React.FC<CharacterCardProps> = ({ character, onRemove, onEditImage, onUpdateCharacter }) => {
  // 초기 상태를 false로 설정하여 추가 시 닫힌 상태로 보이게 함
  const [isExpanded, setIsExpanded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onEditImage(character.id, file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className={`relative group bg-stone-900 border transition-all duration-300 rounded-[24px] overflow-hidden shadow-2xl ${isExpanded ? 'border-amber-500/40 ring-1 ring-amber-500/10' : 'border-stone-800 hover:border-stone-700'}`}>
      <div className="p-5 flex flex-col space-y-4">
        <div className="flex items-center space-x-4">
          <div className="relative w-16 h-16 rounded-full bg-stone-800 flex-shrink-0 overflow-hidden border-2 border-stone-700 group/img shadow-2xl transition-transform duration-300 group-hover:scale-105">
            {character.imageUrl ? (
              <img src={character.imageUrl} alt={character.name} className="w-full h-full object-cover" />
            ) : (
              <User className="w-full h-full p-3 text-stone-600" />
            )}
            
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="absolute inset-0 bg-black/60 flex items-center justify-center text-white opacity-0 group-hover/img:opacity-100 transition-opacity cursor-pointer"
              title="사진 변경"
            >
              <Camera size={18} />
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="image/*" 
              className="hidden" 
            />
          </div>
          
          <div className="flex-1 min-w-0">
            <input 
              type="text" 
              value={character.name}
              onChange={(e) => onUpdateCharacter(character.id, { name: e.target.value })}
              placeholder="인물명..."
              className="w-full bg-transparent text-xl font-black text-white truncate outline-none border-b border-transparent focus:border-amber-500 transition-all placeholder:text-stone-700"
            />
            <div className="flex items-center space-x-2 mt-1">
              <span className="text-[10px] text-amber-500 font-black uppercase tracking-widest italic">주연 배우 (Main Cast)</span>
              <div className="w-1 h-1 rounded-full bg-stone-700" />
              <button 
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-[10px] font-black text-stone-500 hover:text-amber-400 uppercase tracking-tighter transition-colors flex items-center space-x-1"
              >
                <span>{isExpanded ? '간략히' : '상세 설정'}</span>
                {isExpanded ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
              </button>
            </div>
          </div>
          
          <button 
            onClick={() => onRemove(character.id)}
            className="text-stone-600 hover:text-red-500 transition-all p-2.5 bg-stone-950 rounded-xl border border-stone-800 self-start shadow-inner active:scale-90"
            title="인물 삭제"
          >
            <X size={18} />
          </button>
        </div>

        {/* 상세 설정 섹션 - 토글 가능 */}
        {isExpanded && (
          <div className="grid grid-cols-1 gap-2.5 pt-4 border-t border-stone-800 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center space-x-3 bg-stone-950/80 py-4 px-4 rounded-2xl border border-stone-800/50 focus-within:border-amber-500/50 transition-all group/field shadow-inner">
              <Shirt size={16} className="text-stone-500 flex-shrink-0 group-focus-within/field:text-amber-500 transition-colors" />
              <input 
                type="text"
                value={character.outfit || ''}
                onChange={(e) => onUpdateCharacter(character.id, { outfit: e.target.value })}
                placeholder="의상 (예: 정장, 청바지...)"
                className="flex-1 bg-transparent text-[13px] font-bold text-stone-200 outline-none placeholder:text-stone-800"
              />
            </div>
            <div className="flex items-center space-x-3 bg-stone-950/80 py-4 px-4 rounded-2xl border border-stone-800/50 focus-within:border-amber-500/50 transition-all group/field shadow-inner">
              <Scissors size={16} className="text-stone-500 flex-shrink-0 group-focus-within/field:text-amber-500 transition-colors" />
              <input 
                type="text"
                value={character.hair || ''}
                onChange={(e) => onUpdateCharacter(character.id, { hair: e.target.value })}
                placeholder="헤어 (예: 숏컷, 포니테일...)"
                className="flex-1 bg-transparent text-[13px] font-bold text-stone-200 outline-none placeholder:text-stone-800"
              />
            </div>
            <div className="flex items-center space-x-3 bg-stone-950/80 py-4 px-4 rounded-2xl border border-stone-800/50 focus-within:border-amber-500/50 transition-all group/field shadow-inner">
              <Briefcase size={16} className="text-stone-500 flex-shrink-0 group-focus-within/field:text-amber-500 transition-colors" />
              <input 
                type="text"
                value={character.props || ''}
                onChange={(e) => onUpdateCharacter(character.id, { props: e.target.value })}
                placeholder="소품 (예: 안경, 스마트폰...)"
                className="flex-1 bg-transparent text-[13px] font-bold text-stone-200 outline-none placeholder:text-stone-800"
              />
            </div>
            <div className="flex items-center justify-center pt-1">
               <p className="text-[9px] font-black text-amber-500/40 uppercase tracking-[0.2em] italic">캐릭터 정체성 보존 프로토콜 (Character DNA Protocol)</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CharacterCard;
