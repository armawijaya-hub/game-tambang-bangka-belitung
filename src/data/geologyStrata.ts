import { DepositSite, GeologicalStratum, DrillBitItem, DrillingHistoryRecord } from '../types';

/**
 * Detailed Stratigraphic Formations for Bangka Belitung Tin Mining Sites
 * Defines downhole rock resistance, recommended bit type, and optimal torque/RPM settings.
 */

export const LAUT_STRATA: GeologicalStratum[] = [
  {
    id: 'laut_lumpur',
    name: 'Sedimen Lumpur Laut Dangkal',
    depthMinRatio: 0.0,
    depthMaxRatio: 0.25,
    baseHardness: 0.7,
    resistanceLevel: 'Sangat Rendah',
    recommendedBitTier: 'Standard',
    recommendedBitName: 'Baja Karbon Standar / Cr-V',
    recommendedTorque: {
      minRpm: 60,
      maxRpm: 85,
      minPressure: 20,
      maxPressure: 45,
      label: 'RPM Tinggi (60-85%), Tekanan Rendah (20-45%)',
    },
    description: 'Lapisan lumpur sedimen marin lunak. Kurangi tekanan downforce agar pipa tidak amblas, maksimalkan putaran RPM.',
    color: '#0284c7',
    badge: 'Lumpur Lunak (0.7x Resistensi)',
  },
  {
    id: 'laut_lempung',
    name: 'Lempung Pasang-Surut Laut',
    depthMinRatio: 0.25,
    depthMaxRatio: 0.55,
    baseHardness: 1.15,
    resistanceLevel: 'Sedang',
    recommendedBitTier: 'Advanced',
    recommendedBitName: 'Paduan Krom-Vanadium (Cr-V)',
    recommendedTorque: {
      minRpm: 50,
      maxRpm: 70,
      minPressure: 40,
      maxPressure: 60,
      label: 'RPM Sedang (50-70%), Tekanan Sedang (40-60%)',
    },
    description: 'Lempung lengket khas delta pesisir. Gesekan liat dapat meningkatkan suhu jika RPM terlalu tinggi tanpa pendinginan.',
    color: '#0d9488',
    badge: 'Lempung Liat (1.15x Resistensi)',
  },
  {
    id: 'laut_kerikil',
    name: 'Kerikil Kasiterit & Kuarsa Laut',
    depthMinRatio: 0.55,
    depthMaxRatio: 0.80,
    baseHardness: 1.75,
    resistanceLevel: 'Tinggi',
    recommendedBitTier: 'Pro',
    recommendedBitName: 'Tungsten Karbida Matrix',
    recommendedTorque: {
      minRpm: 40,
      maxRpm: 65,
      minPressure: 55,
      maxPressure: 75,
      label: 'RPM Stabil (40-65%), Tekanan Tinggi (55-75%)',
    },
    description: 'Kerikil kasar kuarsa dan batu apung laut. Membutuhkan mata bor keras berbahan tungsten untuk mencegah keausan parah.',
    color: '#d97706',
    badge: 'Kerikil Kasar (1.75x Resistensi)',
  },
  {
    id: 'laut_kaksa',
    name: 'Lapisan Payzone Kasiterit SnO2 Laut',
    depthMinRatio: 0.80,
    depthMaxRatio: 1.0,
    baseHardness: 1.45,
    resistanceLevel: 'Sedang',
    recommendedBitTier: 'Pro',
    recommendedBitName: 'Tungsten Karbida / Intan PDC',
    recommendedTorque: {
      minRpm: 45,
      maxRpm: 65,
      minPressure: 50,
      maxPressure: 70,
      label: 'RPM Terkontrol (45-65%), Tekanan Stabil (50-70%)',
    },
    description: 'Lapisan kaya konsentrat timah (SnO2). Jaga kemiringan tegak lurus untuk memaksimalkan yield ekstraksi timah.',
    color: '#10b981',
    badge: 'Zona Bijih Timah Kaksa (SnO2)',
  },
];

