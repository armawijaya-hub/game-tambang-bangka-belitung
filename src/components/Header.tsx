import React, { useState, useEffect } from 'react';
import { MapPin, Pickaxe, Wallet, Coins, ShoppingBag, User as UserIcon, LogIn, LogOut, Gift, Zap, Sparkles, Award } from 'lucide-react';
import { WalletState, DailyBonusState, PlayerLevelProgress } from '../types';
import { User } from 'firebase/auth';
import { getTodayDateString } from '../data/dailyBonus';

interface HeaderProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  wallet: WalletState;
  selectedSiteName?: string;
  currentUser?: User | null;
  dailyBonusState?: DailyBonusState;
  playerLevelProgress?: PlayerLevelProgress;
  onOpenDailyBonusModal?: () => void;
  onOpenAuthModal?: () => void;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  wallet,
  selectedSiteName,
  currentUser,
  dailyBonusState,
  playerLevelProgress,
  onOpenDailyBonusModal,
  onOpenAuthModal,
  onLogout,
}) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const todayStr = getTodayDateString();
  const isClaimedToday = dailyBonusState?.lastClaimDate === todayStr;
  const isSpeedBoostActive = Boolean(
    dailyBonusState?.speedBoostExpiresAt && dailyBonusState.speedBoostExpiresAt > now
  );
  const remainingBoostMs = isSpeedBoostActive
    ? Math.max(0, (dailyBonusState?.speedBoostExpiresAt || 0) - now)
    : 0;

  const formatBoostTime = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <header className="bg-slate-900/90 border-b border-slate-800 p-3 sticky top-0 z-40 backdrop-blur-md">
      {/* Brand & Wallet Pills & Auth Info - Responsive No-Clipping Layout */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-600 via-amber-500 to-yellow-400 p-0.5 shadow-lg shadow-amber-500/20 shrink-0">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Pickaxe className="w-4 h-4 text-amber-400" />
            </div>
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-100 leading-none flex items-center gap-1.5 whitespace-nowrap">
              <span>TIMAH Bangka Belitung</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono shrink-0">
                ERC-20
              </span>
            </h1>
            <p className="text-[10px] text-slate-400 mt-0.5 truncate">
              {selectedSiteName ? `📍 ${selectedSiteName}` : 'Pilih Deposit di Peta'}
            </p>
          </div>
        </div>

        {/* User Account, Level, Daily Bonus, & Wallet Balance Buttons (No-clipping Flex Wrap) */}
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          {/* Player Level Badge */}
          {playerLevelProgress && (
            <button
              id="header-player-level-btn"
              type="button"
              onClick={() => onTabChange('profile')}
              className="flex items-center gap-1.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-amber-500/50 px-2.5 py-1 rounded-full text-[10px] font-mono transition-all group shrink-0 whitespace-nowrap"
              title={`Level ${playerLevelProgress.level}: ${playerLevelProgress.title} (${playerLevelProgress.currentSessions} Sesi Selesai)`}
            >
              <Award className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform shrink-0" />
              <div className="flex items-center gap-1">
                <span className="font-bold text-amber-300">Lv.{playerLevelProgress.level}</span>
                <span className="text-[9px] text-slate-300 hidden md:inline max-w-[95px] truncate">
                  {playerLevelProgress.title}
                </span>
              </div>
              {!playerLevelProgress.isMaxLevel && (
                <div
                  className="w-10 h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-700/70 hidden sm:block"
                  title={`${playerLevelProgress.progressPercent}% menuju Lv.${playerLevelProgress.nextLevel}`}
                >
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all duration-300"
                    style={{ width: `${playerLevelProgress.progressPercent}%` }}
                  />
                </div>
              )}
            </button>
          )}

          {/* Daily Bonus Quick Access Button */}
          {onOpenDailyBonusModal && (
            <button
              id="header-daily-bonus-btn"
              type="button"
              onClick={onOpenDailyBonusModal}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold transition-all relative shrink-0 whitespace-nowrap ${
                isSpeedBoostActive
                  ? 'bg-gradient-to-r from-cyan-500/20 to-slate-900 border border-cyan-500/50 text-cyan-300 shadow-md shadow-cyan-500/20 animate-pulse'
                  : !isClaimedToday
                  ? 'bg-gradient-to-r from-amber-500/20 to-slate-900 border border-amber-500/60 text-amber-300 shadow-md shadow-amber-500/20 ring-1 ring-amber-500/40'
                  : 'bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-slate-300'
              }`}
              title={
                isSpeedBoostActive
                  ? `Speed Boost Aktif: ${formatBoostTime(remainingBoostMs)}`
                  : !isClaimedToday
                  ? 'Bonus Login Harian Siap Diklaim!'
                  : 'Buka Status Bonus Harian'
              }
            >
              {isSpeedBoostActive ? (
                <>
                  <Zap className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="font-mono text-[9px] text-cyan-200">
                    {dailyBonusState?.speedMultiplier || 1.3}x [{formatBoostTime(remainingBoostMs)}]
                  </span>
                </>
              ) : (
                <>
                  <Gift className={`w-3.5 h-3.5 shrink-0 ${!isClaimedToday ? 'text-amber-400 animate-bounce' : 'text-slate-400'}`} />
                  <span>Bonus</span>
                  {!isClaimedToday && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0"></span>
                  )}
                </>
              )}
            </button>
          )}

          {/* Firebase User Authentication Button */}
          {currentUser ? (
            <button
              type="button"
              onClick={() => onTabChange('profile')}
              className="flex items-center gap-1.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 px-2.5 py-1 rounded-full text-[10px] text-slate-200 font-mono transition-all shrink-0 whitespace-nowrap"
              title="Buka Profil Penambang"
            >
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></div>
              <span className="font-bold text-amber-300">
                {currentUser.displayName || currentUser.email?.split('@')[0] || 'Penambang'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onTabChange('profile')}
              className="flex items-center gap-1 bg-amber-500 hover:bg-amber-400 text-slate-950 px-2.5 py-1 rounded-full text-[10px] font-bold shadow-md shadow-amber-500/20 transition-all active:scale-95 shrink-0 whitespace-nowrap"
            >
              <LogIn className="w-3 h-3 shrink-0" />
              <span>Masuk</span>
            </button>
          )}

          {/* Wallet Balance Badge */}
          <button
            onClick={() => onTabChange('wallet')}
            className="flex items-center gap-1.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 px-2.5 py-1 rounded-full transition-all group shrink-0 whitespace-nowrap"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform shrink-0" />
            <div className="text-right">
              <div className="text-[11px] font-bold text-amber-300 font-mono leading-none">
                {parseFloat(wallet.timahBalance || '0').toLocaleString('id-ID', { maximumFractionDigits: 1 })} {wallet.tokenSymbol || 'TIMAH'}
              </div>
              <div className="text-[9px] text-slate-400 font-mono leading-tight">
                {wallet.address.substring(0, 6)}...{wallet.address.substring(wallet.address.length - 4)}
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Navigation Tabs (5 tabs: Peta, Bor, Toko, Dompet, Profil) */}
      <nav className="grid grid-cols-5 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800/80 text-[10px] sm:text-[11px] font-medium">
        <button
          onClick={() => onTabChange('map')}
          className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-1.5 px-0.5 rounded-lg transition-all ${
            activeTab === 'map'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>Peta</span>
        </button>

        <button
          onClick={() => onTabChange('drill')}
          className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-1.5 px-0.5 rounded-lg transition-all relative ${
            activeTab === 'drill'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Pickaxe className="w-3.5 h-3.5" />
          <span>Bor</span>
          <span className="absolute -top-1 -right-0.5 w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping"></span>
        </button>

        <button
          onClick={() => onTabChange('shop')}
          className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-1.5 px-0.5 rounded-lg transition-all ${
            activeTab === 'shop'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Toko</span>
        </button>

        <button
          onClick={() => onTabChange('wallet')}
          className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-1.5 px-0.5 rounded-lg transition-all ${
            activeTab === 'wallet'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Wallet className="w-3.5 h-3.5" />
          <span>Dompet</span>
        </button>

        <button
          onClick={() => onTabChange('profile')}
          className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-1.5 px-0.5 rounded-lg transition-all ${
            activeTab === 'profile'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <UserIcon className="w-3.5 h-3.5" />
          <span>Profil</span>
        </button>
      </nav>
    </header>
  );
};
