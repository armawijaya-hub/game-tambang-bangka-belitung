import { DrillBitItem, EquipmentUpgradeItem, ShopServiceItem } from '../types';

/**
 * Rebalanced Equipment Catalog
 * Calibrated against the 25 TIMAH / day player earning cap:
 * - Starter Tier: 0 TIMAH (Gratis)
 * - Advanced Cr-V: 4 TIMAH (~1 sesi bor)
 * - Pro Tungsten: 9 TIMAH (~1-2 sesi bor)
 * - Legendary PDC Diamond: 18 TIMAH (~1 hari penuh penambangan aktif)
 * - Services: 1 - 2 TIMAH (Sangat terjangkau)
 */
export const DRILL_BITS: DrillBitItem[] = [
  {
    id: 'bit_carbon_steel',
    name: 'Mata Bor Baja Karbon Standar',
    category: 'drill_bit',
    material: 'High-Carbon Steel',
    tier: 'Standard',
    priceTokens: 0,
    speedMultiplier: 1.0,
    durabilityBase: 100,
    heatResistance: 1.0,
    granitePenetration: 1.0,
    yieldBonus: 1.0,
    color: '#94a3b8',
    bgGradient: 'from-slate-700 to-slate-900',
    description: 'Mata bor standar pabrikan. Cukup tangguh untuk lapisan tanah alluvial dan lempung dangkal.',
    unlockedByDefault: true,
  },
  {
    id: 'bit_crv_alloy',
    name: 'Mata Bor Paduan Krom-Vanadium',
    category: 'drill_bit',
    material: 'Chrome-Vanadium Alloy (Cr-V)',
    tier: 'Advanced',
    priceTokens: 4,
    speedMultiplier: 1.3,
    durabilityBase: 140,
    heatResistance: 0.85,
    granitePenetration: 1.3,
    yieldBonus: 1.2,
    color: '#38bdf8',
    bgGradient: 'from-sky-900 via-slate-900 to-slate-950',
    description: 'Baja paduan dengan ketahanan puntir tinggi. Mampu menembus lapisan pasir kuarsa lebih stabil.',
    unlockedByDefault: false,
  },
  {
    id: 'bit_tungsten_carbide',
    name: 'Mata Bor Tungsten Karbida',
    category: 'drill_bit',
    material: 'Tungsten Carbide Matrix (WC-Co)',
    tier: 'Pro',
    priceTokens: 9,
    speedMultiplier: 1.65,
    durabilityBase: 200,
    heatResistance: 0.7,
    granitePenetration: 1.7,
    yieldBonus: 1.5,
    color: '#f59e0b',
    bgGradient: 'from-amber-950 via-slate-900 to-slate-950',
    description: 'Tungsten karbida padat tahan gesekan ekstrem. Sangat efektif melubangi granit keras Bangka Belitung.',
    unlockedByDefault: false,
  },
  {
    id: 'bit_diamond_pdc',
    name: 'Mata Bor Intan Industri PDC (Terbaik)',
    category: 'drill_bit',
    material: 'Polycrystalline Diamond Compact (PDC)',
    tier: 'Legendary',
    priceTokens: 18,
    speedMultiplier: 2.2,
    durabilityBase: 350,
    heatResistance: 0.5,
    granitePenetration: 2.2,
    yieldBonus: 2.0,
    color: '#a855f7',
    bgGradient: 'from-purple-950 via-indigo-950 to-slate-950',
    description: 'Mata bor paling mutakhir dan terkuat di toko peralatan! Dilapisi intan sintetis ultra-keras, melipatgandakan kecepatan penetrasi batuan granit dan ekstraksi bijih timah.',
    unlockedByDefault: false,
  },
];

export const EQUIPMENT_UPGRADES: EquipmentUpgradeItem[] = [
  {
    id: 'upg_eco_injector',
    name: 'Injektor Solar High-Flow Eco',
    category: 'upgrade',
    priceTokens: 6,
    description: 'Mengoptimalkan pembakaran mesin diesel bor, menghemat konsumsi bahan bakar solar hingga 35%.',
    iconName: 'Fuel',
    effectLabel: 'Hemat Solar 35%',
    fuelSavingPercent: 35,
  },
  {
    id: 'upg_vortex_cooler',
    name: 'Radiator Sirkulasi Vortex Turbo',
    category: 'upgrade',
    priceTokens: 8,
    description: 'Meningkatkan pembuangan kalor pada sistem rotor, menurunkan laju panas dan mempercepat pendinginan 2x lipat.',
    iconName: 'Wind',
    effectLabel: 'Pendinginan Suhu 2x Cepat',
    cooldownBoostPercent: 50,
  },
];

export const SHOP_SERVICES: ShopServiceItem[] = [
  {
    id: 'srv_sharpen',
    name: 'Jasa Asah Mata Bor Presisi',
    category: 'service',
    priceTokens: 1,
    description: 'Pengasahan dan perbaikan mata bor menggunakan mesin gerinda hidrolik bengkel. Memulihkan ketahanan bor kembali 100%.',
    iconName: 'Wrench',
    actionType: 'SHARPEN_BIT',
  },
  {
    id: 'srv_refill_diesel',
    name: 'Jasa Pengisian Cepat Solar Industri',
    category: 'service',
    priceTokens: 1,
    description: 'Pengisian kilat tangki solar bertekanan tinggi dari tangki bahan bakar workshop. Solar langsung terisi penuh 100%.',
    iconName: 'Fuel',
    actionType: 'REFILL_FUEL',
  },
  {
    id: 'srv_overhaul',
    name: 'Paket Servis Total & Kalibrasi Mesin',
    category: 'service',
    priceTokens: 2,
    description: 'Paket komplit: Asah mata bor ke 100%, isi solar penuh 100%, serta dinginkan suhu mesin bor kembali normal.',
    iconName: 'ShieldCheck',
    actionType: 'OVERHAUL_ALL',
  },
];

/**
 * Mode Penambang Discount Helper:
 * Mode Penambang mendapatkan harga diskon khusus (~25% - 40% lebih murah)
 * Mode Tamu membayar harga normal toko.
 */
export function getDiscountedPrice(basePrice: number, isMinerMode: boolean): number {
  if (basePrice === 0) return 0;
  if (!isMinerMode) return basePrice;
  // Diskon khusus penambang terdaftar
  if (basePrice === 1) return 0.5;
  if (basePrice === 2) return 1.0;
  if (basePrice === 4) return 2.5;
  if (basePrice === 6) return 4.0;
  if (basePrice === 8) return 5.5;
  if (basePrice === 9) return 6.0;
  if (basePrice === 18) return 12.0;
  return Math.round(basePrice * 0.7 * 10) / 10;
}
