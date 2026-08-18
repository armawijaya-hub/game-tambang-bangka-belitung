import React, { useState, useEffect, useRef } from 'react';
import {
  DepositSite,
  DrillingSessionState,
  WalletState,
  DrillBitItem,
  ShopServiceItem,
  InventoryState,
  DrillingHistoryRecord,
  GeologicalStratum,
  DailyBonusState,
  PlayerLevelProgress,
} from '../types';
import { DRILL_BITS, SHOP_SERVICES } from '../data/equipment';
import {
  getStratumAtDepth,
  evaluateStratumMechanics,
  INITIAL_DRILLING_HISTORY,
  LAUT_STRATA,
  ALUVIAL_STRATA,
  DARAT_NORMAL_STRATA,
  DARAT_EKSTREM_STRATA,
} from '../data/geologyStrata';
import { recordDrillingToFirestore } from '../services/authService';
import { calculatePlayerLevel, isSiteUnlocked, PLAYER_LEVEL_TIERS } from '../data/playerLevel';
import { calculateDistanceMeters } from '../data/deposits';
import { DepositDensityChart } from './DepositDensityChart';
import { DrillingHistoryPanel } from './DrillingHistoryPanel';
import {
  Pickaxe, Flame, Gauge, Fuel, RotateCcw, AlertTriangle, CheckCircle2,
  Coins, ArrowRight, Zap, ShieldCheck, Sparkles, Volume2, VolumeX,
  ShoppingBag, Wrench, ChevronDown, ChevronLeft, ChevronRight, Check, Crown, Compass, Navigation2,
  Sliders, ArrowLeft, ArrowRight as ArrowRightIcon, RefreshCw, Activity, BarChart2,
  History, Thermometer, Layers, AlertOctagon, HelpCircle, Target, X, ShieldAlert, Gift, Clock, Lock, Award, Radio
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface DrillSimulatorProps {
  site: DepositSite;
  wallet: WalletState;
  inventory: InventoryState;
  isMinerMode?: boolean;
  currentUserId?: string | null;
  dailyBonusState?: DailyBonusState;
  drillingHistory?: DrillingHistoryRecord[];
  playerLevelProgress?: PlayerLevelProgress;
  onOpenDailyBonusModal?: () => void;
  onEquipBit: (bitId: string) => void;
  onUpdateBitDurability?: (bitId: string, health: number) => void;
  onRecordDrilling?: (record: DrillingHistoryRecord) => void;
  onClearHistory?: () => void;
  onUseService: (service: ShopServiceItem) => Promise<boolean>;
  onNavigateToShop: () => void;
  onNavigateToProfile?: () => void;
  onNavigateToMap?: () => void;
  onClaimTokens: (amount: number, siteName: string, depthMeters: number) => Promise<void>;
  isClaiming: boolean;
  claimSuccessTxHash?: string;
  onNavigateToWallet: () => void;
  // External service trigger hooks
  externalRefillTrigger?: number;
  externalRepairTrigger?: number;
  isGodMode?: boolean;
  onToggleGodMode?: (enabled?: boolean) => void;
}

export const DrillSimulator: React.FC<DrillSimulatorProps> = ({
  site,
  wallet,
  inventory,
  isMinerMode = false,
  currentUserId = null,
  dailyBonusState,
  drillingHistory = [],
  playerLevelProgress,
  onOpenDailyBonusModal,
  onEquipBit,
  onUpdateBitDurability,
  onRecordDrilling,
  onClearHistory,
  onUseService,
  onNavigateToShop,
  onNavigateToProfile,
  onNavigateToMap,
  onClaimTokens,
  isClaiming,
  claimSuccessTxHash,
  onNavigateToWallet,
  externalRefillTrigger,
  externalRepairTrigger,
  isGodMode = false,
  onToggleGodMode,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);

  // Active Equipped Drill Bit
  const equippedBit = DRILL_BITS.find(b => b.id === inventory.equippedBitId) || DRILL_BITS[0];
  const initialEquippedDurability = inventory.bitDurabilities?.[inventory.equippedBitId] ?? 100;
  const hasEcoInjector = inventory.ownedUpgradeIds?.includes('upg_eco_injector') || false;
  const hasVortexCooler = inventory.ownedUpgradeIds?.includes('upg_vortex_cooler') || false;

  // Drill Bit Quick Selection Modal state & Broken Warning Modal
  const [showBitSelector, setShowBitSelector] = useState<boolean>(false);
  const [showBrokenModal, setShowBrokenModal] = useState<boolean>(initialEquippedDurability <= 0);
  const [showDensityDropdown, setShowDensityDropdown] = useState<boolean>(false);
  const [showSteeringTrimDropdown, setShowSteeringTrimDropdown] = useState<boolean>(false);
  const [showPhysicsDropdown, setShowPhysicsDropdown] = useState<boolean>(false);
  const [showGeologyDropdown, setShowGeologyDropdown] = useState<boolean>(false);
  const [showSteeringDropdown, setShowSteeringDropdown] = useState<boolean>(true);
  const [showHistoryPanel, setShowHistoryPanel] = useState<boolean>(false);
  const [serviceProcessingId, setServiceProcessingId] = useState<string | null>(null);

  // Reference to track last saved health to prevent unnecessary re-renders
  const lastSavedHealthRef = useRef<number>(initialEquippedDurability);

  const hasLoggedSessionRef = useRef<boolean>(false);

  // Site Geology & Difficulty Profile derivation
  const getSiteGeology = (deposit: DepositSite) => {
    const autoDiff: DrillingSessionState['difficulty'] =
      deposit.soilDifficulty === 'Mudah' ? 'Mudah' :
      deposit.soilDifficulty === 'Keras' ? 'Keras' :
      deposit.soilDifficulty === 'Ekstrem' ? 'Ekstrem' : 'Sedang';

    let strataName = 'Formasi Aluvial Kuarsa';
    let soilTypeLabel = 'Pasir Kuarsa & Kasiterit';
    let stabilityLabel = 'Stabilitas Tinggi (0.5x Drift)';
    let challengeDesc = 'Formasi pasir aluvial lepas dengan friksi rendah. Pengeboran relatif cepat & stabil.';

    if (deposit.type === 'Laut') {
      strataName = 'Formasi Lepas Pantai (Offshore Alluvial)';
      soilTypeLabel = 'Sedimen Laut & Lumpur';
      stabilityLabel = 'Arus Bawah Laut (1.0x Drift)';
      challengeDesc = 'Endapan dasar laut dangkal dengan tantangan arus bawah dan lempung pasang surut.';
    } else if (autoDiff === 'Ekstrem') {
      strataName = 'Formasi Pluton Granit Manggar Tektonik';
      soilTypeLabel = 'Granit Tektonik Masif';
      stabilityLabel = 'Deviasi Ekstrem (2.5x Drift)';
      challengeDesc = 'Patahan granit keras dengan gaya geser lateral tinggi & urat kuarsa kasiterit primer kadar tertinggi.';
    } else if (autoDiff === 'Keras') {
      strataName = 'Formasi Granit Hidrothermal Dalam';
      soilTypeLabel = 'Granit Hardrock Primer';
      stabilityLabel = 'Deviasi Kuat (1.7x Drift)';
      challengeDesc = 'Formasi batuan granit tua kedalaman tinggi yang memantulkan sudut bor dan mengikis mata bor.';
    } else if (autoDiff === 'Sedang') {
      strataName = 'Formasi Pasir & Lempung Kasiterit';
      soilTypeLabel = 'Pasirarsa & Lempung';
      stabilityLabel = 'Stabilitas Normal (1.0x Drift)';
      challengeDesc = 'Geologi standar pesisir Bangka Barat dengan lapisan lempung lengket dan pasir kuarsa berbutir.';
    }

    return {
      autoDiff,
      strataName,
      soilTypeLabel,
      stabilityLabel,
      challengeDesc,
    };
  };

  const currentGeo = getSiteGeology(site);
  const initialStratum = getStratumAtDepth(site, 0, site.depthTargetMeters || 65);

  // Drill State initialized with persistent drillBitHealth from inventory
  const [session, setSession] = useState<DrillingSessionState>({
    currentDepth: 0,
    targetDepth: site.depthTargetMeters || 65,
    pressure: 45,
    rpmSpeed: 55,
    temperature: 28,
    peakTemperature: 28,
    thermalThrottlingPercent: 0,
    overheatIncidentsCount: 0,
    sessionIncidents: [],
    activeStratum: initialStratum,
    drillBitHealth: initialEquippedDurability,
    dieselFuel: 100,
    tinExtractedKg: 0,
    tokensYield: 0,
    isDrilling: false,
    isOverheated: false,
    isBroken: initialEquippedDurability <= 0,
    isCompleted: false,
    isClaimed: false,
    currentSoilLayer: initialStratum.name,
    drillAngle: 0, // 0° = perfectly vertical
    steeringInput: 0, // Steering wheel position (-30° to +30°)
    difficulty: currentGeo.autoDiff,
    isAngleWarning: false,
    angleDeviationSeverity: 'normal',
    brokenReason: initialEquippedDurability <= 0 ? 'WEAR_OUT' : null,
  });

  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [screenShake, setScreenShake] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>(
    `Lokasi: ${site.name} • Formasi: ${currentGeo.strataName} (${currentGeo.autoDiff})`
  );
  const [steeringWheelAngle, setSteeringWheelAngle] = useState<number>(0);

  // GPS & Geofencing for Bonus Sites (< 50m radius)
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isSimulatedGps, setIsSimulatedGps] = useState<boolean>(false);
  const [gpsStatus, setGpsStatus] = useState<'prompt' | 'granted' | 'denied' | 'simulated'>('prompt');

  useEffect(() => {
    if (!navigator.geolocation) {
      setGpsStatus('denied');
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (!isSimulatedGps) {
          setUserCoords({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
          setGpsStatus('granted');
        }
      },
      (err) => {
        console.warn('Geolocation in DrillSimulator:', err.message);
        if (!isSimulatedGps) {
          setGpsStatus('denied');
        }
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 8000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isSimulatedGps]);

  const getDistanceToSiteMeters = (): number | null => {
    if (!userCoords) return null;
    return Math.round(calculateDistanceMeters(userCoords.lat, userCoords.lng, site.lat, site.lng));
  };

  const distanceToSite = getDistanceToSiteMeters();
  const isGeofenceSatisfied = !site.isBonus || (distanceToSite !== null && distanceToSite < (site.radiusMetersRequired || 50));

  const handleSimulateAtSite = () => {
    // Simulate user within 15 meters of this bonus site
    const jitterLat = site.lat + (Math.random() - 0.5) * 0.0001;
    const jitterLng = site.lng + (Math.random() - 0.5) * 0.0001;
    setUserCoords({ lat: jitterLat, lng: jitterLng });
    setIsSimulatedGps(true);
    setGpsStatus('simulated');
    setStatusMessage(`📍 GPS Terverifikasi: Perangkat berada di radius < 50m dari ${site.name} (Simulasi Aktif).`);
  };

  const handleResetRealGps = () => {
    setIsSimulatedGps(false);
    setGpsStatus('prompt');
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setGpsStatus('granted');
        },
        () => setGpsStatus('denied')
      );
    }
  };

  // Player Level Gating for Drilling Site
  const activeLevelProgress = playerLevelProgress || calculatePlayerLevel(drillingHistory.length);
  const isSiteLocked = !isGodMode && !isSiteUnlocked(site, activeLevelProgress.level);
  const requiredLevelTier = PLAYER_LEVEL_TIERS.find(t => t.level === (site.minPlayerLevel || 1)) || PLAYER_LEVEL_TIERS[0];
  const sessionsNeeded = Math.max(0, (requiredLevelTier.minSessions || 0) - drillingHistory.length);

  // Keep ref synchronized with current session state
  const sessionRef = useRef<DrillingSessionState>(session);
  sessionRef.current = session;

  // Helper to record completed or terminated drilling session
  const recordSessionHistory = (
    finalState: DrillingSessionState,
    outcome: 'COMPLETED' | 'BIT_BROKEN' | 'OVERHEATED' | 'ABORTED'
  ) => {
    if (finalState.currentDepth < 1.0) return; // Skip trivial zero-depth resets
    
    const record: DrillingHistoryRecord = {
      id: `hist_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      timestamp: Date.now(),
      siteId: site.id,
      siteName: site.name,
      siteType: site.type,
      difficulty: finalState.difficulty,
      maxDepthAchieved: Number(finalState.currentDepth.toFixed(1)),
      targetDepth: finalState.targetDepth,
      tinExtractedKg: Number(finalState.tinExtractedKg.toFixed(1)),
      tokensYield: finalState.tokensYield,
      status: outcome,
      brokenReason: finalState.brokenReason,
      equippedBitName: equippedBit.name,
      equippedBitTier: equippedBit.tier,
      peakTemperature: Math.round(finalState.peakTemperature || finalState.temperature),
      overheatCount: finalState.overheatIncidentsCount || 0,
      incidents: finalState.sessionIncidents || [],
    };

    // Notify parent component for storage isolation & Firestore sync (Guest local vs Miner Firestore)
    onRecordDrilling?.(record);
  };

  const handleClearHistory = () => {
    onClearHistory?.();
  };

  // Automatically sync and calibrate session when site changes
  useEffect(() => {
    const geo = getSiteGeology(site);
    const startStratum = getStratumAtDepth(site, 0, site.depthTargetMeters || 65);
    hasLoggedSessionRef.current = false;
    const currentHealth = inventory.bitDurabilities?.[inventory.equippedBitId] ?? 100;
    const isBitBroken = currentHealth <= 0;

    setSession(prev => ({
      ...prev,
      currentDepth: 0,
      targetDepth: site.depthTargetMeters || 65,
      // Retain persistent health of the currently equipped bit
      drillBitHealth: currentHealth,
      dieselFuel: 100,
      temperature: 28,
      peakTemperature: 28,
      thermalThrottlingPercent: 0,
      overheatIncidentsCount: 0,
      sessionIncidents: [],
      activeStratum: startStratum,
      tinExtractedKg: 0,
      tokensYield: 0,
      isDrilling: false,
      isOverheated: false,
      isBroken: isBitBroken,
      brokenReason: isBitBroken ? prev.brokenReason || 'WEAR_OUT' : null,
      isCompleted: false,
      isClaimed: false,
      currentSoilLayer: startStratum.name,
      drillAngle: 0,
      steeringInput: 0,
      difficulty: geo.autoDiff,
      isAngleWarning: false,
      angleDeviationSeverity: 'normal',
    }));
    setSteeringWheelAngle(0);
    if (isBitBroken) {
      setShowBrokenModal(true);
      setStatusMessage(`Situs: ${site.name} • ⚠️ Mata bor terpasang (${equippedBit.name}) dalam kondisi PATAH (0% HP). Ganti atau asah sebelum mengebor.`);
    } else {
      setStatusMessage(`Situs: ${site.name} (${site.depthTargetMeters}m) • Kesulitan: ${geo.autoDiff} (${geo.strataName}) • Ketahanan Bor: ${currentHealth.toFixed(0)}%`);
    }
  }, [site.id]);

  // Sync session state when equipped drill bit changes or durability resets
  useEffect(() => {
    if (isGodMode) {
      setSession(prev => ({
        ...prev,
        drillBitHealth: 100,
        dieselFuel: 100,
        temperature: 25,
        peakTemperature: 25,
        thermalThrottlingPercent: 0,
        isOverheated: false,
        isBroken: false,
        brokenReason: null,
        drillAngle: 0,
        steeringInput: 0,
        isAngleWarning: false,
        angleDeviationSeverity: 'normal',
      }));
      setSteeringWheelAngle(0);
      setShowBrokenModal(false);
      lastSavedHealthRef.current = 100;
      onUpdateBitDurability?.(inventory.equippedBitId, 100);
      setStatusMessage('⚡ GOD MODE AKTIF: Suhu 25°C, Ketahanan 100%, Solar 100%, Deviasi 0.0° (Optimal & Maksimal)');
      return;
    }

    const health = inventory.bitDurabilities?.[inventory.equippedBitId] ?? 100;
    const isBitBroken = health <= 0;
    lastSavedHealthRef.current = health;
    setSession(prev => ({
      ...prev,
      drillBitHealth: health,
      isBroken: isBitBroken,
      brokenReason: isBitBroken ? (prev.brokenReason || 'WEAR_OUT') : null,
      isDrilling: isBitBroken ? false : prev.isDrilling,
    }));
    if (isBitBroken) {
      setShowBrokenModal(true);
    } else {
      setShowBrokenModal(false);
    }
  }, [inventory.equippedBitId, inventory.bitDurabilities?.[inventory.equippedBitId], isGodMode]);

  // Calculate Drilling Intensity for CSS animation variables
  const drillingIntensity = session.isDrilling && !session.isOverheated && !session.isBroken && session.dieselFuel > 0
    ? Math.min(1.0, Math.max(0.15, (session.rpmSpeed * 0.6 + session.pressure * 0.4) / 100))
    : 0;

  const cssDrillSpeed = `${Math.max(0.04, 0.22 - drillingIntensity * 0.17).toFixed(3)}s`;
  const cssGlowSpeed = `${Math.max(0.18, 0.8 - drillingIntensity * 0.55).toFixed(3)}s`;
  const cssShockSpeed = `${Math.max(0.2, 0.7 - drillingIntensity * 0.48).toFixed(3)}s`;

  // Difficulty Multipliers config
  const difficultyConfig = {
    Mudah: {
      label: 'Mudah',
      driftMult: 0.5,
      wearMult: 0.7,
      rewardMult: 1.0,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/20 border-emerald-500/40',
      desc: 'Formasi tanah lunak, stabilitas sudut tinggi, cocok untuk pemula.',
    },
    Sedang: {
      label: 'Sedang',
      driftMult: 1.0,
      wearMult: 1.0,
      rewardMult: 1.25,
      color: 'text-sky-400',
      bg: 'bg-sky-500/20 border-sky-500/40',
      desc: 'Geologi standar Bangka Belitung, pergeseran tanah normal.',
    },
    Keras: {
      label: 'Keras',
      driftMult: 1.7,
      wearMult: 1.4,
      rewardMult: 1.6,
      color: 'text-amber-400',
      bg: 'bg-amber-500/20 border-amber-500/40',
      desc: 'Formasi batuan keras & kerikil lepas, deviasi sudut lebih dinamis.',
    },
    Ekstrem: {
      label: 'Ekstrem',
      driftMult: 2.5,
      wearMult: 1.9,
      rewardMult: 2.2,
      color: 'text-purple-400',
      bg: 'bg-purple-500/20 border-purple-500/40',
      desc: 'Patahan granit tektonik aktif, gaya geser lateral tinggi, bonus reward terbesar!',
    },
  };

  // Handle external workshop actions (e.g. from Shop tab)
  useEffect(() => {
    if (externalRefillTrigger && externalRefillTrigger > 0) {
      setSession(prev => ({ ...prev, dieselFuel: 100 }));
    }
  }, [externalRefillTrigger]);

  useEffect(() => {
    if (externalRepairTrigger && externalRepairTrigger > 0) {
      lastSavedHealthRef.current = 100;
      setSession(prev => ({
        ...prev,
        drillBitHealth: 100,
        isBroken: false,
        brokenReason: null,
        temperature: 25,
        isOverheated: false,
      }));
      setShowBrokenModal(false);
      onUpdateBitDurability?.(inventory.equippedBitId, 100);
    }
  }, [externalRepairTrigger]);

  // Audio synthesis helper for realistic mechanical rumble/drill sound
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const startDrillSound = () => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
      if (!oscRef.current) {
        const osc = audioCtxRef.current.createOscillator();
        const gain = audioCtxRef.current.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(60, audioCtxRef.current.currentTime);
        gain.gain.setValueAtTime(0.08, audioCtxRef.current.currentTime);
        osc.connect(gain);
        gain.connect(audioCtxRef.current.destination);
        osc.start();
        oscRef.current = osc;
        gainRef.current = gain;
      }
    } catch (e) {
      console.warn('Audio feedback fallback:', e);
    }
  };

  const stopDrillSound = () => {
    if (oscRef.current) {
      try {
        oscRef.current.stop();
        oscRef.current.disconnect();
      } catch (e) {}
      oscRef.current = null;
    }
  };

  const updateDrillSound = (rpm: number, pressure: number) => {
    if (oscRef.current && audioCtxRef.current) {
      const pitch = 50 + rpm * 1.5 + pressure * 0.5;
      oscRef.current.frequency.setTargetAtTime(pitch, audioCtxRef.current.currentTime, 0.1);
    }
  };

  useEffect(() => {
    return () => {
      stopDrillSound();
    };
  }, []);

  // Steer Angle Handlers
  const handleSteer = (deltaDegrees: number) => {
    setSession(prev => {
      const newSteeringInput = Math.max(-30, Math.min(30, prev.steeringInput + deltaDegrees));
      const newAngle = Math.max(-45, Math.min(45, prev.drillAngle + deltaDegrees));
      return {
        ...prev,
        steeringInput: newSteeringInput,
        drillAngle: newAngle,
      };
    });
    setSteeringWheelAngle(prev => Math.max(-90, Math.min(90, prev + deltaDegrees * 3)));
  };

  const handleCenterSteer = () => {
    setSession(prev => ({
      ...prev,
      steeringInput: 0,
      drillAngle: 0, // Reset directly to 0° when user presses Luruskan
    }));
    setSteeringWheelAngle(0);
  };

  // Main Physics Simulation Loop
  useEffect(() => {
    if (session.isDrilling && !session.isOverheated && !session.isBroken && !session.isCompleted && session.dieselFuel > 0) {
      startDrillSound();
    } else {
      stopDrillSound();
    }

    const interval = setInterval(() => {
      const prev = sessionRef.current;

      // --- CASE 1: IDLE POSITION ---
      if (!prev.isDrilling || prev.isOverheated || prev.isBroken || prev.isCompleted || prev.dieselFuel <= 0) {
        // Cooldown drill bit temperature when idle
        const coolRate = 1.3 * (hasVortexCooler ? 1.8 : 1.0);
        const newTemp = isGodMode ? 25 : Math.max(25, prev.temperature - coolRate);
        const isOverheatedNow = isGodMode ? false : newTemp >= 100;

        // Auto-refill diesel fuel when idle
        const newFuel = isGodMode ? 100 : Math.min(100, prev.dieselFuel + 0.25);
        const newBitHealth = isGodMode ? 100 : prev.drillBitHealth;

        // Dynamic Status messages when idle
        let statusMsg = '';
        if (isGodMode) {
          statusMsg = prev.isCompleted
            ? `🎉 Pengeboran Selesai! Berhasil mencapai ${prev.currentDepth.toFixed(1)}m di ${site.name}.`
            : `⚡ GOD MODE (Idle): Suhu 25°C • Solar 100% • Ketahanan 100% • Siap Mengebor`;
        } else if (prev.isBroken) {
          statusMsg = '💥 MATA BOR PATAH! Gunakan Jasa Asah di Bengkel / Toko Peralatan.';
        } else if (prev.isCompleted) {
          statusMsg = `🎉 Pengeboran Selesai! Berhasil mencapai ${prev.currentDepth.toFixed(1)}m di ${site.name}.`;
        } else if (prev.dieselFuel <= 0 && newFuel < 100) {
          statusMsg = `⛽ SOLAR HABIS! Posisi idle: Solar terisi otomatis (${newFuel.toFixed(0)}%) atau gunakan Jasa Isi Solar Cepat.`;
        } else if (prev.isOverheated && isOverheatedNow) {
          statusMsg = `🔥 OVERHEAT (>110°C)! Posisi idle: Pendinginan suhu bor (${newTemp.toFixed(0)}°C)...`;
        } else {
          if (prev.temperature > 30 || prev.dieselFuel < 100) {
            statusMsg = `🔄 Posisi Idle: Suhu mendingin (${newTemp.toFixed(0)}°C), Solar terisi otomatis (${newFuel.toFixed(0)}%).`;
          }
        }

        const nextState: DrillingSessionState = {
          ...prev,
          temperature: newTemp,
          dieselFuel: newFuel,
          drillBitHealth: newBitHealth,
          isOverheated: isOverheatedNow,
          isBroken: isGodMode ? false : prev.isBroken,
          drillAngle: isGodMode ? 0 : prev.drillAngle,
          isDrilling: false,
        };

        setSession(nextState);
        if (statusMsg) {
          setStatusMessage(statusMsg);
        }
        return;
      }

      // --- CASE 2: ACTIVE DRILLING ---
      const diffData = difficultyConfig[prev.difficulty] || difficultyConfig.Sedang;
      const diffDriftMultiplier = diffData.driftMult;
      const depthRatio = prev.currentDepth / (prev.targetDepth || 1);

      // 1. Dynamic Geological Stratum & Mechanics Evaluation
      const activeStratum = getStratumAtDepth(site, prev.currentDepth, prev.targetDepth);
      const stratumEval = evaluateStratumMechanics(activeStratum, equippedBit, prev.rpmSpeed, prev.pressure);
      const layer = activeStratum.name;
      const hardness = stratumEval.effectiveHardness;

      // Formation lateral drift push
      let soilLateralDriftForce = 0;
      if (!isGodMode) {
        if (site.type === 'Laut') {
          if (depthRatio < 0.25) {
            soilLateralDriftForce = (Math.sin(Date.now() * 0.003) * 0.4 + (Math.random() - 0.5) * 0.3) * diffDriftMultiplier;
          } else if (depthRatio < 0.55) {
            soilLateralDriftForce = (Math.sin(prev.currentDepth * 0.3) * 0.7 + (Math.random() - 0.5) * 0.4) * diffDriftMultiplier;
          } else if (depthRatio < 0.80) {
            soilLateralDriftForce = ((Math.random() - 0.5) * 1.1 + (Math.random() > 0.8 ? (Math.random() - 0.5) * 2.0 : 0)) * diffDriftMultiplier;
          } else {
            soilLateralDriftForce = (Math.sin(prev.currentDepth * 0.4) * 0.5 + (Math.random() - 0.5) * 0.3) * diffDriftMultiplier;
          }
        } else if (site.type === 'Aluvial') {
          if (depthRatio < 0.25) {
            soilLateralDriftForce = (Math.random() - 0.5) * 0.3 * diffDriftMultiplier;
          } else if (depthRatio < 0.55) {
            soilLateralDriftForce = (Math.sin(prev.currentDepth * 0.35) * 0.5 + (Math.random() - 0.5) * 0.25) * diffDriftMultiplier;
          } else if (depthRatio < 0.80) {
            soilLateralDriftForce = ((Math.random() - 0.48) * 0.9 + (Math.random() > 0.85 ? (Math.random() - 0.5) * 1.8 : 0)) * diffDriftMultiplier;
          } else {
            soilLateralDriftForce = (Math.sin(prev.currentDepth * 0.4) * 0.4 + (Math.random() - 0.5) * 0.3) * diffDriftMultiplier;
          }
        } else {
          // Darat (Hardrock / Granite Primer)
          if (depthRatio < 0.22) {
            soilLateralDriftForce = (Math.random() - 0.5) * 0.4 * diffDriftMultiplier;
          } else if (depthRatio < 0.48) {
            soilLateralDriftForce = (Math.sin(prev.currentDepth * 0.4) * 0.8 + (Math.random() - 0.5) * 0.3) * diffDriftMultiplier;
          } else if (depthRatio < 0.75) {
            const pressureKick = (prev.pressure / 50);
            soilLateralDriftForce = (Math.cos(prev.currentDepth * 0.6) * 1.8 * pressureKick + (Math.random() - 0.5) * 1.0) * diffDriftMultiplier;
          } else {
            soilLateralDriftForce = (Math.sin(prev.currentDepth * 0.5) * 0.6 + (Math.random() - 0.5) * 0.4) * diffDriftMultiplier;
          }
        }
      }

      // Apply Steering correction & formation lateral drift
      const steeringCorrection = isGodMode ? 0 : (prev.steeringInput * 0.04);
      const rawNewAngle = isGodMode ? 0 : (prev.drillAngle + soilLateralDriftForce + steeringCorrection);
      const clampedAngle = isGodMode ? 0 : Math.max(-45, Math.min(45, rawNewAngle));

      // Angle deviation classification & Mechanical Stress Calculation
      const absAngle = isGodMode ? 0 : Math.abs(clampedAngle);
      let angleSeverity: 'normal' | 'warning' | 'critical' | 'extreme' = 'normal';
      let isAngleWarning = false;
      let angleWearFactor = 1.0;
      let angleFrictionHeat = 1.0;
      let isCatastrophicSnap = false;

      if (!isGodMode) {
        if (absAngle <= 10) {
          angleSeverity = 'normal';
          isAngleWarning = false;
          angleWearFactor = 1.0;
          angleFrictionHeat = 1.0;
        } else if (absAngle <= 20) {
          angleSeverity = 'warning';
          isAngleWarning = true;
          angleWearFactor = 1.1 + ((absAngle - 10) / 10) * 0.5; // 1.1x s/d 1.6x wear (terkontrol)
          angleFrictionHeat = 1.0 + (absAngle / 45) * 0.3;
        } else if (absAngle <= 32) {
          // ZONA DEVIASI KRITIS: Beban tekuk lateral meningkat wajar dan terprediksi
          angleSeverity = 'critical';
          isAngleWarning = true;
          const critRatio = (absAngle - 20) / 12;
          angleWearFactor = 1.8 + Math.pow(critRatio, 1.4) * 2.2; // 1.8x s/d 4.0x keausan
          angleFrictionHeat = 1.3 + critRatio * 0.8;
        } else {
          // ZONA DEVIASI EKSTREM (> 32°): Beban tekuk berat
          angleSeverity = 'extreme';
          isAngleWarning = true;
          const extRatio = Math.min(1.5, (absAngle - 32) / 13);
          angleWearFactor = 4.5 + extRatio * 4.5; // 4.5x s/d 9.0x keausan
          angleFrictionHeat = 2.0;

          // PATAH SEKETIKA (Catastrophic Fracture / Snap hanya pada sudut ekstrim di atas 38°):
          const isHighMechanicalStress = prev.pressure > 75 || prev.drillBitHealth < 15;
          if (absAngle >= 40.0 || (absAngle >= 36.0 && isHighMechanicalStress)) {
            isCatastrophicSnap = true;
          }
        }
      }

      // Angle efficiency: 100% when 0°, drops when angle is crooked
      const angleEfficiency = isGodMode ? 1.0 : Math.max(0.25, 1.0 - (absAngle / 45) * 0.65);

      // 2. Heat Generation & Thermal Throttling Mechanics
      const effectiveRpm = prev.rpmSpeed / 100;
      const effectivePressure = prev.pressure / 100;
      const speedBonus = equippedBit.speedMultiplier || 1.0;

      const heatMod = (equippedBit.heatResistance || 1.0) * (hasVortexCooler ? 0.7 : 1.0);
      const heatGen = isGodMode ? 0 : (effectiveRpm * effectivePressure * hardness * 1.35 * heatMod * angleFrictionHeat * stratumEval.heatBonusFactor);
      const newTemp = isGodMode ? 25 : Math.min(130, prev.temperature + heatGen);
      const peakTemp = isGodMode ? 25 : Math.max(prev.peakTemperature || 28, newTemp);

      // Thermal Throttling calculation:
      let throttlingPercent = 0;
      if (!isGodMode) {
        if (newTemp >= 80 && newTemp < 95) {
          throttlingPercent = Math.round(((newTemp - 80) / 15) * 20);
        } else if (newTemp >= 95 && newTemp < 105) {
          throttlingPercent = Math.round(20 + ((newTemp - 95) / 10) * 30);
        } else if (newTemp >= 105) {
          throttlingPercent = Math.round(50 + ((newTemp - 105) / 5) * 25);
        }
      }

      const thermalSpeedMod = isGodMode ? 1.0 : Math.max(0.25, 1.0 - (throttlingPercent / 100));

      // Calculate Speed Boost from Daily Bonus (if active)
      const isDailyBoostActive = Boolean(
        dailyBonusState?.speedBoostExpiresAt && dailyBonusState.speedBoostExpiresAt > Date.now()
      );
      const dailySpeedMultiplier = isDailyBoostActive ? (dailyBonusState?.speedMultiplier || 1.30) : 1.0;

      // Depth delta slowed by soil hardness, angle misalignment, stratum torque match, and thermal throttling, boosted by daily login boost
      const depthDelta = ((effectiveRpm * effectivePressure * 0.85 * speedBonus * dailySpeedMultiplier * angleEfficiency * stratumEval.speedMultiplier * thermalSpeedMod) / hardness) * 0.25;
      const newDepth = Math.min(prev.targetDepth, prev.currentDepth + depthDelta);

      // 3. Drill Bit Wear: Dikalibrasi agar ketahanan berkurang proporsional (~30%-35% per sesi penuh), bertahan 2 hingga 3 sesi pengeboran
      const durabilityFactor = 100 / (equippedBit.durabilityBase || 100);
      const targetSpan = Math.max(25, prev.targetDepth);
      const depthProgressRatio = depthDelta / targetSpan;
      const baseSessionWearRate = 33.0; // ~33% penurunan ketahanan untuk penyelesaian 1 lubang bor penuh pada mata bor standar (100 HP)

      const progressWear = depthProgressRatio * baseSessionWearRate * durabilityFactor * diffData.wearMult * angleWearFactor * Math.min(1.4, stratumEval.wearBonusFactor);
      const frictionWear = effectiveRpm * effectivePressure * 0.003 * durabilityFactor * angleWearFactor;
      let wearDelta = isGodMode ? 0 : (progressWear + frictionWear);

      if (!isGodMode && newTemp > 90) wearDelta *= 1.25; // Peningkatan keausan termal moderat
      if (!isGodMode && newTemp > 105) wearDelta *= 1.35; // Keausan suhu ekstrim mendekati overheat

      let newBitHealth = isGodMode ? 100 : Math.max(0, prev.drillBitHealth - wearDelta);
      let isBroken = isGodMode ? false : (newBitHealth <= 0);
      let brokenReason: 'ANGLE_SNAP' | 'WEAR_OUT' | null = isGodMode ? null : (prev.brokenReason || null);

      if (!isGodMode) {
        if (isCatastrophicSnap) {
          newBitHealth = 0;
          isBroken = true;
          brokenReason = 'ANGLE_SNAP';
        } else if (newBitHealth <= 0 && !brokenReason) {
          brokenReason = absAngle > 25 ? 'ANGLE_SNAP' : 'WEAR_OUT';
        }
      }

      // Fuel consumption modified by eco-injector
      const fuelMod = hasEcoInjector ? 0.65 : 1.0;
      const fuelConsumed = isGodMode ? 0 : (0.65 * (0.5 + effectiveRpm * 0.5) * fuelMod);
      const newFuel = isGodMode ? 100 : Math.max(0, prev.dieselFuel - fuelConsumed);

      // Check Overheat status (Trip at >= 110°C)
      const isOverheated = isGodMode ? false : (newTemp >= 110);
      let overheatCount = prev.overheatIncidentsCount || 0;
      const incidentList = [...(prev.sessionIncidents || [])];

      if (isOverheated && !prev.isOverheated) {
        overheatCount += 1;
        incidentList.push(`🔥 Overheat (>110°C) di kedalaman ${newDepth.toFixed(1)}m (${activeStratum.name})`);
      }

      if (!isGodMode) {
        if (isCatastrophicSnap && !prev.isBroken) {
          incidentList.push(`💥 Patah Stang Bor seketika akibat deviasi kemiringan ekstrim (${clampedAngle > 0 ? '+' : ''}${clampedAngle.toFixed(1)}°) di ${activeStratum.name}`);
        } else if (isBroken && !prev.isBroken) {
          incidentList.push(`💥 Mata Bor aus total akibat gesekan batuan formasi ${activeStratum.name}`);
        }

        if (throttlingPercent >= 35 && (!prev.thermalThrottlingPercent || prev.thermalThrottlingPercent < 35)) {
          incidentList.push(`❄️ Thermal Throttling Aktif (${newTemp.toFixed(0)}°C) - Penetrasi melambat -${throttlingPercent}%`);
        }
      }

      // Extract Tin Ore when in Tin Ore layer
      const isTinOreLayer = depthRatio >= (site.type === 'Laut' ? 0.80 : site.type === 'Aluvial' ? 0.78 : 0.75);
      const precisionMultiplier = isGodMode ? 1.3 : (absAngle <= 5 ? 1.3 : absAngle <= 12 ? 1.0 : 0.6);
      let tinMinedKg = prev.tinExtractedKg;
      if (isTinOreLayer && newDepth > prev.currentDepth) {
        const minedThisTick = (newDepth - prev.currentDepth) * 12.5 * (equippedBit.yieldBonus || 1.0) * precisionMultiplier * diffData.rewardMult;
        tinMinedKg += minedThisTick;
      }

      // Calculate TIMAH ERC-20 Tokens (Calibrated for 25 TIMAH daily limit)
      // USER SPEC: Mode Penambang mendapatkan reward timah 2x lipat dari Mode Tamu
      const modeMultiplier = isMinerMode ? 2.0 : 1.0;
      const rawTokens = Number((tinMinedKg * 0.035 * modeMultiplier).toFixed(1));
      const tokensCalculated = Math.max(0, rawTokens);

      // Completion check
      const isCompleted = newDepth >= prev.targetDepth;

      // Determine dynamic feedback message
      let statusMsg = '';
      if (isCompleted) {
        statusMsg = `🎉 Pengeboran Selesai! Berhasil mencapai target ${newDepth.toFixed(1)}m di ${site.name}.`;
      } else if (isGodMode) {
        statusMsg = `⚡ GOD MODE: Mengebor ${layer} (${newDepth.toFixed(1)}m / ${prev.targetDepth}m) • Suhu 25°C | Solar 100% | Ketahanan 100% | Deviasi 0.0°`;
      } else if (newFuel <= 0) {
        statusMsg = '⛽ SOLAR HABIS! Lepaskan tombol bor (posisi idle) untuk isi solar otomatis atau gunakan Jasa Bengkel.';
      } else if (isOverheated) {
        statusMsg = '🔥 OVERHEAT TRIP (>110°C)! Sistem pendingin darurat aktif, lepaskan bor untuk pendinginan!';
      } else if (isBroken) {
        if (brokenReason === 'ANGLE_SNAP' || isCatastrophicSnap || absAngle > 20) {
          statusMsg = `💥 MATA BOR PATAH! Deviasi sudut ekstrim (${clampedAngle > 0 ? '+' : ''}${clampedAngle.toFixed(1)}°) mematahkan stang bor akibat gaya tekuk lateral!`;
        } else {
          statusMsg = `💥 MATA BOR PATAH! Ketahanan habis terkikis batuan ${activeStratum.name}. Gunakan Jasa Asah di Bengkel.`;
        }
      } else if (throttlingPercent > 0) {
        statusMsg = `⚠️ Thermal Throttling Aktif (${newTemp.toFixed(0)}°C, -${throttlingPercent}% Laju Penetrasi) • ${activeStratum.name}`;
      } else if (angleSeverity === 'extreme') {
        statusMsg = `🚨 BAHAYA PATAH! Deviasi Ekstrem (${clampedAngle > 0 ? '+' : ''}${clampedAngle.toFixed(1)}°)! Stang bor mengalami tegangan tekuk destruktif! Segera kemudikan ke 0°!`;
      } else if (angleSeverity === 'critical') {
        statusMsg = `⚠️ DEVIASI KRITIS (${clampedAngle > 0 ? '+' : ''}${clampedAngle.toFixed(1)}°)! Ketahanan terkuras ${angleWearFactor.toFixed(1)}x lebih cepat! Kemudikan kembali ke 0°!`;
      } else if (angleSeverity === 'warning') {
        statusMsg = `Mengebor ${layer} (${newDepth.toFixed(1)}m / ${prev.targetDepth}m) • Deviasi sudut: ${clampedAngle > 0 ? '+' : ''}${clampedAngle.toFixed(1)}° (Waspada)`;
      } else {
        statusMsg = `Mengebor ${layer} (${newDepth.toFixed(1)}m / ${prev.targetDepth}m) • ${stratumEval.torqueStatusLabel}`;
      }

      const nextState: DrillingSessionState = {
        ...prev,
        currentDepth: newDepth,
        temperature: newTemp,
        peakTemperature: peakTemp,
        thermalThrottlingPercent: throttlingPercent,
        overheatIncidentsCount: overheatCount,
        sessionIncidents: incidentList,
        activeStratum,
        drillBitHealth: newBitHealth,
        dieselFuel: newFuel,
        tinExtractedKg: tinMinedKg,
        tokensYield: tokensCalculated,
        isOverheated,
        isBroken,
        brokenReason,
        isCompleted,
        isDrilling: !isCompleted && !isOverheated && !isBroken && newFuel > 0,
        currentSoilLayer: layer,
        drillAngle: clampedAngle,
        isAngleWarning,
        angleDeviationSeverity: angleSeverity,
      };

      // 1. Commit state to component
      setSession(nextState);

      // 2. Execute side-effects outside of the React state updater
      if (statusMsg) {
        setStatusMessage(statusMsg);
      }

      // Sync persistent durability to inventory state
      if (Math.abs(newBitHealth - lastSavedHealthRef.current) >= 0.5 || isBroken || isCatastrophicSnap) {
        lastSavedHealthRef.current = newBitHealth;
        onUpdateBitDurability?.(inventory.equippedBitId, newBitHealth);
      }

      if ((isBroken || isCatastrophicSnap) && !prev.isBroken) {
        setShowBrokenModal(true);
      }

      if (isCompleted && !prev.isCompleted) {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      }

      // Screen shake trigger for high pressure/heat, critical deviation, or catastrophic snap
      if (!isGodMode && (isCatastrophicSnap || effectivePressure > 0.75 || absAngle > 20 || isOverheated)) {
        setScreenShake(true);
        setTimeout(() => setScreenShake(false), isCatastrophicSnap ? 400 : 200);
      }

      // Update sound frequency
      updateDrillSound(prev.rpmSpeed, prev.pressure);

      // Auto record history on completion or breakage once
      if ((isCompleted || isBroken) && !hasLoggedSessionRef.current) {
        hasLoggedSessionRef.current = true;
        recordSessionHistory(nextState, isCompleted ? 'COMPLETED' : 'BIT_BROKEN');
      }
    }, 150);

    return () => clearInterval(interval);
  }, [session.isDrilling, session.isOverheated, session.isBroken, session.isCompleted, session.dieselFuel, session.difficulty, site, equippedBit, hasEcoInjector, hasVortexCooler, inventory.equippedBitId, isMinerMode, onUpdateBitDurability, isGodMode]);

  // Render Physics Particle Canvas Animation with Dynamic Responsive Sizing & Soil Deviation Angles
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = canvasContainerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Synchronize canvas buffer resolution with container size to avoid scaling / cropping on tablets & desktops
    const updateCanvasDimensions = () => {
      const rect = container.getBoundingClientRect();
      const newWidth = Math.round(rect.width) || 380;
      const newHeight = Math.round(rect.height) || 240;

      if (canvas.width !== newWidth || canvas.height !== newHeight) {
        canvas.width = newWidth;
        canvas.height = newHeight;
      }
    };

    updateCanvasDimensions();

    const resizeObserver = new ResizeObserver(() => {
      updateCanvasDimensions();
    });
    resizeObserver.observe(container);

    let animId: number;
    let particleList: { x: number; y: number; vx: number; vy: number; color: string; size: number; life: number }[] = [];

    const render = () => {
      const width = canvas.width || 380;
      const height = canvas.height || 240;

      ctx.clearRect(0, 0, width, height);

      // Draw Earth Cross Section Layers dynamically matching site type
      if (site.type === 'Laut') {
        // Offshore: Ocean water/sediment, clay, subsea gravel, tin
        ctx.fillStyle = '#0e7490';
        ctx.fillRect(0, 0, width, height * 0.25);

        ctx.fillStyle = '#155e75';
        ctx.fillRect(0, height * 0.25, width, height * 0.3);

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, height * 0.55, width, height * 0.23);
      } else if (site.type === 'Aluvial') {
        // Alluvial: Quartz sand, kaolin clay, gravel, tin
        ctx.fillStyle = '#92400e';
        ctx.fillRect(0, 0, width, height * 0.25);

        ctx.fillStyle = '#b45309';
        ctx.fillRect(0, height * 0.25, width, height * 0.3);

        ctx.fillStyle = '#475569';
        ctx.fillRect(0, height * 0.55, width, height * 0.23);
      } else {
        // Darat (Hardrock / Granite): Laterite, hard clay, massive granite bedrock, tin
        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, 0, width, height * 0.25);

        ctx.fillStyle = '#9a3412';
        ctx.fillRect(0, height * 0.25, width, height * 0.3);

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, height * 0.55, width, height * 0.23);
      }

      // Tin Ore Vein (78 - 100% height) - Sparkly Silver/Black
      const oreGrad = ctx.createLinearGradient(0, height * 0.78, 0, height);
      oreGrad.addColorStop(0, '#1e293b');
      oreGrad.addColorStop(0.5, '#f59e0b');
      oreGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = oreGrad;
      ctx.fillRect(0, height * 0.78, width, height * 0.22);

      // Add Tin Sparkles in Ore Layer
      ctx.fillStyle = '#fef08a';
      for (let i = 0; i < 15; i++) {
        const sx = (Math.sin(i * 99 + Date.now() * 0.002) * 0.5 + 0.5) * width;
        const sy = height * 0.8 + (i % 5) * 10;
        ctx.fillRect(sx, sy, 3, 3);
      }

      // Calculate drill position and lateral offset based on cumulative angle
      const depthRatio = session.currentDepth / (session.targetDepth || 1);
      const drillY = Math.min(height - 25, depthRatio * (height - 35));
      // Lateral drift on canvas based on drill angle
      const lateralDriftPx = Math.sin((session.drillAngle * Math.PI) / 180) * (depthRatio * 45);
      const drillX = width / 2 + lateralDriftPx;

      // Draw Center Target Vertical Guide Line (Laser Guide)
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(width / 2, 0);
      ctx.lineTo(width / 2, height);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw Curved Drill Hole Borehole
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 26;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(width / 2, 0);
      ctx.quadraticCurveTo(width / 2, drillY * 0.4, drillX, drillY + 5);
      ctx.stroke();

      // Draw Rotating Drill Pipe with dynamic slant
      ctx.save();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(width / 2, 0);
      ctx.quadraticCurveTo(width / 2, drillY * 0.4, drillX, drillY);
      ctx.stroke();

      // Metallic Pipe Highlight
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(width / 2 - 2, 0);
      ctx.quadraticCurveTo(width / 2 - 2, drillY * 0.4, drillX - 2, drillY);
      ctx.stroke();
      ctx.restore();

      // Draw Rotating Drill Bit Head rotated by drillAngle
      ctx.save();
      ctx.translate(drillX, drillY);
      ctx.rotate((session.drillAngle * Math.PI) / 180);
      
      // Dynamic Heat color tint
      let bitColor = equippedBit.color || '#e2e8f0';
      if (session.temperature > 80) bitColor = '#fb923c';
      if (session.temperature > 100) bitColor = '#ef4444';
      if (session.isBroken) bitColor = '#475569';

      if (session.isBroken) {
        // Draw Fractured / Broken Drill Bit Head
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(14, 0);
        ctx.lineTo(8, 10);
        ctx.lineTo(2, 6);
        ctx.lineTo(-4, 12);
        ctx.lineTo(-10, 8);
        ctx.closePath();
        ctx.fill();

        // Broken Jagged Crack Line
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(-6, 7);
        ctx.lineTo(2, 4);
        ctx.lineTo(8, 10);
        ctx.lineTo(14, 0);
        ctx.stroke();

        // Fracture Snap Indicator
        if (session.brokenReason === 'ANGLE_SNAP') {
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(-16, -2, 32, 16);
        }
      } else {
        ctx.fillStyle = bitColor;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(14, 0);
        ctx.lineTo(0, 22);
        ctx.closePath();
        ctx.fill();

        // Drill teeth lines
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Angle Pointer Vector (Laser indicator)
        if (session.isDrilling) {
          ctx.strokeStyle = Math.abs(session.drillAngle) > 28 ? 'rgba(239, 68, 68, 1.0)' : Math.abs(session.drillAngle) > 18 ? 'rgba(249, 115, 22, 0.9)' : 'rgba(56, 189, 248, 0.8)';
          ctx.lineWidth = Math.abs(session.drillAngle) > 18 ? 3 : 2;
          ctx.beginPath();
          ctx.moveTo(0, 22);
          ctx.lineTo(0, 38);
          ctx.stroke();
        }

        // If Legendary Diamond PDC Bit, draw diamond tip glow
        if (equippedBit.tier === 'Legendary') {
          ctx.fillStyle = '#c084fc';
          ctx.beginPath();
          ctx.arc(0, 12, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();

      // Emit particles if drilling
      if (session.isDrilling && session.rpmSpeed > 0) {
        const particleCount = Math.floor(session.rpmSpeed / 18);
        for (let p = 0; p < particleCount; p++) {
          let pColor = '#d97706';
          if (session.currentSoilLayer.includes('Granit') || session.currentSoilLayer.includes('Hardrock')) pColor = '#94a3b8';
          if (session.currentSoilLayer.includes('Timah') || session.currentSoilLayer.includes('SnO2')) pColor = '#f59e0b';
          if (session.currentSoilLayer.includes('Laut') || session.currentSoilLayer.includes('Sedimen')) pColor = '#38bdf8';
          if (equippedBit.tier === 'Legendary') pColor = '#a855f7';

          // Emit particles skewed by drill angle
          const angleRad = (session.drillAngle * Math.PI) / 180;
          particleList.push({
            x: drillX + (Math.random() - 0.5) * 16,
            y: drillY,
            vx: (Math.random() - 0.5) * 6 - Math.sin(angleRad) * 3,
            vy: -Math.random() * 5 - 2,
            color: pColor,
            size: Math.random() * 3 + 1.5,
            life: 1.0,
          });
        }
      }

      // Draw & Update Particles
      for (let i = particleList.length - 1; i >= 0; i--) {
        const pt = particleList[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += 0.2;
        pt.life -= 0.05;

        if (pt.life <= 0) {
          particleList.splice(i, 1);
          continue;
        }

        ctx.fillStyle = pt.color;
        ctx.globalAlpha = pt.life;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
        ctx.globalAlpha = 1.0;
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
    };
  }, [session, equippedBit]);

  const handleResetDrill = () => {
    const geo = getSiteGeology(site);
    const startStratum = getStratumAtDepth(site, 0, site.depthTargetMeters || 65);

    // If user resets an active borehole in progress, record it as aborted/terminated in history
    if (session.currentDepth >= 1.0 && !hasLoggedSessionRef.current) {
      hasLoggedSessionRef.current = true;
      recordSessionHistory(session, session.isBroken ? 'BIT_BROKEN' : session.isOverheated ? 'OVERHEATED' : session.isCompleted ? 'COMPLETED' : 'ABORTED');
    }

    hasLoggedSessionRef.current = false;

    // Check if current equipped bit is broken or has zero health
    const currentHealth = session.drillBitHealth;
    const isCurrentBitBroken = currentHealth <= 0 || session.isBroken;

    setSession(prev => ({
      ...prev,
      currentDepth: 0,
      targetDepth: site.depthTargetMeters || 65,
      pressure: 45,
      rpmSpeed: 55,
      temperature: 28,
      peakTemperature: 28,
      thermalThrottlingPercent: 0,
      overheatIncidentsCount: 0,
      sessionIncidents: [],
      activeStratum: startStratum,
      // Persistent durability: not reset to 100%!
      drillBitHealth: isCurrentBitBroken ? 0 : currentHealth,
      dieselFuel: 100,
      tinExtractedKg: 0,
      tokensYield: 0,
      isDrilling: false,
      isOverheated: false,
      isBroken: isCurrentBitBroken,
      brokenReason: isCurrentBitBroken ? (prev.brokenReason || 'WEAR_OUT') : null,
      isCompleted: false,
      isClaimed: false,
      currentSoilLayer: startStratum.name,
      drillAngle: 0,
      steeringInput: 0,
      difficulty: geo.autoDiff,
      isAngleWarning: false,
      angleDeviationSeverity: 'normal',
    }));
    setSteeringWheelAngle(0);

    if (isCurrentBitBroken) {
      setShowBrokenModal(true);
      setStatusMessage(`⚠️ Pengeboran di-reset ke 0m (${site.name}). PERINGATAN: Mata bor (${equippedBit.name}) dalam kondisi PATAH/RUSAK (0% HP). Pengeboran tidak dapat dilanjutkan sebelum mata bor diganti atau diasah.`);
    } else {
      setStatusMessage(`Pengeboran di-reset ke kedalaman 0m (${site.name} • Kesulitan: ${geo.autoDiff} • ${startStratum.name}). Ketahanan mata bor saat ini: ${currentHealth.toFixed(0)}%. Siap mengebor.`);
    }
  };

  // Claim reward once per session handler
  const handleClaimRewardSession = async () => {
    if (session.isClaimed) {
      setStatusMessage('⚠️ Klaim reward hanya dapat dilakukan satu kali setiap sesi pengeboran! Reset bor untuk memulai sesi baru.');
      return;
    }
    if (session.tokensYield <= 0) return;

    try {
      await onClaimTokens(session.tokensYield, site.name, session.currentDepth);
      setSession(prev => ({
        ...prev,
        isClaimed: true,
      }));
      setStatusMessage(`✅ Berhasil! Reward ${session.tokensYield} TIMAH telah diklaim (1x per sesi).`);
    } catch (err: any) {
      console.error('Session claim error:', err);
    }
  };

  // Quick Service Handlers
  const handleQuickSharpen = async () => {
    const sharpenService = SHOP_SERVICES.find(s => s.actionType === 'SHARPEN_BIT') || SHOP_SERVICES[0];
    setServiceProcessingId(sharpenService.id);
    try {
      const ok = await onUseService(sharpenService);
      if (ok) {
        lastSavedHealthRef.current = 100;
        onUpdateBitDurability?.(inventory.equippedBitId, 100);
        setSession(prev => ({ ...prev, drillBitHealth: 100, isBroken: false, brokenReason: null }));
        setShowBrokenModal(false);
        confetti({ particleCount: 40, spread: 45, origin: { y: 0.7 } });
        setStatusMessage('✨ Mata bor & stang bor berhasil diperbaiki di bengkel! Ketahanan pulih 100%.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal memproses jasa asah');
    } finally {
      setServiceProcessingId(null);
    }
  };

  const handleQuickRefill = async () => {
    const refillService = SHOP_SERVICES.find(s => s.actionType === 'REFILL_FUEL') || SHOP_SERVICES[1];
    setServiceProcessingId(refillService.id);
    try {
      const ok = await onUseService(refillService);
      if (ok) {
        setSession(prev => ({ ...prev, dieselFuel: 100 }));
        confetti({ particleCount: 40, spread: 45, origin: { y: 0.7 } });
        setStatusMessage('⛽ Tangki solar berhasil diisi kilat 100%!');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal memproses pengisian solar');
    } finally {
      setServiceProcessingId(null);
    }
  };

  return (
    <div
      id="drill-simulator-container"
      className={`flex-1 flex flex-col bg-slate-950 text-slate-100 p-3 space-y-3 font-sans transition-transform ${
        screenShake ? 'translate-x-0.5' : ''
      }`}
      style={{
        '--drill-speed': cssDrillSpeed,
        '--drill-glow-speed': cssGlowSpeed,
        '--drill-shock-speed': cssShockSpeed,
        '--drill-intensity': drillingIntensity,
      } as React.CSSProperties}
    >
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
            {isMinerMode ? '2x Reward • Cloud Sync' : '1x Reward'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenDailyBonusModal && (
            <button
              type="button"
              onClick={onOpenDailyBonusModal}
              className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-bold border border-amber-500/30 flex items-center gap-1 transition-all"
              title="Bonus Login Harian"
            >
              <Gift className="w-3 h-3 text-amber-400" />
              <span>Bonus</span>
            </button>
          )}

          {!isMinerMode && onNavigateToProfile && (
            <button
              type="button"
              onClick={onNavigateToProfile}
              className="px-2 py-0.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-bold shrink-0 transition-all shadow"
            >
              Login 2x
            </button>
          )}
        </div>
      </div>

      {/* Speed Boost Active Banner (if Daily Login Boost active) */}
      {Boolean(dailyBonusState?.speedBoostExpiresAt && dailyBonusState.speedBoostExpiresAt > Date.now()) && (
        <div className="bg-gradient-to-r from-cyan-950/90 via-slate-900 to-cyan-950/90 border border-cyan-500/60 rounded-2xl p-2.5 shadow-lg shadow-cyan-950/40 flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-cyan-300">
                  ⚡ Turbo Speed Boost Harian Aktif!
                </span>
                <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-bold bg-cyan-500/20 text-cyan-200 border border-cyan-500/30">
                  +{Math.round(((dailyBonusState.speedMultiplier || 1.3) - 1) * 100)}% Penetrasi Bor
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Putaran RPM dan laju tembus batuan meningkat selama boost aktif.
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[9px] text-slate-400 block font-mono">Sisa Boost:</span>
            <span className="text-xs font-mono font-bold text-cyan-300 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-500/40">
              {Math.floor(Math.max(0, dailyBonusState.speedBoostExpiresAt - Date.now()) / 60000)}m {Math.floor((Math.max(0, dailyBonusState.speedBoostExpiresAt - Date.now()) % 60000) / 1000)}s
            </span>
          </div>
        </div>
      )}

      {/* Site Location Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 shadow-xl flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono font-bold border border-amber-500/30">
              {site.type}
            </span>
            <span className="text-xs text-slate-400 font-mono">{site.district}</span>
          </div>
          <h2 className="text-sm font-bold text-slate-100 mt-1">{site.name}</h2>
          <p className="text-[11px] text-slate-400 font-mono mt-0.5">
            Target: <span className="text-amber-400 font-bold">{site.depthTargetMeters}m</span> • Grade: <span className="text-emerald-400 font-bold">{site.tinGrade}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Drilling History Button */}
          <button
            onClick={() => setShowHistoryPanel(true)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 transition-colors flex items-center gap-1 text-xs font-mono font-bold"
            title="Buka Panel Riwayat Pengeboran"
          >
            <History className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Riwayat</span>
            {drillingHistory.length > 0 && (
              <span className="bg-amber-500/30 text-amber-300 text-[9px] px-1 py-0.2 rounded-full font-mono">
                {drillingHistory.length}
              </span>
            )}
          </button>

          {/* Sound Toggle */}
          <button
            onClick={() => setSoundEnabled(prev => !prev)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title={soundEnabled ? 'Matikan Suara Mesin' : 'Nyalakan Suara Mesin'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>

          {/* Reset Button */}
          <button
            onClick={handleResetDrill}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Reset Pengeboran"
          >
            <RotateCcw className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </div>

      {/* PROFIL STRATA GEOLOGI & KESULITAN FORMASI (RINGKAS & STREAMLINED) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl px-3 py-2 shadow-sm font-mono">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowGeologyDropdown(prev => !prev)}
            className="flex items-center gap-2 text-left group min-w-0 flex-1"
            title="Klik untuk melihat 4 lapisan stratigrafi geologi"
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 animate-pulse"
              style={{ backgroundColor: session.activeStratum ? session.activeStratum.color : '#38bdf8' }}
            ></span>
            <div className="min-w-0 truncate">
              <span className="text-xs font-bold text-slate-200 group-hover:text-amber-300 transition-colors truncate block">
                {session.activeStratum ? session.activeStratum.name : session.currentSoilLayer}
              </span>
              <span className="text-[10px] text-slate-400 font-normal">
                Kekerasan: <strong className="text-amber-300">{session.activeStratum?.baseHardness ?? 1.0} Mohs</strong> • Bor: <span className="text-emerald-400 font-semibold">{session.activeStratum?.recommendedBitTier ?? 'Standard'}</span>
              </span>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${showGeologyDropdown ? 'rotate-180' : ''}`} />
          </button>

          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${difficultyConfig[session.difficulty].bg} ${difficultyConfig[session.difficulty].color}`}>
            {session.difficulty}
          </span>
        </div>

        {/* Geological Strata Detailed List (Dropdown Content) */}
        {showGeologyDropdown && (
          <div className="mt-2 pt-2 border-t border-slate-800/80 space-y-1.5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-300 font-mono flex items-center gap-1">
                <Compass className="w-3 h-3 text-sky-400" />
                {currentGeo.strataName}
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                4 Lapisan Stratigrafi
              </span>
            </div>

            {/* Strata Progress Layer List */}
            <div className="space-y-1.5 pt-1">
              {(site.type === 'Laut' ? LAUT_STRATA : site.type === 'Aluvial' ? ALUVIAL_STRATA : DARAT_NORMAL_STRATA).map((stratum, idx) => {
                const depthRatio = session.currentDepth / (session.targetDepth || 1);
                const isCurrentLayer = depthRatio >= stratum.depthMinRatio && depthRatio <= stratum.depthMaxRatio;

                return (
                  <div
                    key={stratum.id}
                    className={`p-2 rounded-lg border text-[10px] font-mono transition-all flex items-center justify-between ${
                      isCurrentLayer
                        ? 'bg-amber-500/10 border-amber-500/50 shadow-sm'
                        : 'bg-slate-900/60 border-slate-800/60 opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: stratum.color }}></span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`font-bold truncate ${isCurrentLayer ? 'text-amber-300' : 'text-slate-300'}`}>
                            {idx + 1}. {stratum.name}
                          </span>
                          {isCurrentLayer && (
                            <span className="text-[8px] bg-amber-500/30 text-amber-300 px-1 py-0.2 rounded font-bold shrink-0">
                              AKTIF
                            </span>
                          )}
                        </div>
                        <span className="text-[9px] text-slate-400 truncate block">{stratum.description}</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0 pl-2">
                      <span className="text-slate-300 font-bold block">{stratum.baseHardness}x Keras</span>
                      <span className="text-[9px] text-sky-400">{stratum.recommendedBitTier}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* BONUS DEPOSIT GEOFENCE BANNER (RADIUS < 50m) */}
      {site.isBonus && (
        <div className={`rounded-2xl p-3.5 shadow-xl space-y-2.5 text-slate-200 border transition-all animate-in fade-in ${
          isGeofenceSatisfied
            ? 'bg-gradient-to-r from-emerald-950/80 via-slate-900 to-amber-950/80 border-emerald-500/50'
            : 'bg-gradient-to-r from-amber-950/90 via-slate-900 to-red-950/90 border-amber-500/70'
        }`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                isGeofenceSatisfied
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              }`}>
                {isGeofenceSatisfied ? <CheckCircle2 className="w-5 h-5" /> : <Radio className="w-5 h-5 animate-pulse" />}
              </div>
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`text-xs font-bold font-mono ${isGeofenceSatisfied ? 'text-emerald-300' : 'text-amber-300'}`}>
                    {isGeofenceSatisfied ? '🎁 BONUS GEOFENCE TERVERIFIKASI' : '📍 SYARAT GEOFENCE TITIK BONUS (<50m)'}
                  </span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    Level Pemain: Bebas
                  </span>
                </div>
                <p className="text-[10px] text-slate-300 mt-0.5">
                  Titik bonus <strong>{site.name}</strong> memiliki cadangan dangkal ({site.depthTargetMeters}m) dengan alokasi besar.
                  Wajib berada dalam radius &lt; 50 meter dari koordinat tambang.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-950/80 rounded-xl p-2.5 border border-slate-800 flex items-center justify-between text-xs font-mono">
            <div>
              <span className="text-slate-400 text-[10px] block">Status GPS:</span>
              <span className={`font-bold ${
                gpsStatus === 'granted' ? 'text-emerald-400' :
                gpsStatus === 'simulated' ? 'text-sky-400' :
                'text-amber-400'
              }`}>
                {gpsStatus === 'granted' ? '📡 GPS Asli Aktif' :
                 gpsStatus === 'simulated' ? '🎯 Simulasi Lokasi' :
                 gpsStatus === 'denied' ? '⚠️ Izin Ditolak' : '⏳ Mencari Sinyal GPS...'}
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-400 text-[10px] block">Jarak ke Titik:</span>
              <span className={`font-bold font-mono ${isGeofenceSatisfied ? 'text-emerald-400' : 'text-amber-400'}`}>
                {distanceToSite !== null ? `${distanceToSite} meter` : 'GPS Belum Siap'}
                {isGeofenceSatisfied ? ' (Di Dalam Radius)' : ' (Wajib < 50m)'}
              </span>
            </div>
          </div>

          {!isGeofenceSatisfied && (
            <div className="flex items-center gap-2 pt-1 flex-wrap sm:flex-nowrap">
              <button
                type="button"
                onClick={handleSimulateAtSite}
                className="w-full sm:flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20 active:scale-98 transition-all"
                title="Simulasi GPS perangkat berada < 50m di lokasi ini untuk pengetesan"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Simulasikan Check-In GPS (&lt; 50m)</span>
              </button>

              <button
                type="button"
                onClick={handleResetRealGps}
                className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono border border-slate-700 flex items-center justify-center gap-1 transition-all"
                title="Deteksi GPS perangkat asli"
              >
                <Radio className="w-3.5 h-3.5 text-amber-400" />
                <span>GPS Asli</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* LOCKED DEPOSIT SITE WARNING BANNER (LEVEL GATING) */}
      {isSiteLocked && (
        <div id="drill-locked-site-alert" className="bg-gradient-to-r from-red-950/90 via-slate-900 to-red-950/90 border border-red-500/60 rounded-2xl p-3 shadow-xl space-y-2.5 text-slate-200 animate-in fade-in">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400 shrink-0">
                <Lock className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-red-300 font-mono">
                    🔒 LOKASI TITIK DEPOSIT TERKUNCI
                  </span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-bold bg-red-500/20 text-red-300 border border-red-500/40">
                    Min. Level {site.minPlayerLevel || 1}
                  </span>
                </div>
                <p className="text-[10px] text-slate-300 mt-0.5">
                  Titik deposit <strong>{site.name}</strong> ({site.soilDifficulty || 'Sedang'}) membutuhkan pangkat <strong>Lv.{site.minPlayerLevel} ({requiredLevelTier.title})</strong>.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-950/80 rounded-xl p-2.5 border border-slate-800 flex items-center justify-between text-xs font-mono">
            <div>
              <span className="text-slate-400 text-[10px] block">Level Anda:</span>
              <span className="font-bold text-amber-400">Lv.{activeLevelProgress.level} ({activeLevelProgress.title})</span>
            </div>
            <div className="text-right">
              <span className="text-slate-400 text-[10px] block">Sesi Dibutuhkan:</span>
              <span className="font-bold text-red-400">{sessionsNeeded} Sesi Lagi</span>
            </div>
          </div>

          {onNavigateToMap && (
            <button
              id="drill-locked-nav-map-btn"
              type="button"
              onClick={onNavigateToMap}
              className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20 active:scale-98 transition-all"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Kembali ke Peta & Pilih Deposit Terbuka</span>
            </button>
          )}
        </div>
      )}

      {/* GOD MODE ACTIVE BANNER (TESTING MODE) */}
      {isGodMode && (
        <div className="bg-gradient-to-r from-amber-950/90 via-slate-900 to-amber-950/90 border border-amber-500/80 rounded-2xl p-2.5 shadow-lg shadow-amber-950/40 flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/50 flex items-center justify-center shadow-md">
              <Sparkles className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-amber-300 font-mono">
                  ⚡ GOD MODE AKTIF (Mode Pengujian)
                </span>
                <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-bold bg-amber-500/20 text-amber-200 border border-amber-500/30">
                  Optimal & Maksimal
                </span>
              </div>
              <p className="text-[10px] text-slate-300 font-sans">
                Suhu Dingin (25°C) • Ketahanan Bor 100% • Solar Full 100% • Deviasi 0.0°
              </p>
            </div>
          </div>
          {onToggleGodMode && (
            <button
              type="button"
              onClick={() => onToggleGodMode(false)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-mono border border-slate-700 hover:text-amber-300 transition-all shadow shrink-0"
              title="Matikan God Mode"
            >
              Matikan
            </button>
          )}
        </div>
      )}

      {/* ACTIVE EQUIPPED DRILL BIT & QUICK SWITCHER BAR WITH INTEGRATED DENSITY LOG DROPDOWN */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-2.5 shadow-md space-y-2 relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow font-bold text-xs"
              style={{ backgroundColor: `${equippedBit.color}25`, color: equippedBit.color, border: `1px solid ${equippedBit.color}60` }}
            >
              <Pickaxe className="w-5 h-5" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-slate-100 truncate">{equippedBit.name}</span>
                <span
                  className="text-[9px] px-1.5 py-0.2 rounded-full font-bold uppercase shrink-0"
                  style={{ backgroundColor: `${equippedBit.color}25`, color: equippedBit.color }}
                >
                  {equippedBit.tier}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                Speed: <span className="text-amber-300 font-bold">{equippedBit.speedMultiplier}x</span> • HP: <span className="text-sky-300 font-bold">{equippedBit.durabilityBase}</span> • Yield: <span className="text-emerald-300 font-bold">{equippedBit.yieldBonus}x</span>
              </p>
            </div>
          </div>

          {/* Action Buttons: Toggle Density Log, Switch Bit & Visit Shop */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowDensityDropdown(prev => !prev)}
              className={`px-2 py-1.5 rounded-xl border text-[11px] font-mono flex items-center gap-1 transition-all ${
                showDensityDropdown
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
              }`}
              title="Tampilkan / Sembunyikan Grafik Kerapatan Deposit & Stratigrafi"
            >
              <BarChart2 className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Log Kerapatan</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${showDensityDropdown ? 'rotate-180' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setShowBitSelector(prev => !prev)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-medium flex items-center gap-1 transition-all"
            >
              <span>Ganti</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showBitSelector ? 'rotate-180' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onNavigateToShop}
              className="p-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 transition-colors"
              title="Buka Toko Peralatan & Bengkel"
            >
              <ShoppingBag className="w-4 h-4 text-amber-400" />
            </button>
          </div>
        </div>

        {/* INTEGRATED DENSITY LOG DROPDOWN (Inside Mata Bor Tungsten Karbida panel) */}
        {showDensityDropdown && (
          <div className="pt-1 border-t border-slate-800/80 animate-in fade-in zoom-in-95 duration-150">
            <DepositDensityChart
              site={site}
              currentDepth={session.currentDepth}
              targetDepth={session.targetDepth}
              isDrilling={session.isDrilling}
              embedded={true}
            />
          </div>
        )}

        {/* Dropdown Bit Selector Popup */}
        {showBitSelector && (
          <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-slate-900 border border-slate-700 rounded-2xl p-2.5 shadow-2xl space-y-2 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between text-xs text-slate-300 px-1 font-bold">
              <span>Pilih Mata Bor Yang Dimiliki:</span>
              <button
                onClick={onNavigateToShop}
                className="text-[11px] text-amber-400 hover:underline flex items-center gap-1 font-mono"
              >
                <span>Beli di Toko</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {DRILL_BITS.map(b => {
                const isOwned = inventory.ownedBitIds.includes(b.id);
                const isEquipped = inventory.equippedBitId === b.id;
                const bitDurability = inventory.bitDurabilities?.[b.id] ?? 100;
                const isBitDead = bitDurability <= 0;

                return (
                  <div
                    key={b.id}
                    onClick={() => {
                      if (isOwned && !isEquipped) {
                        onEquipBit(b.id);
                        setShowBitSelector(false);
                        if (isBitDead) {
                          setShowBrokenModal(true);
                          setStatusMessage(`Mata bor diganti ke ${b.name}, namun kondisinya PATAH/RUSAK (0% HP). Asah di bengkel terlebih dahulu.`);
                        } else {
                          setShowBrokenModal(false);
                          setStatusMessage(`Mata bor diganti ke ${b.name} (Ketahanan: ${bitDurability.toFixed(0)}%). Siap mengebor!`);
                        }
                      } else if (!isOwned) {
                        onNavigateToShop();
                      }
                    }}
                    className={`p-2 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      isEquipped
                        ? 'border-amber-500 bg-amber-500/10'
                        : isOwned
                        ? 'border-slate-800 bg-slate-950 hover:border-slate-700'
                        : 'border-slate-800/60 bg-slate-950/50 opacity-60 hover:opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-xs shrink-0"
                        style={{ backgroundColor: `${b.color}25`, color: b.color }}
                      >
                        <Pickaxe className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-100">{b.name}</span>
                          {b.tier === 'Legendary' && (
                            <span className="text-[8px] px-1 py-0.2 rounded bg-purple-500/30 text-purple-300 font-bold flex items-center gap-0.5">
                              <Crown className="w-2.5 h-2.5 text-yellow-400" />
                              Terbaik
                            </span>
                          )}
                          {isOwned && (
                            <span className={`text-[8px] px-1 py-0.2 rounded font-mono font-bold ${
                              isBitDead ? 'bg-red-500/30 text-red-300 border border-red-500/40' : 'bg-emerald-500/20 text-emerald-300'
                            }`}>
                              {isBitDead ? 'Patah (0%)' : `${bitDurability.toFixed(0)}% HP`}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {b.speedMultiplier}x Speed • {b.durabilityBase} HP • {b.yieldBonus}x Sn Yield
                        </span>
                      </div>
                    </div>

                    <div>
                      {isEquipped ? (
                        <span className="text-emerald-400 text-[10px] font-bold flex items-center gap-0.5">
                          <Check className="w-3 h-3" /> Terpasang
                        </span>
                      ) : isOwned ? (
                        <span className={`text-[10px] font-bold ${isBitDead ? 'text-red-400' : 'text-amber-400'}`}>
                          {isBitDead ? 'Pasang (Patah)' : 'Pasang'}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[10px] font-mono">{b.priceTokens} TIMAH</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Interactive 2D Cross-Section Canvas with Dynamic CSS Animation Pulse/Vibration */}
      <div
        ref={canvasContainerRef}
        className={`relative bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl h-56 sm:h-64 md:h-72 transition-all ${
          session.isDrilling ? 'animate-drill-vibrate animate-drill-pulse' : ''
        }`}
      >
        <canvas
          ref={canvasRef}
          className="w-full h-full block"
        />

        {/* Dynamic CSS Visual Shockwave Effect (Animated when drilling is active) */}
        {session.isDrilling && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-28 h-28 rounded-full border border-amber-400/40 animate-earth-wave"></div>
            <div className="w-48 h-48 rounded-full border border-amber-500/20 animate-earth-wave" style={{ animationDelay: '0.15s' }}></div>
          </div>
        )}

        {/* Current Depth & Target Overlay Badge (Ultra-compact, top-left) */}
        <div className="absolute top-2 left-2 bg-slate-950/75 border border-slate-700/60 px-2 py-0.5 rounded-lg backdrop-blur-md text-[11px] font-mono shadow-sm">
          <span className="text-slate-400">Kedalaman: </span>
          <span className="text-amber-400 font-bold">{session.currentDepth.toFixed(1)}m</span>
          <span className="text-slate-500 text-[10px]"> / {session.targetDepth}m</span>
        </div>

        {/* Real-Time Angle Deviation HUD Indicator (Ultra-compact, non-intrusive, top-right) */}
        <div className="absolute top-2 right-2 flex items-center gap-1">
          <div
            className={`px-2 py-0.5 rounded-lg border text-[11px] font-mono font-bold backdrop-blur-md flex items-center gap-1 shadow-sm transition-colors ${
              Math.abs(session.drillAngle) <= 8
                ? 'bg-slate-950/75 border-emerald-500/50 text-emerald-300'
                : Math.abs(session.drillAngle) <= 18
                ? 'bg-slate-950/75 border-amber-500/50 text-amber-300'
                : 'bg-slate-950/85 border-red-500/70 text-red-400 animate-pulse'
            }`}
            title={`Deviasi Sudut: ${session.drillAngle > 0 ? '+' : ''}${session.drillAngle.toFixed(1)}° (${Math.abs(session.drillAngle) <= 1 ? 'Tegak Lurus' : session.drillAngle > 0 ? 'Deviasi Kanan' : 'Deviasi Kiri'})`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{session.drillAngle > 0 ? `+${session.drillAngle.toFixed(1)}°` : `${session.drillAngle.toFixed(1)}°`}</span>
          </div>
        </div>

        {/* FLOATING TRANSPARENT STEERING CONTROLS (Icon Symbols on Canvas) */}
        <div className="absolute bottom-2 inset-x-0 flex items-center justify-center gap-3 pointer-events-auto z-10 px-2">
          {/* Steer Left (Kemudi Kiri - Symbol only, transparent) */}
          <button
            type="button"
            onClick={() => handleSteer(-3.5)}
            className="p-2 sm:p-2.5 rounded-xl bg-slate-950/45 hover:bg-slate-900/85 active:bg-sky-500/50 text-slate-200 hover:text-sky-300 border border-slate-700/45 backdrop-blur-md transition-all active:scale-90 shadow-lg"
            title="Kemudi Kiri (-3.5°)"
            aria-label="Kemudi Kiri"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Center / Straighten (Luruskan 0° - Symbol only, transparent) */}
          <button
            type="button"
            onClick={handleCenterSteer}
            className="p-2 sm:p-2.5 rounded-xl bg-slate-950/45 hover:bg-emerald-950/85 active:bg-emerald-500/50 text-emerald-400 border border-emerald-500/40 backdrop-blur-md transition-all active:scale-90 shadow-lg"
            title="Luruskan Kembali ke 0° (Center Trim)"
            aria-label="Luruskan Kemudi 0°"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {/* Steer Right (Kemudi Kanan - Symbol only, transparent) */}
          <button
            type="button"
            onClick={() => handleSteer(3.5)}
            className="p-2 sm:p-2.5 rounded-xl bg-slate-950/45 hover:bg-slate-900/85 active:bg-sky-500/50 text-slate-200 hover:text-sky-300 border border-slate-700/45 backdrop-blur-md transition-all active:scale-90 shadow-lg"
            title="Kemudi Kanan (+3.5°)"
            aria-label="Kemudi Kanan"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Overheated Warning Banner */}
        {session.isOverheated && (
          <div className="absolute inset-0 bg-red-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-3 animate-pulse z-20">
            <Flame className="w-8 h-8 text-red-500 animate-bounce mb-1" />
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">MESIN BOR OVERHEAT!</h4>
            <p className="text-xs text-red-200 mt-1 max-w-xs">
              Suhu {session.temperature.toFixed(0)}°C. Lepaskan tombol bor (idle) untuk pendinginan otomatis!
            </p>
          </div>
        )}

        {/* Broken Bit Warning Modal with Close Functionality */}
        {session.isBroken && showBrokenModal && (
          <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center text-center p-4 animate-in fade-in zoom-in-95 z-30">
            {/* Close Button X at Top-Right */}
            <button
              type="button"
              onClick={() => setShowBrokenModal(false)}
              className="absolute top-2.5 right-2.5 p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-all shadow-md active:scale-95"
              title="Tutup Jendela Peringatan"
              aria-label="Tutup Jendela Peringatan Mata Bor Patah"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-red-500/20 border border-red-500/40 flex items-center justify-center mb-2 animate-bounce">
              <AlertTriangle className="w-7 h-7 text-red-400" />
            </div>
            <h4 className="text-sm font-black text-red-400 uppercase tracking-wider">
              {session.brokenReason === 'ANGLE_SNAP' ? 'MATA BOR PATAH (DEVIASI EKSTREM)!' : 'MATA BOR PATAH & AUS!'}
            </h4>
            <p className="text-xs text-slate-300 mt-1 max-w-sm leading-relaxed">
              {session.brokenReason === 'ANGLE_SNAP'
                ? `Stang bor patah akibat gaya tekuk lateral tinggi pada deviasi ekstrim (${session.drillAngle > 0 ? '+' : ''}${session.drillAngle.toFixed(1)}°)! Pengeboran dikunci sampai mata bor diganti atau diasah.`
                : 'Ketahanan mata bor habis total (0% HP) terkikis formasi batuan keras. Pengeboran dikunci sampai mata bor diganti atau diasah di bengkel.'}
            </p>

            <div className="mt-3.5 flex flex-col sm:flex-row items-center gap-2 w-full max-w-xs">
              <button
                type="button"
                onClick={handleQuickSharpen}
                disabled={serviceProcessingId !== null}
                className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white text-xs font-bold shadow-lg flex items-center justify-center gap-1.5 active:scale-95 transition-all"
              >
                <Wrench className="w-4 h-4" />
                <span>Asah di Bengkel (5 TIMAH)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowBrokenModal(false);
                  setShowBitSelector(true);
                }}
                className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all"
              >
                <Pickaxe className="w-4 h-4 text-amber-400" />
                <span>Ganti Mata Bor Lain</span>
              </button>
            </div>

            <div className="mt-2.5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onNavigateToShop}
                className="text-[11px] text-amber-400 hover:underline font-mono"
              >
                Buka Toko Peralatan →
              </button>
              <span className="text-slate-600">•</span>
              <button
                type="button"
                onClick={() => setShowBrokenModal(false)}
                className="text-[11px] text-slate-400 hover:text-slate-200 underline font-mono"
              >
                Tutup Jendela (✕)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Persistent Broken Bit Lock Banner (Visible if user closed modal but bit is still broken) */}
      {session.isBroken && !showBrokenModal && (
        <div className="bg-red-950/80 border border-red-500/60 rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-lg animate-in fade-in">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 animate-pulse" />
            <div className="text-[11px] text-red-200">
              <span className="font-bold text-red-300">Pengeboran Terkunci (Mata Bor Patah)</span>
              <p className="text-[10px] text-red-300/80">Ganti mata bor aktif atau gunakan layanan asah.</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowBitSelector(true)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-[10px] font-bold"
            >
              Ganti Bor
            </button>
            <button
              type="button"
              onClick={handleQuickSharpen}
              disabled={serviceProcessingId !== null}
              className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold"
            >
              Asah (5 TIMAH)
            </button>
            <button
              type="button"
              onClick={() => setShowBrokenModal(true)}
              className="px-2 py-1 rounded-lg bg-red-900/60 hover:bg-red-800 text-red-300 text-[10px] font-bold"
              title="Lihat Rincian Kerusakan"
            >
              Rincian
            </button>
          </div>
        </div>
      )}

      {/* Dynamic Status / Feedback Message Strip */}
      <div className="bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] leading-relaxed flex items-start gap-2 font-mono text-slate-300 shadow-inner">
        <span className={`w-2 h-2 rounded-full shrink-0 mt-1 ${
          session.angleDeviationSeverity === 'extreme' || session.isBroken
            ? 'bg-red-500 animate-ping'
            : session.angleDeviationSeverity === 'critical'
            ? 'bg-orange-500 animate-pulse'
            : session.isAngleWarning
            ? 'bg-amber-400'
            : 'bg-emerald-400'
        }`}></span>
        <p className="flex-1 break-words leading-relaxed text-slate-200">{statusMessage}</p>
      </div>

      {/* KEMUDI SUDUT MATA BOR (DIRECTIONAL STEERING DROPDOWN MENU - OPEN BY DEFAULT) */}
      <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-3 shadow-xl space-y-2.5">
        <button
          type="button"
          onClick={() => setShowSteeringDropdown(prev => !prev)}
          className="w-full flex items-center justify-between text-left group"
        >
          <div className="flex items-center gap-1.5">
            <Navigation2 className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-bold text-slate-200 group-hover:text-sky-300 transition-colors">
              Kemudi Sudut Pengeboran (*Directional Steering*)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
              Math.abs(session.drillAngle) <= 8
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : Math.abs(session.drillAngle) <= 18
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : Math.abs(session.drillAngle) <= 28
                ? 'bg-orange-500/20 text-orange-300 border-orange-500/40 animate-pulse'
                : 'bg-red-500/25 text-red-300 border-red-500/50 animate-bounce'
            }`}>
              Sudut: {session.drillAngle > 0 ? `+${session.drillAngle.toFixed(1)}°` : `${session.drillAngle.toFixed(1)}°`}
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${showSteeringDropdown ? 'rotate-180' : ''}`} />
          </div>
        </button>

        {/* Dropdown Steering Content - Open by Default */}
        {showSteeringDropdown && (
          <div className="space-y-2.5 animate-in fade-in zoom-in-95 duration-150">
            {/* Visual Inclinometer Level Bar & Steering Alignment Grid */}
            <div className="space-y-1.5 bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-red-400">◀ BAHAYA (-45°)</span>
                <span className="text-emerald-400 font-bold flex items-center gap-0.5">
                  <span>0° OPTIMAL</span>
                </span>
                <span className="text-red-400">(+45°) BAHAYA ▶</span>
              </div>

              {/* Level Bar with Horizon Needle */}
              <div className="relative w-full h-4 bg-slate-900 rounded-full overflow-hidden border border-slate-700/60 shadow-inner">
                {/* Extreme Fracture Risk Outer Zones (> 28°) */}
                <div className="absolute top-0 bottom-0 left-0 w-[18%] bg-red-600/30 border-r border-red-500/40" title="Zona Ekstrim (Risiko Patah)"></div>
                <div className="absolute top-0 bottom-0 right-0 w-[18%] bg-red-600/30 border-l border-red-500/40" title="Zona Ekstrim (Risiko Patah)"></div>

                {/* Critical Wear Penalty Zones (18° - 28°) */}
                <div className="absolute top-0 bottom-0 left-[18%] w-[18%] bg-orange-500/25 border-r border-orange-500/30" title="Zona Kritis (Keausan Drastis)"></div>
                <div className="absolute top-0 bottom-0 right-[18%] w-[18%] bg-orange-500/25 border-l border-orange-500/30" title="Zona Kritis (Keausan Drastis)"></div>

                {/* Warning Tolerance Zones (8° - 18°) */}
                <div className="absolute top-0 bottom-0 left-[36%] w-[9%] bg-amber-500/20" title="Zona Waspada"></div>
                <div className="absolute top-0 bottom-0 right-[36%] w-[9%] bg-amber-500/20" title="Zona Waspada"></div>

                {/* Optimal Target Center Zone (-8° to +8°) */}
                <div className="absolute top-0 bottom-0 left-[45%] right-[45%] bg-emerald-500/35 border-x border-emerald-400/60" title="Zona Optimal (100% Efisiensi)"></div>

                {/* Inclinometer Bubble Needle Marker */}
                <div
                  className={`absolute top-0 bottom-0 w-3 rounded-full shadow-lg transition-all duration-150 transform -translate-x-1/2 ${
                    Math.abs(session.drillAngle) <= 8
                      ? 'bg-emerald-400 ring-2 ring-emerald-300'
                      : Math.abs(session.drillAngle) <= 18
                      ? 'bg-amber-400 ring-2 ring-amber-300'
                      : Math.abs(session.drillAngle) <= 28
                      ? 'bg-orange-500 ring-2 ring-orange-300 animate-pulse'
                      : 'bg-red-500 ring-2 ring-red-300 animate-bounce'
                  }`}
                  style={{
                    left: `${Math.max(5, Math.min(95, 50 + (session.drillAngle / 45) * 45))}%`,
                  }}
                ></div>
              </div>

              {/* Stress & Durability Rate Status Badge */}
              <div className="flex items-center justify-between text-[9px] font-mono px-1">
                <span className="text-slate-400">Status Tegangan:</span>
                <span className={`font-bold ${
                  session.angleDeviationSeverity === 'extreme'
                    ? 'text-red-400 animate-bounce'
                    : session.angleDeviationSeverity === 'critical'
                    ? 'text-orange-400 animate-pulse'
                    : session.angleDeviationSeverity === 'warning'
                    ? 'text-amber-300'
                    : 'text-emerald-400'
                }`}>
                  {session.angleDeviationSeverity === 'extreme'
                    ? '🚨 BAHAYA EKSTREM (Risiko Patah Seketika!)'
                    : session.angleDeviationSeverity === 'critical'
                    ? '⚠️ DEVIASI KRITIS (Keausan Terkuras Drastis!)'
                    : session.angleDeviationSeverity === 'warning'
                    ? '⚡ Waspada (Keausan Meningkat)'
                    : '✓ Optimal (Tegak Lurus & Efisien)'}
                </span>
              </div>
            </div>

            {/* Continuous Steering Trim Slider - In Dropdown Menu */}
            <div className="pt-1 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => setShowSteeringTrimDropdown(prev => !prev)}
                className="w-full flex items-center justify-between py-2 px-2.5 rounded-xl bg-slate-950/70 hover:bg-slate-800/70 border border-slate-800 text-xs text-slate-300 transition-all font-mono"
              >
                <div className="flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-sky-400" />
                  <span className="font-semibold text-slate-200">Trim Posisi Kemudi Manual</span>
                  <span className="text-[10px] text-sky-300 font-bold bg-sky-500/10 px-1.5 py-0.2 rounded border border-sky-500/20">
                    {session.steeringInput > 0 ? `+${session.steeringInput.toFixed(0)}°` : `${session.steeringInput.toFixed(0)}°`}
                  </span>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${showSteeringTrimDropdown ? 'rotate-180' : ''}`} />
              </button>

              {showSteeringTrimDropdown && (
                <div className="mt-2 p-2.5 bg-slate-950 rounded-xl border border-slate-800/80 space-y-2 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>Offset Kemudi Presisi:</span>
                    <span className="text-sky-300 font-bold font-mono">
                      {session.steeringInput > 0 ? `+${session.steeringInput.toFixed(0)}°` : `${session.steeringInput.toFixed(0)}°`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="-30"
                    max="30"
                    value={session.steeringInput}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSession(prev => ({ ...prev, steeringInput: val }));
                      setSteeringWheelAngle(val * 3);
                    }}
                    className="w-full accent-sky-400 cursor-pointer bg-slate-900 h-2 rounded-lg"
                  />
                  <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                    <span>-30° (Kiri Maks)</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSession(prev => ({ ...prev, steeringInput: 0 }));
                        setSteeringWheelAngle(0);
                      }}
                      className="text-amber-400 hover:underline"
                    >
                      Reset Center (0°)
                    </button>
                    <span>+30° (Kanan Maks)</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Physics Real-Time Gauges Grid */}
      <div className="grid grid-cols-3 gap-2">
        {/* Suhu Mata Bor Gauge with Thermal Throttling Alert */}
        <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl font-mono">
          <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
            <span className="flex items-center gap-1">
              <Flame className={`w-3 h-3 ${session.temperature > 85 ? 'text-red-500 animate-pulse' : 'text-slate-400'}`} />
              <span>Suhu Bor</span>
              {session.thermalThrottlingPercent > 0 && (
                <span className="text-[8px] font-bold text-amber-300 bg-amber-500/20 px-1 py-0.2 rounded">
                  -{session.thermalThrottlingPercent}% Spd
                </span>
              )}
            </span>
            <span className={session.temperature > 85 ? 'text-red-400 font-bold' : 'text-slate-200'}>
              {session.temperature.toFixed(0)}°C
            </span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                session.temperature > 105
                  ? 'bg-red-500 animate-pulse'
                  : session.temperature > 85
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(100, (session.temperature / 120) * 100)}%` }}
            ></div>
          </div>
          <div className="flex items-center justify-between text-[8px] text-slate-500 mt-1">
            <span>Puncak: {session.peakTemperature ? session.peakTemperature.toFixed(0) : session.temperature.toFixed(0)}°C</span>
            <span className={session.temperature >= 100 ? 'text-red-400 font-bold' : 'text-slate-400'}>
              {session.temperature >= 110 ? 'OVERHEAT!' : session.temperature >= 85 ? 'Throttling' : 'Aman'}
            </span>
          </div>
        </div>

        {/* Ketahanan Mata Bor Gauge */}
        <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl font-mono">
          <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
            <span className="flex items-center gap-1">
              <Gauge className={`w-3 h-3 ${
                session.angleDeviationSeverity === 'extreme' || session.drillBitHealth < 30
                  ? 'text-red-500 animate-pulse'
                  : session.angleDeviationSeverity === 'critical'
                  ? 'text-orange-400'
                  : 'text-sky-400'
              }`} />
              <span>Ketahanan</span>
              {session.angleDeviationSeverity === 'extreme' && (
                <span className="text-[8px] font-bold text-red-400 bg-red-500/20 px-1 py-0.2 rounded animate-bounce">
                  PATAH!
                </span>
              )}
              {session.angleDeviationSeverity === 'critical' && (
                <span className="text-[8px] font-bold text-orange-400 bg-orange-500/20 px-1 py-0.2 rounded animate-pulse">
                  -HP Drastis
                </span>
              )}
            </span>
            <span className={
              session.angleDeviationSeverity === 'extreme' || session.drillBitHealth < 30
                ? 'text-red-400 font-bold'
                : session.angleDeviationSeverity === 'critical'
                ? 'text-orange-300 font-bold'
                : 'text-slate-200'
            }>
              {session.drillBitHealth.toFixed(0)}%
            </span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                session.drillBitHealth <= 0
                  ? 'bg-red-600'
                  : session.angleDeviationSeverity === 'extreme' || session.drillBitHealth < 30
                  ? 'bg-red-500 animate-pulse'
                  : session.angleDeviationSeverity === 'critical'
                  ? 'bg-orange-500'
                  : 'bg-sky-500'
              }`}
              style={{ width: `${session.drillBitHealth}%` }}
            ></div>
          </div>
          <div className="flex items-center justify-between text-[8px] text-slate-500 mt-1">
            <span>Stang Bor</span>
            <span className={session.drillBitHealth < 25 ? 'text-red-400 font-bold' : 'text-slate-400'}>
              {session.drillBitHealth <= 0 ? 'Patah' : session.drillBitHealth < 40 ? 'Perlu Asah' : 'Normal'}
            </span>
          </div>
        </div>

        {/* Bahan Bakar Solar Reserve Gauge */}
        <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl font-mono">
          <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
            <span className="flex items-center gap-1">
              <Fuel className={`w-3 h-3 ${session.dieselFuel < 25 ? 'text-red-500 animate-pulse' : 'text-amber-400'}`} />
              <span>Solar</span>
            </span>
            <span className={session.dieselFuel < 25 ? 'text-red-400 font-bold' : 'text-slate-200'}>
              {session.dieselFuel.toFixed(0)}%
            </span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                session.dieselFuel < 20
                  ? 'bg-red-500 animate-pulse'
                  : session.dieselFuel < 50
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${session.dieselFuel}%` }}
            ></div>
          </div>
          <div className="flex items-center justify-between text-[8px] text-slate-500 mt-1">
            <span>Tangki Diesel</span>
            <span className={session.dieselFuel <= 0 ? 'text-red-400 font-bold' : 'text-slate-400'}>
              {session.dieselFuel <= 0 ? 'Habis' : session.dieselFuel < 30 ? 'Menipis' : 'Cukup'}
            </span>
          </div>
        </div>
      </div>

      {/* QUICK WORKSHOP & SERVICES ACTION BAR (When needed) */}
      {(session.drillBitHealth < 40 || session.dieselFuel < 30 || session.isBroken) && (
        <div className="bg-gradient-to-r from-slate-900 via-sky-950/30 to-slate-900 border border-sky-800/50 rounded-xl p-2.5 flex items-center justify-between gap-2 shadow animate-in fade-in">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-sky-400 shrink-0" />
            <div className="text-[11px]">
              <span className="font-bold text-slate-200">Layanan Cepat Bengkel:</span>
              <p className="text-[10px] text-slate-400 font-mono">Asah bor / isi solar instan</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {session.drillBitHealth < 40 && (
              <button
                onClick={handleQuickSharpen}
                disabled={serviceProcessingId !== null}
                className="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-bold flex items-center gap-1 transition-all"
              >
                <Wrench className="w-3 h-3" />
                <span>Asah (5 TIMAH)</span>
              </button>
            )}

            {session.dieselFuel < 30 && (
              <button
                onClick={handleQuickRefill}
                disabled={serviceProcessingId !== null}
                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-bold flex items-center gap-1 transition-all"
              >
                <Fuel className="w-3 h-3" />
                <span>Isi Solar (3 TIMAH)</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Physics Interactive Controls */}
      {/* USER REQUIREMENT: TOMBOL MULAI PENGEBORAN DI ATAS KONTROL FISIKA PENGEBORAN */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-3">
        {/* Prominent Start/Stop Drilling Button Placed at the TOP of Controls */}
        <div>
          {isSiteLocked ? (
            <button
              id="drill-start-locked-btn"
              type="button"
              onClick={() => {
                setStatusMessage(`⛔ Lokasi ${site.name} Terkunci! Butuh Pangkat Level ${site.minPlayerLevel} (${requiredLevelTier.title}). Selesaikan ${sessionsNeeded} sesi bor lagi.`);
                onNavigateToMap?.();
              }}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-xs shadow-lg bg-red-950/90 hover:bg-red-900 border border-red-500/60 text-red-200 transition-all flex items-center justify-center gap-2 active:scale-98"
            >
              <Lock className="w-4 h-4 text-red-400 animate-pulse" />
              <span>Lokasi Terkunci: Butuh Pangkat Lv.{site.minPlayerLevel} ({requiredLevelTier.title})</span>
            </button>
          ) : site.isBonus && !isGeofenceSatisfied ? (
            <button
              id="drill-start-geofence-locked-btn"
              type="button"
              onClick={handleSimulateAtSite}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-xs shadow-lg bg-amber-950/90 hover:bg-amber-900 border border-amber-500/60 text-amber-200 transition-all flex items-center justify-center gap-2 active:scale-98 animate-pulse"
              title="Wajib berada < 50m. Klik untuk simulasi Check-In GPS."
            >
              <Radio className="w-4 h-4 text-amber-400" />
              <span>Wajib Berada &lt; 50m (Jarak: {distanceToSite !== null ? `${distanceToSite}m` : 'GPS Off'}) • Klik Check-In</span>
            </button>
          ) : session.isBroken || session.drillBitHealth <= 0 ? (
            <button
              type="button"
              onClick={() => setShowBrokenModal(true)}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-xs shadow-lg bg-red-950/80 hover:bg-red-900 border border-red-500/50 text-red-300 transition-all flex items-center justify-center gap-2 active:scale-98"
            >
              <AlertTriangle className="w-4 h-4 text-red-400 animate-bounce" />
              <span>Pengeboran Terkunci: Mata Bor Patah (Klik untuk Solusi)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSession(prev => ({ ...prev, isDrilling: !prev.isDrilling }));
              }}
              disabled={session.isOverheated || session.isCompleted || (session.dieselFuel <= 0 && !session.isDrilling)}
              className={`w-full py-3.5 px-4 rounded-xl font-bold text-xs shadow-lg transition-all flex items-center justify-center gap-2 ${
                session.isDrilling
                  ? 'bg-red-500 hover:bg-red-600 text-white active:scale-98 shadow-red-500/20'
                  : site.isBonus
                  ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-slate-950 active:scale-98 shadow-amber-500/30'
                  : 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 active:scale-98 shadow-amber-500/20'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {site.isBonus && !session.isDrilling ? <Gift className="w-4 h-4 text-slate-950" /> : <Pickaxe className={`w-4 h-4 ${session.isDrilling ? 'animate-spin' : ''}`} />}
              <span>{session.isDrilling ? 'Hentikan Bor (Posisi Idle)' : site.isBonus ? 'Mulai Pengeboran Bonus' : 'Mulai Pengeboran'}</span>
            </button>
          )}
        </div>

        {/* Kontrol Fisika Pengeboran (Dropdown Menu) */}
        <div className="pt-1 border-t border-slate-800">
          <button
            type="button"
            onClick={() => setShowPhysicsDropdown(prev => !prev)}
            className="w-full flex items-center justify-between py-2 px-2.5 rounded-xl bg-slate-950/70 hover:bg-slate-800/80 border border-slate-800 text-xs font-bold text-slate-200 transition-all font-mono"
          >
            <div className="flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-amber-400" />
              <span>🎛️ Kontrol Fisika Pengeboran</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-normal text-slate-400 font-mono">
                RPM: {session.rpmSpeed}% • Tekanan: {session.pressure}%
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${showPhysicsDropdown ? 'rotate-180' : ''}`} />
            </div>
          </button>

          {showPhysicsDropdown && (
            <div className="mt-2.5 p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-3 animate-in fade-in zoom-in-95 duration-150">
              {/* RPM Throttle Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400">Putaran Mesin (RPM):</span>
                  <span className="text-amber-400 font-bold">{session.rpmSpeed} %</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={session.rpmSpeed}
                  onChange={(e) => setSession(prev => ({ ...prev, rpmSpeed: Number(e.target.value) }))}
                  className="w-full accent-amber-500 cursor-pointer bg-slate-900 h-2 rounded-lg"
                />
                <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                  <span>10% (Rendah / Dingin)</span>
                  <span>100% (Maksimal / Cepat Panas)</span>
                </div>
              </div>

              {/* Downforce Pressure Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400">Tekanan Bor (Downforce):</span>
                  <span className="text-amber-400 font-bold">{session.pressure} %</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={session.pressure}
                  onChange={(e) => setSession(prev => ({ ...prev, pressure: Number(e.target.value) }))}
                  className="w-full accent-amber-500 cursor-pointer bg-slate-900 h-2 rounded-lg"
                />
                <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                  <span>10% (Tekanan Ringan)</span>
                  <span>100% (Tekanan Keras / Gesekan Tinggi)</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Claim Token Reward Banner when Ore is Mined */}
      {session.tokensYield > 0 && (
        <div className={`bg-gradient-to-br from-amber-950/90 via-slate-900 to-slate-900 border-2 rounded-2xl p-3 shadow-2xl space-y-2.5 transition-all ${
          session.isClaimed ? 'border-emerald-500/60 bg-emerald-950/20' : 'border-amber-500/80'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center border ${
                session.isClaimed
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
              }`}>
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider block">
                    Reward Hasil Tambang
                  </span>
                  {isMinerMode && (
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      ⚡ Bonus 2x Penambang
                    </span>
                  )}
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${
                    session.isClaimed
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-950 text-amber-300 border-amber-500/40'
                  }`}>
                    {session.isClaimed ? '✓ Sudah Diklaim (1x)' : '1x Per Sesi'}
                  </span>
                </div>
                <h4 className="text-base font-bold text-amber-300 font-mono">
                  {session.tokensYield} TIMAH Token
                </h4>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] text-slate-400 block font-mono">Bijih Sn Extracted</span>
              <strong className="text-xs text-slate-200 font-mono">{session.tinExtractedKg.toFixed(1)} kg</strong>
            </div>
          </div>

          {/* Daily Quota Indicator */}
          {wallet.dailyQuota && (
            <div className="bg-slate-950/70 p-2 rounded-xl border border-slate-800/80 flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-400">Kuota Harian Akun (Maks 25 TIMAH):</span>
              <span className={`font-bold ${wallet.dailyQuota.remainingToday <= 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {wallet.dailyQuota.claimedToday} / {wallet.dailyQuota.maxDaily} TIMAH (Sisa: {wallet.dailyQuota.remainingToday} TIMAH)
              </span>
            </div>
          )}

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
            <div className="text-[10px] text-slate-400 truncate max-w-[170px]">
              Dikirim ke: <span className="font-mono text-slate-200">{wallet.address.substring(0, 6)}...{wallet.address.substring(wallet.address.length - 4)}</span>
            </div>

            <button
              onClick={handleClaimRewardSession}
              disabled={isClaiming || session.isClaimed || (wallet.dailyQuota !== undefined && wallet.dailyQuota.remainingToday <= 0)}
              className={`font-bold px-4 py-2 rounded-xl text-xs shadow-lg flex items-center gap-1.5 transition-all ${
                session.isClaimed
                  ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed opacity-80'
                  : wallet.dailyQuota && wallet.dailyQuota.remainingToday <= 0
                  ? 'bg-rose-950/80 text-rose-300 border border-rose-800/50 cursor-not-allowed'
                  : 'bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 disabled:opacity-50'
              }`}
            >
              {isClaiming ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                  <span>Proses Direct RPC...</span>
                </>
              ) : session.isClaimed ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Telah Diklaim (1x Sesi Ini)</span>
                </>
              ) : wallet.dailyQuota && wallet.dailyQuota.remainingToday <= 0 ? (
                <>
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  <span>Kuota Harian Habis (25/25)</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Klaim Ke Dompet</span>
                </>
              )}
            </button>
          </div>

          {wallet.dailyQuota && wallet.dailyQuota.remainingToday <= 0 && (
            <div className="p-2 bg-rose-950/40 border border-rose-500/30 rounded-xl text-[10px] text-rose-300 font-mono flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>Batas maksimal 25 TIMAH/hari telah tercapai untuk akun ini. Kuota akan di-reset otomatis besok pukul 00:00 WIB.</span>
            </div>
          )}

          {session.isClaimed && (
            <div className="p-2 bg-slate-950/80 border border-slate-800 rounded-xl text-[10px] text-slate-400 font-mono flex items-center justify-between">
              <span>⚠️ Reward sesi ini sudah diklaim. Reset bor untuk memulai sesi baru.</span>
              <button
                onClick={handleResetDrill}
                className="text-amber-400 hover:underline font-bold ml-2 shrink-0"
              >
                Reset Bor
              </button>
            </div>
          )}

          {claimSuccessTxHash && (
            <div className="p-2 bg-emerald-950/80 border border-emerald-500/50 rounded-xl text-xs text-emerald-300 flex items-center justify-between font-mono">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Klaim Berhasil!</span>
              </div>
              <button
                onClick={onNavigateToWallet}
                className="text-amber-400 hover:underline flex items-center gap-1 font-bold"
              >
                <span>Lihat di Dashboard</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* DRILLING HISTORY MODAL PANEL */}
      {showHistoryPanel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl p-4"
            onClick={e => e.stopPropagation()}
          >
            <DrillingHistoryPanel
              historyRecords={drillingHistory}
              onClearHistory={handleClearHistory}
              onClose={() => setShowHistoryPanel(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
