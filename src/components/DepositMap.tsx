import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow, useMap } from '@vis.gl/react-google-maps';
import { DepositSite, PlayerLevelProgress } from '../types';
import { BANGKA_BELITUNG_DEPOSITS, getTodayDateString, calculateDistanceMeters, DAILY_ECONOMICS } from '../data/deposits';
import { getLevelInfo } from '../data/playerLevel';
import {
  Pickaxe, ShieldAlert, Layers, ChevronRight, ChevronDown, Info, Plus, Minus,
  Maximize2, MapPin, Award, Coins, Search,
  Target, Zap, Lock, Unlock, X, Gift, Navigation2, Compass, Radio, CheckCircle2, AlertTriangle
} from 'lucide-react';

interface DepositMapProps {
  apiKey: string;
  depositSites?: DepositSite[];
  onSelectSite: (site: DepositSite) => void;
  selectedSite: DepositSite;
  playerLevelProgress?: PlayerLevelProgress;
  onNavigateToProfile?: () => void;
  isGodMode?: boolean;
  onToggleGodMode?: (enabled?: boolean) => void;
}

// Helper to parse numeric Sn percentage from string like "74.8% Sn"
export function parseTinGradeNumeric(tinGradeStr: string): number {
  if (!tinGradeStr) return 70;
  const match = tinGradeStr.match(/(\d+(\.\d+)?)/);
  return match ? parseFloat(match[1]) : 70;
}

// Map Controller for smooth camera transitions and custom interactive zoom controls
const MapCameraAndControls: React.FC<{
  activeSite: DepositSite | null;
}> = ({ activeSite }) => {
  const map = useMap();
  const [currentZoom, setCurrentZoom] = useState<number>(8);

  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps) return;

    let zoomListener: google.maps.MapsEventListener | null = null;
    try {
      if (typeof map.addListener === 'function') {
        zoomListener = map.addListener('zoom_changed', () => {
          const z = map.getZoom();
          if (z !== undefined) setCurrentZoom(z);
        });
      }
    } catch {
      // safe fallback
    }

    return () => {
      if (zoomListener && google?.maps?.event?.removeListener) {
        google.maps.event.removeListener(zoomListener);
      }
    };
  }, [map]);

  // Pan smoothly when active site is changed
  useEffect(() => {
    if (!map || !activeSite) return;
    map.panTo({ lat: activeSite.lat, lng: activeSite.lng });
    const zoom = map.getZoom() || 8;
    if (zoom < 10) {
      map.setZoom(10);
    }
  }, [map, activeSite]);

  const handleZoomIn = () => {
    if (!map) return;
    const z = map.getZoom() || 8;
    map.setZoom(z + 1);
  };

  const handleZoomOut = () => {
    if (!map) return;
    const z = map.getZoom() || 8;
    map.setZoom(Math.max(1, z - 1));
  };

  const handleFocusBangka = () => {
    if (!map) return;
    map.panTo({ lat: -2.15, lng: 105.9 });
    map.setZoom(9);
  };

  const handleFocusBelitung = () => {
    if (!map) return;
    map.panTo({ lat: -2.85, lng: 107.85 });
    map.setZoom(9);
  };

  const handleResetBangkaBelitung = () => {
    if (!map) return;
    map.panTo({ lat: -2.4, lng: 106.8 });
    map.setZoom(8);
  };

  return (
    <div className="absolute right-3 top-3 z-10 flex flex-col items-center gap-1.5 font-mono select-none pointer-events-auto">
      {/* Zoom Controls Card */}
      <div className="w-8 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-0.5 shadow-2xl flex flex-col items-center gap-0.5">
        <button
          type="button"
          onClick={handleZoomIn}
          title="Perbesar Peta (Zoom In)"
          aria-label="Zoom In"
          className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-800/80 hover:bg-amber-500 hover:text-slate-950 text-slate-200 transition-all active:scale-90 text-xs font-bold"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <div className="h-px w-5 bg-slate-700/60" />
        <button
          type="button"
          onClick={handleZoomOut}
          title="Perkecil Peta (Zoom Out)"
          aria-label="Zoom Out"
          className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-800/80 hover:bg-amber-500 hover:text-slate-950 text-slate-200 transition-all active:scale-90 text-xs font-bold"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick Navigation Controls */}
      <div className="w-8 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-0.5 shadow-2xl flex flex-col items-center gap-1">
        <button
          type="button"
          onClick={handleFocusBelitung}
          title="Fokus ke Pulau Belitung (60% Deposit Timah)"
          aria-label="Fokus Belitung"
          className="w-7 h-7 rounded-lg bg-sky-950/90 hover:bg-sky-500 hover:text-slate-950 text-sky-300 border border-sky-500/40 text-[11px] font-bold flex items-center justify-center transition-all active:scale-90"
        >
          <span>🏝️</span>
        </button>

        <button
          type="button"
          onClick={handleFocusBangka}
          title="Fokus ke Pulau Bangka (40% Deposit Timah)"
          aria-label="Fokus Bangka"
          className="w-7 h-7 rounded-lg bg-amber-950/90 hover:bg-amber-500 hover:text-slate-950 text-amber-300 border border-amber-500/40 text-[11px] font-bold flex items-center justify-center transition-all active:scale-90"
        >
          <span>⛏️</span>
        </button>

        <button
          type="button"
          onClick={handleResetBangkaBelitung}
          title="Reset Tampilan (Semua Bangka Belitung)"
          aria-label="Tampilkan Seluruh Kepulauan"
          className="w-7 h-7 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 flex items-center justify-center transition-all active:scale-90"
        >
          <Maximize2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};

