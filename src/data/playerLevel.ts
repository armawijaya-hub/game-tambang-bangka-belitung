import { PlayerLevelTier, PlayerLevelProgress, DepositSite } from '../types';

export const PLAYER_LEVEL_TIERS: PlayerLevelTier[] = [
  {
    level: 1,
    title: 'Penambang Pemula',
    badge: 'Novice Driller',
    minSessions: 0,
    maxDifficultyAllowed: 'Mudah',
    description: 'Tahap awal penjelajahan timah. Membuka titik aluvial dangkal berpasir kuarsa dan lempung pesisir yang ramah untuk mata bor standar.',
    iconName: 'Pickaxe',
    color: 'from-slate-600 to-slate-500',
    accentColor: 'text-slate-300 bg-slate-800/80 border-slate-700',
    perks: [
      'Akses titik deposit berkesulitan "Mudah" (Kedalaman ≤ 40m)',
      'Penggunaan mata bor Carbon Steel & Cr-V',
      'Panduan geologi dasar aluvial Bangka Belitung',
    ],
  },
  {
    level: 2,
    title: 'Penambang Muda',
    badge: 'Apprentice Miner',
    minSessions: 3,
    maxDifficultyAllowed: 'Mudah',
    description: 'Telah terbiasa dengan kemudi bor dan kontrol suhu. Membuka titik aluvial lembah sungai purba dan aluvial pesisir dengan potensi deposit lebih tebal.',
    iconName: 'Compass',
    color: 'from-emerald-700 to-emerald-500',
    accentColor: 'text-emerald-300 bg-emerald-950/80 border-emerald-500/40',
    perks: [
      'Membuka titik aluvial lanjutan & muara pesisir (Kedalaman s/d 45m)',
      'Peningkatan stabilitas kemudi bor pada lapisan lempung',
      'Akses cadangan kasiterit berkadar ~72.5% Sn',
    ],
  },
  {
    level: 3,
    title: 'Penambang Terampil',
    badge: 'Skilled Driller',
    minSessions: 7,
    maxDifficultyAllowed: 'Sedang',
    description: 'Menguasai pengeboran lepas pantai (offshore) dangkal dan sedimen laut berkerikil. Siap menghadapi lapisan batuan beresistensi sedang.',
    iconName: 'Activity',
    color: 'from-sky-600 to-cyan-500',
    accentColor: 'text-sky-300 bg-sky-950/80 border-sky-500/40',
    perks: [
      'Membuka titik deposit berkesulitan "Sedang" (Offshore & Laut Dangkal)',
      'Akses zona eksplorasi lepas pantai Tempilang & Kelayang',
      'Efisiensi ekstraksi butir kasiterit laut meningkat',
    ],
  },
  {
    level: 4,
    title: 'Operator Bor Mahir',
    badge: 'Expert Driller',
    minSessions: 12,
    maxDifficultyAllowed: 'Sedang',
    description: 'Mampu menangani formasi laut dalam dan aluvial tebal bertekanan tinggi dengan manajemen RPM presisi untuk mencegah overheat.',
    iconName: 'Zap',
    color: 'from-blue-600 to-indigo-500',
    accentColor: 'text-blue-300 bg-blue-950/80 border-blue-500/40',
    perks: [
      'Membuka seluruh titik berkesulitan "Sedang" (Kedalaman 50-60m)',
      'Akses zona deposit maritim pulau luar (Lepar Pongok & Selat Nasik)',
      'Peningkatan alokasi pool token TIMAH harian di titik terbuka',
    ],
  },
  {
    level: 5,
    title: 'Operator Bor Senior',
    badge: 'Senior Drillmaster',
    minSessions: 20,
    maxDifficultyAllowed: 'Keras',
    description: 'Dipercaya memimpin operasi pengeboran batuan granit primer dan rekahan urat pegmatit keras yang menuntut mata bor Tungsten Karbida.',
    iconName: 'Flame',
    color: 'from-amber-600 to-orange-500',
    accentColor: 'text-amber-300 bg-amber-950/80 border-amber-500/40',
    perks: [
      'Membuka titik deposit berkesulitan "Keras" (Granit Primer & Pegmatit)',
      'Akses lokasi historis darat Matras, Jebus, dan Membalong',
      'Cadangan kasiterit berkadar tinggi 74.5% - 75.5% Sn',
    ],
  },
  {
    level: 6,
    title: 'Ahli Geologi Tambang',
    badge: 'Mining Geologist',
    minSessions: 30,
    maxDifficultyAllowed: 'Keras',
    description: 'Pakar struktur geologi hidrotermal dan granit tua dalam. Mampu mengebor formasi batuan metamorfik berkadar kasiterit sangat pekat.',
    iconName: 'Layers',
    color: 'from-orange-600 to-amber-500',
    accentColor: 'text-orange-300 bg-orange-950/80 border-orange-500/40',
    perks: [
      'Membuka urat hidrotermal dalam Pemali Sungailiat & Toboali (Kedalaman 70-80m)',
      'Ketahanan mata bor terhadap gesekan granit meningkat',
      'Peluang memperoleh bonus yield kristal kasiterit murni',
    ],
  },
  {
    level: 7,
    title: 'Kapitan Tambang',
    badge: 'Mine Superintendent',
    minSessions: 45,
    maxDifficultyAllowed: 'Ekstrem',
    description: 'Pemimpin konsesi pertambangan timah tertinggi. Membuka akses zona deposit "Ekstrem" batolit granit monolit tertua dengan cadangan super.',
    iconName: 'Crown',
    color: 'from-rose-600 to-pink-500',
    accentColor: 'text-rose-300 bg-rose-950/80 border-rose-500/40',
    perks: [
      'Membuka titik deposit berkesulitan "Ekstrem" (Granit Batolit Terkeras)',
      'Akses situs Bukit Samak Manggar & Tanjung Tinggi Belitung',
      'Kadar kasiterit premium > 76.0% Sn dengan alokasi token masif',
    ],
  },
  {
    level: 8,
    title: 'Maestro Bor Nusantara',
    badge: 'Drilling Maestro',
    minSessions: 65,
    maxDifficultyAllowed: 'Ekstrem',
    description: 'Legenda pengeboran bawah tanah dan kawah tambang terbuka terdalam. Menembus urat bijih timah paling bernilai di Asia Tenggara.',
    iconName: 'ShieldCheck',
    color: 'from-purple-600 to-indigo-600',
    accentColor: 'text-purple-300 bg-purple-950/80 border-purple-500/40',
    perks: [
      'Membuka situs kawah legendaris Open Pit Nam Salu (Kedalaman 90m+)',
      'Membuka urat hidrotermal Senyubuk Kelapa Kampit',
      'Akses eksklusif seluruh deposit tier atas Bangka & Belitung',
    ],
  },
  {
    level: 9,
    title: 'Legenda Timah Bangka Belitung',
    badge: 'Tin Mining Legend',
    minSessions: 90,
    maxDifficultyAllowed: 'Ekstrem',
    description: 'Reputasi tanpa tanding di seluruh penjuru Bangka Belitung. Menguasai setiap jengkal formasi geologi darat, laut, dan urat purba.',
    iconName: 'Sparkles',
    color: 'from-yellow-500 to-amber-600',
    accentColor: 'text-yellow-200 bg-yellow-950/80 border-yellow-500/50',
    perks: [
      'Status Master Geologi Kepulauan Bangka Belitung',
      'Membuka 100% seluruh titik deposit timah harian tanpa batasan',
      'Bonus reputasi & visual aura emas pada profil penambang',
    ],
  },
  {
    level: 10,
    title: 'Maha Raja Timah Nusantara',
    badge: 'Grand Tin Tycoon',
    minSessions: 125,
    maxDifficultyAllowed: 'Ekstrem',
    description: 'Gelar kehormatan tertinggi di industri pertambangan timah nusantara. Puncak pencapaian karier penambang legendaris.',
    iconName: 'Crown',
    color: 'from-amber-400 via-yellow-300 to-amber-500',
    accentColor: 'text-amber-200 bg-amber-950/90 border-amber-400',
    perks: [
      'Gelar Tertinggi: Maha Raja Timah Nusantara (Max Level 10)',
      'Semua titik deposit terbuka dengan hak prioritas alokasi harian',
      'Badge Mahkota Emas VIP & pengakuan historis penuh',
    ],
  },
];

