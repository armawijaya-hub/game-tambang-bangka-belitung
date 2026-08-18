import React, { useState, useEffect } from 'react';
import {
  Gift, Sparkles, Zap, Check, Clock, Flame, Gauge, Crown, Rocket,
  Activity, X, ChevronRight, Coins, ShieldCheck, UserCheck, AlertCircle, ArrowRight
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { DailyBonusReward, DailyBonusState, DailyBonusRecord } from '../types';
import { DAILY_BONUS_SCHEDULE, getTodayDateString, calculateNextStreak } from '../data/dailyBonus';

interface DailyBonusModalProps {
  isOpen: boolean;
  onClose: () => void;
  dailyBonusState: DailyBonusState;
  isMinerMode: boolean;
  currentUserId?: string | null;
  onClaimReward: (reward: DailyBonusReward, tokensToCredit: number) => Promise<void>;
  onNavigateToProfile?: () => void;
  onOpenAuthModal?: (mode?: 'login' | 'register') => void;
}

export const DailyBonusModal: React.FC<DailyBonusModalProps> = ({
  isOpen,
  onClose,
  dailyBonusState,
  isMinerMode,
  currentUserId,
  onClaimReward,
  onNavigateToProfile,
  onOpenAuthModal,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Live clock for countdowns
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!isOpen) return null;

  const todayStr = getTodayDateString();
  const isAlreadyClaimedToday = dailyBonusState.lastClaimDate === todayStr;

  // Calculate current active streak day index (1-based, 1 to 7)
  const streakCalc = calculateNextStreak(dailyBonusState.lastClaimDate);
  let currentTargetDay = 1;

  if (isAlreadyClaimedToday) {
    currentTargetDay = ((dailyBonusState.streakDays - 1) % 7) + 1;
  } else {
    if (streakCalc.isStreakBroken || dailyBonusState.streakDays === 0) {
      currentTargetDay = 1;
    } else {
      currentTargetDay = (dailyBonusState.streakDays % 7) + 1;
    }
  }

  const activeReward = DAILY_BONUS_SCHEDULE.find(r => r.day === currentTargetDay) || DAILY_BONUS_SCHEDULE[0];
  const tokenMultiplier = isMinerMode ? 2.0 : 1.0;
  const effectiveTokens = activeReward.tokenBonus * tokenMultiplier;

  // Active Speed Boost Calculation
  const isBoostActive = Boolean(
    dailyBonusState.speedBoostExpiresAt && dailyBonusState.speedBoostExpiresAt > now
  );
  const remainingBoostMs = isBoostActive
    ? Math.max(0, (dailyBonusState.speedBoostExpiresAt || 0) - now)
    : 0;

  const formatRemainingBoost = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Next midnight reset calculation
  const getNextResetTime = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const diff = Math.max(0, tomorrow.getTime() - now);
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);
    return `${hours}j ${mins}m ${secs}d`;
  };

  const handleClaim = async () => {
    if (!isMinerMode) {
      setToastMessage({
        type: 'error',
        text: 'Daily Login Bonus hanya dapat diklaim oleh pemain dalam Mode Penambang. Silakan login atau daftar akun terlebih dahulu!',
      });
      return;
    }
    if (isAlreadyClaimedToday) return;
    setIsSubmitting(true);
    try {
      await onClaimReward(activeReward, effectiveTokens);
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#F59E0B', '#10B981', '#38BDF8', '#F43F5E', '#FFFFFF'],
      });
      setToastMessage({
        type: 'success',
        text: `Selamat! Berhasil mengklaim +${effectiveTokens.toFixed(1)} TIMAH dan Speed Boost ${activeReward.speedBoostMinutes} Menit (${activeReward.speedMultiplier}x RPM)!`,
      });
    } catch (err: any) {
      setToastMessage({
        type: 'error',
        text: err?.message || 'Gagal mengklaim bonus harian.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRewardIcon = (iconName: string) => {
    switch (iconName) {
      case 'Flame': return <Flame className="w-5 h-5" />;
      case 'Gauge': return <Gauge className="w-5 h-5" />;
      case 'Sparkles': return <Sparkles className="w-5 h-5" />;
      case 'Activity': return <Activity className="w-5 h-5" />;
      case 'Rocket': return <Rocket className="w-5 h-5" />;
      case 'Crown': return <Crown className="w-5 h-5" />;
      default: return <Zap className="w-5 h-5" />;
    }
  };

  return (
    <div
      id="daily-bonus-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        id="daily-bonus-modal-container"
        className="relative w-full max-w-xl bg-slate-900 border border-amber-500/40 rounded-3xl p-5 shadow-2xl shadow-amber-950/40 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/20">
              <Gift className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-100 leading-tight">
                  Bonus Login Harian Penambang
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  7-Day Streak
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Kembali setiap hari untuk token TIMAH ekstra & peningkat laju bor kilat!
              </p>
            </div>
          </div>

          <button
            id="close-daily-bonus-modal-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 flex items-center justify-center transition-all"
            aria-label="Tutup Modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toast Alert */}
        {toastMessage && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold flex items-center justify-between border transition-all ${
              toastMessage.type === 'success'
                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                : 'bg-rose-950/80 text-rose-300 border-rose-500/40'
            }`}
          >
            <span>{toastMessage.text}</span>
            <button
              onClick={() => setToastMessage(null)}
              className="text-slate-400 hover:text-slate-200 ml-2"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Player Mode Perks Badge */}
        <div className={`p-3 rounded-2xl border flex items-center justify-between gap-3 text-xs transition-all ${
          isMinerMode
            ? 'bg-gradient-to-r from-emerald-950/70 via-slate-900 to-emerald-950/70 border-emerald-500/50'
            : 'bg-gradient-to-r from-amber-950/50 via-slate-900 to-amber-950/50 border-amber-500/40 ring-1 ring-amber-500/20'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
              isMinerMode
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
            }`}>
              {isMinerMode ? <ShieldCheck className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-200">
                  {isMinerMode ? 'Mode Penambang Terverifikasi' : 'Mode Tamu (Klaim Terkunci)'}
                </span>
                <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold ${
                  isMinerMode
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                }`}>
                  {isMinerMode ? '⚡ Siap Klaim + Cloud Sync' : '🔒 Khusus Mode Penambang'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {isMinerMode
                  ? 'Bonus TIMAH otomatis digandakan 2x dan tersinkronisasi ke Firestore Cloud!'
                  : 'Daily Login Bonus eksklusif untuk Mode Penambang. Masuk akun untuk membuka klaim reward & speed boost.'}
              </p>
            </div>
          </div>

          {!isMinerMode && (
            <button
              onClick={() => {
                onClose();
                if (onOpenAuthModal) onOpenAuthModal('login');
                else if (onNavigateToProfile) onNavigateToProfile();
              }}
              className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] shrink-0 shadow flex items-center gap-1 transition-all"
            >
              <span>Login Sekarang</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Active Speed Boost Live HUD Card (If Boost Running) */}
        {isBoostActive && (
          <div className="bg-gradient-to-r from-cyan-950/80 via-slate-900 to-cyan-950/80 border border-cyan-500/50 rounded-2xl p-3 shadow-lg flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 flex items-center justify-center animate-pulse">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-cyan-300">
                    Speed Boost Sedang Aktif!
                  </span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-200 font-mono font-bold">
                    {dailyBonusState.speedMultiplier || 1.35}x Laju Bor
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">
                  Kecepatan putaran RPM bor dan laju penetrasi bertambah selama durasi ini.
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] text-slate-400 block font-mono">Sisa Waktu:</span>
              <span className="text-sm font-mono font-bold text-cyan-300 bg-cyan-950/60 px-2 py-0.5 rounded-lg border border-cyan-500/30 inline-block">
                {formatRemainingBoost(remainingBoostMs)}
              </span>
            </div>
          </div>
        )}

        {/* 7-Day Streak Road Map Cards */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <span>Jadwal 7 Hari Hadiah Login</span>
              <span className="text-[10px] text-amber-400 font-mono">
                (Streak: {dailyBonusState.streakDays || 0} Hari)
              </span>
            </span>

            {isAlreadyClaimedToday && (
              <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>Hari Ini Sudah Diklaim</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {DAILY_BONUS_SCHEDULE.slice(0, 4).map((reward) => {
              const isClaimedPast = isAlreadyClaimedToday
                ? reward.day <= currentTargetDay
                : reward.day < currentTargetDay;
              const isCurrent = !isAlreadyClaimedToday && reward.day === currentTargetDay;
              const isFuture = !isCurrent && !isClaimedPast;
              const tokenDisplay = (reward.tokenBonus * tokenMultiplier).toFixed(1);

              return (
                <div
                  key={reward.day}
                  className={`p-2.5 rounded-2xl border flex flex-col justify-between transition-all relative overflow-hidden ${
                    isCurrent
                      ? 'bg-gradient-to-b from-amber-500/20 to-slate-900 border-amber-500 ring-2 ring-amber-500/40 shadow-lg shadow-amber-500/10'
                      : isClaimedPast
                      ? 'bg-emerald-950/30 border-emerald-500/30 text-slate-400'
                      : 'bg-slate-950/60 border-slate-800 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`text-[10px] font-bold font-mono px-1.5 py-0.2 rounded ${
                      isCurrent
                        ? 'bg-amber-500 text-slate-950 font-black'
                        : isClaimedPast
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}>
                      Hari {reward.day}
                    </span>

                    {isClaimedPast ? (
                      <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </span>
                    ) : isCurrent ? (
                      <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1 rounded font-bold animate-pulse">
                        Ready
                      </span>
                    ) : null}
                  </div>

                  <div className="my-1 text-center">
                    <div className={`w-8 h-8 mx-auto rounded-xl flex items-center justify-center mb-1 ${
                      isCurrent
                        ? 'bg-amber-500/20 text-amber-400'
                        : isClaimedPast
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'bg-slate-800 text-slate-500'
                    }`}>
                      {getRewardIcon(reward.iconName)}
                    </div>

                    <div className="font-mono text-xs font-bold text-slate-100 flex items-center justify-center gap-1">
                      <Coins className="w-3 h-3 text-amber-400" />
                      <span>+{tokenDisplay} TIMAH</span>
                    </div>

                    <div className="text-[9px] font-mono text-cyan-300 mt-0.5">
                      ⚡ +{reward.speedBoostMinutes}m Speed
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Days 5, 6, 7 (Jackpot Row) */}
          <div className="grid grid-cols-3 gap-2 mt-2">
            {DAILY_BONUS_SCHEDULE.slice(4).map((reward) => {
              const isClaimedPast = isAlreadyClaimedToday
                ? reward.day <= currentTargetDay
                : reward.day < currentTargetDay;
              const isCurrent = !isAlreadyClaimedToday && reward.day === currentTargetDay;
              const tokenDisplay = (reward.tokenBonus * tokenMultiplier).toFixed(1);

              return (
                <div
                  key={reward.day}
                  className={`p-2.5 rounded-2xl border flex flex-col justify-between transition-all relative overflow-hidden ${
                    reward.isJackpot
                      ? isCurrent
                        ? 'bg-gradient-to-b from-amber-500/30 via-slate-900 to-rose-950/40 border-amber-400 ring-2 ring-amber-400/50 shadow-xl'
                        : isClaimedPast
                        ? 'bg-emerald-950/30 border-emerald-500/30'
                        : 'bg-slate-950/80 border-amber-500/30'
                      : isCurrent
                      ? 'bg-gradient-to-b from-amber-500/20 to-slate-900 border-amber-500 ring-2 ring-amber-500/40 shadow-lg'
                      : isClaimedPast
                      ? 'bg-emerald-950/30 border-emerald-500/30'
                      : 'bg-slate-950/60 border-slate-800'
                  }`}
                >
                  {reward.isJackpot && (
                    <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-rose-500 text-slate-950 font-black text-[8px] px-2 py-0.5 rounded-bl-lg uppercase tracking-wider">
                      JACKPOT
                    </div>
                  )}

                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`text-[10px] font-bold font-mono px-1.5 py-0.2 rounded ${
                      isCurrent
                        ? 'bg-amber-500 text-slate-950 font-black'
                        : isClaimedPast
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}>
                      Hari {reward.day}
                    </span>

                    {isClaimedPast && (
                      <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>

                  <div className="my-1 text-center">
                    <div className={`w-8 h-8 mx-auto rounded-xl flex items-center justify-center mb-1 ${
                      reward.isJackpot
                        ? 'bg-amber-500/20 text-amber-300'
                        : isCurrent
                        ? 'bg-amber-500/20 text-amber-400'
                        : isClaimedPast
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'bg-slate-800 text-slate-500'
                    }`}>
                      {getRewardIcon(reward.iconName)}
                    </div>

                    <div className="font-mono text-xs font-bold text-amber-300 flex items-center justify-center gap-1">
                      <Coins className="w-3 h-3 text-amber-400" />
                      <span>+{tokenDisplay} TIMAH</span>
                    </div>

                    <div className="text-[9px] font-mono text-cyan-300 mt-0.5">
                      ⚡ +{reward.speedBoostMinutes}m ({reward.speedMultiplier}x)
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Button & Next Claim Footer */}
        <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-400 flex items-center gap-2 w-full sm:w-auto">
            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              {isAlreadyClaimedToday ? (
                <span>
                  Klaim berikutnya tersedia dalam: <strong className="text-slate-200 font-mono">{getNextResetTime()}</strong>
                </span>
              ) : (
                <span>
                  Hadiah Hari ke-<strong>{currentTargetDay}</strong> siap diklaim sekarang!
                </span>
              )}
            </div>
          </div>

          <div className="w-full sm:w-auto flex items-center gap-2">
            <button
              id="close-daily-bonus-secondary-btn"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all"
            >
              Tutup
            </button>

            {!isMinerMode ? (
              <button
                id="login-to-claim-daily-bonus-btn"
                onClick={() => {
                  onClose();
                  if (onOpenAuthModal) onOpenAuthModal('login');
                  else if (onNavigateToProfile) onNavigateToProfile();
                }}
                className="flex-1 sm:flex-none px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/25 flex items-center justify-center gap-1.5 transition-all transform active:scale-95"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Masuk Mode Penambang untuk Klaim</span>
              </button>
            ) : !isAlreadyClaimedToday ? (
              <button
                id="claim-daily-bonus-btn"
                onClick={handleClaim}
                disabled={isSubmitting}
                className="flex-1 sm:flex-none px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/25 flex items-center justify-center gap-1.5 transition-all transform active:scale-95 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isSubmitting ? 'Memproses...' : `Klaim +${effectiveTokens.toFixed(1)} TIMAH`}</span>
              </button>
            ) : (
              <div className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Sudah Diklaim Hari Ini</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
