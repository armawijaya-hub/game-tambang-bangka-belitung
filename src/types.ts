export interface DepositSite {
  id: string;
  name: string;
  locationName: string;
  district: string;
  island: 'Bangka' | 'Belitung';
  lat: number;
  lng: number;
  type: 'Darat' | 'Laut' | 'Aluvial';
  tinGrade: string; // e.g., "74.8% Sn"
  depthTargetMeters: number;
  estimatedReserveTons: number;
  dailyAllocationTokens: number; // Volume alokasi token TIMAH harian di titik ini
  soilDifficulty: 'Mudah' | 'Sedang' | 'Keras' | 'Ekstrem';
  description: string;
  historicalNote: string;
  badge: string;
  daySeed?: string; // Tanggal sebaran harian (YYYY-MM-DD)
  minPlayerLevel: number; // Level minimal pemain yang dibutuhkan (1-10)
  unlockTitle: string; // Gelar pangkat pembuka, e.g. "Penambang Pemula", "Penambang Terampil"
  isBonus?: boolean; // Titik deposit bonus khusus geofence GPS (< 50 meter)
  radiusMetersRequired?: number; // Radius geolokasi maksimal (default: 50 meter)
  bonusLabel?: string; // e.g., "Bonus Harian Geofence"
}

export interface PlayerLevelTier {
  level: number;
  title: string;
  badge: string;
  minSessions: number;
  maxDifficultyAllowed: 'Mudah' | 'Sedang' | 'Keras' | 'Ekstrem';
  description: string;
  iconName: string;
  color: string;
  accentColor: string;
  perks: string[];
}

export interface PlayerLevelProgress {
  level: number;
  title: string;
  badge: string;
  currentSessions: number;
  sessionsForCurrentLevel: number;
  sessionsForNextLevel: number;
  sessionsNeededForNextLevel: number;
  sessionsNeededForNext?: number;
  progressPercent: number;
  nextLevelTitle?: string;
  nextLevel?: number;
  isMaxLevel: boolean;
  maxDifficultyAllowed: 'Mudah' | 'Sedang' | 'Keras' | 'Ekstrem';
  perks: string[];
  iconName: string;
  color: string;
  accentColor: string;
  currentTier: PlayerLevelTier;
  nextTier?: PlayerLevelTier;
}

export interface DailyQuotaInfo {
  maxDaily: number; // 25 TIMAH per hari
  claimedToday: number;
  remainingToday: number;
  date: string;
  resetTimeFormatted: string;
  assumedPlayersCount: number; // 100 pemain
  totalDailyVolumePool: number; // 2500 TIMAH (60% Belitung = 1500, 40% Bangka = 1000)
  belitungPoolTokens: number; // 1500 TIMAH
  bangkaPoolTokens: number; // 1000 TIMAH
}

export interface GeologicalStratum {
  id: string;
  name: string;
  depthMinRatio: number; // 0.0 to 1.0
  depthMaxRatio: number; // 0.0 to 1.0
  baseHardness: number; // Resistance multiplier (0.6x to 4.5x)
  resistanceLevel: 'Sangat Rendah' | 'Rendah' | 'Sedang' | 'Tinggi' | 'Ekstrem';
  recommendedBitTier: 'Standard' | 'Advanced' | 'Pro' | 'Legendary';
  recommendedBitName: string;
  recommendedTorque: {
    minRpm: number;
    maxRpm: number;
    minPressure: number;
    maxPressure: number;
    label: string;
  };
  description: string;
  color: string;
  badge: string;
}

export interface DrillingHistoryRecord {
  id: string;
  timestamp: number;
  siteId: string;
  siteName: string;
  siteType: 'Darat' | 'Laut' | 'Aluvial';
  difficulty: 'Mudah' | 'Sedang' | 'Keras' | 'Ekstrem';
  maxDepthAchieved: number;
  targetDepth: number;
  tinExtractedKg: number;
  tokensYield: number;
  status: 'COMPLETED' | 'BIT_BROKEN' | 'OVERHEATED' | 'ABORTED';
  brokenReason?: 'ANGLE_SNAP' | 'WEAR_OUT' | null;
  equippedBitName: string;
  equippedBitTier: string;
  peakTemperature: number;
  overheatCount: number;
  incidents: string[];
}