export const ALUVIAL_STRATA: GeologicalStratum[] = [
  {
    id: 'aluvial_pasir',
    name: 'Topsoil Pasir Kuarsa Lepas',
    depthMinRatio: 0.0,
    depthMaxRatio: 0.25,
    baseHardness: 0.75,
    resistanceLevel: 'Sangat Rendah',
    recommendedBitTier: 'Standard',
    recommendedBitName: 'Baja Karbon Standar',
    recommendedTorque: {
      minRpm: 65,
      maxRpm: 90,
      minPressure: 25,
      maxPressure: 50,
      label: 'RPM Cepat (65-90%), Tekanan Rendah (25-50%)',
    },
    description: 'Pasir kuarsa aluvial lepas dengan friksi rendah. Penetrasi cepat dan suhu stabil.',
    color: '#eab308',
    badge: 'Pasir Kuarsa (0.75x Resistensi)',
  },
  {
    id: 'aluvial_kaolin',
    name: 'Lempung Kaolin Basah',
    depthMinRatio: 0.25,
    depthMaxRatio: 0.55,
    baseHardness: 1.1,
    resistanceLevel: 'Sedang',
    recommendedBitTier: 'Advanced',
    recommendedBitName: 'Paduan Krom-Vanadium (Cr-V)',
    recommendedTorque: {
      minRpm: 50,
      maxRpm: 75,
      minPressure: 40,
      maxPressure: 65,
      label: 'RPM Sedang (50-75%), Tekanan Sedang (40-65%)',
    },
    description: 'Endapan kaolin putih pekat Bangka Belitung. Mengurangi kecepatan penetrasi jika tekanan downforce kurang.',
    color: '#06b6d4',
    badge: 'Lempung Kaolin (1.1x Resistensi)',
  },
  {
    id: 'aluvial_konglomerat',
    name: 'Konglomerat Kerikil Kuarsit',
    depthMinRatio: 0.55,
    depthMaxRatio: 0.78,
    baseHardness: 1.65,
    resistanceLevel: 'Tinggi',
    recommendedBitTier: 'Pro',
    recommendedBitName: 'Tungsten Karbida Matrix',
    recommendedTorque: {
      minRpm: 40,
      maxRpm: 60,
      minPressure: 60,
      maxPressure: 80,
      label: 'RPM Rendah (40-60%), Tekanan Tinggi (60-80%)',
    },
    description: 'Batuan kuarsa tersementasi keras. Memerlukan torsi downforce tinggi dan mata bor tahan aus.',
    color: '#f97316',
    badge: 'Konglomerat Keras (1.65x Resistensi)',
  },
  {
    id: 'aluvial_kaksa',
    name: 'Lapisan Kaksa Timah Aluvial (SnO2)',
    depthMinRatio: 0.78,
    depthMaxRatio: 1.0,
    baseHardness: 1.35,
    resistanceLevel: 'Sedang',
    recommendedBitTier: 'Pro',
    recommendedBitName: 'Tungsten Karbida / Intan PDC',
    recommendedTorque: {
      minRpm: 50,
      maxRpm: 70,
      minPressure: 45,
      maxPressure: 65,
      label: 'RPM Optimal (50-70%), Tekanan (45-65%)',
    },
    description: 'Lapisan dasar lempung keras pembawa butiran kasiterit primer sekunder dengan rendemen tinggi.',
    color: '#10b981',
    badge: 'Lapisan Kaksa Aluvial Utama',
  },
];

