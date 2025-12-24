
import React from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, maxWidth = 'max-w-lg' }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center p-0 md:p-6 animate-fade-in overflow-hidden">
      {/* Liquid-glass overlay */}
      <div 
        className="absolute inset-0 bg-white/30 dark:bg-black/50 backdrop-blur-2xl transition-opacity duration-500"
        onClick={onClose}
      />
      
      {/* Liquid Glass Panel */}
      <div 
        className={`relative liquid-glass rounded-t-[50px] md:rounded-[80px] w-full md:w-auto ${maxWidth} animate-bloom flex flex-col max-h-[90dvh] md:max-h-[95dvh]`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle for mobile view */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-16 h-1.5 bg-emerald-500/20 rounded-full md:hidden z-10" />
        
        {/* Header */}
        <div className="flex items-center justify-between px-10 py-10 border-b border-black/5 flex-shrink-0 bg-white/20 dark:bg-black/10 backdrop-blur-md rounded-t-[30px] md:rounded-t-[60px]">
          <h3 className="text-3xl md:text-4xl font-black text-emerald-950 dark:text-emerald-50 flex items-center gap-4 italic tracking-tighter uppercase leading-none">
            {title}
          </h3>
          <button 
            onClick={onClose}
            className="text-emerald-900/40 hover:text-rose-500 dark:text-white/40 dark:hover:text-rose-400 transition-all p-4 rounded-3xl hover:bg-rose-50 dark:hover:bg-rose-500/10 flex-shrink-0"
          >
            <X size={32} strokeWidth={4} />
          </button>
        </div>

        {/* Content */}
        <div className="p-8 md:p-14 overflow-y-auto overscroll-contain pb-safe custom-scrollbar flex-1">
          {children}
        </div>
        
        {/* Bottom decorative bar */}
        <div className="h-6 w-full bg-gradient-to-r from-emerald-500/5 via-teal-500/10 to-emerald-500/5 rounded-b-[30px] md:rounded-b-[60px] opacity-30 flex-shrink-0"></div>
      </div>
    </div>
  );
};

export default Modal;
