
import React, { useState, useRef, useEffect } from 'react';
import { 
  X, Send, Bot, User, Loader2, Sparkles, BrainCircuit, 
  MessageSquareText, RefreshCcw, Cpu, Zap, Trash2, 
  ChevronRight, Info, Languages, CheckCircle2, Copy, Check
} from 'lucide-react';
import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { refineGeneralText } from '../services/geminiService';

interface Message {
  role: 'user' | 'model';
  text: string;
  isRefined?: boolean;
}

interface BuildChatbotModalProps {
  onClose: () => void;
}

const BuildChatbotModal: React.FC<BuildChatbotModalProps> = ({ onClose }) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: '안녕하세요! 올인원 스튜디오 1.0 AI채팅 Q/A 마스터입니다. 뮤직, 유투브 보기, 메모장 등 모든 편의 기능과 AI 엔진 사용법을 상세히 가이드해 드릴게요.' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<Chat | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping, isRefining]);

  const initChat = () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    chatRef.current = ai.chats.create({
      model: 'gemini-3-pro-preview',
      config: {
        systemInstruction: `당신은 '올인원 스튜디오 1.0'의 모든 기능을 꿰뚫고 있는 전문 제작 파트너입니다.
        사용자가 앱의 모든 편의 도구와 제작 옵션에 대해 물어보면 다음 정보를 바탕으로 상세히 답변하세요.
        현재 기능의 정식 명칭은 'AI채팅 Q/A'입니다.

        [앱의 전체 기능 가이드 및 지식 베이스]
        1. 미디어 및 참고 도구:
           - 뮤직: 사이드바의 '뮤직 플레이어'에서 로컬 오디오 파일을 추가하여 작업 중 배경 음악을 재생할 수 있습니다.
           - 유투브 보기: 사이드바의 '유투브 보기' 메뉴에서 영상 URL을 입력하면 시네마틱 팝업으로 참고 영상을 볼 수 있습니다.
        2. 작업 편의 기능:
           - 바로가기: 사이드바 하단의 드래그 가능한 퀵 링크들입니다. 외부 AI 사이트 등으로 즉시 연결됩니다.
           - 메모장: 헤더의 '메모장' 버튼으로 실행하며, 창을 닫으면 내용이 자동 삭제되니 임시 아이디어 기록용으로 쓰세요.
           - 번역기: 헤더에서 구글 번역기를 팝업 창으로 즉시 호출할 수 있습니다.
           - 사이드바/전체화면: UI 제어 버튼을 통해 작업 공간을 최적화할 수 있습니다.
        3. 제작 및 AI 엔진 설정:
           - 출연진(Cast): 사이드바에서 배우 사진을 업로드하고 DNA를 설정하면 모든 씬에서 일관된 외형으로 이미지가 생성됩니다.
           - 화면비율: 사이드바에서 16:9 또는 9:16(숏폼용) 전역 설정을 즉시 변경할 수 있습니다.
           - 유료 API 기능: Veo 3.1이나 Pro 모델 사용을 위해 GCP API 키 선택이 필수임을 안내하세요.
           - 스토리 생성: 상단 입력창에 주제를 쓰면 AI가 전체 씬을 자동 창작합니다.
           - 일괄 이미지 렌더링: 헤더의 버튼을 통해 모든 씬의 비주얼을 한 번에 생성하여 시간을 단축합니다.

        [대화 원칙]
        - 반드시 한국어로 정중하게 답변하세요.
        - 질문에 오타가 있더라도 문맥을 파악해 교정된 지식을 기반으로 똑똑하게 답변하세요.
        - 기능의 '위치'와 '장점'을 함께 설명하여 사용자가 쉽게 따라 할 수 있게 하세요.`,
      },
    });
  };

  const handleSend = async () => {
    if (!input.trim() || isTyping || isRefining) return;

    const originalInput = input.trim();
    setInput('');
    setIsRefining(true);
    
    const refinedInput = await refineGeneralText(originalInput);
    setIsRefining(false);

    setMessages(prev => [...prev, { role: 'user', text: refinedInput, isRefined: refinedInput !== originalInput }]);
    setIsTyping(true);

    if (!chatRef.current) initChat();

    try {
      const responseStream = await chatRef.current!.sendMessageStream({ message: refinedInput });
      let fullText = '';
      
      setMessages(prev => [...prev, { role: 'model', text: '' }]);

      for await (const chunk of responseStream) {
        const c = chunk as GenerateContentResponse;
        const text = c.text || '';
        fullText += text;
        setMessages(prev => {
          const next = [...prev];
          next[next.length - 1] = { role: 'model', text: fullText };
          return next;
        });
      }
    } catch (err) {
      console.error("Chat error:", err);
      const errMsg = '죄송합니다. 엔진 연결 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';
      setMessages(prev => [...prev, { role: 'model', text: errMsg }]);
    } finally {
      setIsTyping(false);
    }
  };

  const clearHistory = () => {
    setMessages([{ role: 'model', text: '대화 기록이 초기화되었습니다. 스튜디오의 기능에 대해 무엇이든 물어보세요!' }]);
    chatRef.current = null;
  };

  const handleCopyMessage = (text: string, index: number) => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    });
  };

  return (
    <div className="fixed inset-0 z-[500] bg-black/80 backdrop-blur-sm flex items-center justify-end p-4 sm:p-10" onClick={onClose}>
      <div 
        className="w-full max-w-xl h-[85vh] bg-stone-950 border border-stone-800 rounded-[40px] shadow-[0_0_100px_rgba(16,185,129,0.2)] overflow-hidden flex flex-col animate-in slide-in-from-right-10 duration-300"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-8 bg-stone-900/50 flex items-center justify-between border-b border-stone-800">
          <div className="flex items-center space-x-5">
            <div className="w-14 h-14 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-[0_0_20px_rgba(16,185,129,0.4)]">
              <BrainCircuit size={32} />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white tracking-tighter uppercase italic leading-none">AI채팅 Q/A</h2>
              <div className="flex items-center space-x-2 mt-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <p className="text-[11px] text-stone-500 font-bold uppercase tracking-[0.2em]">올인원 기능 가이드 (Feature Guide)</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <button 
              onClick={clearHistory}
              className="p-3.5 bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-white rounded-xl transition-all active:scale-90 border border-stone-700 shadow-lg"
              title="대화 초기화"
            >
              <Trash2 size={20} />
            </button>
            
            <div className="w-[1px] h-8 bg-stone-800 mx-1" />

            <button onClick={onClose} className="p-3.5 hover:bg-stone-800 rounded-full text-stone-500 hover:text-white transition-all active:scale-90">
              <X size={32} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar bg-[#0c0a09]" ref={scrollRef}>
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
              <div className={`flex max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'} items-start space-x-4 space-x-reverse`}>
                <div className={`w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center mt-1 border ${msg.role === 'user' ? 'bg-emerald-600/10 border-emerald-500/30 text-emerald-400' : 'bg-stone-800 border-stone-700 text-stone-400'}`}>
                  {msg.role === 'user' ? <User size={20} /> : <Bot size={20} />}
                </div>
                <div className={`group/msg relative p-5 rounded-[24px] text-[14px] font-semibold leading-relaxed shadow-xl border ${
                  msg.role === 'user' 
                    ? 'bg-emerald-600 text-white border-emerald-500 rounded-tr-none' 
                    : 'bg-stone-900 text-stone-100 border-stone-800 rounded-tl-none'
                }`}>
                  {msg.role === 'model' && msg.text && (
                    <button 
                      onClick={() => handleCopyMessage(msg.text, i)}
                      className="absolute -top-3 -right-3 p-2.5 bg-stone-800 text-stone-400 hover:text-emerald-400 rounded-xl border border-stone-700 shadow-xl opacity-0 group-hover/msg:opacity-100 transition-all"
                      title="답변 복사"
                    >
                      {copiedIndex === i ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    </button>
                  )}
                  <div className="whitespace-pre-wrap">{msg.text || (isTyping && i === messages.length - 1 ? <Loader2 size={18} className="animate-spin text-emerald-400" /> : '')}</div>
                  {msg.isRefined && (
                    <div className="mt-3 pt-3 border-t border-white/10 flex items-center space-x-2 text-[10px] text-white/50 font-black uppercase tracking-widest">
                       <CheckCircle2 size={10} className="text-emerald-300" />
                       <span>AI가 질문의 오타를 자동으로 교정했습니다.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          {isRefining && (
            <div className="flex justify-end animate-in fade-in duration-300">
               <div className="flex items-center space-x-4 flex-row-reverse">
                  <div className="w-10 h-10 rounded-xl bg-stone-800 flex items-center justify-center text-emerald-400 border border-emerald-500/20">
                    <RefreshCcw size={18} className="animate-spin" />
                  </div>
                  <div className="p-4 bg-stone-900 border border-stone-800 rounded-[20px] rounded-tr-none">
                     <span className="text-[12px] font-black text-emerald-500 animate-pulse uppercase tracking-widest italic">질문 분석 및 오타 교정 중...</span>
                  </div>
               </div>
            </div>
          )}
          {isTyping && messages[messages.length - 1].role === 'user' && (
            <div className="flex justify-start animate-in fade-in duration-300">
               <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 rounded-xl bg-stone-800 flex items-center justify-center text-stone-400 border border-stone-700">
                    <Loader2 size={18} className="animate-spin" />
                  </div>
                  <div className="p-4 bg-stone-900 border border-stone-800 rounded-[20px] rounded-tl-none">
                     <span className="text-[12px] font-black text-emerald-500 animate-pulse uppercase tracking-widest">어시스턴트가 답변을 준비하고 있습니다...</span>
                  </div>
               </div>
            </div>
          )}
        </div>

        <div className="px-8 py-3 bg-emerald-600/5 border-y border-stone-800 flex items-center justify-between">
           <div className="flex items-center space-x-3">
             <Zap size={14} className="text-emerald-500" />
             <span className="text-[11px] font-black text-emerald-500/80 uppercase tracking-tighter">기능 마스터: 모든 편의 도구와 제작 옵션을 안내합니다.</span>
           </div>
        </div>

        <div className="p-8 bg-stone-900/30 border-t border-stone-800">
          <div className="relative group">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="궁금한 도구나 기능 사용법을 물어보세요..."
              className="w-full pl-8 pr-16 py-6 bg-stone-950 border-2 border-stone-800 rounded-[28px] text-[16px] font-bold outline-none focus:border-emerald-500 transition-all placeholder:text-stone-700 shadow-inner text-white"
            />
            <button 
              onClick={handleSend}
              disabled={!input.trim() || isTyping || isRefining}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-4 bg-emerald-600 text-white rounded-2xl hover:bg-emerald-500 transition-all active:scale-90 disabled:opacity-30 disabled:hover:bg-emerald-600 shadow-xl"
            >
              {isRefining ? <RefreshCcw size={24} className="animate-spin" /> : <Send size={24} fill="currentColor" />}
            </button>
          </div>
          <div className="mt-4 flex items-center justify-center space-x-6 text-stone-600 font-bold">
             <div className="flex items-center space-x-2"><Cpu size={12} /> <span className="text-[10px] uppercase tracking-widest">Gemini 3 Pro</span></div>
             <div className="w-[1px] h-2 bg-stone-800" />
             <div className="flex items-center space-x-2"><Sparkles size={12} /> <span className="text-[10px] uppercase tracking-widest">빌드 풀 피처 가이드</span></div>
             <div className="w-[1px] h-2 bg-stone-800" />
             <div className="flex items-center space-x-2"><Languages size={12} /> <span className="text-[10px] uppercase tracking-widest">한국어 최적화</span></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BuildChatbotModal;