export const DARAT_NORMAL_STRATA: GeologicalStratum[] = [
  {
    id: 'darat_topsoil',
    name: 'Topsoil Lempung Merah Laterit',
    depthMinRatio: 0.0,
    depthMaxRatio: 0.22,
    baseHardness: 0.85,
    resistanceLevel: 'Rendah',
    recommendedBitTier: 'Standard',
    recommendedBitName: 'Baja Karbon / Cr-V',
    recommendedTorque: {
      minRpm: 60,
      maxRpm: 80,
      minPressure: 30,
      maxPressure: 55,
      label: 'RPM Tinggi (60-80%), Tekanan Sedang (30-55%)',
    },
    description: 'Tanah pelapukan laterit merah dengan konsistensi gembur.',
    color: '#ea580c',
    badge: 'Laterit Merah (0.85x Resistensi)',
  },
  {
    id: 'darat_skis',
    name: 'Batuan Skis & Kuarsit Padat',
    depthMinRatio: 0.22,
    depthMaxRatio: 0.48,
    baseHardness: 1.4,
    resistanceLevel: 'Sedang',
    recommendedBitTier: 'Advanced',
    recommendedBitName: 'Paduan Krom-Vanadium (Cr-V)',
    recommendedTorque: {
      minRpm: 45,
      maxRpm: 65,
      minPressure: 50,
      maxPressure: 70,
      label: 'RPM Sedang (45-65%), Tekanan Tinggi (50-70%)',
    },
    description: 'Formasi batuan metamorf skis berlapis. Memerlukan penyesuaian sudut kemudi agar tidak tergelincir.',
    color: '#64748b',
    badge: 'Batuan Skis (1.4x Resistensi)',
  },
  {
    id: 'darat_granit',
    name: 'Pluton Granit Hardrock Primer',
    depthMinRatio: 0.48,
    depthMaxRatio: 0.75,
    baseHardness: 3.2,
    resistanceLevel: 'Tinggi',
    recommendedBitTier: 'Pro',
    recommendedBitName: 'Tungsten Karbida / Intan PDC',
    recommendedTorque: {
      minRpm: 35,
      maxRpm: 55,
      minPressure: 65,
      maxPressure: 85,
      label: 'RPM Rendah (35-55%), Tekanan Sangat Tinggi (65-85%)',
    },
    description: 'Batuan beku granit masif sangat keras. Mata bor baja biasa akan cepat panas dan aus! Gunakan Tungsten atau Intan PDC.',
    color: '#8b5cf6',
    badge: 'Granit Hardrock (3.2x Resistensi)',
  },
  {
    id: 'darat_kaksa',
    name: 'Urat Kuarsa Kasiterit Primer (SnO2)',
    depthMinRatio: 0.75,
    depthMaxRatio: 1.0,
    baseHardness: 1.6,
    resistanceLevel: 'Sedang',
    recommendedBitTier: 'Legendary',
    recommendedBitName: 'Intan Industri PDC (Terbaik)',
    recommendedTorque: {
      minRpm: 45,
      maxRpm: 65,
      minPressure: 50,
      maxPressure: 70,
      label: 'RPM Terukur (45-65%), Tekanan Stabil (50-70%)',
    },
    description: 'Urat hidrothermal kasiterit murni kadar tinggi (Sn > 75%). Hasil panen TIMAH maksimal.',
    color: '#10b981',
    badge: 'Urat Kasiterit Primer (Grade Tertinggi)',
  },
];

