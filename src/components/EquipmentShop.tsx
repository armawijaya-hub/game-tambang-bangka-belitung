import React, { useState } from 'react';
import { DrillBitItem, EquipmentUpgradeItem, ShopServiceItem, WalletState } from '../types';
import { DRILL_BITS, EQUIPMENT_UPGRADES, SHOP_SERVICES, getDiscountedPrice } from '../data/equipment';
import {
  Pickaxe, Wrench, Fuel, Sparkles, Check, ArrowRight, ShieldCheck, Zap,
  Coins, Crown, Flame, Gauge, AlertCircle, ShoppingBag, Wind, ChevronRight,
  BadgePercent, Lock, LogIn, UserCheck
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface EquipmentShopProps {
  wallet: WalletState;
  inventory: {
    equippedBitId: string;
    ownedBitIds: string[];
    ownedUpgradeIds: string[];
  };
  isMinerMode?: boolean;
  onEquipBit: (bitId: string) => void;
  onPurchaseBit: (bit: DrillBitItem, effectivePrice: number) => Promise<boolean>;
  onPurchaseUpgrade: (upgrade: EquipmentUpgradeItem, effectivePrice: number) => Promise<boolean>;
  onUseService: (service: ShopServiceItem, effectivePrice: number) => Promise<boolean>;
  onNavigateToDrill: () => void;
  onNavigateToWallet: () => void;
  onNavigateToProfile?: () => void;
  drillBitHealth: number;
  dieselFuel: number;
  temperature: number;
}

export const EquipmentShop: React.FC<EquipmentShopProps> = ({
  wallet,
  inventory,
  isMinerMode = false,
  onEquipBit,
  onPurchaseBit,
  onPurchaseUpgrade,
  onUseService,
  onNavigateToDrill,
  onNavigateToWallet,
  onNavigateToProfile,
  drillBitHealth,
  dieselFuel,
  temperature,
}) => {
  const [activeCategory, setActiveCategory] = useState<'bits' | 'services' | 'upgrades'>('bits');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const equippedBit = DRILL_BITS.find(b => b.id === inventory.equippedBitId) || DRILL_BITS[0];
  const userBalance = parseFloat(wallet.timahBalance || '0');

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleBuyBit = async (bit: DrillBitItem) => {
    const effectivePrice = getDiscountedPrice(bit.priceTokens, isMinerMode);
    if (userBalance < effectivePrice) {
      showToast('error', `Saldo TIMAH tidak cukup (${userBalance} / ${effectivePrice} TIMAH). Tambang lebih banyak bijih timah!`);
      return;
    }

    setProcessingId(bit.id);
    try {
      const ok = await onPurchaseBit(bit, effectivePrice);
      if (ok) {
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
        showToast('success', `Berhasil membeli & memasang ${bit.name}!`);
      }
    } catch (err: any) {
      showToast('error', err.message || 'Gagal memproses pembelian');
    } finally {
      setProcessingId(null);
    }
  };

  const handleBuyUpgrade = async (upg: EquipmentUpgradeItem) => {
    const effectivePrice = getDiscountedPrice(upg.priceTokens, isMinerMode);
    if (userBalance < effectivePrice) {
      showToast('error', `Saldo TIMAH tidak cukup (${userBalance} / ${effectivePrice} TIMAH).`);
      return;
    }

    setProcessingId(upg.id);
    try {
      const ok = await onPurchaseUpgrade(upg, effectivePrice);
      if (ok) {
        confetti({ particleCount: 60, spread: 50, origin: { y: 0.6 } });
        showToast('success', `Upgrade ${upg.name} berhasil diaktifkan!`);
      }
    } catch (err: any) {
      showToast('error', err.message || 'Gagal membeli upgrade');
    } finally {
      setProcessingId(null);
    }
  };

  const handleService = async (service: ShopServiceItem) => {
    const effectivePrice = getDiscountedPrice(service.priceTokens, isMinerMode);
    if (userBalance < effectivePrice) {
      showToast('error', `Saldo TIMAH tidak cukup untuk jasa ini (${userBalance} / ${effectivePrice} TIMAH).`);
      return;
    }

    setProcessingId(service.id);
    try {
      const ok = await onUseService(service, effectivePrice);
      if (ok) {
        confetti({ particleCount: 50, spread: 50, origin: { y: 0.7 } });
        showToast('success', `Jasa "${service.name}" berhasil diterapkan!`);
      }
    } catch (err: any) {
      showToast('error', err.message || 'Gagal menerapkan jasa bengkel');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-950 text-slate-100 p-3 space-y-3 font-sans">
      {/* Shop Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-amber-950/40 to-slate-900 border border-slate-800 rounded-2xl p-3 shadow-xl flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-yellow-400 p-0.5 shadow-lg shadow-amber-500/20">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-amber-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-100">Toko & Bengkel Pengeboran</span>
              <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                Bangka Teknik
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Peralatan tambang resmi & jasa servis bor</p>
          </div>
        </div>

        {/* User Balance Chip */}
        <button
          onClick={onNavigateToWallet}
          className="flex items-center gap-1.5 bg-slate-900/90 hover:bg-slate-800 border border-amber-500/40 px-3 py-1.5 rounded-xl shadow transition-all group text-right"
        >
          <Coins className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform shrink-0" />
          <div>
            <div className="text-[11px] font-bold text-amber-300 font-mono leading-none">
              {userBalance.toFixed(1)} TIMAH
            </div>
            <div className="text-[9px] text-slate-400 font-mono">Saldo Belanja</div>
          </div>
        </button>
      </div>

      {/* Floating Feedback Notification Toast */}
      {toastMessage && (
        <div
          className={`p-2.5 rounded-xl text-xs font-medium flex items-center gap-2 shadow-lg transition-all animate-in slide-in-from-top duration-200 ${
            toastMessage.type === 'success'
              ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/50'
              : 'bg-red-950/90 text-red-300 border border-red-500/50'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span className="flex-1">{toastMessage.text}</span>
        </div>
      )}

      {/* Mode Status Indicator (Compact Single-Line Micro-Bar) */}
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800/80 text-xs shadow-md">
        <div className="flex items-center gap-2 min-w-0">
          <div className={`w-2 h-2 rounded-full shrink-0 ${
            isMinerMode ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
          }`} />
          <span className="font-semibold text-slate-200 truncate text-[11px]">
            {isMinerMode ? 'Mode Penambang' : 'Mode Tamu'}
          </span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono font-bold shrink-0 ${
            isMinerMode
              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
              : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
          }`}>
            {isMinerMode ? 'Diskon ~20-30%' : 'Harga Standar'}
          </span>
        </div>

        {!isMinerMode && onNavigateToProfile && (
          <button
            type="button"
            onClick={onNavigateToProfile}
            className="px-2 py-0.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-bold shrink-0 flex items-center gap-1 shadow transition-all"
          >
            <LogIn className="w-3 h-3" />
            <span>Login Diskon</span>
          </button>
        )}
      </div>

      {/* Active Equipped Drill Bit Status Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-300 font-semibold">
            <Pickaxe className="w-4 h-4 text-amber-400" />
            <span>Mata Bor Terpasang di Rig:</span>
          </div>
          <button
            onClick={onNavigateToDrill}
            className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-bold font-mono transition-colors"
          >
            <span>Buka Simulator</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className={`p-2.5 rounded-xl border bg-gradient-to-r ${equippedBit.bgGradient} border-slate-700/80 flex items-center justify-between`}>
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shadow-md font-bold text-xs"
              style={{ backgroundColor: `${equippedBit.color}25`, color: equippedBit.color, border: `1px solid ${equippedBit.color}50` }}
            >
              <Pickaxe className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-100">{equippedBit.name}</span>
                <span
                  className="text-[9px] px-1.5 py-0.2 rounded-full font-bold uppercase"
                  style={{ backgroundColor: `${equippedBit.color}20`, color: equippedBit.color }}
                >
                  {equippedBit.tier}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                Speed: <span className="text-amber-300 font-bold">{equippedBit.speedMultiplier}x</span> • Durabilitas: <span className="text-sky-300 font-bold">{equippedBit.durabilityBase} HP</span> • Yield: <span className="text-emerald-300 font-bold">{equippedBit.yieldBonus}x</span>
              </p>
            </div>
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold flex items-center gap-1">
            <Check className="w-3 h-3" />
            <span>Aktif</span>
          </div>
        </div>

        {/* Quick Current Rig Status Bars */}
        <div className="grid grid-cols-3 gap-2 mt-2.5 pt-2.5 border-t border-slate-800/80 text-[10px] font-mono">
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="flex items-center gap-1">
                <Gauge className="w-3 h-3 text-sky-400" />
                Ketahanan Bor
              </span>
              <span className={drillBitHealth < 30 ? 'text-red-400 font-bold' : 'text-slate-200'}>
                {drillBitHealth.toFixed(0)}%
              </span>
            </div>
            <div className="w-full bg-slate-900 rounded-full h-1 overflow-hidden">
              <div
                className={`h-full ${drillBitHealth < 30 ? 'bg-red-500' : 'bg-sky-500'}`}
                style={{ width: `${drillBitHealth}%` }}
              />
            </div>
          </div>

          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="flex items-center gap-1">
                <Fuel className="w-3 h-3 text-amber-400" />
                Solar
              </span>
              <span className={dieselFuel < 25 ? 'text-red-400 font-bold' : 'text-slate-200'}>
                {dieselFuel.toFixed(0)}%
              </span>
            </div>
            <div className="w-full bg-slate-900 rounded-full h-1 overflow-hidden">
              <div
                className={`h-full ${dieselFuel < 25 ? 'bg-red-500' : 'bg-amber-500'}`}
                style={{ width: `${dieselFuel}%` }}
              />
            </div>
          </div>

          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="flex items-center gap-1">
                <Flame className="w-3 h-3 text-red-400" />
                Suhu Mesin
              </span>
              <span className="text-slate-200">{temperature.toFixed(0)}°C</span>
            </div>
            <div className="w-full bg-slate-900 rounded-full h-1 overflow-hidden">
              <div
                className={`h-full ${temperature > 85 ? 'bg-red-500' : 'bg-emerald-500'}`}
                style={{ width: `${Math.min(100, (temperature / 120) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Category Navigation Pills */}
      <div className="grid grid-cols-3 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-medium">
        <button
          onClick={() => setActiveCategory('bits')}
          className={`py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            activeCategory === 'bits'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Pickaxe className="w-3.5 h-3.5" />
          <span>Mata Bor ({DRILL_BITS.length})</span>
        </button>

        <button
          onClick={() => setActiveCategory('services')}
          className={`py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            activeCategory === 'services'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>Jasa Bengkel ({SHOP_SERVICES.length})</span>
        </button>

        <button
          onClick={() => setActiveCategory('upgrades')}
          className={`py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            activeCategory === 'upgrades'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Upgrade ({EQUIPMENT_UPGRADES.length})</span>
        </button>
      </div>

      {/* CATEGORY 1: DRILL BITS */}
      {activeCategory === 'bits' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>Koleksi Mata Bor & Material Penetrasi</span>
            <span className="text-[10px] text-amber-400 font-mono">Paling bagus: Intan PDC</span>
          </div>

          {DRILL_BITS.map((bit) => {
            const isOwned = inventory.ownedBitIds.includes(bit.id);
            const isEquipped = inventory.equippedBitId === bit.id;
            const isLegendary = bit.tier === 'Legendary';
            const isProcessing = processingId === bit.id;

            return (
              <div
                key={bit.id}
                className={`border rounded-2xl p-3 relative overflow-hidden transition-all ${
                  isEquipped
                    ? 'border-amber-500/80 bg-slate-900/90 shadow-lg shadow-amber-500/10'
                    : isLegendary
                    ? 'border-purple-500/60 bg-gradient-to-br from-purple-950/40 via-slate-900 to-slate-950'
                    : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                }`}
              >
                {/* Special Tag for Best Drill Bit */}
                {isLegendary && (
                  <div className="absolute top-0 right-0 bg-gradient-to-l from-purple-600 to-indigo-600 text-white text-[9px] font-bold px-3 py-0.5 rounded-bl-xl flex items-center gap-1 shadow">
                    <Crown className="w-3 h-3 text-yellow-300" />
                    <span>MATA BOR PALING BAGUS</span>
                  </div>
                )}

                <div className="flex items-start justify-between gap-2 mt-1">
                  <div className="flex items-start gap-2.5">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow mt-0.5"
                      style={{ backgroundColor: `${bit.color}25`, color: bit.color, border: `1px solid ${bit.color}60` }}
                    >
                      <Pickaxe className="w-5 h-5" />
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-xs font-bold text-slate-100">{bit.name}</h4>
                        <span
                          className="text-[9px] px-1.5 py-0.2 rounded-full font-bold uppercase"
                          style={{ backgroundColor: `${bit.color}25`, color: bit.color }}
                        >
                          {bit.tier}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">{bit.material}</p>
                      <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{bit.description}</p>
                    </div>
                  </div>
                </div>

                {/* Specs Matrix */}
                <div className="grid grid-cols-4 gap-1.5 mt-2.5 bg-slate-950 p-2 rounded-xl border border-slate-800/80 text-[10px] font-mono text-center">
                  <div>
                    <span className="text-slate-500 block text-[9px]">Kecepatan</span>
                    <strong className="text-amber-400">{bit.speedMultiplier}x</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px]">Durabilitas</span>
                    <strong className="text-sky-400">{bit.durabilityBase} HP</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px]">Tahan Panas</span>
                    <strong className="text-emerald-400">+{Math.round((1 - bit.heatResistance) * 100)}%</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px]">Yield Timah</span>
                    <strong className="text-purple-400">{bit.yieldBonus}x</strong>
                  </div>
                </div>

                {/* Action Buttons: Equip / Buy */}
                <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-800/70">
                  <div className="text-xs font-mono">
                    {isOwned ? (
                      <div className="flex flex-col">
                        <span className="text-emerald-400 text-[11px] font-bold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          Telah Dimiliki
                        </span>
                        {(() => {
                          const health = inventory.bitDurabilities?.[bit.id] ?? 100;
                          return (
                            <span className={`text-[10px] ${health <= 0 ? 'text-red-400 font-bold' : health < 40 ? 'text-amber-400' : 'text-slate-400'}`}>
                              {health <= 0 ? '💥 Patah (0% HP)' : `Ketahanan: ${health.toFixed(0)}%`}
                            </span>
                          );
                        })()}
                      </div>
                    ) : (
                      <div className="flex flex-col">
                        {(() => {
                          const effectivePrice = getDiscountedPrice(bit.priceTokens, isMinerMode);
                          const isDiscounted = isMinerMode && bit.priceTokens > 0 && effectivePrice < bit.priceTokens;
                          return (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <div className="flex items-center gap-1">
                                <Coins className="w-3.5 h-3.5 text-amber-400" />
                                <span className="text-amber-300 font-bold">{effectivePrice} TIMAH</span>
                              </div>
                              {isDiscounted ? (
                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] text-slate-500 line-through">{bit.priceTokens}</span>
                                  <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1 py-0.2 rounded font-bold">
                                    Diskon Penambang
                                  </span>
                                </div>
                              ) : !isMinerMode && bit.priceTokens > 0 ? (
                                <span className="text-[9px] text-slate-500">Mode Tamu (Harga Normal)</span>
                              ) : null}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>

                  <div>
                    {isEquipped ? (
                      <button
                        disabled
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Sedang Terpasang</span>
                      </button>
                    ) : isOwned ? (
                      <button
                        onClick={() => {
                          onEquipBit(bit.id);
                          showToast('success', `Mata bor ditukar ke ${bit.name}!`);
                        }}
                        className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow transition-all active:scale-95 flex items-center gap-1.5"
                      >
                        <Pickaxe className="w-3.5 h-3.5" />
                        <span>Pasang ke Bor</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleBuyBit(bit)}
                        disabled={isProcessing}
                        className={`px-4 py-1.5 rounded-xl font-bold text-xs shadow-lg transition-all active:scale-95 flex items-center gap-1.5 ${
                          isLegendary
                            ? 'bg-gradient-to-r from-purple-500 via-indigo-500 to-purple-600 hover:from-purple-400 hover:to-indigo-400 text-white'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        } disabled:opacity-50`}
                      >
                        {isProcessing ? (
                          <>
                            <div className="w-3 h-3 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                            <span>Memproses...</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Beli & Pasang</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CATEGORY 2: WORKSHOP SERVICES */}
      {activeCategory === 'services' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>Layanan Pemeliharaan & Perbengkelan Tambang</span>
            <span className="text-[10px] text-sky-400 font-mono">Hasil Instan</span>
          </div>

          {SHOP_SERVICES.map((srv) => {
            const isProcessing = processingId === srv.id;
            const isRefill = srv.actionType === 'REFILL_FUEL';
            const isSharpen = srv.actionType === 'SHARPEN_BIT';
            const isOverhaul = srv.actionType === 'OVERHAUL_ALL';

            return (
              <div
                key={srv.id}
                className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl p-3 shadow-lg space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow mt-0.5 ${
                        isSharpen
                          ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                          : isRefill
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                          : 'bg-purple-500/20 text-purple-400 border border-purple-500/40'
                      }`}
                    >
                      {isSharpen ? (
                        <Wrench className="w-5 h-5" />
                      ) : isRefill ? (
                        <Fuel className="w-5 h-5" />
                      ) : (
                        <ShieldCheck className="w-5 h-5" />
                      )}
                    </div>

                    <div>
                      <h4 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                        <span>{srv.name}</span>
                        {isOverhaul && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 font-bold">
                            PAKET LENGKAP
                          </span>
                        )}
                      </h4>
                      <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{srv.description}</p>
                    </div>
                  </div>
                </div>

                {/* Service Impact Preview */}
                <div className="bg-slate-950 p-2 rounded-xl border border-slate-800/80 text-[11px] font-mono flex items-center justify-between text-slate-400">
                  <span>Hasil Pengerjaan:</span>
                  <strong className="text-emerald-400">
                    {isSharpen && 'Ketahanan Mata Bor Pulih 100%'}
                    {isRefill && 'Tangki Solar Terisi Penuh 100%'}
                    {isOverhaul && 'Bor 100% + Solar 100% + Suhu 25°C'}
                  </strong>
                </div>

                {/* Service Action Button */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex flex-col">
                    {(() => {
                      const effectivePrice = getDiscountedPrice(srv.priceTokens, isMinerMode);
                      const isDiscounted = isMinerMode && srv.priceTokens > 0 && effectivePrice < srv.priceTokens;
                      return (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <div className="flex items-center gap-1 font-mono text-xs text-amber-300 font-bold">
                            <Coins className="w-3.5 h-3.5 text-amber-400" />
                            <span>{effectivePrice} TIMAH</span>
                          </div>
                          {isDiscounted ? (
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] text-slate-500 line-through font-mono">{srv.priceTokens}</span>
                              <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1 py-0.2 rounded font-bold font-mono">
                                Diskon
                              </span>
                            </div>
                          ) : !isMinerMode && srv.priceTokens > 0 ? (
                            <span className="text-[9px] text-slate-500 font-mono">Mode Tamu</span>
                          ) : null}
                        </div>
                      );
                    })()}
                  </div>

                  <button
                    onClick={() => handleService(srv)}
                    disabled={isProcessing}
                    className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 text-xs font-bold shadow transition-all active:scale-95 flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isProcessing ? (
                      <>
                        <div className="w-3 h-3 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                        <span>Pengerjaan Bengkel...</span>
                      </>
                    ) : (
                      <>
                        <Wrench className="w-3.5 h-3.5" />
                        <span>Gunakan Jasa</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CATEGORY 3: EQUIPMENT UPGRADES */}
      {activeCategory === 'upgrades' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>Aksesori & Peningkatan Performa Mesin Bor</span>
            <span className="text-[10px] text-emerald-400 font-mono">Permanen</span>
          </div>

          {EQUIPMENT_UPGRADES.map((upg) => {
            const isOwned = inventory.ownedUpgradeIds.includes(upg.id);
            const isProcessing = processingId === upg.id;

            return (
              <div
                key={upg.id}
                className={`border rounded-2xl p-3 shadow-lg space-y-2.5 ${
                  isOwned
                    ? 'border-emerald-500/50 bg-slate-900/90'
                    : 'border-slate-800 bg-slate-900/80 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center shrink-0 shadow mt-0.5">
                      {upg.iconName === 'Fuel' ? <Fuel className="w-5 h-5" /> : <Wind className="w-5 h-5" />}
                    </div>

                    <div>
                      <h4 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                        <span>{upg.name}</span>
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                          {upg.effectLabel}
                        </span>
                      </h4>
                      <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{upg.description}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                  <div className="flex flex-col">
                    {isOwned ? (
                      <span className="text-emerald-400 text-[11px] font-bold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        Terpasang Permanen
                      </span>
                    ) : (
                      (() => {
                        const effectivePrice = getDiscountedPrice(upg.priceTokens, isMinerMode);
                        const isDiscounted = isMinerMode && upg.priceTokens > 0 && effectivePrice < upg.priceTokens;
                        return (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <div className="flex items-center gap-1 font-mono text-xs text-amber-300 font-bold">
                              <Coins className="w-3.5 h-3.5 text-amber-400" />
                              <span>{effectivePrice} TIMAH</span>
                            </div>
                            {isDiscounted ? (
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-slate-500 line-through font-mono">{upg.priceTokens}</span>
                                <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1 py-0.2 rounded font-bold font-mono">
                                  Diskon
                                </span>
                              </div>
                            ) : !isMinerMode && upg.priceTokens > 0 ? (
                              <span className="text-[9px] text-slate-500 font-mono">Mode Tamu</span>
                            ) : null}
                          </div>
                        );
                      })()
                    )}
                  </div>

                  {isOwned ? (
                    <div className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>Aktif</span>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleBuyUpgrade(upg)}
                      disabled={isProcessing}
                      className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow transition-all active:scale-95 flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {isProcessing ? (
                        <>
                          <div className="w-3 h-3 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                          <span>Memasang...</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-3.5 h-3.5" />
                          <span>Beli Upgrade</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
