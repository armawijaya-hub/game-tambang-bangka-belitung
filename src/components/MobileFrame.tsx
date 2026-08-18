import React, { useState, useEffect } from 'react';
import { Smartphone, Monitor, Battery, Wifi, Signal, Clock, ArrowLeft, Circle, Square } from 'lucide-react';

interface MobileFrameProps {
  children: React.ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export const MobileFrame: React.FC<MobileFrameProps> = ({ children, activeTab, onTabChange }) => {
  const [isMobileMode, setIsMobileMode] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
    };
    updateClock();
    const timer = setInterval(updateClock, 10000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-start p-2 sm:p-4 font-sans selection:bg-amber-500 selection:text-slate-950">
      {/* Top Bar Bar Mode Toggle */}
      <div className="w-full max-w-4xl flex items-center justify-between mb-3 px-3 py-2 bg-slate-900/80 border border-slate-800 rounded-xl backdrop-blur-md shadow-lg text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="font-semibold text-slate-200">TIMAH ERC-20 Faucet Mobile App</span>
          <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono text-[10px]">
            Sepolia Testnet
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMobileMode(true)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all font-medium ${
              isMobileMode
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Frame HP Android</span>
          </button>
          <button
            onClick={() => setIsMobileMode(false)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all font-medium ${
              !isMobileMode
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Layar Penuh</span>
          </button>
        </div>
      </div>

      {/* Main App Canvas / Device Wrapper */}
      <div
        className={`transition-all duration-300 w-full ${
          isMobileMode
            ? 'max-w-[430px] my-auto bg-slate-900 rounded-[42px] border-[10px] border-slate-800 shadow-[0_0_50px_rgba(0,0,0,0.8)] ring-1 ring-slate-700/50 overflow-hidden flex flex-col min-h-[820px] max-h-[90vh]'
            : 'max-w-5xl bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden min-h-[800px] flex flex-col'
        }`}
      >
        {/* Smartphone Status Bar (When in mobile frame) */}
        {isMobileMode && (
          <div className="bg-slate-950 text-slate-300 px-6 pt-2 pb-1.5 flex items-center justify-between text-[11px] font-mono border-b border-slate-800/50 select-none z-50">
            <div className="flex items-center gap-1 font-semibold text-slate-200">
              <Clock className="w-3 h-3 text-amber-400" />
              <span>{currentTime || '12:00'}</span>
            </div>

            {/* Camera Hole Notch */}
            <div className="w-16 h-3.5 bg-slate-900 rounded-full flex items-center justify-center gap-1.5 border border-slate-800 shadow-inner">
              <div className="w-2 h-2 rounded-full bg-slate-950 border border-slate-800"></div>
              <div className="w-1 h-1 rounded-full bg-blue-900/80"></div>
            </div>

            <div className="flex items-center gap-2 text-slate-400">
              <Signal className="w-3 h-3 text-emerald-400" />
              <Wifi className="w-3 h-3 text-amber-400" />
              <div className="flex items-center gap-0.5">
                <span className="text-[10px]">98%</span>
                <Battery className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400/20" />
              </div>
            </div>
          </div>
        )}

        {/* Inner App Content Container */}
        <div className="flex-1 flex flex-col overflow-y-auto custom-scrollbar relative bg-slate-950">
          {children}
        </div>

        {/* Android Softkey Navigation Bar (When in mobile frame) */}
        {isMobileMode && (
          <div className="bg-slate-950 border-t border-slate-800/80 px-8 py-2 flex items-center justify-around text-slate-500 z-50 select-none">
            <button
              onClick={() => {
                if (activeTab === 'drill') onTabChange('map');
                else if (activeTab === 'wallet' || activeTab === 'profile' || activeTab === 'shop') onTabChange('map');
              }}
              className="p-2 rounded-full hover:bg-slate-800/50 hover:text-slate-300 transition-colors"
              title="Kembali"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => onTabChange('map')}
              className="p-2 rounded-full hover:bg-slate-800/50 hover:text-amber-400 transition-colors"
              title="Beranda"
            >
              <Circle className="w-4 h-4 fill-slate-800" />
            </button>
            <button
              onClick={() => onTabChange('wallet')}
              className="p-2 rounded-full hover:bg-slate-800/50 hover:text-slate-300 transition-colors"
              title="Aplikasi Aktif"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