export const DARAT_EKSTREM_STRATA: GeologicalStratum[] = [
  {
    id: 'ekstrem_topsoil',
    name: 'Regolith Kerikil Granitik',
    depthMinRatio: 0.0,
    depthMaxRatio: 0.20,
    baseHardness: 1.1,
    resistanceLevel: 'Sedang',
    recommendedBitTier: 'Advanced',
    recommendedBitName: 'Krom-Vanadium / Tungsten',
    recommendedTorque: {
      minRpm: 55,
      maxRpm: 75,
      minPressure: 35,
      maxPressure: 60,
      label: 'RPM Terkontrol (55-75%), Tekanan (35-60%)',
    },
    description: 'Kerikil pelapukan granit tajam. Berisiko menggores stang bor sejak awal.',
    color: '#ca8a04',
    badge: 'Regolith Granitik (1.1x Resistensi)',
  },
  {
    id: 'ekstrem_hornfels',
    name: 'Batuan Metamorf Kontak Hornfels',
    depthMinRatio: 0.20,
    depthMaxRatio: 0.45,
    baseHardness: 1.95,
    resistanceLevel: 'Tinggi',
    recommendedBitTier: 'Pro',
    recommendedBitName: 'Tungsten Karbida Matrix',
    recommendedTorque: {
      minRpm: 40,
      maxRpm: 60,
      minPressure: 60,
      maxPressure: 80,
      label: 'RPM Rendah (40-60%), Tekanan Tinggi (60-80%)',
    },
    description: 'Batuan keras hasil pemanasan magma tektonik. Gesekan tinggi memicu akumulasi panas cepat.',
    color: '#dc2626',
    badge: 'Hornfels Tektonik (1.95x Resistensi)',
  },
  {
    id: 'ekstrem_granit_tektonik',
    name: 'Patahan Granit Tektonik Masif',
    depthMinRatio: 0.45,
    depthMaxRatio: 0.75,
    baseHardness: 4.2,
    resistanceLevel: 'Ekstrem',
    recommendedBitTier: 'Legendary',
    recommendedBitName: 'Mata Bor Intan Industri PDC',
    recommendedTorque: {
      minRpm: 30,
      maxRpm: 50,
      minPressure: 70,
      maxPressure: 90,
      label: 'RPM Rendah (30-50%), Tekanan Ekstrem (70-90%)',
    },
    description: 'Struktur granit ultra-padat dengan gaya geser lateral tinggi! Deviasi kemudi > 20° memicu patah stang bor seketika!',
    color: '#7e22ce',
    badge: 'Granit Tektonik Ekstrem (4.2x Resistensi)',
  },
  {
    id: 'ekstrem_greisen',
    name: 'Zona Greisen Kasiterit Kadar Murni (SnO2)',
    depthMinRatio: 0.75,
    depthMaxRatio: 1.0,
    baseHardness: 1.8,
    resistanceLevel: 'Tinggi',
    recommendedBitTier: 'Legendary',
    recommendedBitName: 'Mata Bor Intan Industri PDC',
    recommendedTorque: {
      minRpm: 40,
      maxRpm: 60,
      minPressure: 55,
      maxPressure: 75,
      label: 'RPM Presisi (40-60%), Tekanan Stabil (55-75%)',
    },
    description: 'Zona ubahan hidrotermal greisen terkaya di Bangka Belitung dengan butiran kasiterit murni kelas premium.',
    color: '#10b981',
    badge: 'Greisen SnO2 Super Premium',
  },
];

/**
 * Retrieve active Geological Stratum based on deposit site and current drilling depth
 */
export function getStratumAtDepth(deposit: DepositSite, currentDepth: number, targetDepth: number): GeologicalStratum {
  const tDepth = Math.max(1, targetDepth || deposit.depthTargetMeters || 60);
  const ratio = Math.max(0, Math.min(0.999, currentDepth / tDepth));

  let strataList: GeologicalStratum[];
  if (deposit.type === 'Laut') {
    strataList = LAUT_STRATA;
  } else if (deposit.type === 'Aluvial') {
    strataList = ALUVIAL_STRATA;
  } else if (deposit.soilDifficulty === 'Ekstrem') {
    strataList = DARAT_EKSTREM_STRATA;
  } else {
    strataList = DARAT_NORMAL_STRATA;
  }

  const found = strataList.find(s => ratio >= s.depthMinRatio && ratio < s.depthMaxRatio);
  return found || strataList[strataList.length - 1];
}

/**
 * Calculate drilling mechanics based on Geological Stratum, Equipped Bit, and Torque/RPM settings
 */
