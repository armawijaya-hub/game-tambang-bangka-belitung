import { DailyBonusReward } from '../types';

export const DAILY_BONUS_SCHEDULE: DailyBonusReward[] = [
  {
    day: 1,
    tokenBonus: 1.0,
    speedBoostMinutes: 15,
    speedMultiplier: 1.25,
    title: 'Hari 1: Starter Drill Boost',
    description: 'Bonus awal login harian + 15 menit peningkat RPM putaran bor (1.25x laju).',
    iconName: 'Zap',
  },
  {
    day: 2,
    tokenBonus: 1.5,
    speedBoostMinutes: 20,
    speedMultiplier: 1.30,
    title: 'Hari 2: Turbo Fuel Injector',
    description: 'Tambahan 1.5 TIMAH + 20 menit laju bor kilat (1.30x RPM).',
    iconName: 'Flame',
  },
  {
    day: 3,
    tokenBonus: 2.0,
    speedBoostMinutes: 30,
    speedMultiplier: 1.35,
    title: 'Hari 3: Heavy Duty Drilling',
    description: 'Tambahan 2.0 TIMAH + 30 menit putaran bor ekstra stabil (1.35x laju).',
    iconName: 'Gauge',
  },
  {
    day: 4,
    tokenBonus: 2.5,
    speedBoostMinutes: 30,
    speedMultiplier: 1.40,
    title: 'Hari 4: Hydro Cooling Boost',
    description: 'Tambahan 2.5 TIMAH + 30 menit bor super dingin & cepat (1.40x laju).',
    iconName: 'Sparkles',
  },
  {
    day: 5,
    tokenBonus: 3.0,
    speedBoostMinutes: 45,
    speedMultiplier: 1.45,
    title: 'Hari 5: Mineral Radar Sync',
    description: 'Tambahan 3.0 TIMAH + 45 menit radar mineral & RPM bor turbo (1.45x laju).',
    iconName: 'Activity',
  },
  {
    day: 6,
    tokenBonus: 4.0,
    speedBoostMinutes: 60,
    speedMultiplier: 1.50,
    title: 'Hari 6: Overdrive Cassiterite',
    description: 'Tambahan 4.0 TIMAH + 1 Jam penuh kecepatan bor maksimal (1.50x laju).',
    iconName: 'Rocket',
  },
  {
    day: 7,
    tokenBonus: 6.0,
    speedBoostMinutes: 120,
    speedMultiplier: 1.60,
    title: 'Hari 7: JACKPOT Bor Bangka Belitung!',
    description: 'Bonus puncak 6.0 TIMAH + 2 Jam Turbo Speed Boost (1.60x kecepatan tembus batuan)!',
    iconName: 'Crown',
    isJackpot: true,
  },
];

/**
 * Format date in local / ISO YYYY-MM-DD
 */
export function getTodayDateString(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Check if the streak is still continuous or needs reset
 */
export function calculateNextStreak(lastClaimDate: string | undefined): { nextDay: number; canClaimToday: boolean; isStreakBroken: boolean } {
  const todayStr = getTodayDateString();
  if (!lastClaimDate) {
    return { nextDay: 1, canClaimToday: true, isStreakBroken: false };
  }

  if (lastClaimDate === todayStr) {
    return { nextDay: 1, canClaimToday: false, isStreakBroken: false };
  }

  // Calculate day difference
  const lastDate = new Date(lastClaimDate);
  const todayDate = new Date(todayStr);
  const diffTime = Math.abs(todayDate.getTime() - lastDate.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 1) {
    // Continuous streak!
    return { nextDay: 0, canClaimToday: true, isStreakBroken: false }; // Next day will be (streak % 7) + 1
  } else if (diffDays > 1) {
    // Streak broken (missed at least 1 day)
    return { nextDay: 1, canClaimToday: true, isStreakBroken: true };
  }

  return { nextDay: 1, canClaimToday: false, isStreakBroken: false };
}
