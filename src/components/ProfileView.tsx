import React from 'react';
import { User } from 'firebase/auth';
import { WalletState, FaucetServerStatus, TxAuditLog, InventoryState, DailyBonusState, DrillingHistoryRecord, PurchaseRecord, PlayerLevelProgress } from '../types';
import { DRILL_BITS } from '../data/equipment';
import { getTodayDateString } from '../data/dailyBonus';
import { PLAYER_LEVEL_TIERS, calculatePlayerLevel } from '../data/playerLevel';
import {
  User as UserIcon, LogIn, LogOut, Sparkles, ShieldCheck, Activity,
  Server, Zap, CheckCircle2, Cpu, Key, Database, RefreshCw, Copy, Check,
  ExternalLink, ArrowUpRight, Wrench, Shield, CheckCircle, Gift, Flame, Clock, Coins,
  ShoppingBag, History as HistoryIcon, Fuel, Compass, AlertTriangle, Award, Lock, Unlock, ChevronRight, Layers, Crown, Target,
  ChevronDown, ChevronUp, Info
} from 'lucide-react';

interface ProfileViewProps {
  currentUser: User | null;
  wallet: WalletState;
  inventory: InventoryState;
  dailyBonusState?: DailyBonusState;
  drillingHistory?: DrillingHistoryRecord[];
  purchaseHistory?: PurchaseRecord[];
  playerLevelProgress?: PlayerLevelProgress;
  onOpenDailyBonusModal?: () => void;
  faucetStatus: FaucetServerStatus | null;
  txLogs: TxAuditLog[];
  onOpenAuthModal: (mode?: 'login' | 'register') => void;
  onLogout: () => void;
  onRefreshData: () => void;
  onNavigateToWallet?: () => void;
  onNavigateToShop?: () => void;
  onNavigateToMap?: () => void;
  isGodMode?: boolean;
  onToggleGodMode?: (enabled?: boolean) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  currentUser,
  wallet,
  inventory,
  dailyBonusState,
  drillingHistory = [],
  purchaseHistory = [],
  playerLevelProgress: passedLevelProgress,
  onOpenDailyBonusModal,
  faucetStatus,
  txLogs,
  onOpenAuthModal,
  onLogout,
  onRefreshData,
  onNavigateToWallet,
  onNavigateToShop,
  onNavigateToMap,
  isGodMode = false,
  onToggleGodMode,
}) => {
  const [copiedUid, setCopiedUid] = React.useState(false);
  const [copiedWallet, setCopiedWallet] = React.useState(false);
  const [selectedTierDetail, setSelectedTierDetail] = React.useState<number | null>(null);
  const [showAllTiers, setShowAllTiers] = React.useState(false);

  const levelProgress = passedLevelProgress || calculatePlayerLevel(drillingHistory.length);

  const todayStr = getTodayDateString();
  const isClaimedToday = dailyBonusState?.lastClaimDate === todayStr;
  const isBoostActive = Boolean(
    dailyBonusState?.speedBoostExpiresAt && dailyBonusState.speedBoostExpiresAt > Date.now()
  );

  const equippedBit = DRILL_BITS.find(b => b.id === inventory.equippedBitId) || DRILL_BITS[0];
  const currentDurability = inventory.bitDurabilities?.[inventory.equippedBitId] ?? 100;

  const copyToClipboard = (text: string, type: 'uid' | 'wallet') => {
    navigator.clipboard.writeText(text);
    if (type === 'uid') {
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    } else {
      setCopiedWallet(true);
      setTimeout(() => setCopiedWallet(false), 2000);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-950 text-slate-100 p-3 space-y-3.5 overflow-y-auto custom-scrollbar">
      {/* Profil Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/40 border border-slate-800 rounded-2xl p-3.5 shadow-xl space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-600 via-amber-500 to-yellow-400 p-0.5 shadow-lg shadow-amber-500/20 shrink-0">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <UserIcon className="w-5 h-5 text-amber-400" />
              </div>
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 leading-tight flex items-center gap-1.5">
                Profil & Sistem Mode Pemain
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              </h2>
              <p className="text-[11px] text-slate-400">Mode Penambang (Cloud) vs Mode Tamu (Lokal)</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefreshData}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-amber-400 transition-all active:scale-95"
            title="Segarkan Data"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 0: DUA MODE PENGGUNA (MODE TAMU VS MODE PENAMBANG) */}
      {/* ========================================================================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-xl flex items-center justify-center border ${
              currentUser
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
            }`}>
              {currentUser ? <ShieldCheck className="w-4 h-4" /> : <Activity className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-200">Status Mode Aplikasi</h3>
              <p className="text-[10px] text-slate-400">
                {currentUser ? 'Sedang aktif sebagai Mode Penambang Resmi' : 'Sedang aktif sebagai Mode Tamu (Guest)'}
              </p>
            </div>
          </div>

          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold font-mono border ${
            currentUser
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'bg-slate-800 text-slate-400 border-slate-700'
          }`}>
            {currentUser ? '⚡ MODE PENAMBANG' : '👤 MODE TAMU'}
          </span>
        </div>

        {/* Comparison Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          {/* Mode Tamu Column */}
          <div className={`p-2.5 rounded-xl border transition-all ${
            !currentUser
              ? 'bg-slate-950/90 border-amber-500/40 ring-1 ring-amber-500/30'
              : 'bg-slate-950/40 border-slate-800 opacity-60'
          }`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-bold text-slate-300 text-[11px]">Mode Tamu</span>
              {!currentUser && (
                <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 py-0.2 rounded font-bold">
                  Aktif
                </span>
              )}
            </div>
            <ul className="space-y-1 text-[10px] text-slate-400">
              <li className="flex items-center gap-1 text-slate-300">
                <span className="text-slate-500">•</span> Reward Timah: <strong>1x (Standar)</strong>
              </li>
              <li className="flex items-center gap-1 text-slate-300">
                <span className="text-slate-500">•</span> Harga Toko: <strong>Normal</strong>
              </li>
              <li className="flex items-center gap-1 text-slate-300">
                <span className="text-slate-500">•</span> Simpan Data: <strong>Lokal Saja</strong>
              </li>
            </ul>
          </div>

          {/* Mode Penambang Column */}
          <div className={`p-2.5 rounded-xl border transition-all ${
            currentUser
              ? 'bg-gradient-to-b from-emerald-950/60 to-slate-950 border-emerald-500/50 ring-1 ring-emerald-500/40 shadow-lg'
              : 'bg-slate-950/70 border-emerald-500/30 hover:border-emerald-500/60'
          }`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-bold text-emerald-400 text-[11px] flex items-center gap-1">
                <span>Mode Penambang</span>
                <Sparkles className="w-3 h-3 text-amber-400" />
              </span>
              {currentUser ? (
                <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded font-bold">
                  Aktif
                </span>
              ) : (
                <span className="text-[9px] bg-emerald-950 text-emerald-400 px-1 py-0.2 rounded font-bold">
                  VIP
                </span>
              )}
            </div>
            <ul className="space-y-1 text-[10px] text-slate-300">
              <li className="flex items-center gap-1 text-emerald-300 font-medium">
                <span className="text-emerald-400">✓</span> Reward Timah: <strong>2x Lipat</strong>
              </li>
              <li className="flex items-center gap-1 text-emerald-300 font-medium">
                <span className="text-emerald-400">✓</span> Harga Toko: <strong>Lebih Murah (Diskon)</strong>
              </li>
              <li className="flex items-center gap-1 text-emerald-300 font-medium">
                <span className="text-emerald-400">✓</span> Simpan Data: <strong>Firestore Cloud Sync</strong>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 0.3: SISTEM LEVEL & PANGKAT PENAMBANG (SESI PENGEBORAN) */}
      {/* ========================================================================= */}
      <div id="profile-level-progression-card" className="bg-slate-900 border border-slate-800 rounded-2xl p-3 shadow-xl space-y-2.5">
        {/* Header & Quick Navigation */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 via-amber-600 to-yellow-500 text-slate-950 flex items-center justify-center font-bold shadow-md shadow-amber-500/20 shrink-0">
              <Award className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-xs font-bold text-slate-200">Sistem Level & Pangkat Penambang</h3>
                <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {drillingHistory.length} Sesi Selesai
                </span>
              </div>
              <p className="text-[10px] text-slate-400 truncate">
                Membuka titik deposit timah berdasarkan akumulasi sesi pengeboran
              </p>
            </div>
          </div>

          {onNavigateToMap && (
            <button
              id="profile-nav-map-btn"
              onClick={onNavigateToMap}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 hover:text-amber-300 border border-slate-700 text-[10px] font-bold flex items-center gap-1 transition-all shrink-0 active:scale-95"
            >
              <Compass className="w-3 h-3" />
              <span>Peta Deposit</span>
            </button>
          )}
        </div>

        {/* Current Active Rank & Level Progress */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/40 flex items-center justify-center text-amber-400 font-mono font-bold text-xs shadow-inner">
                Lv.{levelProgress.level}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-100">{levelProgress.title}</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono font-bold border border-amber-500/30">
                    {levelProgress.badge || levelProgress.currentTier?.badge}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                  <span>Akses Deposit:</span>
                  <span className={`px-1.5 py-0.2 rounded font-mono font-bold text-[9px] border ${
                    levelProgress.maxDifficultyAllowed === 'Mudah'
                      ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                      : levelProgress.maxDifficultyAllowed === 'Sedang'
                      ? 'text-sky-400 border-sky-500/30 bg-sky-500/10'
                      : levelProgress.maxDifficultyAllowed === 'Keras'
                      ? 'text-amber-400 border-amber-500/30 bg-amber-500/10'
                      : 'text-rose-400 border-rose-500/30 bg-rose-500/10'
                  }`}>
                    Maks {levelProgress.maxDifficultyAllowed || 'Mudah'}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-right font-mono text-[10px]">
              <span className="text-slate-400 block">Progress Level:</span>
              <span className="text-amber-300 font-bold">
                {levelProgress.isMaxLevel
                  ? '⭐ Level Maksimal'
                  : `${levelProgress.sessionsNeededForNextLevel ?? levelProgress.sessionsNeededForNext ?? 0} sesi lagi ke Lv.${levelProgress.nextLevel}`}
              </span>
            </div>
          </div>

          {/* Compact Level Progress Bar */}
          <div className="space-y-1 pt-0.5">
            <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden border border-slate-800">
              <div
                className="bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${levelProgress.progressPercent}%` }}
              />
            </div>
            {!levelProgress.isMaxLevel && (
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>Lv.{levelProgress.level} ({levelProgress.sessionsForCurrentLevel ?? levelProgress.currentTier?.minSessions ?? 0} sesi)</span>
                <span>{levelProgress.progressPercent}%</span>
                <span>Lv.{levelProgress.nextLevel} ({levelProgress.sessionsForNextLevel ?? levelProgress.nextTier?.minSessions ?? 0} sesi)</span>
              </div>
            )}
          </div>

          {/* Integrated 10-Level Mini Stepper */}
          <div className="pt-1.5 border-t border-slate-800/80 space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-mono text-slate-400 flex items-center gap-1">
                <Layers className="w-3 h-3 text-amber-400" />
                Jenjang 10 Level & Syarat Sesi:
              </span>
              <button
                type="button"
                onClick={() => setShowAllTiers(prev => !prev)}
                className="text-amber-400 hover:text-amber-300 font-mono font-bold flex items-center gap-0.5 transition-colors"
              >
                <span>{showAllTiers ? 'Tutup Rincian' : 'Lihat Semua'}</span>
                {showAllTiers ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            </div>

            {/* 10-Level Interactive Horizontal Stepper */}
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1 font-mono">
              {PLAYER_LEVEL_TIERS.map((tier) => {
                const isUnlocked = levelProgress.level >= tier.level;
                const isCurrent = levelProgress.level === tier.level;
                const isSelected = selectedTierDetail === tier.level;

                const diffDotColor =
                  tier.maxDifficultyAllowed === 'Mudah'
                    ? 'bg-emerald-400'
                    : tier.maxDifficultyAllowed === 'Sedang'
                    ? 'bg-sky-400'
                    : tier.maxDifficultyAllowed === 'Keras'
                    ? 'bg-amber-400'
                    : 'bg-rose-400';

                return (
                  <button
                    key={tier.level}
                    type="button"
                    title={`Lv.${tier.level} ${tier.title} (${tier.minSessions} Sesi, Akses: ${tier.maxDifficultyAllowed})`}
                    onClick={() => setSelectedTierDetail(isSelected ? null : tier.level)}
                    className={`h-7 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 border transition-all active:scale-95 relative ${
                      isCurrent
                        ? 'bg-amber-500 text-slate-950 border-amber-300 ring-2 ring-amber-500/40 shadow-md'
                        : isSelected
                        ? 'bg-slate-800 text-amber-300 border-amber-500/60 ring-1 ring-amber-500/30'
                        : isUnlocked
                        ? 'bg-slate-900/90 text-slate-200 border-slate-700/80 hover:bg-slate-800'
                        : 'bg-slate-950 text-slate-500 border-slate-800/60 hover:text-slate-400'
                    }`}
                  >
                    <span>{tier.level}</span>
                    <span className={`w-1.5 h-1.5 rounded-full ${diffDotColor}`} />
                    {isUnlocked && !isCurrent && (
                      <span className="text-[8px] text-emerald-400">✓</span>
                    )}
                    {!isUnlocked && (
                      <Lock className="w-2 h-2 text-slate-600" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Level Quick Preview Card */}
            {selectedTierDetail && (() => {
              const targetTier = PLAYER_LEVEL_TIERS.find(t => t.level === selectedTierDetail);
              if (!targetTier) return null;
              const isUnlocked = levelProgress.level >= targetTier.level;
              const isCurrent = levelProgress.level === targetTier.level;

              return (
                <div className="mt-1.5 p-2 bg-slate-900/90 border border-slate-700/70 rounded-lg text-[10px] space-y-1.5 animate-in fade-in">
                  <div className="flex items-center justify-between gap-1 flex-wrap">
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className="text-amber-400 font-mono">Lv.{targetTier.level}</span>
                      <span className="text-slate-200">{targetTier.title}</span>
                      {isCurrent ? (
                        <span className="text-[8px] bg-amber-500/30 text-amber-300 px-1 py-0.2 rounded font-bold">
                          PANGKAT AKTIF
                        </span>
                      ) : isUnlocked ? (
                        <span className="text-[8px] bg-emerald-500/20 text-emerald-300 px-1 py-0.2 rounded font-bold">
                          TERBUKA
                        </span>
                      ) : (
                        <span className="text-[8px] bg-slate-800 text-slate-400 px-1 py-0.2 rounded font-bold flex items-center gap-0.5">
                          <Lock className="w-2.5 h-2.5" /> BUTUH {targetTier.minSessions} SESI
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedTierDetail(null)}
                      className="text-slate-400 hover:text-slate-200 text-[9px] px-1 py-0.2"
                    >
                      ✕ Tutup
                    </button>
                  </div>

                  <p className="text-slate-300 font-sans text-[10px] leading-tight">
                    {targetTier.description}
                  </p>

                  <div className="flex items-center gap-3 font-mono text-[9px] text-slate-400 pt-0.5">
                    <span>Syarat: <strong className="text-slate-200">{targetTier.minSessions} Sesi Bor</strong></span>
                    <span>Deposit: <strong className="text-amber-300">Maks {targetTier.maxDifficultyAllowed}</strong></span>
                  </div>

                  {targetTier.perks && targetTier.perks.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5 font-mono text-[9px]">
                      {targetTier.perks.map((p, idx) => (
                        <span key={idx} className="bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800 text-slate-300 flex items-center gap-1">
                          <span className="text-emerald-400">✓</span> {p}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Collapsible Complete 10-Level List */}
            {showAllTiers && (
              <div className="mt-2 pt-2 border-t border-slate-800 space-y-1 max-h-48 overflow-y-auto pr-0.5 custom-scrollbar">
                {PLAYER_LEVEL_TIERS.map((tier) => {
                  const isUnlocked = levelProgress.level >= tier.level;
                  const isCurrent = levelProgress.level === tier.level;

                  return (
                    <div
                      key={tier.level}
                      onClick={() => setSelectedTierDetail(tier.level)}
                      className={`flex items-center justify-between p-1.5 rounded-lg border text-[10px] font-mono cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-amber-500/10 border-amber-500/50 text-amber-300'
                          : isUnlocked
                          ? 'bg-slate-950/60 border-slate-800/80 text-slate-300 hover:bg-slate-900'
                          : 'bg-slate-950/30 border-slate-800/40 text-slate-500 hover:text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold w-6">Lv.{tier.level}</span>
                        <span className="font-sans font-bold text-slate-200 truncate">{tier.title}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-[9px]">
                        <span>{tier.minSessions} Sesi</span>
                        <span className={`px-1 rounded border ${
                          tier.maxDifficultyAllowed === 'Mudah' ? 'text-emerald-400 border-emerald-500/30' :
                          tier.maxDifficultyAllowed === 'Sedang' ? 'text-sky-400 border-sky-500/30' :
                          tier.maxDifficultyAllowed === 'Keras' ? 'text-amber-400 border-amber-500/30' :
                          'text-rose-400 border-rose-500/30'
                        }`}>
                          {tier.maxDifficultyAllowed}
                        </span>
                        {isUnlocked ? (
                          <Unlock className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Lock className="w-3 h-3 text-slate-600" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 0.5: BONUS LOGIN HARIAN & 7-DAY STREAK (FIRESTORE SYNC) */}
      {/* ========================================================================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-slate-950 flex items-center justify-center font-bold shadow-md shadow-amber-500/20">
              <Gift className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-xs font-bold text-slate-200">Bonus Login Harian & Streak</h3>
                <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Firestore
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Klaim reward token TIMAH harian dan peroleh peningkatan kecepatan laju bor
              </p>
            </div>
          </div>

          {onOpenDailyBonusModal && (
            <button
              id="profile-open-daily-bonus-btn"
              onClick={onOpenDailyBonusModal}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow ${
                !isClaimedToday
                  ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-amber-500/25 ring-2 ring-amber-500/40 animate-pulse'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
              }`}
            >
              <Gift className="w-3.5 h-3.5" />
              <span>{!isClaimedToday ? 'Klaim Bonus Hari Ini' : 'Lihat Jadwal 7-Hari'}</span>
            </button>
          )}
        </div>

        {/* Streak Stats HUD Grid */}
        <div className="grid grid-cols-3 gap-2">
          {/* Streak Days */}
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
            <div className="flex items-center justify-center gap-1 text-amber-400 mb-0.5">
              <Flame className="w-3.5 h-3.5" />
              <span className="text-[10px] font-medium text-slate-400">Current Streak</span>
            </div>
            <div className="font-mono text-base font-bold text-amber-300">
              {dailyBonusState?.streakDays || 0} <span className="text-xs text-slate-400 font-normal">Hari</span>
            </div>
          </div>

          {/* Total Claimed Count */}
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
            <div className="flex items-center justify-center gap-1 text-emerald-400 mb-0.5">
              <CheckCircle className="w-3.5 h-3.5" />
              <span className="text-[10px] font-medium text-slate-400">Total Klaim</span>
            </div>
            <div className="font-mono text-base font-bold text-emerald-300">
              {dailyBonusState?.totalClaimedCount || 0} <span className="text-xs text-slate-400 font-normal">Kali</span>
            </div>
          </div>

          {/* Speed Boost Status */}
          <div className={`p-2.5 rounded-xl border text-center transition-all ${
            isBoostActive
              ? 'bg-cyan-950/40 border-cyan-500/50 shadow-md shadow-cyan-950/30'
              : 'bg-slate-950 border-slate-800'
          }`}>
            <div className="flex items-center justify-center gap-1 text-cyan-400 mb-0.5">
              <Zap className="w-3.5 h-3.5" />
              <span className="text-[10px] font-medium text-slate-400">Speed Boost</span>
            </div>
            <div className="font-mono text-xs font-bold text-cyan-300">
              {isBoostActive ? (
                <span className="text-cyan-300 animate-pulse">
                  {dailyBonusState?.speedMultiplier || 1.3}x Aktif
                </span>
              ) : (
                <span className="text-slate-500">Standar (1.0x)</span>
              )}
            </div>
          </div>
        </div>

        {/* Claim History mini bar if available */}
        {dailyBonusState?.history && dailyBonusState.history.length > 0 && (
          <div className="pt-2 border-t border-slate-800/80">
            <div className="text-[10px] text-slate-400 font-medium mb-1.5 flex items-center justify-between">
              <span>Riwayat Klaim Terakhir:</span>
              <span className="font-mono text-slate-500">{dailyBonusState.history.length} catatan</span>
            </div>
            <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
              {dailyBonusState.history.slice(0, 3).map((hist, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between bg-slate-950/60 px-2 py-1 rounded-lg border border-slate-800/60 text-[10px] font-mono"
                >
                  <span className="text-slate-400">{hist.date} (Hari {hist.day})</span>
                  <div className="flex items-center gap-2">
                    <span className="text-amber-400 font-bold">+{hist.tokensAwarded.toFixed(1)} TIMAH</span>
                    <span className="text-cyan-400">⚡ +{hist.speedBoostMinutes}m</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* SECTION: OPSI GOD MODE (PENGUJIAN LOGIKA & PARAMETER PERMAINAN) */}
      {/* ========================================================================= */}
      <div
        id="profile-god-mode-card"
        className={`border rounded-2xl p-3.5 shadow-xl space-y-3 transition-all ${
          isGodMode
            ? 'bg-gradient-to-br from-amber-950/50 via-slate-900 to-yellow-950/40 border-amber-500/70 ring-1 ring-amber-500/50 shadow-amber-950/30'
            : 'bg-slate-900 border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-all ${
              isGodMode
                ? 'bg-amber-500/25 text-amber-300 border-amber-500/50 shadow-md shadow-amber-500/20'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}>
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-xs font-bold text-slate-100">Opsi God Mode (Pengujian Logika)</h3>
                <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold border ${
                  isGodMode
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}>
                  {isGodMode ? '⚡ AKTIF' : 'NONAKTIF'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Uji seluruh alur permainan dengan parameter mesin bor maksimal & optimal
              </p>
            </div>
          </div>

          {/* Toggle Switch Button */}
          {onToggleGodMode && (
            <button
              id="toggle-god-mode-button"
              type="button"
              onClick={() => onToggleGodMode()}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono transition-all flex items-center gap-1.5 shadow active:scale-95 ${
                isGodMode
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 shadow-amber-500/30 ring-2 ring-amber-400/50'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 hover:text-white'
              }`}
              title={isGodMode ? 'Klik untuk mematikan God Mode' : 'Klik untuk mengaktifkan God Mode'}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{isGodMode ? 'God Mode: ON' : 'God Mode: OFF'}</span>
            </button>
          )}
        </div>

        {/* Parameters Matrix Info Cards */}
        <div className="grid grid-cols-2 gap-2 text-xs font-mono">
          {/* Suhu Bor */}
          <div className={`p-2.5 rounded-xl border transition-all ${
            isGodMode
              ? 'bg-slate-950/90 border-emerald-500/40 text-emerald-300'
              : 'bg-slate-950/50 border-slate-800/80 text-slate-400'
          }`}>
            <div className="flex items-center justify-between text-[10px] mb-1">
              <span className="text-slate-400 flex items-center gap-1">
                <Flame className="w-3 h-3 text-emerald-400" />
                <span>Suhu Bor</span>
              </span>
              <span className={isGodMode ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                {isGodMode ? '25°C (Optimal)' : 'Dinamis (28°-130°C)'}
              </span>
            </div>
            <p className="text-[9px] text-slate-400 font-sans leading-tight">
              {isGodMode ? 'Bebas overheat, pendinginan optimal & zero throttling.' : 'Dapat overheat (>110°C) jika dipacu berlebihan.'}
            </p>
          </div>

          {/* Ketahanan Mata Bor */}
          <div className={`p-2.5 rounded-xl border transition-all ${
            isGodMode
              ? 'bg-slate-950/90 border-sky-500/40 text-sky-300'
              : 'bg-slate-950/50 border-slate-800/80 text-slate-400'
          }`}>
            <div className="flex items-center justify-between text-[10px] mb-1">
              <span className="text-slate-400 flex items-center gap-1">
                <Shield className="w-3 h-3 text-sky-400" />
                <span>Ketahanan Bor</span>
              </span>
              <span className={isGodMode ? 'text-sky-400 font-bold' : 'text-slate-500'}>
                {isGodMode ? '100% (Maksimal)' : 'Terkikis Batuan'}
              </span>
            </div>
            <p className="text-[9px] text-slate-400 font-sans leading-tight">
              {isGodMode ? 'HP mata bor terkunci 100%, anti aus, dan anti patah stang.' : 'Aus proporsional dan bisa patah pada formasi keras.'}
            </p>
          </div>

          {/* Bahan Bakar Solar */}
          <div className={`p-2.5 rounded-xl border transition-all ${
            isGodMode
              ? 'bg-slate-950/90 border-amber-500/40 text-amber-300'
              : 'bg-slate-950/50 border-slate-800/80 text-slate-400'
          }`}>
            <div className="flex items-center justify-between text-[10px] mb-1">
              <span className="text-slate-400 flex items-center gap-1">
                <Fuel className="w-3 h-3 text-amber-400" />
                <span>Isi Solar</span>
              </span>
              <span className={isGodMode ? 'text-amber-400 font-bold' : 'text-slate-500'}>
                {isGodMode ? '100% (Full Tank)' : 'Berkurang saat Bor'}
              </span>
            </div>
            <p className="text-[9px] text-slate-400 font-sans leading-tight">
              {isGodMode ? 'Bahan bakar tak terbatas, mesin beroperasi tanpa henti.' : 'Memerlukan idle atau bengkel jika solar habis.'}
            </p>
          </div>

          {/* Deviasi Sudut Mata Bor */}
          <div className={`p-2.5 rounded-xl border transition-all ${
            isGodMode
              ? 'bg-slate-950/90 border-cyan-500/40 text-cyan-300'
              : 'bg-slate-950/50 border-slate-800/80 text-slate-400'
          }`}>
            <div className="flex items-center justify-between text-[10px] mb-1">
              <span className="text-slate-400 flex items-center gap-1">
                <Compass className="w-3 h-3 text-cyan-400" />
                <span>Deviasi Bor</span>
              </span>
              <span className={isGodMode ? 'text-cyan-400 font-bold' : 'text-slate-500'}>
                {isGodMode ? '0.0° (Optimal)' : 'Drift ±45°'}
              </span>
            </div>
            <p className="text-[9px] text-slate-400 font-sans leading-tight">
              {isGodMode ? 'Tegak lurus sempurna, efisiensi penetrasi 100%, zero drift.' : 'Mengalami dorongan lapisan dan butuh kemudi aktif.'}
            </p>
          </div>
        </div>

        {/* Info Box */}
        <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[10px] text-slate-400 flex items-start gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Catatan Pengembang:</strong> Opsi God Mode dirancang khusus untuk mempermudah QA dan pengujian menyeluruh pada seluruh mekanisme kedalaman, formasi batuan, perolehan timah, dan smart contract tanpa hambatan fisik. Opsi ini dapat dimatikan kapan saja atau dihapus sewaktu-waktu sebelum rilis.
          </p>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: AKUN PENAMBANG FIREBASE (DAFTAR / LOGIN / DETAIL PROFIL) */}
      {/* ========================================================================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Database className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-200">Akun Penambang Firebase</h3>
              <p className="text-[10px] text-slate-400">Cloud Storage & Sinkronisasi Firestore</p>
            </div>
          </div>

          {currentUser && (
            <div className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded-full font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Online</span>
            </div>
          )}
        </div>

        {currentUser ? (
          /* Logged-In User Profile Card */
          <div className="space-y-3">
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs font-mono space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <span className="text-[11px] text-slate-400">Nama Penambang:</span>
                <span className="text-amber-300 font-bold text-sm">
                  {currentUser.displayName || 'Penambang Timah'}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <span className="text-[11px] text-slate-400">Email:</span>
                <span className="text-slate-200">{currentUser.email || '-'}</span>
              </div>

              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <span className="text-[11px] text-slate-400">User ID (UID):</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-300">
                    {currentUser.uid.substring(0, 8)}...{currentUser.uid.substring(currentUser.uid.length - 4)}
                  </span>
                  <button
                    onClick={() => copyToClipboard(currentUser.uid, 'uid')}
                    className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-amber-400 transition-colors"
                    title="Salin UID"
                  >
                    {copiedUid ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <span className="text-[11px] text-slate-400">Dompet MetaMask (Cloud):</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-amber-300 font-mono text-[11px]">
                    {wallet.address
                      ? `${wallet.address.substring(0, 6)}...${wallet.address.substring(wallet.address.length - 4)}`
                      : 'Belum diatur'}
                  </span>
                  {wallet.address && (
                    <button
                      onClick={() => copyToClipboard(wallet.address, 'wallet')}
                      className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-amber-400 transition-colors"
                      title="Salin Alamat Dompet"
                    >
                      {copiedWallet ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Database Cloud:</span>
                <span className="text-emerald-400 flex items-center gap-1 font-sans font-medium text-[11px]">
                  <CheckCircle2 className="w-3 h-3" /> Firestore Terhubung
                </span>
              </div>
            </div>

            {/* Cloud Inventory & Miner Equipment Summary */}
            <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800/90 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-amber-400" />
                  Status Peralatan Tersinkron
                </span>
                <span className="text-[10px] text-amber-400/90 font-mono">
                  {inventory.ownedBitIds.length} Mata Bor Dimiliki
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                  <div className="text-[10px] text-slate-400">Mata Bor Aktif</div>
                  <div className="text-amber-300 font-bold truncate mt-0.5">{equippedBit.name}</div>
                  <div className="text-[10px] text-emerald-400 mt-0.5">Kondisi: {currentDurability.toFixed(0)}%</div>
                </div>

                <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                  <div className="text-[10px] text-slate-400">Upgrade Bengkel</div>
                  <div className="text-slate-200 font-bold truncate mt-0.5">{inventory.ownedUpgradeIds.length} Modul Aktif</div>
                  <div className="text-[10px] text-amber-400 mt-0.5">Disimpan di Cloud</div>
                </div>
              </div>
            </div>

            {/* Logout and Profile Actions */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onLogout}
                className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700/90 border border-slate-700 text-red-400 hover:text-red-300 text-xs font-bold transition-all flex items-center justify-center gap-1.5 active:scale-95"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar dari Akun Firebase</span>
              </button>
            </div>
          </div>
        ) : (
          /* Not Logged In - Register / Login CTA */
          <div className="space-y-3">
            <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/90 space-y-2">
              <p className="text-xs text-slate-300 leading-relaxed">
                Daftar atau masuk dengan akun penambang Firebase untuk mengaktifkan sinkronisasi otomatis peralatan, ketahanan mata bor, saldo dompet, dan rekam jejak tambang ke cloud Firestore.
              </p>

              <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-400 font-mono pt-1">
                <div className="flex items-center gap-1">
                  <CheckCircle className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>Sinkronisasi Lintas Perangkat</span>
                </div>
                <div className="flex items-center gap-1">
                  <CheckCircle className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>Proteksi Data Bor & Inventaris</span>
                </div>
                <div className="flex items-center gap-1">
                  <CheckCircle className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>Backup Dompet Sepolia</span>
                </div>
                <div className="flex items-center gap-1">
                  <CheckCircle className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>Masuk Sekali Klik via Google</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onOpenAuthModal('login')}
                className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-md"
              >
                <LogIn className="w-3.5 h-3.5 text-amber-400" />
                <span>Masuk Akun</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenAuthModal('register')}
                className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 text-xs font-bold transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-lg shadow-amber-500/20"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Daftar Akun Baru</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* SECTION 2: AUDIT & KEAMANAN SISTEM DIRECT RPC (PINDAHAN DARI MENU AUDIT) */}
      {/* ========================================================================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-200">Sistem Keamanan & Audit Direct RPC</h3>
              <p className="text-[10px] text-slate-400">Integritas Transfer Token & Anti-Eksploitasi Faucet</p>
            </div>
          </div>

          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
            Direct RPC Node
          </span>
        </div>

        {/* Security Architecture Modules Grid */}
        <div className="grid grid-cols-2 gap-2">
          {/* Module 1: Cooldown & Rate Limiting */}
          <div className="bg-slate-950 border border-slate-800 p-2.5 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-amber-400 font-bold text-[11px]">
              <Zap className="w-3.5 h-3.5" />
              <span>Rate Limiter Cooldown</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">
              Membatasi klaim maksimum 1x setiap 30 detik per dompet & IP untuk mencegah spam.
            </p>
            <div className="pt-0.5 flex items-center justify-between text-[9px] font-mono text-emerald-400">
              <span>Status: AKTIF</span>
              <span>30s Cooldown</span>
            </div>
          </div>

          {/* Module 2: Proof of Mining Verification */}
          <div className="bg-slate-950 border border-slate-800 p-2.5 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-amber-400 font-bold text-[11px]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Proof-of-Mining</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">
              Verifikasi data kedalaman bor, kalkulasi fisika, dan token sesi sebelum transaksi dikirim.
            </p>
            <div className="pt-0.5 flex items-center justify-between text-[9px] font-mono text-emerald-400">
              <span>Verifikasi Score</span>
              <span>Valid</span>
            </div>
          </div>

          {/* Module 3: Nonce & Gas Management */}
          <div className="bg-slate-950 border border-slate-800 p-2.5 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-amber-400 font-bold text-[11px]">
              <Cpu className="w-3.5 h-3.5" />
              <span>Proteksi Nonce & Gas</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">
              Manajemen antrean nonce sequential dan pembatasan gas limit (100k) untuk efisiensi ETH.
            </p>
            <div className="pt-0.5 flex items-center justify-between text-[9px] font-mono text-emerald-400">
              <span>Gas Cap: 100k</span>
              <span>Auto-Nonce</span>
            </div>
          </div>

          {/* Module 4: Checksum Address Validation */}
          <div className="bg-slate-950 border border-slate-800 p-2.5 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-amber-400 font-bold text-[11px]">
              <Key className="w-3.5 h-3.5" />
              <span>Checksum Validation</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">
              Validasi format alamat Ethereum menggunakan `ethers.isAddress()` sebelum memicu smart contract.
            </p>
            <div className="pt-0.5 flex items-center justify-between text-[9px] font-mono text-emerald-400">
              <span>EIP-55 Checksum</span>
              <span>Strict</span>
            </div>
          </div>
        </div>

        {/* Network & RPC Security Inspector */}
        <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-xs font-mono space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Jaringan:</span>
            <span className="text-slate-200">{faucetStatus?.network || 'Ethereum Sepolia Testnet'}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Contract Address:</span>
            <span className="text-amber-400">
              {faucetStatus?.contractAddress ? `${faucetStatus.contractAddress.substring(0, 10)}...${faucetStatus.contractAddress.substring(faucetStatus.contractAddress.length - 4)}` : '0x56400c...4271'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Pengirim (Direct RPC Sender):</span>
            <span className="text-amber-400">
              {faucetStatus?.senderAddress ? `${faucetStatus.senderAddress.substring(0, 10)}...${faucetStatus.senderAddress.substring(faucetStatus.senderAddress.length - 4)}` : '0x6A6022...1af4'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Total Klaim Diproses:</span>
            <span className="text-emerald-400 font-bold">{faucetStatus?.totalClaimsProcessed || 0} Transaksi</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION: RIWAYAT PENGEBORAN (DRILLING HISTORY) */}
      {/* ========================================================================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 shadow-xl space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <HistoryIcon className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-200">Riwayat Pengeboran ({drillingHistory.length})</h3>
              <p className="text-[10px] text-slate-400">
                {currentUser ? 'Tersimpan & tersinkronisasi di Firestore' : 'Sesi lokal Mode Tamu'}
              </p>
            </div>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">
            {currentUser ? 'Cloud Sync' : 'Lokal'}
          </span>
        </div>

        {drillingHistory.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-3 italic bg-slate-950/60 rounded-xl border border-slate-800">
            Belum ada rekam jejak sesi pengeboran pada akun ini.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-[180px] overflow-y-auto custom-scrollbar">
            {drillingHistory.slice(0, 10).map(rec => (
              <div
                key={rec.id}
                className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-[11px] font-mono space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-slate-200 font-bold">{rec.siteName}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                      rec.status === 'COMPLETED'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : rec.status === 'BIT_BROKEN'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {rec.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>Kedalaman: {rec.maxDepthAchieved}m / {rec.targetDepth}m</span>
                  <span className="text-amber-400 font-bold">+{rec.tokensYield} TIMAH</span>
                </div>
                <div className="flex items-center justify-between text-[9px] text-slate-500 pt-0.5 border-t border-slate-800/60">
                  <span>Mata Bor: {rec.equippedBitName}</span>
                  <span>{new Date(rec.timestamp).toLocaleDateString('id-ID')}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* SECTION: RIWAYAT PEMBELIAN & UPGRADE TOKO (PURCHASE HISTORY) */}
      {/* ========================================================================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 shadow-xl space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <ShoppingBag className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-200">Riwayat Pembelian & Upgrade ({purchaseHistory.length})</h3>
              <p className="text-[10px] text-slate-400">
                {currentUser ? 'Transaksi toko tersimpan di Cloud Firestore' : 'Transaksi toko lokal'}
              </p>
            </div>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">Toko Bengkel</span>
        </div>

        {purchaseHistory.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-3 italic bg-slate-950/60 rounded-xl border border-slate-800">
            Belum ada catatan pembelian perlengkapan atau upgrade.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-[180px] overflow-y-auto custom-scrollbar">
            {purchaseHistory.slice(0, 10).map(item => (
              <div
                key={item.id}
                className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-[11px] font-mono space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-slate-200 font-bold">{item.itemName}</span>
                  <span className="text-amber-400 font-bold">-{item.pricePaid} TIMAH</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="capitalize">Kategori: {item.type === 'BIT' ? 'Mata Bor' : item.type === 'UPGRADE' ? 'Modul Upgrade' : 'Jasa Bengkel'}</span>
                  <span className="text-[9px] text-slate-500">{new Date(item.timestamp).toLocaleDateString('id-ID')}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* SECTION 3: AUDIT TRAIL LOG TRANSAKSI REAL-TIME STREAM */}
      {/* ========================================================================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 shadow-xl space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Activity className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-200">Audit Trail Transaksi On-Chain</h3>
              <p className="text-[10px] text-slate-400">Rekam Jejak Eksekusi Smart Contract Sepolia</p>
            </div>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">Real-time Stream</span>
        </div>

        {txLogs.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-4 italic bg-slate-950/60 rounded-xl border border-slate-800">
            Belum ada catatan audit log transaksi di server.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-[220px] overflow-y-auto custom-scrollbar">
            {txLogs.map(log => (
              <div
                key={log.id}
                className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-[11px] font-mono space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">
                    Penerima: {log.recipient.substring(0, 6)}...{log.recipient.substring(log.recipient.length - 4)}
                  </span>
                  <span className="text-amber-300 font-bold">+{log.amount} TIMAH</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>Lokasi: {log.locationName || 'Penambangan'} ({log.drillingDepthMeters}m)</span>
                  <span className={log.status === 'CONFIRMED' ? 'text-emerald-400' : 'text-amber-400 font-bold'}>
                    {log.status === 'CONFIRMED' ? '✓ CONFIRMED' : log.status}
                  </span>
                </div>
                {log.txHash && (
                  <div className="pt-0.5 flex items-center justify-between text-[9px] text-slate-500 border-t border-slate-800/60 mt-1">
                    <span className="truncate max-w-[200px]">Tx: {log.txHash}</span>
                    <a
                      href={`https://sepolia.etherscan.io/tx/${log.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-400 hover:underline flex items-center gap-0.5"
                    >
                      <span>Etherscan</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