export interface StratumEvaluation {
  stratum: GeologicalStratum;
  effectiveHardness: number;
  isBitCompatible: boolean;
  bitMatchScore: 'PERFECT' | 'COMPATIBLE' | 'UNDERPOWERED';
  isRpmOptimal: boolean;
  isPressureOptimal: boolean;
  torqueStatusLabel: string;
  speedMultiplier: number;
  heatBonusFactor: number;
  wearBonusFactor: number;
  adviceMessage: string;
}

export function evaluateStratumMechanics(
  stratum: GeologicalStratum,
  equippedBit: DrillBitItem,
  rpm: number,
  pressure: number
): StratumEvaluation {
  // Check Bit tier match
  const tierRanks: Record<string, number> = {
    Standard: 1,
    Advanced: 2,
    Pro: 3,
    Legendary: 4,
  };

  const reqRank = tierRanks[stratum.recommendedBitTier] || 1;
  const currRank = tierRanks[equippedBit.tier] || 1;

  let bitMatchScore: 'PERFECT' | 'COMPATIBLE' | 'UNDERPOWERED' = 'COMPATIBLE';
  let isBitCompatible = true;
  let hardnessPenalty = 1.0;
  let wearPenalty = 1.0;
  let heatPenalty = 1.0;

  if (currRank >= reqRank + 1) {
    bitMatchScore = 'PERFECT';
    hardnessPenalty = 0.85; // Faster penetration
    wearPenalty = 0.75; // Slower wear
  } else if (currRank === reqRank) {
    bitMatchScore = 'COMPATIBLE';
    hardnessPenalty = 1.0;
  } else {
    // Underpowered bit for hard stratum!
    bitMatchScore = 'UNDERPOWERED';
    isBitCompatible = false;
    const diff = reqRank - currRank;
    hardnessPenalty = 1.0 + diff * 0.35; // Harder to drill
    wearPenalty = 1.0 + diff * 0.45; // Moderately faster wear
    heatPenalty = 1.0 + diff * 0.3; // Generates additional friction heat
  }

  // Granite penetration capability factor
  const penetrationBonus = equippedBit.granitePenetration || 1.0;
  const effectiveHardness = Math.max(0.4, (stratum.baseHardness * hardnessPenalty) / penetrationBonus);

  // Check RPM & Pressure compliance with recommended torque
  const { minRpm, maxRpm, minPressure, maxPressure } = stratum.recommendedTorque;
  const isRpmOptimal = rpm >= minRpm && rpm <= maxRpm;
  const isPressureOptimal = pressure >= minPressure && pressure <= maxPressure;

  let torqueSpeedMod = 1.0;
  let torqueHeatMod = 1.0;
  let torqueStatusLabel = '✓ Pengaturan Torsi & RPM Sesuai';

  if (!isRpmOptimal && rpm > maxRpm) {
    // Too fast RPM in hard rock = excess vibration & heat
    torqueHeatMod += 0.2;
    torqueSpeedMod *= 0.88;
    torqueStatusLabel = '⚠️ RPM Terlalu Tinggi untuk Lapisan Ini (Panas Cepat Naik)';
  } else if (!isRpmOptimal && rpm < minRpm) {
    torqueSpeedMod *= 0.75;
    torqueStatusLabel = '⚠️ RPM Kurang Bertenaga untuk Lapisan Ini';
  }

  if (!isPressureOptimal && pressure > maxPressure) {
    // Too high downforce = high friction heat & bit strain
    torqueHeatMod += 0.25;
    wearPenalty *= 1.15;
    torqueStatusLabel = '⚠️ Tekanan Downforce Terlalu Tinggi (Beban Gesek Berlebih)';
  } else if (!isPressureOptimal && pressure < minPressure) {
    torqueSpeedMod *= 0.75;
    torqueStatusLabel = '⚠️ Tekanan Kurang untuk Mengikis Lapisan Batuan Ini';
  }

  if (isRpmOptimal && isPressureOptimal) {
    torqueSpeedMod *= 1.15; // Optimal torque bonus!
    torqueHeatMod *= 0.9;
    torqueStatusLabel = '✓ Pengaturan Torsi & RPM Optimal (+15% Laju Penetrasi)';
  }

  // Construct advice message
  let adviceMessage = `${stratum.name}: `;
  if (bitMatchScore === 'UNDERPOWERED') {
    adviceMessage += `Mata bor (${equippedBit.name}) kurang tangguh untuk formasi ini! Disarankan ganti ke ${stratum.recommendedBitName}.`;
  } else if (!isRpmOptimal || !isPressureOptimal) {
    adviceMessage += `Atur RPM ke ${minRpm}-${maxRpm}% & Tekanan ke ${minPressure}-${maxPressure}% untuk efisiensi puncak.`;
  } else {
    adviceMessage += `Konfigurasi bor bekerja sangat efisien menembus ${stratum.badge}.`;
  }

  return {
    stratum,
    effectiveHardness,
    isBitCompatible,
    bitMatchScore,
    isRpmOptimal,
    isPressureOptimal,
    torqueStatusLabel,
    speedMultiplier: torqueSpeedMod,
    heatBonusFactor: heatPenalty * torqueHeatMod,
    wearBonusFactor: wearPenalty,
    adviceMessage,
  };
}

