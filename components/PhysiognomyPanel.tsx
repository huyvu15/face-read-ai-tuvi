import React, { useEffect, useState } from 'react';
import { BiometricAnalysis } from '../types';

interface PhysiognomyPanelProps {
  data: BiometricAnalysis | null;
  isVisible: boolean;
  onClose?: () => void;
}

const PhysiognomyPanel: React.FC<PhysiognomyPanelProps> = ({ data, isVisible, onClose }) => {
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => setShowContent(true), 300);
      return () => clearTimeout(timer);
    } else {
      setShowContent(false);
    }
  }, [isVisible]);

  if (!data) return null;

  return (
    <div className={`fixed 
      z-[70] 
      bg-black/95 
      backdrop-blur-xl
      transition-transform duration-500 ease-out cubic-bezier(0.4, 0, 0.2, 1)
      
      /* MOBILE STYLES: Bottom Sheet */
      inset-x-0 bottom-0 h-[85vh] w-full 
      rounded-t-3xl border-t border-cyan-500/50
      flex flex-col
      ${isVisible ? 'translate-y-0' : 'translate-y-full'}

      /* DESKTOP STYLES: Right Sidebar (Resets mobile styles) */
      /* CRITICAL FIX: md:left-auto resets the left:0 from inset-x-0 */
      md:inset-y-0 md:right-0 md:left-auto md:h-full md:w-96 
      md:rounded-none md:border-l md:border-t-0 
      md:translate-y-0 
      ${isVisible ? 'md:translate-x-0' : 'md:translate-x-full'}

      shadow-[-10px_0_30px_rgba(0,0,0,0.9)]
    `}>
      {/* Drag Handle for Mobile Visual Cue */}
      <div className="w-full flex justify-center pt-3 pb-1 md:hidden">
        <div className="w-12 h-1.5 bg-cyan-900/50 rounded-full"></div>
      </div>

      {/* Header Background Effect */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-20 rounded-t-3xl md:rounded-none">
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-pink-500 rounded-full blur-[100px] translate-y-1/2 -translate-x-1/2"></div>
      </div>

      <div className={`relative px-6 pb-6 pt-2 md:pt-12 text-cyan-50 flex flex-col gap-6 h-full transition-opacity duration-500 ${showContent ? 'opacity-100' : 'opacity-0'}`}>
        {/* Header and Close Button */}
        <div className="flex justify-between items-start border-b border-cyan-500/50 pb-4 shrink-0">
          <div>
            <h2 className="text-xl md:text-2xl font-bold font-tech text-cyan-400 tracking-widest uppercase mb-1 shadow-cyan-500/50 drop-shadow-sm">
              TỬ VI SỐ HÓA
            </h2>
            <p className="text-[10px] md:text-xs text-cyan-600 font-mono tracking-wider">
              PHÂN TÍCH NHÂN TƯỚNG HỌC v2.5
            </p>
          </div>
          {onClose && (
            <button 
              onClick={onClose}
              // Hide internal close button on desktop since we have the main toggle button
              className="p-2 -mr-2 text-cyan-500 hover:text-white hover:bg-cyan-900/50 rounded-full transition-colors md:hidden"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8 md:w-6 md:h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Content Blocks - Using Inter font for better Vietnamese reading */}
        <div className="space-y-6 font-sans overflow-y-auto flex-1 pr-2 custom-scrollbar">
          
          {/* Cung Quan Lộc */}
          <div className="bg-cyan-950/40 p-4 rounded-lg border border-cyan-500/20 hover:border-cyan-400/50 transition-colors group">
            <h3 className="text-sm font-bold font-tech text-cyan-300 mb-2 flex items-center gap-2">
              <span className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse shadow-[0_0_5px_#22d3ee]"></span>
              THIÊN ĐÌNH (SỰ NGHIỆP)
            </h3>
            <p className="text-gray-300 text-sm leading-relaxed font-sans group-hover:text-white transition-colors text-justify">
              {data.fortune.thienDinh}
            </p>
          </div>

          {/* Cung Tài Bạch */}
          <div className="bg-cyan-950/40 p-4 rounded-lg border border-cyan-500/20 hover:border-cyan-400/50 transition-colors group">
            <h3 className="text-sm font-bold font-tech text-yellow-300 mb-2 flex items-center gap-2">
              <span className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse shadow-[0_0_5px_#facc15]"></span>
              TÀI BẠCH (TIỀN TÀI)
            </h3>
            <p className="text-gray-300 text-sm leading-relaxed font-sans group-hover:text-white transition-colors text-justify">
              {data.fortune.taiBach}
            </p>
          </div>

          {/* Cung Phu Thê */}
          <div className="bg-cyan-950/40 p-4 rounded-lg border border-cyan-500/20 hover:border-cyan-400/50 transition-colors group">
            <h3 className="text-sm font-bold font-tech text-pink-400 mb-2 flex items-center gap-2">
              <span className="w-2 h-2 bg-pink-500 rounded-full animate-pulse shadow-[0_0_5px_#ec4899]"></span>
              PHU THÊ (TÌNH DUYÊN)
            </h3>
            <p className="text-gray-300 text-sm leading-relaxed font-sans group-hover:text-white transition-colors text-justify">
              {data.fortune.phuThe}
            </p>
          </div>

          {/* Tổng Quan */}
          <div className="mt-4 pt-4 border-t border-dashed border-cyan-800 pb-8">
            <h3 className="text-lg font-bold font-tech text-white mb-3 text-center uppercase tracking-wider drop-shadow-lg">
              LỜI PHÁN TỔNG KẾT
            </h3>
            <div className="bg-gradient-to-br from-cyan-900/60 to-purple-900/60 p-5 rounded-xl border border-white/10 text-center relative overflow-hidden shadow-inner">
               <span className="absolute top-2 left-2 text-4xl text-white/10 font-serif leading-none">“</span>
               <p className="text-cyan-50 italic font-medium relative z-10 font-sans leading-relaxed">
                 {data.fortune.tongQuan}
               </p>
               <span className="absolute bottom-0 right-2 text-4xl text-white/10 font-serif leading-none">”</span>
            </div>
          </div>
          
        </div>

        {/* Footer Decoration */}
        <div className="mt-auto pt-2 pb-4 text-center opacity-50 md:pb-0">
          <div className="flex justify-center gap-1 mb-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="w-1 h-3 bg-cyan-500/50 rounded-full animate-[pulse_1s_ease-in-out_infinite]" style={{animationDelay: `${i * 0.1}s`}}></div>
            ))}
          </div>
          <p className="text-[10px] font-tech uppercase tracking-[0.2em] text-cyan-600">
            Cyber Destiny System
          </p>
        </div>
      </div>
    </div>
  );
};

export default PhysiognomyPanel;