/**
 * Calculate Player Level and Progress based on total completed drilling sessions
 */
export function calculatePlayerLevel(drillingSessionsCount: number): PlayerLevelProgress {
  const count = Math.max(0, Math.floor(drillingSessionsCount || 0));
  
  let currentTier = PLAYER_LEVEL_TIERS[0];
  let currentIdx = 0;

  for (let i = PLAYER_LEVEL_TIERS.length - 1; i >= 0; i--) {
    if (count >= PLAYER_LEVEL_TIERS[i].minSessions) {
      currentTier = PLAYER_LEVEL_TIERS[i];
      currentIdx = i;
      break;
    }
  }

  const isMaxLevel = currentIdx >= PLAYER_LEVEL_TIERS.length - 1;
  const nextTier = !isMaxLevel ? PLAYER_LEVEL_TIERS[currentIdx + 1] : undefined;

  const sessionsForCurrentLevel = currentTier.minSessions;
  const sessionsForNextLevel = nextTier ? nextTier.minSessions : currentTier.minSessions;
  const sessionsNeededForNextLevel = nextTier ? Math.max(0, nextTier.minSessions - count) : 0;

  let progressPercent = 100;
  if (!isMaxLevel && nextTier) {
    const range = nextTier.minSessions - currentTier.minSessions;
    const progressIntoLevel = count - currentTier.minSessions;
    progressPercent = Math.min(100, Math.max(0, Math.round((progressIntoLevel / range) * 100)));
  }

  return {
    level: currentTier.level,
    title: currentTier.title,
    badge: currentTier.badge,
    currentSessions: count,
    sessionsForCurrentLevel,
    sessionsForNextLevel,
    sessionsNeededForNextLevel,
    sessionsNeededForNext: sessionsNeededForNextLevel,
    progressPercent,
    nextLevelTitle: nextTier?.title,
    nextLevel: nextTier?.level,
    isMaxLevel,
    maxDifficultyAllowed: currentTier.maxDifficultyAllowed,
    perks: currentTier.perks,
    iconName: currentTier.iconName,
    color: currentTier.color,
    accentColor: currentTier.accentColor,
    currentTier,
    nextTier,
  };
}

/**
 * Check if a deposit site is unlocked for the current player level
 */
export function isSiteUnlocked(site: DepositSite, playerLevel: number): boolean {
  const reqLevel = site.minPlayerLevel || 1;
  return playerLevel >= reqLevel;
}

/**
 * Get Level Tier information by level number
 */
export function getLevelInfo(level: number): PlayerLevelTier {
  const found = PLAYER_LEVEL_TIERS.find(t => t.level === level);
  return found || PLAYER_LEVEL_TIERS[0];
}

/**
 * Detect if a level up occurred between previous session count and new session count
 */
export function detectLevelUp(
  prevSessionsCount: number,
  newSessionsCount: number
): { isLevelUp: boolean; oldLevel: number; newTier: PlayerLevelTier } | null {
  const prevLevelInfo = calculatePlayerLevel(prevSessionsCount);
  const newLevelInfo = calculatePlayerLevel(newSessionsCount);

  if (newLevelInfo.level > prevLevelInfo.level) {
    const newTier = getLevelInfo(newLevelInfo.level);
    return {
      isLevelUp: true,
      oldLevel: prevLevelInfo.level,
      newTier,
    };
  }
  return null;
}