/**
 * Initial sample records for Drilling History to demonstrate session logging
 */
export const INITIAL_DRILLING_HISTORY: DrillingHistoryRecord[] = [
  {
    id: 'hist_sample_01',
    timestamp: Date.now() - 1000 * 60 * 45, // 45 mins ago
    siteId: 'pemali_sungailiat',
    siteName: 'Tambang Timah Primer Pemali',
    siteType: 'Darat',
    difficulty: 'Keras',
    maxDepthAchieved: 75.0,
    targetDepth: 75.0,
    tinExtractedKg: 62.4,
    tokensYield: 6.8,
    status: 'COMPLETED',
    equippedBitName: 'Mata Bor Tungsten Karbida',
    equippedBitTier: 'Pro',
    peakTemperature: 98,
    overheatCount: 0,
    incidents: ['Suhu hangat (98°C) di lapisan Pluton Granit Hardrock'],
  },
  {
    id: 'hist_sample_02',
    timestamp: Date.now() - 1000 * 60 * 120, // 2 hours ago
    siteId: 'tempilang_offshore',
    siteName: 'Penambangan Laut Tempilang',
    siteType: 'Laut',
    difficulty: 'Sedang',
    maxDepthAchieved: 28.5,
    targetDepth: 45.0,
    tinExtractedKg: 14.2,
    tokensYield: 1.5,
    status: 'BIT_BROKEN',
    brokenReason: 'ANGLE_SNAP',
    equippedBitName: 'Mata Bor Paduan Krom-Vanadium',
    equippedBitTier: 'Advanced',
    peakTemperature: 86,
    overheatCount: 0,
    incidents: [
      'Patah stang bor seketika akibat deviasi kemiringan ekstrim (+32.4°)',
      'Arus bawah laut mendorong bor keluar dari sumbu vertikal',
    ],
  },
  {
    id: 'hist_sample_03',
    timestamp: Date.now() - 1000 * 60 * 240, // 4 hours ago
    siteId: 'koba_air_bara',
    siteName: 'Tambang Aluvial Air Bara',
    siteType: 'Aluvial',
    difficulty: 'Mudah',
    maxDepthAchieved: 55.0,
    targetDepth: 55.0,
    tinExtractedKg: 48.0,
    tokensYield: 5.2,
    status: 'COMPLETED',
    equippedBitName: 'Mata Bor Baja Karbon Standar',
    equippedBitTier: 'Standard',
    peakTemperature: 74,
    overheatCount: 0,
    incidents: ['Pengeboran lancar tanpa insiden di lapisan aluvial'],
  },
];