export const DepositMap: React.FC<DepositMapProps> = ({
  apiKey,
  depositSites = BANGKA_BELITUNG_DEPOSITS,
  onSelectSite,
  selectedSite,
  playerLevelProgress,
  onNavigateToProfile,
  isGodMode = false,
  onToggleGodMode,
}) => {
  const [activeSite, setActiveSite] = useState<DepositSite | null>(selectedSite || depositSites[0]);
  const [islandFilter, setIslandFilter] = useState<'ALL' | 'Belitung' | 'Bangka' | 'BONUS'>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'Darat' | 'Laut' | 'Aluvial'>('ALL');
  const [accessFilter, setAccessFilter] = useState<'ALL' | 'UNLOCKED' | 'LOCKED'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showActiveSiteDetail, setShowActiveSiteDetail] = useState<boolean>(true);
  const [lockedModalSite, setLockedModalSite] = useState<DepositSite | null>(null);

  // Real-time GPS Geolocation & Permission State
  const [userCoords, setUserCoords] = useState<{
    lat: number;
    lng: number;
    accuracy?: number;
    timestamp?: number;
  } | null>(null);
  const [isSimulatedGps, setIsSimulatedGps] = useState<boolean>(false);
  const [gpsStatus, setGpsStatus] = useState<'prompt' | 'granted' | 'denied' | 'simulated' | 'requesting'>('prompt');
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsWatchId, setGpsWatchId] = useState<number | null>(null);

  const playerLevel = playerLevelProgress?.level || 1;
  const currentSessions = playerLevelProgress?.currentSessions || 0;

  // Real-Time GPS Permission & Geolocation Watcher
  const requestGpsPermission = useCallback((isManual = false) => {
    if (!('geolocation' in navigator)) {
      setGpsStatus('denied');
      setGpsError('Perangkat atau peramban ini tidak mendukung sensor Geolocation GPS.');
      return;
    }

    setGpsStatus('requesting');
    setGpsError(null);

    // Initial position fetch
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!isSimulatedGps) {
          setUserCoords({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy),
            timestamp: pos.timestamp,
          });
          setGpsStatus('granted');
          setGpsError(null);
        }
      },
      (err) => {
        console.warn('Geolocation initial request error:', err);
        if (!isSimulatedGps) {
          setGpsStatus('denied');
          if (err.code === 1) {
            setGpsError('Izin akses lokasi ditolak oleh browser. Silakan aktifkan izin lokasi di pengaturan browser untuk memverifikasi jarak titik deposit bonus (< 50 meter).');
          } else if (err.code === 2) {
            setGpsError('Sinyal GPS / Posisi perangkat tidak tersedia. Pastikan GPS di perangkat Anda telah diaktifkan.');
          } else if (err.code === 3) {
            setGpsError('Waktu pencarian sinyal GPS habis (Timeout). Silakan klik "Minta Izin / Refresh GPS" untuk mencoba lagi.');
          } else {
            setGpsError(`Gagal mendapatkan GPS: ${err.message}`);
          }
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 3000 }
    );

    // Continuous Real-Time GPS Tracking
    try {
      if (gpsWatchId !== null) {
        navigator.geolocation.clearWatch(gpsWatchId);
      }
      const wid = navigator.geolocation.watchPosition(
        (pos) => {
          if (!isSimulatedGps) {
            setUserCoords({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: Math.round(pos.coords.accuracy),
              timestamp: pos.timestamp,
            });
            setGpsStatus('granted');
            setGpsError(null);
          }
        },
        (err) => {
          console.warn('Geolocation watch error:', err);
          if (!isSimulatedGps && err.code === 1) {
            setGpsStatus('denied');
            setGpsError('Izin akses lokasi ditolak oleh browser.');
          }
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 2000 }
      );
      setGpsWatchId(wid);
    } catch {
      // safe fallback
    }
  }, [isSimulatedGps, gpsWatchId]);

  useEffect(() => {
    requestGpsPermission(false);
    return () => {
      if (gpsWatchId !== null) {
        navigator.geolocation.clearWatch(gpsWatchId);
      }
    };
  }, []);

  useEffect(() => {
    if (selectedSite) {
      setActiveSite(selectedSite);
    }
  }, [selectedSite]);

  const isSiteUnlocked = (site: DepositSite) => {
    if (site.isBonus) return true; // Bonus sites are accessible by any level
    const req = site.minPlayerLevel || 1;
    return playerLevel >= req;
  };

  // Distance calculator helper
  const getSiteDistanceMeters = (site: DepositSite): number | null => {
    if (!userCoords) return null;
    return Math.round(calculateDistanceMeters(userCoords.lat, userCoords.lng, site.lat, site.lng));
  };

  const isWithinGeofence = (site: DepositSite): boolean => {
    if (!site.isBonus) return true;
    const dist = getSiteDistanceMeters(site);
    if (dist === null) return false;
    return dist < (site.radiusMetersRequired || 50);
  };

  // Check-In Simulation is STRICTLY ONLY available in God Mode
  const handleSimulateAtSite = (site: DepositSite) => {
    if (!isGodMode) {
      alert('Fitur Check-In Simulation hanya dapat dilakukan saat "God Mode" dalam posisi ON. Silakan aktifkan God Mode atau gunakan GPS asli perangkat Anda.');
      return;
    }
    // Simulate user coordinates within 15 meters of the deposit site (< 50m)
    setUserCoords({
      lat: site.lat + (Math.random() - 0.5) * 0.0001,
      lng: site.lng + (Math.random() - 0.5) * 0.0001,
      accuracy: 5,
      timestamp: Date.now(),
    });
    setIsSimulatedGps(true);
    setGpsStatus('simulated');
    setGpsError(null);
  };

  const handleResetRealGps = () => {
    setIsSimulatedGps(false);
    requestGpsPermission(true);
  };

  const bonusSitesList = depositSites.filter(s => s.isBonus);
  const bonusCount = bonusSitesList.length;
  const belitungCount = depositSites.filter(s => s.island === 'Belitung').length;
  const bangkaCount = depositSites.filter(s => s.island === 'Bangka').length;

  const unlockedCount = useMemo(() => {
    return depositSites.filter(isSiteUnlocked).length;
  }, [depositSites, playerLevel]);

  const lockedCount = depositSites.length - unlockedCount;

  // Strategic Hotspot Rankings
  const topGradeSites = useMemo(() => {
    return [...depositSites].sort(
      (a, b) => parseTinGradeNumeric(b.tinGrade) - parseTinGradeNumeric(a.tinGrade)
    );
  }, [depositSites]);

  const topAllocationSites = useMemo(() => {
    return [...depositSites].sort((a, b) => b.dailyAllocationTokens - a.dailyAllocationTokens);
  }, [depositSites]);

  const topSweetspotSites = useMemo(() => {
    return [...depositSites]
      .filter(s => s.soilDifficulty === 'Mudah' || s.soilDifficulty === 'Sedang')
      .sort((a, b) => parseTinGradeNumeric(b.tinGrade) - parseTinGradeNumeric(a.tinGrade));
  }, [depositSites]);

  const filteredSites = useMemo(() => {
    return depositSites.filter(s => {
      const matchIsland =
        islandFilter === 'ALL' ||
        (islandFilter === 'BONUS' ? s.isBonus : s.island === islandFilter);
      const matchType = typeFilter === 'ALL' || s.type === typeFilter;
      const unlocked = isSiteUnlocked(s);
      const matchAccess =
        accessFilter === 'ALL' ||
        (accessFilter === 'UNLOCKED' && unlocked) ||
        (accessFilter === 'LOCKED' && !unlocked);
      const matchQuery =
        searchQuery.trim() === '' ||
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.locationName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.district.toLowerCase().includes(searchQuery.toLowerCase());
      return matchIsland && matchType && matchAccess && matchQuery;
    });
  }, [depositSites, islandFilter, typeFilter, accessFilter, searchQuery, playerLevel]);

  const handleAttemptDrill = (site: DepositSite) => {
    if (!isSiteUnlocked(site)) {
      setLockedModalSite(site);
    } else {
      onSelectSite(site);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 text-slate-100">
      {/* Player Level Progression Strip Banner */}
      {playerLevelProgress && (
        <div className="bg-gradient-to-r from-slate-900 via-amber-950/40 to-slate-900 border-b border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold text-xs shrink-0">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-amber-300">Level {playerLevelProgress.level}: {playerLevelProgress.title}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  {playerLevelProgress.badge}
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                {unlockedCount} dari {depositSites.length} Titik Deposit Terbuka untuk Anda ({Math.round((unlockedCount / depositSites.length) * 100)}%)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!playerLevelProgress.isMaxLevel ? (
              <div className="flex items-center gap-2 text-[10px] font-mono">
                <div className="text-right hidden sm:block">
                  <span className="text-slate-400">Menuju Lv.{playerLevelProgress.nextLevel}:</span>{' '}
                  <strong className="text-amber-300">{playerLevelProgress.sessionsNeededForNextLevel} sesi lagi</strong>
                </div>
                <div className="w-20 sm:w-28 h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-700">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all duration-300"
                    style={{ width: `${playerLevelProgress.progressPercent}%` }}
                  />
                </div>
                <span className="text-amber-400 font-bold">{playerLevelProgress.progressPercent}%</span>
              </div>
            ) : (
              <div className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 rounded-full">
                👑 MAX LEVEL 10
              </div>
            )}

            {onNavigateToProfile && (
              <button
                type="button"
                onClick={onNavigateToProfile}
                className="text-[10px] text-amber-400 hover:text-amber-300 underline font-sans shrink-0"
              >
                Pangkat & Syarat →
              </button>
            )}
          </div>
        </div>
      )}

      {/* Filter Tabs (Island, Type, Bonus & Access Level) */}
      <div className="px-3 py-2 bg-slate-900/80 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
        {/* Island & Access Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar py-0.5">
          <button
            onClick={() => setIslandFilter('ALL')}
            className={`px-2.5 py-1 rounded-lg border font-medium transition-all shrink-0 ${
              islandFilter === 'ALL'
                ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            Semua ({depositSites.length})
          </button>

          {/* Bonus Filter Tab */}
          <button
            onClick={() => setIslandFilter('BONUS')}
            className={`px-2.5 py-1 rounded-lg border font-bold transition-all shrink-0 flex items-center gap-1.5 ${
              islandFilter === 'BONUS'
                ? 'bg-gradient-to-r from-amber-500/30 to-pink-500/30 border-amber-400 text-amber-200 shadow-sm'
                : 'bg-slate-800/60 border-amber-500/40 text-amber-400 hover:text-amber-200'
            }`}
          >
            <Gift className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span>🎁 Bonus Geofence ({bonusCount})</span>
          </button>

          <button
            onClick={() => setIslandFilter('Belitung')}
            className={`px-2.5 py-1 rounded-lg border font-medium transition-all shrink-0 ${
              islandFilter === 'Belitung'
                ? 'bg-sky-500/25 border-sky-400 text-sky-200 font-bold'
                : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            🏝️ Belitung ({belitungCount})
          </button>
          <button
            onClick={() => setIslandFilter('Bangka')}
            className={`px-2.5 py-1 rounded-lg border font-medium transition-all shrink-0 ${
              islandFilter === 'Bangka'
                ? 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
                : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            ⛏️ Bangka ({bangkaCount})
          </button>

          <span className="text-slate-700 mx-0.5">|</span>

          {/* Access Status Filter Chips */}
          <button
            onClick={() => setAccessFilter(prev => prev === 'UNLOCKED' ? 'ALL' : 'UNLOCKED')}
            className={`px-2 py-1 rounded-lg border text-[11px] font-mono transition-all shrink-0 flex items-center gap-1 ${
              accessFilter === 'UNLOCKED'
                ? 'bg-emerald-950/80 border-emerald-400 text-emerald-300 font-bold'
                : 'bg-slate-800/50 border-slate-700/50 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Unlock className="w-3 h-3 text-emerald-400" />
            <span>Terbuka ({unlockedCount})</span>
          </button>

          {lockedCount > 0 && (
            <button
              onClick={() => setAccessFilter(prev => prev === 'LOCKED' ? 'ALL' : 'LOCKED')}
              className={`px-2 py-1 rounded-lg border text-[11px] font-mono transition-all shrink-0 flex items-center gap-1 ${
                accessFilter === 'LOCKED'
                  ? 'bg-rose-950/80 border-rose-400 text-rose-300 font-bold'
                  : 'bg-slate-800/50 border-slate-700/50 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Lock className="w-3 h-3 text-rose-400" />
              <span>Terkunci ({lockedCount})</span>
            </button>
          )}
        </div>

        {/* Type Secondary Filter */}
        <div className="flex items-center gap-1 text-[11px]">
          <button
            onClick={() => setTypeFilter('ALL')}
            className={`px-2 py-0.5 rounded-md ${
              typeFilter === 'ALL'
                ? 'text-amber-300 font-bold underline'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Semua Tipe
          </button>
          <span className="text-slate-700">|</span>
          <button
            onClick={() => setTypeFilter('Darat')}
            className={`px-2 py-0.5 rounded-md ${
              typeFilter === 'Darat'
                ? 'text-amber-300 font-bold underline'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ⛏️ Darat
          </button>
          <span className="text-slate-700">|</span>
          <button
            onClick={() => setTypeFilter('Laut')}
            className={`px-2 py-0.5 rounded-md ${
              typeFilter === 'Laut'
                ? 'text-sky-300 font-bold underline'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ⚓ Laut
          </button>
          <span className="text-slate-700">|</span>
          <button
            onClick={() => setTypeFilter('Aluvial')}
            className={`px-2 py-0.5 rounded-md ${
              typeFilter === 'Aluvial'
                ? 'text-emerald-300 font-bold underline'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            🌊 Aluvial
          </button>
        </div>
      </div>

      {/* Live Real-Time GPS Status & Coordinates Bar */}
      <div className="bg-slate-900/95 border-b border-slate-800/90 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Status Badge */}
          <div className="flex items-center gap-1.5">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
              gpsStatus === 'granted'
                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                : gpsStatus === 'simulated'
                ? 'bg-sky-950/80 text-sky-300 border-sky-500/40'
                : gpsStatus === 'requesting'
                ? 'bg-amber-950/80 text-amber-300 border-amber-500/40 animate-pulse'
                : 'bg-rose-950/80 text-rose-300 border-rose-500/40'
            }`}>
              {gpsStatus === 'granted' ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>📡 GPS Real-Time Aktif</span>
                </>
              ) : gpsStatus === 'simulated' ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
                  <span>🎯 Simulasi GPS (God Mode)</span>
                </>
              ) : gpsStatus === 'requesting' ? (
                <>
                  <Compass className="w-3 h-3 text-amber-400 animate-spin" />
                  <span>⏳ Mengambil GPS...</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3 h-3 text-rose-400" />
                  <span>⚠️ GPS Nonaktif / Ditolak</span>
                </>
              )}
            </span>

            {/* Coordinates Display */}
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300 bg-slate-950/70 px-2 py-0.5 rounded-lg border border-slate-800">
              <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
              <span>
                {userCoords ? (
                  <>
                    Lat: <strong className="text-amber-300">{userCoords.lat.toFixed(6)}°</strong>, Lng:{' '}
                    <strong className="text-amber-300">{userCoords.lng.toFixed(6)}°</strong>
                    {userCoords.accuracy !== undefined && (
                      <span className="text-[9px] text-slate-400 ml-1">
                        (±{userCoords.accuracy}m)
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-slate-400 italic">Koordinat GPS belum terdeteksi</span>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* GPS Actions (Refresh / Simulated / God Mode) */}
        <div className="flex items-center gap-1.5">
          {isSimulatedGps && (
            <button
              type="button"
              onClick={handleResetRealGps}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold border border-slate-700 flex items-center gap-1 transition-all active:scale-95"
              title="Kembali membaca GPS asli perangkat"
            >
              <Radio className="w-3 h-3 text-amber-400" />
              <span>Reset GPS Asli</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => requestGpsPermission(true)}
            className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-bold border border-amber-500/40 flex items-center gap-1 transition-all active:scale-95"
            title="Minta izin akses GPS atau refresh koordinat terkini"
          >
            <Navigation2 className="w-3 h-3 text-amber-400" />
            <span>Minta Izin / Refresh GPS</span>
          </button>
        </div>
      </div>

      {/* GPS Error Banner Notification */}
      {gpsError && !isSimulatedGps && (
        <div className="bg-gradient-to-r from-rose-950/90 via-slate-900 to-rose-950/90 border-b border-rose-500/40 px-3 py-1.5 text-xs text-rose-200 flex items-center justify-between gap-2 animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="text-[11px] leading-tight">{gpsError}</span>
          </div>
          <button
            type="button"
            onClick={() => requestGpsPermission(true)}
            className="px-2.5 py-0.5 rounded bg-rose-500 hover:bg-rose-400 text-slate-950 text-[10px] font-bold shrink-0 transition-all"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Map Container */}
      <div className="relative w-full h-[300px] sm:h-[370px] bg-slate-900 border-b border-slate-800 overflow-hidden">
        {apiKey ? (
          <APIProvider apiKey={apiKey} version="weekly">
            <Map
              defaultCenter={{ lat: -2.4, lng: 106.8 }}
              defaultZoom={8}
              mapId="DEMO_MAP_ID"
              gestureHandling="greedy"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
              options={{
                disableDefaultUI: true,
                zoomControl: false,
                mapTypeControl: false,
                streetViewControl: false,
                fullscreenControl: false,
                scrollwheel: true,
                disableDoubleClickZoom: false,
              }}
            >
              <MapCameraAndControls activeSite={activeSite} />

              {/* User Live GPS Location Marker */}
              {userCoords && (
                <AdvancedMarker
                  position={{ lat: userCoords.lat, lng: userCoords.lng }}
                  zIndex={200}
                  title={`Posisi GPS Anda: ${userCoords.lat.toFixed(6)}, ${userCoords.lng.toFixed(6)}`}
                >
                  <div className="relative flex items-center justify-center cursor-pointer group">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-xl ${
                      isSimulatedGps ? 'bg-sky-500 ring-4 ring-sky-400/50' : 'bg-emerald-500 ring-4 ring-emerald-400/50'
                    }`}>
                      <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    </div>
                    <span className={`absolute -inset-2 rounded-full animate-ping pointer-events-none ${
                      isSimulatedGps ? 'border border-sky-400/60' : 'border border-emerald-400/60'
                    }`} />
                  </div>
                </AdvancedMarker>
              )}

              {/* Simplified, Interactive Custom Markers for Deposit Sites */}
              {filteredSites.map(site => {
                const isSelected = activeSite?.id === site.id;
                const unlocked = isSiteUnlocked(site);
                const distMeters = getSiteDistanceMeters(site);
                const inRadius = site.isBonus && distMeters !== null && distMeters < (site.radiusMetersRequired || 50);

                return (
                  <AdvancedMarker
                    key={site.id}
                    position={{ lat: site.lat, lng: site.lng }}
                    onClick={() => setActiveSite(site)}
                    zIndex={isSelected ? 100 : site.isBonus ? 80 : 50}
                    title={`${site.isBonus ? '🎁 [BONUS GEOFENCE] ' : ''}${site.name} (${site.island}) - ${site.tinGrade} ${!unlocked ? `[Terkunci: Lv.${site.minPlayerLevel}]` : ''}`}
                  >
                    <div
                      className={`group relative flex items-center justify-center cursor-pointer transition-all duration-150 ${
                        isSelected ? 'scale-125 z-40' : 'hover:scale-125 hover:z-30'
                      }`}
                    >
                      {site.isBonus ? (
                        /* Bonus Site Marker: Compact Golden Badge with Pulse Radar */
                        <div
                          className={`relative flex items-center justify-center w-7 h-7 rounded-full shadow-lg transition-transform ${
                            inRadius
                              ? 'bg-gradient-to-tr from-emerald-600 via-teal-400 to-emerald-300 ring-2 ring-emerald-400 shadow-emerald-500/50'
                              : isSelected
                              ? 'bg-gradient-to-tr from-amber-500 via-yellow-300 to-amber-400 ring-4 ring-amber-400/90 shadow-amber-500/60'
                              : 'bg-gradient-to-tr from-amber-600 via-yellow-400 to-amber-300 ring-2 ring-yellow-400/90 shadow-yellow-500/40'
                          }`}
                        >
                          <span className="text-xs select-none">🎁</span>
                          {/* Animated Radar Pulse */}
                          <span className="absolute -inset-1 rounded-full border border-yellow-400/60 animate-ping pointer-events-none" />
                        </div>
                      ) : (
                        /* Regular Site Marker: Compact, Polished Circle */
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center shadow-md border-2 transition-all select-none ${
                            !unlocked
                              ? 'bg-slate-900 border-slate-600 text-slate-400 opacity-80'
                              : site.island === 'Belitung'
                              ? 'bg-sky-950 border-sky-400 text-sky-200'
                              : 'bg-amber-950 border-amber-400 text-amber-200'
                          } ${isSelected ? 'ring-4 ring-amber-400 shadow-amber-500/50 scale-120' : ''}`}
                        >
                          {!unlocked ? (
                            <Lock className="w-2.5 h-2.5 text-rose-400" />
                          ) : (
                            <span className="text-[10px] font-bold">
                              {site.island === 'Belitung' ? '🏝️' : '⛏️'}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Micro Grade Tag for Selected Site */}
                      {isSelected && (
                        <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded bg-slate-950/95 border border-amber-400/70 text-[9px] font-mono font-bold text-amber-300 whitespace-nowrap shadow-md pointer-events-none z-50">
                          {site.name.split(' ')[0]} • {site.tinGrade}
                        </div>
                      )}
                    </div>
                  </AdvancedMarker>
                );
              })}

              {activeSite && (
                <InfoWindow
                  position={{ lat: activeSite.lat, lng: activeSite.lng }}
                  onCloseClick={() => setActiveSite(null)}
                >
                  {(() => {
                    const unlocked = isSiteUnlocked(activeSite);
                    const reqLevelTier = getLevelInfo(activeSite.minPlayerLevel || 1);
                    const sessionsNeeded = Math.max(0, reqLevelTier.minSessions - currentSessions);
                    const distMeters = getSiteDistanceMeters(activeSite);
                    const withinRadius = activeSite.isBonus ? (distMeters !== null && distMeters < (activeSite.radiusMetersRequired || 50)) : true;

                    return (
                      <div className="p-2.5 max-w-[280px] text-slate-900 font-sans">
                        {/* Status Header */}
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded ${
                              activeSite.isBonus
                                ? 'bg-gradient-to-r from-amber-100 to-pink-100 text-amber-900 border border-amber-300 font-bold'
                                : activeSite.island === 'Belitung'
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {activeSite.isBonus ? '🎁 DEPOSIT BONUS' : `Pulau ${activeSite.island}`}
                          </span>
                          <span
                            className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                              activeSite.soilDifficulty === 'Mudah'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                : activeSite.soilDifficulty === 'Sedang'
                                ? 'bg-amber-100 text-amber-800 border-amber-300'
                                : activeSite.soilDifficulty === 'Keras'
                                ? 'bg-orange-100 text-orange-800 border-orange-300'
                                : 'bg-rose-100 text-rose-800 border-rose-300'
                            }`}
                          >
                            {activeSite.soilDifficulty}
                          </span>
                        </div>

                        <h3 className="font-bold text-sm text-slate-900 leading-tight">
                          {activeSite.name}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {activeSite.locationName}, {activeSite.district} ({activeSite.island})
                        </p>

                        {/* Geofence GPS Radius Requirements for Bonus Sites */}
                        {activeSite.isBonus && (
                          <div className="my-2 p-2 bg-gradient-to-r from-amber-50 to-pink-50 border border-amber-200 rounded-lg text-xs space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-amber-900 flex items-center gap-1">
                                <Radio className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                                Syarat Geofence GPS:
                              </span>
                              <span className="font-mono font-bold text-amber-800 text-[11px]">
                                &lt; 50 Meter
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] font-mono pt-0.5 border-t border-amber-200/60">
                              <span className="text-slate-600">Jarak GPS Anda:</span>
                              <span className={`font-bold ${withinRadius ? 'text-emerald-700' : 'text-rose-700'}`}>
                                {distMeters !== null ? `${distMeters} meter` : 'GPS Belum Terdeteksi'}
                              </span>
                            </div>

                            <div className="flex items-center justify-between pt-1">
                              {withinRadius ? (
                                <span className="text-[10px] text-emerald-800 font-bold bg-emerald-100 px-1.5 py-0.5 rounded flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Di Dalam Radius (&lt; 50m)
                                </span>
                              ) : (
                                <span className="text-[10px] text-rose-800 font-bold bg-rose-100 px-1.5 py-0.5 rounded flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3 text-rose-600" /> Di Luar Radius (&gt; 50m)
                                </span>
                              )}

                              {!withinRadius && isGodMode && (
                                <button
                                  type="button"
                                  onClick={() => handleSimulateAtSite(activeSite)}
                                  className="text-[10px] text-amber-900 bg-amber-200 hover:bg-amber-300 font-bold px-2 py-0.5 rounded shadow-sm transition-all"
                                  title="Simulasi lokasi perangkat pemain tepat di titik tambang ini (God Mode)"
                                >
                                  🎯 Check-In GPS (God Mode)
                                </button>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Level Lock Indicator (Regular Sites) */}
                        {!activeSite.isBonus && !unlocked && (
                          <div className="my-1.5 p-1.5 bg-rose-50 border border-rose-200 rounded text-[11px] text-rose-900 flex items-start gap-1.5">
                            <Lock className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                            <div>
                              <strong className="block text-rose-800">
                                Terkunci: Butuh Level {activeSite.minPlayerLevel} ({activeSite.unlockTitle})
                              </strong>
                              <span className="text-[10px] text-rose-700">
                                Selesaikan <strong>{sessionsNeeded} sesi bor lagi</strong> untuk membuka lokasi ini.
                              </span>
                            </div>
                          </div>
                        )}

                        {!activeSite.isBonus && unlocked && (
                          <div className="my-1 px-1.5 py-0.5 bg-emerald-50 border border-emerald-200 rounded text-[10px] text-emerald-800 flex items-center gap-1">
                            <Unlock className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span>Terbuka untuk Level Anda (Lv.{activeSite.minPlayerLevel}+)</span>
                          </div>
                        )}

                        <div className="my-1.5 p-1.5 bg-amber-50 rounded border border-amber-200 text-xs grid grid-cols-2 gap-1 font-mono">
                          <div>
                            <span className="text-[10px] text-slate-500 block">Kadar Kasiterit:</span>
                            <strong className="text-amber-800">
                              {activeSite.tinGrade}
                            </strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block">Kedalaman:</span>
                            <strong className="text-slate-800">{activeSite.depthTargetMeters} Meter (Dangkal)</strong>
                          </div>
                        </div>

                        <div className="mb-2 px-1.5 py-1 bg-slate-100 rounded text-[10px] text-slate-700 font-mono flex items-center justify-between">
                          <span>Alokasi Pool Hari Ini:</span>
                          <strong className="text-amber-800 font-bold">
                            {activeSite.dailyAllocationTokens} TIMAH
                          </strong>
                        </div>

                        {activeSite.isBonus ? (
                          withinRadius ? (
                            <button
                              onClick={() => onSelectSite(activeSite)}
                              className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold py-1.5 px-3 rounded-lg text-xs shadow transition-all flex items-center justify-center gap-1"
                            >
                              <Gift className="w-3.5 h-3.5" />
                              <span>Mulai Pengeboran Bonus (Dangkal {activeSite.depthTargetMeters}m)</span>
                            </button>
                          ) : (
                            <div className="space-y-1">
                              {isGodMode ? (
                                <button
                                  onClick={() => {
                                    handleSimulateAtSite(activeSite);
                                    onSelectSite(activeSite);
                                  }}
                                  className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-1.5 px-3 rounded-lg text-xs shadow transition-all flex items-center justify-center gap-1"
                                >
                                  <Compass className="w-3.5 h-3.5" />
                                  <span>Check-In GPS &lt; 50m (God Mode)</span>
                                </button>
                              ) : (
                                <div className="p-2 bg-amber-100 rounded text-[10px] text-amber-900 text-center font-mono">
                                  Bawa perangkat dalam radius &lt; 50m dengan GPS aktif untuk membuka pengeboran.
                                </div>
                              )}
                            </div>
                          )
                        ) : unlocked ? (
                          <button
                            onClick={() => onSelectSite(activeSite)}
                            className="w-full bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold py-1.5 px-3 rounded-lg text-xs shadow transition-all flex items-center justify-center gap-1"
                          >
                            <Pickaxe className="w-3.5 h-3.5" />
                            <span>Mulai Pengeboran ({activeSite.soilDifficulty})</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => setLockedModalSite(activeSite)}
                            className="w-full bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold py-1.5 px-3 rounded-lg text-xs shadow transition-all flex items-center justify-center gap-1 border border-slate-700"
                          >
                            <Lock className="w-3.5 h-3.5 text-rose-400" />
                            <span>Lihat Syarat Buka (Lv.{activeSite.minPlayerLevel})</span>
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </InfoWindow>
              )}
            </Map>
          </APIProvider>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-900">
            <ShieldAlert className="w-10 h-10 text-amber-400 mb-2" />
            <h3 className="font-bold text-amber-300 text-sm">Google Maps API Key Diperlukan</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">
              Masukkan key GOOGLE_MAPS_PLATFORM_KEY pada Secrets di AI Studio untuk memuat peta deposit timah interaktif.
            </p>
          </div>
        )}
      </div>

      {/* Strategic Hotspots & Selected Location Detail */}
      <div className="p-3 flex-1 overflow-y-auto custom-scrollbar space-y-2.5">
        {/* Strategic Hotspot Radar (Strategy Recommendations Card) */}
        <div className="bg-gradient-to-r from-orange-950/40 via-slate-900 to-amber-950/30 border border-orange-500/30 rounded-xl p-2.5 shadow-lg space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-6 rounded-lg bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
                <Target className="w-3.5 h-3.5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-100 flex items-center gap-1">
                  <span>Radar Rekomendasi Titik Deposit</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-orange-500/20 text-orange-300 font-mono">
                    Statistik Geologi
                  </span>
                </h3>
                <p className="text-[10px] text-slate-400">
                  Rekomendasi titik tambang terbaik berdasarkan kalkulasi kadar kasiterit dan formasi batuan
                </p>
              </div>
            </div>
          </div>

          {/* 3 Strategic Recommendation Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-mono">
            {/* Top 1: Highest Grade */}
            {topGradeSites[0] && (
              <div
                onClick={() => setActiveSite(topGradeSites[0])}
                className="p-2 rounded-lg bg-slate-950/80 border border-red-500/40 hover:border-red-400 hover:bg-slate-900 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-[9px] mb-1">
                  <span className="px-1.5 py-0.2 rounded bg-red-500/20 text-red-300 font-bold border border-red-500/30 flex items-center gap-0.5">
                    Kadar Sn Tertinggi
                  </span>
                  <span className="text-slate-400">{topGradeSites[0].island}</span>
                </div>
                <h4 className="text-[11px] font-bold text-slate-200 truncate group-hover:text-red-300 transition-colors">
                  {topGradeSites[0].name}
                </h4>
                <div className="flex items-center justify-between mt-1 text-[10px]">
                  <span className="text-red-400 font-bold">{topGradeSites[0].tinGrade}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAttemptDrill(topGradeSites[0]);
                    }}
                    className={`text-[9px] underline ${
                      isSiteUnlocked(topGradeSites[0]) ? 'text-red-300 hover:text-white' : 'text-slate-400'
                    }`}
                  >
                    {isSiteUnlocked(topGradeSites[0]) ? 'Bor Titik Ini →' : `🔒 Butuh Lv.${topGradeSites[0].minPlayerLevel}`}
                  </button>
                </div>
              </div>
            )}

            {/* Top 2: Largest Pool */}
            {topAllocationSites[0] && (
              <div
                onClick={() => setActiveSite(topAllocationSites[0])}
                className="p-2 rounded-lg bg-slate-950/80 border border-amber-500/40 hover:border-amber-400 hover:bg-slate-900 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-[9px] mb-1">
                  <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30 flex items-center gap-0.5">
                    <Coins className="w-2.5 h-2.5" /> Alokasi Pool Terbesar
                  </span>
                  <span className="text-slate-400">{topAllocationSites[0].island}</span>
                </div>
                <h4 className="text-[11px] font-bold text-slate-200 truncate group-hover:text-amber-300 transition-colors">
                  {topAllocationSites[0].name}
                </h4>
                <div className="flex items-center justify-between mt-1 text-[10px]">
                  <span className="text-amber-400 font-bold">{topAllocationSites[0].dailyAllocationTokens} TIMAH</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAttemptDrill(topAllocationSites[0]);
                    }}
                    className={`text-[9px] underline ${
                      isSiteUnlocked(topAllocationSites[0]) ? 'text-amber-300 hover:text-white' : 'text-slate-400'
                    }`}
                  >
                    {isSiteUnlocked(topAllocationSites[0]) ? 'Bor Titik Ini →' : `🔒 Butuh Lv.${topAllocationSites[0].minPlayerLevel}`}
                  </button>
                </div>
              </div>
            )}

            {/* Top 3: Sweetspot */}
            {topSweetspotSites[0] && (
              <div
                onClick={() => setActiveSite(topSweetspotSites[0])}
                className="p-2 rounded-lg bg-slate-950/80 border border-emerald-500/40 hover:border-emerald-400 hover:bg-slate-900 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-[9px] mb-1">
                  <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30 flex items-center gap-0.5">
                    <Zap className="w-2.5 h-2.5" /> Sweetspot Ramah Bor
                  </span>
                  <span className="text-slate-400">{topSweetspotSites[0].soilDifficulty}</span>
                </div>
                <h4 className="text-[11px] font-bold text-slate-200 truncate group-hover:text-emerald-300 transition-colors">
                  {topSweetspotSites[0].name}
                </h4>
                <div className="flex items-center justify-between mt-1 text-[10px]">
                  <span className="text-emerald-400 font-bold">{topSweetspotSites[0].tinGrade}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAttemptDrill(topSweetspotSites[0]);
                    }}
                    className={`text-[9px] underline ${
                      isSiteUnlocked(topSweetspotSites[0]) ? 'text-emerald-300 hover:text-white' : 'text-slate-400'
                    }`}
                  >
                    {isSiteUnlocked(topSweetspotSites[0]) ? 'Bor Titik Ini →' : `🔒 Butuh Lv.${topSweetspotSites[0].minPlayerLevel}`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Compact Active Site Preview Bar */}
        {activeSite && (
          <div className={`border rounded-xl p-2.5 shadow-md space-y-2 transition-all ${
            activeSite.isBonus
              ? 'bg-gradient-to-r from-slate-900 via-amber-950/20 to-slate-900 border-amber-500/50 shadow-amber-500/10'
              : 'bg-slate-900 border-slate-800'
          }`}>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {activeSite.isBonus ? (
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 shadow-sm flex items-center gap-1 font-mono">
                      <Gift className="w-3 h-3 text-slate-950" />
                      BONUS GEOFENCE (Level Bebas)
                    </span>
                  ) : (
                    <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full border ${
                      activeSite.island === 'Belitung'
                        ? 'bg-sky-500/20 text-sky-300 border-sky-500/30'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    }`}>
                      Pulau {activeSite.island} ({activeSite.island === 'Belitung' ? '60%' : '40%'})
                    </span>
                  )}

                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    {activeSite.type}
                  </span>
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${
                    activeSite.soilDifficulty === 'Mudah'
                      ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30'
                      : activeSite.soilDifficulty === 'Sedang'
                      ? 'bg-amber-950/60 text-amber-300 border-amber-500/30'
                      : activeSite.soilDifficulty === 'Keras'
                      ? 'bg-orange-950/60 text-orange-300 border-orange-500/30'
                      : 'bg-rose-950/60 text-rose-300 border-rose-500/30'
                  }`}>
                    {activeSite.soilDifficulty}
                  </span>

                  {/* Geofence / Level Badge */}
                  {activeSite.isBonus ? (
                    (() => {
                      const dist = getSiteDistanceMeters(activeSite);
                      const inRadius = dist !== null && dist < (activeSite.radiusMetersRequired || 50);
                      return inRadius ? (
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 flex items-center gap-0.5">
                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" /> GPS &lt; 50m ({dist}m)
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-950/80 text-amber-300 border border-amber-500/40 flex items-center gap-0.5">
                          <Radio className="w-2.5 h-2.5 text-amber-400 animate-pulse" /> Jarak: {dist !== null ? `${dist}m (Wajib <50m)` : 'GPS Off'}
                        </span>
                      );
                    })()
                  ) : isSiteUnlocked(activeSite) ? (
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 flex items-center gap-0.5">
                      <Unlock className="w-2.5 h-2.5" /> Lv.{activeSite.minPlayerLevel}+ Terbuka
                    </span>
                  ) : (
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-rose-950/80 text-rose-300 border border-rose-500/40 flex items-center gap-0.5">
                      <Lock className="w-2.5 h-2.5" /> Butuh Lv.{activeSite.minPlayerLevel} ({activeSite.unlockTitle})
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-2 mt-1">
                  <h3 className="text-sm font-bold text-slate-100 truncate flex items-center gap-1">
                    {activeSite.isBonus && <Gift className="w-4 h-4 text-amber-400 inline" />}
                    <span>{activeSite.name}</span>
                  </h3>
                  <span className="text-[11px] text-slate-400 truncate hidden sm:inline">{activeSite.locationName} ({activeSite.island})</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {activeSite.isBonus && !isWithinGeofence(activeSite) && isGodMode && (
                  <button
                    type="button"
                    onClick={() => handleSimulateAtSite(activeSite)}
                    className="px-2 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-mono border border-amber-500/40 flex items-center gap-1 transition-all"
                    title="Simulasi lokasi GPS di titik ini (< 50m) - God Mode"
                  >
                    <Compass className="w-3 h-3 text-amber-400" />
                    <span>Check-In GPS</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowActiveSiteDetail(prev => !prev)}
                  className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-mono border border-slate-700 flex items-center gap-1 transition-all"
                  title="Detail Geologi & Spesifikasi"
                >
                  <Info className="w-3 h-3 text-amber-400" />
                  <span className="hidden sm:inline">Info</span>
                  <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${showActiveSiteDetail ? 'rotate-180' : ''}`} />
                </button>

                {activeSite.isBonus ? (
                  isWithinGeofence(activeSite) ? (
                    <button
                      onClick={() => onSelectSite(activeSite)}
                      className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs shadow-md flex items-center gap-1 transition-all active:scale-95"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Mulai Bor Bonus</span>
                    </button>
                  ) : isGodMode ? (
                    <button
                      onClick={() => {
                        handleSimulateAtSite(activeSite);
                        onSelectSite(activeSite);
                      }}
                      className="bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs shadow-md flex items-center gap-1 transition-all active:scale-95"
                      title="Simulasikan Check-In GPS dan langsung mulai pengeboran"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>Check-In &amp; Bor</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => onSelectSite(activeSite)}
                      className="bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 font-bold px-3 py-1.5 rounded-lg text-xs shadow-md flex items-center gap-1 transition-all"
                      title="Titik deposit bonus membutuhkan jarak GPS < 50 meter"
                    >
                      <Radio className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                      <span>Lihat Syarat GPS</span>
                    </button>
                  )
                ) : isSiteUnlocked(activeSite) ? (
                  <button
                    onClick={() => onSelectSite(activeSite)}
                    className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs shadow-md flex items-center gap-1 transition-all active:scale-95"
                  >
                    <Pickaxe className="w-3.5 h-3.5" />
                    <span>Mulai Bor</span>
                  </button>
                ) : (
                  <button
                    onClick={() => setLockedModalSite(activeSite)}
                    className="bg-slate-800 hover:bg-slate-700 border border-rose-500/40 text-rose-300 font-bold px-3 py-1.5 rounded-lg text-xs shadow-md flex items-center gap-1 transition-all"
                  >
                    <Lock className="w-3.5 h-3.5 text-rose-400" />
                    <span>Terkunci</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Specs Strip */}
            <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-mono pt-1 border-t border-slate-800/80">
              <div className="bg-slate-950/70 py-1 px-1 rounded-lg border border-slate-800/80">
                <span className="text-slate-500 block text-[8px] uppercase">Kadar Sn</span>
                <strong className="text-amber-400 text-[11px]">{activeSite.tinGrade}</strong>
              </div>
              <div className="bg-slate-950/70 py-1 px-1 rounded-lg border border-slate-800/80">
                <span className="text-slate-500 block text-[8px] uppercase">Kedalaman</span>
                <strong className="text-slate-200 text-[11px]">{activeSite.depthTargetMeters}m</strong>
              </div>
              <div className="bg-slate-950/70 py-1 px-1 rounded-lg border border-slate-800/80">
                <span className="text-slate-500 block text-[8px] uppercase">Kesulitan</span>
                <strong className={
                  activeSite.soilDifficulty === 'Mudah' ? 'text-emerald-400' :
                  activeSite.soilDifficulty === 'Sedang' ? 'text-amber-400' :
                  activeSite.soilDifficulty === 'Keras' ? 'text-orange-400' : 'text-rose-400'
                }>{activeSite.soilDifficulty}</strong>
              </div>
              <div className="bg-slate-950/70 py-1 px-1 rounded-lg border border-slate-800/80">
                <span className="text-slate-500 block text-[8px] uppercase">{activeSite.isBonus ? 'Pool Bonus' : 'Pool Harian'}</span>
                <strong className="text-yellow-300 text-[11px]">{activeSite.dailyAllocationTokens} TIMAH</strong>
              </div>
            </div>

            {/* Collapsible Detailed Description & History */}
            {showActiveSiteDetail && (
              <div className="pt-1.5 space-y-1.5 text-[11px] text-slate-300 animate-in fade-in zoom-in-95 duration-150 border-t border-slate-800/60">
                <p className="bg-slate-950/60 p-2 rounded-lg border border-slate-800/60 leading-relaxed text-slate-400">
                  {activeSite.description}
                </p>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400 italic px-1">
                  <Info className="w-3 h-3 text-amber-400 shrink-0" />
                  <span>"{activeSite.historicalNote}"</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Compact List of Deposit Sites */}
        <div className="bg-slate-900/60 border border-slate-800/90 rounded-xl p-2.5 space-y-2">
          {/* Header & Quick Search */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-xs font-bold text-slate-200">Daftar Titik Deposit Hari Ini</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-800 text-amber-400 font-bold border border-slate-700">
                {filteredSites.length} Titik
              </span>
            </div>

            {/* Inline Search Bar */}
            <div className="relative flex-1 sm:max-w-xs min-w-[160px]">
              <Search className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Cari titik / kecamatan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/80 text-slate-200 placeholder-slate-500 pl-7 pr-6 py-1 rounded-lg text-[11px] outline-none font-sans transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {/* Compact 2-Column Responsive Scrollable Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-56 sm:max-h-64 overflow-y-auto custom-scrollbar pr-1">
            {filteredSites.length > 0 ? (
              filteredSites.map(site => {
                const isSelected = activeSite?.id === site.id;
                const unlocked = isSiteUnlocked(site);

                return (
                  <div
                    key={site.id}
                    onClick={() => setActiveSite(site)}
                    className={`p-2 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-1.5 ${
                      isSelected
                        ? 'bg-slate-900 border-amber-500/80 ring-1 ring-amber-500/30'
                        : !unlocked
                        ? 'bg-slate-950/40 border-slate-800/40 hover:border-slate-700 opacity-80'
                        : 'bg-slate-950/70 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div
                        className={`w-6 h-6 rounded flex items-center justify-center text-[10px] shrink-0 font-bold ${
                          site.isBonus
                            ? 'bg-gradient-to-br from-amber-500/30 to-pink-500/30 text-amber-300 border border-amber-500/50 shadow-sm'
                            : !unlocked
                            ? 'bg-slate-800/80 text-slate-500 border border-slate-700'
                            : site.island === 'Belitung'
                            ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                            : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        {site.isBonus ? '🎁' : !unlocked ? '🔒' : site.island === 'Belitung' ? '🏝️' : '⛏️'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1 leading-tight">
                          <h4 className={`text-[11px] font-bold truncate ${site.isBonus ? 'text-amber-200' : unlocked ? 'text-slate-200' : 'text-slate-400'}`}>
                            {site.name}
                          </h4>
                          <span className={`text-[8px] font-mono px-1 py-0.2 rounded border shrink-0 ${
                            site.isBonus
                              ? 'bg-amber-950/80 text-amber-300 border-amber-500/40 font-bold'
                              : site.island === 'Belitung'
                              ? 'bg-sky-950/60 text-sky-300 border-sky-500/30'
                              : 'bg-amber-950/60 text-amber-300 border-amber-500/30'
                          }`}>
                            {site.isBonus ? 'BONUS' : site.island}
                          </span>
                        </div>
                        <div className="text-[9px] text-slate-400 font-mono mt-0.5 truncate flex items-center gap-1.5">
                          <span className="text-amber-400 font-semibold">{site.tinGrade}</span>
                          <span className="text-slate-600">•</span>
                          <span>{site.depthTargetMeters}m</span>
                          <span className="text-slate-600">•</span>
                          <span className="text-yellow-300 font-bold">{site.dailyAllocationTokens} T</span>
                          {site.isBonus ? (
                            <>
                              <span className="text-slate-600">•</span>
                              <span className="text-pink-400 font-bold">&lt;50m GPS</span>
                            </>
                          ) : !unlocked ? (
                            <>
                              <span className="text-slate-600">•</span>
                              <span className="text-rose-400 font-bold">Lv.{site.minPlayerLevel}</span>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {site.isBonus ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isWithinGeofence(site) && isGodMode) {
                            handleSimulateAtSite(site);
                          }
                          onSelectSite(site);
                        }}
                        className="px-2 py-1 rounded bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 text-[10px] font-bold shadow-sm transition-all flex items-center gap-0.5 shrink-0"
                        title={isWithinGeofence(site) ? 'Pilih Titik Bonus & Bor' : isGodMode ? 'Simulasi Check-In & Bor (God Mode)' : 'Pilih & Cek Jarak GPS'}
                      >
                        <Gift className="w-2.5 h-2.5" />
                        <span>Bor</span>
                        <ChevronRight className="w-2.5 h-2.5" />
                      </button>
                    ) : unlocked ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectSite(site);
                        }}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-amber-400 text-[10px] font-bold border border-slate-700 transition-all flex items-center gap-0.5 shrink-0"
                        title="Pilih & Mulai Pengeboran"
                      >
                        <span>Bor</span>
                        <ChevronRight className="w-2.5 h-2.5" />
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setLockedModalSite(site);
                        }}
                        className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-rose-300 text-[10px] font-bold border border-rose-500/30 transition-all flex items-center gap-0.5 shrink-0"
                        title={`Terkunci: Butuh Level ${site.minPlayerLevel}`}
                      >
                        <Lock className="w-2.5 h-2.5 text-rose-400" />
                        <span>Lv.{site.minPlayerLevel}</span>
                      </button>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="col-span-full py-6 text-center text-slate-500 text-xs">
                Tidak ada titik deposit yang sesuai dengan kata kunci pencarian.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Locked Site Requirement Modal */}
      {lockedModalSite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl p-4 sm:p-5 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-100 text-sm">Titik Deposit Terkunci</h3>
                  <p className="text-xs text-rose-300 font-mono">
                    Membutuhkan Level {lockedModalSite.minPlayerLevel} ({lockedModalSite.unlockTitle})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLockedModalSite(null)}
                className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Nama Lokasi:</span>
                <strong className="text-slate-200">{lockedModalSite.name}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Tingkat Kesulitan:</span>
                <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                  lockedModalSite.soilDifficulty === 'Ekstrem' ? 'bg-rose-950 text-rose-300' :
                  lockedModalSite.soilDifficulty === 'Keras' ? 'bg-orange-950 text-orange-300' :
                  'bg-amber-950 text-amber-300'
                }`}>
                  {lockedModalSite.soilDifficulty} ({lockedModalSite.depthTargetMeters}m)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Level Anda Saat Ini:</span>
                <span className="text-amber-400 font-bold font-mono">Level {playerLevel} ({playerLevelProgress?.title || 'Penambang'})</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-800/80 pt-1.5">
                <span className="text-slate-400">Sesi Pengeboran Kurang:</span>
                {(() => {
                  const reqTier = getLevelInfo(lockedModalSite.minPlayerLevel);
                  const needed = Math.max(0, reqTier.minSessions - currentSessions);
                  return (
                    <strong className="text-rose-400 font-mono text-sm">{needed} Sesi Bor Lagi</strong>
                  );
                })()}
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Semakin tinggi tingkat kesulitan batuan granit dan kedalaman cadangan timah, semakin tinggi pula pengalaman pengeboran yang disyaratkan untuk menjaga keselamatan rig dan integritas peralatan.
            </p>

            <div className="flex items-center justify-end gap-2 pt-1">
              {onNavigateToProfile && (
                <button
                  type="button"
                  onClick={() => {
                    setLockedModalSite(null);
                    onNavigateToProfile();
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all"
                >
                  Lihat Syarat Pangkat
                </button>
              )}
              <button
                type="button"
                onClick={() => setLockedModalSite(null)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all"
              >
                Pilih Titik yang Terbuka
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