export interface DrillingSessionState {
  currentDepth: number; // in meters
  targetDepth: number; // in meters
  pressure: number; // 0 to 100
  rpmSpeed: number; // 0 to 100
  temperature: number; // 0 to 130°C
  peakTemperature: number; // Suhu tertinggi yang dicapai selama sesi ini
  drillBitHealth: number; // 0 to 100%
  dieselFuel: number; // 0 to 100% (Bahan Bakar Solar)
  tinExtractedKg: number; // In Kilograms
  tokensYield: number; // Calculated TIMAH ERC-20 Tokens
  isDrilling: boolean;
  isOverheated: boolean;
  isBroken: boolean;
  isCompleted: boolean;
  isClaimed: boolean; // Klaim reward hasil pengeboran hanya dapat dilakukan satu kali setiap sesi pengeboran
  currentSoilLayer: string;
  drillAngle: number; // Sudut kemiringan mata bor dalam derajat (-45° s/d +45°, 0° = tegak lurus sempurna)
  steeringInput: number; // Posisi kemudi pemain (-30 s/d +30 derajat koreksi)
  difficulty: 'Mudah' | 'Sedang' | 'Keras' | 'Ekstrem';
  isAngleWarning: boolean;
  angleDeviationSeverity?: 'normal' | 'warning' | 'critical' | 'extreme';
  brokenReason?: 'ANGLE_SNAP' | 'WEAR_OUT' | null;
  thermalThrottlingPercent: number; // Penalti perlambatan laju bor akibat suhu tinggi (0% s/d 60%)
  overheatIncidentsCount: number; // Jumlah kejadian overheat pada sesi berjalan
  sessionIncidents: string[]; // Daftar insiden yang tercatat pada sesi
  activeStratum?: GeologicalStratum;
}

export interface WalletState {
  address: string;
  ethBalance: string;
  timahBalance: string;
  tokenSymbol: string;
  isLoading: boolean;
  isConnected: boolean;
  isCustomKey?: boolean;
  dailyQuota?: DailyQuotaInfo;
  unclaimedRewardTokens?: number;
}

export interface FaucetServerStatus {
  success: boolean;
  network: string;
  contractAddress: string;
  senderAddress: string;
  ethBalance: string;
  timahBalance: string;
  tokenSymbol: string;
  tokenName: string;
  tokenDecimals: number;
  totalClaimsProcessed: number;
  dailyEconomics?: {
    assumedPlayersCount: number;
    maxDailyPerUser: number;
    totalDailyVolumePool: number;
    belitungRatioPercent: number;
    bangkaRatioPercent: number;
    belitungVolumePool: number;
    bangkaVolumePool: number;
    currentDate: string;
  };
  securitySettings: {
    rateLimitSeconds: number;
    maxClaimPerSession: number;
    directRpcEnabled: boolean;
    nonceProtection: string;
  };
}

export interface TxAuditLog {
  id: string;
  txHash: string;
  recipient: string;
  amount: string;
  formattedAmount: string;
  timestamp: number;
  blockNumber?: number;
  status: 'PENDING' | 'CONFIRMED' | 'FAILED';
  locationName: string;
  drillingDepthMeters: number;
  gasPriceGwei?: string;
  errorMessage?: string;
}

export interface DrillBitItem {
  id: string;
  name: string;
  category: 'drill_bit';
  material: string;
  tier: 'Standard' | 'Advanced' | 'Pro' | 'Legendary';
  priceTokens: number;
  speedMultiplier: number;
  durabilityBase: number;
  heatResistance: number; // 1.0 = standard, 0.6 = 40% less heat
  granitePenetration: number;
  yieldBonus: number; // multiplier for tin extraction
  color: string;
  bgGradient: string;
  description: string;
  unlockedByDefault?: boolean;
}

export interface EquipmentUpgradeItem {
  id: string;
  name: string;
  category: 'upgrade';
  priceTokens: number;
  description: string;
  iconName: string;
  effectLabel: string;
  fuelSavingPercent?: number;
  cooldownBoostPercent?: number;
}

export interface ShopServiceItem {
  id: string;
  name: string;
  category: 'service';
  priceTokens: number;
  description: string;
  iconName: string;
  actionType: 'SHARPEN_BIT' | 'REFILL_FUEL' | 'OVERHAUL_ALL';
}

export interface PurchaseRecord {
  id: string;
  timestamp: number;
  type: 'BIT' | 'UPGRADE' | 'SERVICE';
  itemId: string;
  itemName: string;
  pricePaid: number;
  txHash?: string;
}

export type PlayerMode = 'guest' | 'miner';

export interface InventoryState {
  equippedBitId: string;
  ownedBitIds: string[];
  ownedUpgradeIds: string[];
  bitDurabilities?: Record<string, number>; // Maps bit.id -> remaining durability % (0 to 100)
}

export interface DailyBonusReward {
  day: number; // 1 to 7
  tokenBonus: number; // Base tokens
  speedBoostMinutes: number; // 0, 15, 30, 45, 60, 120
  speedMultiplier: number; // e.g. 1.25, 1.35, 1.5, 1.6
  title: string;
  description: string;
  iconName: string;
  isJackpot?: boolean;
}

export interface DailyBonusRecord {
  date: string; // YYYY-MM-DD
  day: number;
  tokensAwarded: number;
  speedBoostMinutes: number;
  speedMultiplier: number;
  timestamp: number;
}

export interface DailyBonusState {
  lastClaimDate: string; // YYYY-MM-DD
  lastClaimTimestamp: number;
  streakDays: number; // 1 to 7 (or resets to 1 if streak missed)
  totalClaimedCount: number;
  speedBoostExpiresAt?: number; // timestamp in ms
  speedMultiplier?: number; // 1.25 to 1.6
  history?: DailyBonusRecord[];
}
