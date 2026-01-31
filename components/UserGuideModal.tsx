
import React from 'react';
import { 
  X, BookOpen, Upload, Camera, Search, Sparkles, 
  Palette, Music, BrainCircuit, Layers, Download, Check, Video, ExternalLink,
  ShieldCheck, Smartphone, MousePointer2, MonitorPlay,
  Users, Zap, FastForward, Info, CheckCircle
} from 'lucide-react';

interface UserGuideModalProps {
  onClose: () => void;
}

const GuideItem: React.FC<{ icon: React.ReactNode, title: string, description: string, color: string }> = ({ icon, title, description, color }) => (
  <div className="bg-stone-950/60 border border-stone-800/80 p-6 rounded-[28px] flex flex-col space-y-4 hover:border-orange-500/50 transition-all group shadow-inner relative overflow-hidden">
    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${color} mb-1 group-hover:scale-110 transition-transform shadow-lg`}>
      {icon}
    </div>
    <h3 className="text-[16px] font-black text-white uppercase tracking-tight leading-none">{title}</h3>
    <p className="text-[13px] text-stone-400 font-bold leading-relaxed">{description}</p>
    <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
  </div>
);

const UserGuideModal: React.FC<UserGuideModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-[700] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-4 animate-in fade-in duration-300" onClick={onClose}>
      <div 
        className="w-full max-w-[1100px] bg-stone-900 border border-stone-800 rounded-[56px] shadow-[0_0_200px_rgba(249,115,22,0.15)] overflow-hidden flex flex-col animate-in zoom-in duration-300 max-h-[92vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header Section */}
        <div className="p-10 border-b border-stone-800 flex items-center justify-between bg-stone-900/50 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-orange-500 to-transparent opacity-30" />
          <div className="flex items-center space-x-6 relative z-10">
            <div className="w-16 h-16 bg-orange-600 rounded-3xl flex items-center justify-center text-white shadow-2xl shadow-orange-600/30 border border-orange-500/50">
              <BookOpen size={36} />
            </div>
            <div>
              <h2 className="text-3xl font-black text-white tracking-tighter uppercase italic leading-none">마스터 프로덕션 가이드</h2>
              <div className="flex items-center space-x-3 mt-3">
                 <span className="px-3 py-1 bg-orange-500/10 text-orange-500 rounded-lg text-[10px] font-black uppercase tracking-widest border border-orange-500/20">Version 1.0 Official</span>
                 <p className="text-[12px] text-stone-500 font-bold uppercase tracking-[0.1em]">AI 스토리보드 엔진 완전 정복</p>
              </div>
            </div>
          </div>
          
          <button onClick={onClose} className="p-5 hover:bg-stone-800 rounded-full text-stone-500 hover:text-white transition-all active:scale-90 shadow-xl group">
            <X size={32} className="group-hover:rotate-90 transition-transform" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-10 overflow-y-auto custom-scrollbar space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Group 1: Core Setup */}
            <div className="md:col-span-3">
              <div className="flex items-center space-x-3 mb-2">
                 <div className="w-1.5 h-6 bg-orange-500 rounded-full" />
                 <span className="text-[13px] font-black text-orange-500 uppercase tracking-[0.3em]">01. 제작 준비 및 캐스팅 (Setup)</span>
              </div>
            </div>
            <GuideItem 
              icon={<Users size={24} className="text-white" />}
              title="배우 프로필 추가"
              description="사이드바의 [출연진] 섹션에서 배우 사진을 업로드하세요. 업로드된 이미지는 AI가 얼굴 DNA를 학습하여 모든 씬에서 동일 인물로 렌더링됩니다."
              color="bg-orange-600/20 shadow-orange-600/10"
            />
            <GuideItem 
              icon={<ShieldCheck size={24} className="text-white" />}
              title="캐릭터 DNA 고정"
              description="[상세 설정]에서 의상, 헤어, 소품을 입력하세요. 씬마다 설정을 다르게 하여 드라마의 시간 흐름에 따른 캐릭터 변화를 유도할 수 있습니다."
              color="bg-orange-600/20 shadow-orange-600/10"
            />
            <GuideItem 
              icon={<Smartphone size={24} className="text-white" />}
              title="화면 비율 최적화"
              description="16:9(유튜브/드라마), 9:16(숏폼/틱톡) 등 전역 화면 비율을 설정하세요. 설정에 맞춰 AI가 최적의 구도로 이미지를 생성합니다."
              color="bg-orange-600/20 shadow-orange-600/10"
            />

            {/* Group 2: AI Creation */}
            <div className="md:col-span-3 mt-4">
              <div className="flex items-center space-x-3 mb-2">
                 <div className="w-1.5 h-6 bg-blue-500 rounded-full" />
                 <span className="text-[13px] font-black text-blue-500 uppercase tracking-[0.3em]">02. AI 서사 창작 (Creation)</span>
              </div>
            </div>
            <GuideItem 
              icon={<BrainCircuit size={24} className="text-white" />}
              title="AI 전체 시나리오 생성"
              description="상단 검색창에 드라마 주제를 입력하고 [스토리 생성]을 누르세요. AI 작가가 5초 간격으로 전체 타임라인의 지문과 대사를 자동 창작합니다."
              color="bg-blue-600/20 shadow-blue-600/10"
            />
            <GuideItem 
              icon={<Zap size={24} className="text-white" />}
              title="일괄 이미지 렌더링"
              description="준비가 끝났다면 헤더의 [일괄 이미지 렌더링]을 클릭하세요. 모든 씬의 비주얼을 AI가 순차적으로 생성하여 시간을 획기적으로 단축합니다."
              color="bg-blue-600/20 shadow-blue-600/10"
            />
            <GuideItem 
              icon={<FastForward size={24} className="text-white" />}
              title="다음 장면 추천"
              description="특정 씬을 선택하고 [FastForward] 아이콘을 누르면, 이전 장면들의 문맥을 분석하여 가장 자연스러운 다음 상황을 AI가 추천합니다."
              color="bg-blue-600/20 shadow-blue-600/10"
            />

            {/* Group 3: Pro Visuals */}
            <div className="md:col-span-3 mt-4">
              <div className="flex items-center space-x-3 mb-2">
                 <div className="w-1.5 h-6 bg-emerald-500 rounded-full" />
                 <span className="text-[13px] font-black text-emerald-500 uppercase tracking-[0.3em]">03. 프로 연출 및 편집 (Production)</span>
              </div>
            </div>
            <GuideItem 
              icon={<Camera size={24} className="text-white" />}
              title="정밀 카메라 컨트롤"
              description="샷 사이즈(CU, WS 등)와 앵글을 직접 선택하세요. AI가 실제 촬영장의 촬영 감독처럼 정확한 구도로 장면을 묘사해줍니다."
              color="bg-emerald-600/20 shadow-emerald-600/10"
            />
            <GuideItem 
              icon={<MonitorPlay size={24} className="text-white" />}
              title="시네마틱 영상 스튜디오"
              description="각 씬의 [스튜디오] 버튼을 누르면 Veo 3.1 엔진을 통해 해당 장면을 역동적인 5초 영상으로 생성할 수 있습니다."
              color="bg-emerald-600/20 shadow-emerald-600/10"
            />
            <GuideItem 
              icon={<Download size={24} className="text-white" />}
              title="데이터 통합 내보내기"
              description="작업이 완료되면 엑셀, JSON, 이미지 압축팩(.zip)으로 프로젝트를 백업하세요. 언제든지 다시 불러와 작업을 이어갈 수 있습니다."
              color="bg-emerald-600/20 shadow-emerald-600/10"
            />
          </div>

          <div className="bg-orange-600/5 border border-orange-500/20 p-8 rounded-[32px] flex items-start space-x-5 shadow-inner">
             <div className="p-3 bg-orange-600/20 rounded-xl text-orange-500 flex-shrink-0">
               <Info size={24} />
             </div>
             <div>
                <p className="text-[15px] font-black text-white uppercase tracking-tight">프로 팁 (Pro Tip)</p>
                <p className="text-[13px] text-stone-400 font-bold mt-2 leading-relaxed">
                  [이미지 생성] 전용 퀵 팝업과 [영상 생성] 퀵 팝업을 활용하여 시나리오와 별개로 자유로운 창작 연습을 할 수 있습니다. 
                  고화질 결과를 위해 모든 텍스트 필드는 되도록 **상세하게** 작성하는 것이 좋습니다.
                </p>
             </div>
          </div>
        </div>

        {/* Footer Section */}
        <div className="p-10 bg-stone-950/50 flex justify-center border-t border-stone-800 relative">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-orange-500/5 pointer-events-none" />
          <button 
            onClick={onClose}
            className="w-full max-w-md py-6 bg-gradient-to-r from-orange-600 to-orange-500 text-white rounded-[32px] font-black text-xl uppercase tracking-tighter flex items-center justify-center space-x-4 hover:from-orange-500 hover:to-orange-400 transition-all shadow-2xl shadow-orange-600/20 active:scale-[0.98] border border-orange-400/30"
          >
            <CheckCircle size={28} className="stroke-[3]" />
            <span>가이드 확인 완료</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserGuideModal;
