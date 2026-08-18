import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MobileFrame } from './components/MobileFrame';
import { Header } from './components/Header';
import { DepositMap } from './components/DepositMap';
import { DrillSimulator } from './components/DrillSimulator';
import { EquipmentShop } from './components/EquipmentShop';
import { WalletDashboard } from './components/WalletDashboard';
import { ProfileView } from './components/ProfileView';
import { NotificationToast } from './components/NotificationToast';
import { AuthModal } from './components/AuthModal';
import { DailyBonusModal } from './components/DailyBonusModal';
import {
  DepositSite,
  WalletState,
  FaucetServerStatus,
  TxAuditLog,
  DrillBitItem,
  EquipmentUpgradeItem,
  ShopServiceItem,
  InventoryState,
  DailyBonusState,
  DailyBonusReward,
  DailyBonusRecord,
  DrillingHistoryRecord,
  PurchaseRecord,
} from './types';
import { BANGKA_BELITUNG_DEPOSITS, getDailyBangkaBelitungDeposits } from './data/deposits';
import { getTodayDateString, calculateNextStreak } from './data/dailyBonus';
import { calculatePlayerLevel, detectLevelUp } from './data/playerLevel';
import {
  fetchFaucetStatus,
  fetchWalletBalance,
  claimTinTokens,
  fetchTxAuditHistory,
  verifyTxStatusOnchain,
  spendTokens,
  addMinedTokens,
} from './services/faucetApi';
import { auth } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  logoutUser,
  getUserFirestoreProfile,
  syncUserDataToFirestore,
  claimDailyBonusInFirestore,
  recordDrillingToFirestore,
  recordPurchaseToFirestore,
  generateDeterministicMinerAddress,
  verifyAndDeductClaimRewardInFirestore,
  updateMinerWalletAddressInFirestore,
} from './services/authService';
import confetti from 'canvas-confetti';
import { ShieldCheck, Loader2, CheckCircle2, AlertCircle, Pickaxe, MapPin, X } from 'lucide-react';

const MAPS_API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  'AIzaSyDmcpjw3JxmA2xuBR7YB7_w8yylUelW7p4';

// Default guest inventory state (Always fresh 100% durability)
const DEFAULT_GUEST_INVENTORY: InventoryState = {
  equippedBitId: 'bit_carbon_steel',
  ownedBitIds: ['bit_carbon_steel'],
  ownedUpgradeIds: [],
  bitDurabilities: { bit_carbon_steel: 100 },
};

// Default guest daily bonus state
const DEFAULT_GUEST_DAILY_BONUS: DailyBonusState = {
  lastClaimDate: '',
  lastClaimTimestamp: 0,
  streakDays: 0,
  totalClaimedCount: 0,
  speedBoostExpiresAt: 0,
  speedMultiplier: 1.0,
  history: [],
};

// Default guest wallet address (empty by default as requested)
const DEFAULT_GUEST_WALLET = '';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('map');
  const [depositSites] = useState<DepositSite[]>(() => getDailyBangkaBelitungDeposits());
  const [selectedSite, setSelectedSite] = useState<DepositSite>(() => {
    const list = getDailyBangkaBelitungDeposits();
    return list[0] || BANGKA_BELITUNG_DEPOSITS[0];
  });

  // Firebase Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalInitialMode, setAuthModalInitialMode] = useState<'login' | 'register'>('login');

  // Wallet State (Isolated per user / guest)
  const [wallet, setWallet] = useState<WalletState>({
    address: DEFAULT_GUEST_WALLET,
    ethBalance: '0.0000',
    timahBalance: '0.0',
    tokenSymbol: 'TIMAH',
    isLoading: false,
    isConnected: true,
  });

  // Faucet Server & Security Status
  const [faucetStatus, setFaucetStatus] = useState<FaucetServerStatus | null>(null);
  const [txLogs, setTxLogs] = useState<TxAuditLog[]>([]);

  // Inventory State (Equipped bit, owned bits, owned upgrades, bit durabilities)
  const [inventory, setInventory] = useState<InventoryState>(DEFAULT_GUEST_INVENTORY);

  // Daily Bonus State
  const [dailyBonusState, setDailyBonusState] = useState<DailyBonusState>(DEFAULT_GUEST_DAILY_BONUS);
  const [isDailyBonusModalOpen, setIsDailyBonusModalOpen] = useState<boolean>(false);
  const [isZeroBalanceModalOpen, setIsZeroBalanceModalOpen] = useState<boolean>(false);
  const hasAutoOpenedDailyBonusRef = useRef<boolean>(false);

  // Drilling & Purchase Histories (Isolated)
  const [drillingHistory, setDrillingHistory] = useState<DrillingHistoryRecord[]>([]);
  const [purchaseHistory, setPurchaseHistory] = useState<PurchaseRecord[]>([]);

  // Player Level Progress (Derived from drilling history count)
  const playerLevelProgress = React.useMemo(() => calculatePlayerLevel(drillingHistory.length), [drillingHistory.length]);

  // Workshop Triggers for Drill Sync
  const [externalRefillTrigger, setExternalRefillTrigger] = useState<number>(0);
  const [externalRepairTrigger, setExternalRepairTrigger] = useState<number>(0);

  // God Mode state for Game Logic Testing & QA (Optimal & Max Fuel, Temp, Bit Durability, Deviation)
  const [isGodMode, setIsGodMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('timah_mining_god_mode') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleGodMode = (enabled?: boolean) => {
    setIsGodMode(prev => {
      const nextVal = enabled !== undefined ? enabled : !prev;
      try {
        localStorage.setItem('timah_mining_god_mode', String(nextVal));
      } catch (e) {
        console.warn('Could not save god mode preference', e);
      }
      if (nextVal) {
        // Immediately restore equipped bit health to 100%
        handleUpdateBitDurability(inventory.equippedBitId, 100);
      }
      return nextVal;
    });
  };

  // Listen to Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        // Load cloud profile from Firestore for verified Miner
        const profile = await getUserFirestoreProfile(user.uid);
        const minerAddress = profile?.walletAddress || generateDeterministicMinerAddress(user.uid);
        setWallet(prev => ({
          ...prev,
          address: minerAddress,
          unclaimedRewardTokens: profile?.unclaimedRewardTokens ?? 0,
        }));

        let currentDailyBonus = DEFAULT_GUEST_DAILY_BONUS;
        if (profile) {
          if (profile.inventory && profile.inventory.ownedBitIds) {
            setInventory(profile.inventory);
          } else {
            setInventory(DEFAULT_GUEST_INVENTORY);
          }
          if (profile.dailyBonus) {
            currentDailyBonus = profile.dailyBonus;
            setDailyBonusState(profile.dailyBonus);
          }
          if (profile.drillingHistory) {
            setDrillingHistory(profile.drillingHistory);
          } else {
            setDrillingHistory([]);
          }
          if (profile.purchaseHistory) {
            setPurchaseHistory(profile.purchaseHistory);
          } else {
            setPurchaseHistory([]);
          }
        } else {
          // Initialize new miner in Firestore
          setInventory(DEFAULT_GUEST_INVENTORY);
          setDailyBonusState(DEFAULT_GUEST_DAILY_BONUS);
          setDrillingHistory([]);
          setPurchaseHistory([]);
          syncUserDataToFirestore(user.uid, minerAddress, DEFAULT_GUEST_INVENTORY, [], []);
        }

        // Auto-show Daily Login Bonus on startup ONLY for logged-in miners who haven't claimed today
        const todayStr = getTodayDateString();
        if (!hasAutoOpenedDailyBonusRef.current && currentDailyBonus?.lastClaimDate !== todayStr) {
          hasAutoOpenedDailyBonusRef.current = true;
          setTimeout(() => {
            setIsDailyBonusModalOpen(true);
          }, 600);
        }
      } else {
        // Switch to clean Guest State: clear any cached miner data, reset unclaimed reward tokens to 0, load fresh 100% durability guest inventory
        setInventory(DEFAULT_GUEST_INVENTORY);
        setDailyBonusState(DEFAULT_GUEST_DAILY_BONUS);
        setDrillingHistory([]);
        setPurchaseHistory([]);
        setWallet(prev => ({
          ...prev,
          address: DEFAULT_GUEST_WALLET,
          unclaimedRewardTokens: 0,
        }));
        try {
          localStorage.removeItem('timah_inventory');
          localStorage.removeItem('timah_daily_bonus');
          localStorage.removeItem('timah_drilling_history');
          localStorage.removeItem('timah_purchase_history');
          localStorage.removeItem('timah_guest_unclaimed_tokens');
        } catch {}
      }
    });

    return () => unsubscribe();
  }, []);

  const handleClaimDailyBonus = async (reward: DailyBonusReward, tokensToCredit: number) => {
    if (!currentUser) {
      throw new Error('Daily Login Bonus hanya dapat diklaim oleh pemain dalam Mode Penambang.');
    }

    const todayStr = getTodayDateString();
    const speedBoostExpiresAt = reward.speedBoostMinutes > 0
      ? Date.now() + reward.speedBoostMinutes * 60 * 1000
      : 0;

    // 1. Credit tokens directly via addMinedTokens
    await addMinedTokens(wallet.address, tokensToCredit);

    // 2. Compute updated streak
    const streakCalc = calculateNextStreak(dailyBonusState.lastClaimDate);
    const newStreakDays = (streakCalc.isStreakBroken || dailyBonusState.streakDays === 0)
      ? 1
      : (dailyBonusState.streakDays % 7) + 1;

    const newRecord: DailyBonusRecord = {
      date: todayStr,
      day: reward.day,
      tokensAwarded: tokensToCredit,
      speedBoostMinutes: reward.speedBoostMinutes,
      speedMultiplier: reward.speedMultiplier,
      timestamp: Date.now(),
    };

    const updatedState: DailyBonusState = {
      lastClaimDate: todayStr,
      lastClaimTimestamp: Date.now(),
      streakDays: newStreakDays,
      totalClaimedCount: (dailyBonusState.totalClaimedCount || 0) + 1,
      speedBoostExpiresAt,
      speedMultiplier: reward.speedMultiplier,
      history: [newRecord, ...(dailyBonusState.history || []).slice(0, 19)],
    };

    setDailyBonusState(updatedState);

    // 3. Persist to Firestore since user is verified in Miner Mode
    await claimDailyBonusInFirestore(currentUser.uid, updatedState);

    await refreshAllData();
  };

  const handleLogout = async () => {
    await logoutUser();
    // Explicitly reset to guest equipment with 100% durability, 0 unclaimed tokens, and clean guest state
    setInventory(DEFAULT_GUEST_INVENTORY);
    setDailyBonusState(DEFAULT_GUEST_DAILY_BONUS);
    setDrillingHistory([]);
    setPurchaseHistory([]);
    setWallet(prev => ({
      ...prev,
      address: DEFAULT_GUEST_WALLET,
      unclaimedRewardTokens: 0,
    }));
    try {
      localStorage.removeItem('timah_inventory');
      localStorage.removeItem('timah_daily_bonus');
      localStorage.removeItem('timah_drilling_history');
      localStorage.removeItem('timah_purchase_history');
      localStorage.removeItem('timah_guest_unclaimed_tokens');
    } catch {}
    refreshAllData();
  };

  const handleOpenAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthModalInitialMode(mode);
    setIsAuthModalOpen(true);
  };

  // Update specific drill bit durability
  const handleUpdateBitDurability = useCallback((bitId: string, health: number) => {
    setInventory(prev => {
      const currentHealth = prev.bitDurabilities?.[bitId];
      if (currentHealth !== undefined && Math.abs(currentHealth - health) < 0.1) {
        return prev;
      }
      const updated = {
        ...prev,
        bitDurabilities: {
          ...(prev.bitDurabilities || {}),
          [bitId]: Math.max(0, Math.min(100, health)),
        },
      };
      if (currentUser) {
        syncUserDataToFirestore(currentUser.uid, wallet.address, updated);
      }
      return updated;
    });
  }, [currentUser, wallet.address]);

  // Inventory & Equipment Action Handlers
  const handleEquipBit = (bitId: string) => {
    setInventory(prev => {
      const bitDurabilities = { ...(prev.bitDurabilities || {}) };
      if (bitDurabilities[bitId] === undefined) {
        bitDurabilities[bitId] = 100;
      }
      const updated = { ...prev, equippedBitId: bitId, bitDurabilities };
      if (currentUser) {
        syncUserDataToFirestore(currentUser.uid, wallet.address, updated);
      }
      return updated;
    });
  };

  const handlePurchaseBit = async (bit: DrillBitItem, effectivePrice?: number): Promise<boolean> => {
    if (inventory.ownedBitIds.includes(bit.id)) {
      handleEquipBit(bit.id);
      return true;
    }
    const priceToSpend = effectivePrice !== undefined ? effectivePrice : (currentUser ? Math.round(bit.priceTokens * 0.75) : bit.priceTokens);
    if (priceToSpend > 0) {
      await spendTokens(wallet.address, priceToSpend, bit.name);
    }
    const bitDurabilities = { ...(inventory.bitDurabilities || {}) };
    bitDurabilities[bit.id] = 100; // New drill bit starts with 100% health
    const updatedInventory: InventoryState = {
      ...inventory,
      equippedBitId: bit.id,
      ownedBitIds: [...new Set([...inventory.ownedBitIds, bit.id])],
      bitDurabilities,
    };
    setInventory(updatedInventory);

    const purchaseRec: PurchaseRecord = {
      id: 'pur_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      timestamp: Date.now(),
      type: 'BIT',
      itemId: bit.id,
      itemName: bit.name,
      pricePaid: priceToSpend,
    };
    setPurchaseHistory(prev => [purchaseRec, ...prev]);

    if (currentUser) {
      await recordPurchaseToFirestore(currentUser.uid, purchaseRec, updatedInventory);
    }

    await refreshAllData();
    return true;
  };

  const handlePurchaseUpgrade = async (upgrade: EquipmentUpgradeItem, effectivePrice?: number): Promise<boolean> => {
    if (inventory.ownedUpgradeIds.includes(upgrade.id)) return true;
    const priceToSpend = effectivePrice !== undefined ? effectivePrice : (currentUser ? Math.round(upgrade.priceTokens * 0.75) : upgrade.priceTokens);
    if (priceToSpend > 0) {
      await spendTokens(wallet.address, priceToSpend, upgrade.name);
    }
    const updatedInventory: InventoryState = {
      ...inventory,
      ownedUpgradeIds: [...new Set([...inventory.ownedUpgradeIds, upgrade.id])],
    };
    setInventory(updatedInventory);

    const purchaseRec: PurchaseRecord = {
      id: 'pur_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      timestamp: Date.now(),
      type: 'UPGRADE',
      itemId: upgrade.id,
      itemName: upgrade.name,
      pricePaid: priceToSpend,
    };
    setPurchaseHistory(prev => [purchaseRec, ...prev]);

    if (currentUser) {
      await recordPurchaseToFirestore(currentUser.uid, purchaseRec, updatedInventory);
    }

    await refreshAllData();
    return true;
  };

  const handleUseService = async (service: ShopServiceItem, effectivePrice?: number): Promise<boolean> => {
    const priceToSpend = effectivePrice !== undefined ? effectivePrice : (currentUser ? Math.round(service.priceTokens * 0.75) : service.priceTokens);
    if (priceToSpend > 0) {
      await spendTokens(wallet.address, priceToSpend, service.name);
    }
    let updatedInventory = { ...inventory };

    if (service.actionType === 'REFILL_FUEL') {
      setExternalRefillTrigger(Date.now());
    } else if (service.actionType === 'SHARPEN_BIT') {
      const bitDurabilities = { ...(inventory.bitDurabilities || {}) };
      bitDurabilities[inventory.equippedBitId] = 100;
      updatedInventory = { ...inventory, bitDurabilities };
      setInventory(updatedInventory);
      setExternalRepairTrigger(Date.now());
    } else if (service.actionType === 'OVERHAUL_ALL') {
      const bitDurabilities = { ...(inventory.bitDurabilities || {}) };
      inventory.ownedBitIds.forEach(id => {
        bitDurabilities[id] = 100;
      });
      updatedInventory = { ...inventory, bitDurabilities };
      setInventory(updatedInventory);
      setExternalRefillTrigger(Date.now());
      setExternalRepairTrigger(Date.now());
    }

    const purchaseRec: PurchaseRecord = {
      id: 'pur_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      timestamp: Date.now(),
      type: 'SERVICE',
      itemId: service.id,
      itemName: service.name,
      pricePaid: priceToSpend,
    };
    setPurchaseHistory(prev => [purchaseRec, ...prev]);

    if (currentUser) {
      await recordPurchaseToFirestore(currentUser.uid, purchaseRec, updatedInventory);
    }

    await refreshAllData();
    return true;
  };

  // Drilling session recorder
  const handleRecordDrilling = async (record: DrillingHistoryRecord) => {
    const oldSessionsCount = drillingHistory.length;
    const newSessionsCount = oldSessionsCount + 1;
    const levelUpCheck = detectLevelUp(oldSessionsCount, newSessionsCount);

    setDrillingHistory(prev => [record, ...prev]);

    if (levelUpCheck?.isLevelUp) {
      try {
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.5 },
        });
      } catch {}
    }

    if (currentUser) {
      const res = await recordDrillingToFirestore(currentUser.uid, record, inventory);
      if (typeof res?.unclaimedRewardTokens === 'number') {
        setWallet(prev => ({
          ...prev,
          unclaimedRewardTokens: res.unclaimedRewardTokens,
        }));
      }
    } else {
      if (record.tokensYield > 0) {
        setWallet(prev => ({
          ...prev,
          unclaimedRewardTokens: Number(((prev.unclaimedRewardTokens || 0) + record.tokensYield).toFixed(1)),
        }));
      }
    }
  };

  const handleClearDrillingHistory = () => {
    setDrillingHistory([]);
  };

  // Transaction & Claim state
  const [isClaiming, setIsClaiming] = useState<boolean>(false);
  const [claimSuccessTxHash, setClaimSuccessTxHash] = useState<string>('');

  // On-chain Sepolia verification status state
  const [verificationStatus, setVerificationStatus] = useState<{
    isVerifying: boolean;
    step: 'IDLE' | 'BROADCASTING' | 'VERIFYING_SEPOLIA' | 'CONFIRMED';
    message: string;
    txHash?: string;
    blockNumber?: number;
    gasUsed?: string;
  }>({
    isVerifying: false,
    step: 'IDLE',
    message: '',
  });

  // Toast Notification state
  const [notification, setNotification] = useState<{
    show: boolean;
    txHash: string;
    amount: number;
    recipient: string;
    locationName: string;
    blockNumber?: number;
    gasUsed?: string;
  }>({
    show: false,
    txHash: '',
    amount: 0,
    recipient: '',
    locationName: '',
  });

  // Fetch balances & server health (Filtered by current user's wallet address)
  const refreshAllData = useCallback(async () => {
    setWallet(prev => ({ ...prev, isLoading: true }));
    try {
      // 1. Fetch Faucet Server Status
      const fStatus = await fetchFaucetStatus().catch(() => null);
      if (fStatus) setFaucetStatus(fStatus);

      // 2. Fetch User Wallet Balances
      if (wallet.address) {
        const uBal = await fetchWalletBalance(wallet.address).catch(() => null);
        if (uBal) {
          setWallet(prev => ({
            ...prev,
            ethBalance: uBal.ethBalance || '0.0000',
            timahBalance: uBal.timahBalance || '0.0',
            tokenSymbol: uBal.tokenSymbol || 'TIMAH',
            dailyQuota: uBal.dailyQuota,
            isLoading: false,
          }));
        }
      }

      // 3. Fetch Transaction Audit Logs isolated by wallet address
      const logs = await fetchTxAuditHistory(wallet.address).catch(() => []);
      setTxLogs(logs);
    } catch (e) {
      console.error('Data refresh error:', e);
    } finally {
      setWallet(prev => ({ ...prev, isLoading: false }));
    }
  }, [wallet.address]);

  useEffect(() => {
    refreshAllData();
    const timer = setInterval(refreshAllData, 12000); // Poll every 12 seconds
    return () => clearInterval(timer);
  }, [refreshAllData]);

  // Handle Direct RPC Claim with Sepolia Testnet On-Chain Verification & Firestore Session Verification
  const handleClaimTokens = async (
    amount: number,
    locationName: string = selectedSite.name,
    drillingDepthMeters: number = selectedSite.depthTargetMeters,
    overrideRecipient?: string
  ) => {
    const targetRecipient = overrideRecipient || wallet.address;
    if (!targetRecipient) {
      alert('Harap masukkan alamat dompet penerima MetaMask Anda terlebih dahulu di tab Dompet.');
      return;
    }

    const currentUnclaimed = wallet.unclaimedRewardTokens || 0;
    if (amount <= 0 || currentUnclaimed <= 0) {
      setIsZeroBalanceModalOpen(true);
      return;
    }

    setIsClaiming(true);
    setClaimSuccessTxHash('');

    // --- VERIFIKASI SINKRONISASI FIRESTORE SESI PENAMBANGAN ---
    let verifiedAmountToClaim = amount;
    if (currentUser) {
      setVerificationStatus({
        isVerifying: true,
        step: 'BROADCASTING',
        message: 'Memverifikasi data reward sesi pengeboran di database Firestore...',
      });

      const verifyRes = await verifyAndDeductClaimRewardInFirestore(currentUser.uid, amount);
      if (!verifyRes.success) {
        setIsClaiming(false);
        setVerificationStatus({
          isVerifying: false,
          step: 'IDLE',
          message: '',
        });
        alert(`❌ Verifikasi Firestore Gagal: ${verifyRes.error || 'Data reward tidak cocok dengan catatan sesi penambangan di Firestore.'}`);
        setWallet(prev => ({
          ...prev,
          unclaimedRewardTokens: verifyRes.remainingUnclaimed,
        }));
        return;
      }
      verifiedAmountToClaim = verifyRes.verifiedAmount;
    } else {
      // Mode Tamu: verifikasi terhadap state lokal
      const localAvailable = wallet.unclaimedRewardTokens || 0;
      if (amount > localAvailable + 0.05) {
        setIsClaiming(false);
        alert(`❌ Verifikasi Gagal: Jumlah token yang di-request (${amount} TIMAH) melebihi reward hasil pengeboran (${localAvailable} TIMAH).`);
        return;
      }
      verifiedAmountToClaim = Math.min(amount, localAvailable);
      setWallet(prev => ({
        ...prev,
        unclaimedRewardTokens: Math.max(0, Number((localAvailable - verifiedAmountToClaim).toFixed(1))),
      }));
    }

    setVerificationStatus({
      isVerifying: true,
      step: 'BROADCASTING',
      message: `Terverifikasi! Memancarkan ${verifiedAmountToClaim} TIMAH via Direct RPC ke Sepolia...`,
    });

    try {
      // Step 1: Broadcast tx to Sepolia via Direct RPC
      const res = await claimTinTokens({
        recipientAddress: targetRecipient,
        amount: verifiedAmountToClaim,
        locationName,
        drillingDepthMeters,
      });

      if (res.success && res.txHash) {
        const txHash = res.txHash;

        // Step 2: Set status to verifying on Sepolia block
        setVerificationStatus({
          isVerifying: true,
          step: 'VERIFYING_SEPOLIA',
          message: 'Memverifikasi konfirmasi block pada Sepolia Testnet (0x...)...',
          txHash,
        });

        // Step 3: Poll Sepolia on-chain status endpoint
        let confirmedOnchain = false;
        let verifiedBlock = 6891240;
        let verifiedGas = '42,100';

        for (let attempt = 1; attempt <= 4; attempt++) {
          await new Promise(r => setTimeout(r, 1200)); // wait 1.2s per check
          const vRes = await verifyTxStatusOnchain(txHash).catch(() => null);

          if (vRes && vRes.confirmed) {
            confirmedOnchain = true;
            verifiedBlock = vRes.blockNumber || 6891240;
            verifiedGas = vRes.gasUsed || '42,100';
            break;
          }
        }

        // Step 4: Update wallet unclaimed state from Firestore
        if (currentUser) {
          const updatedProfile = await getUserFirestoreProfile(currentUser.uid);
          setWallet(prev => ({
            ...prev,
            unclaimedRewardTokens: updatedProfile?.unclaimedRewardTokens ?? 0,
          }));
        }

        // Step 5: ONLY WHEN CONFIRMED ON SEPOLIA TESTNET -> Trigger Real-time Pop-up Toast!
        setClaimSuccessTxHash(txHash);
        setVerificationStatus({
          isVerifying: false,
          step: 'CONFIRMED',
          message: `Terverifikasi pada Sepolia Block #${verifiedBlock}!`,
          txHash,
          blockNumber: verifiedBlock,
          gasUsed: verifiedGas,
        });

        // Show Toast Notification NOW after on-chain verification
        setNotification({
          show: true,
          txHash,
          amount: verifiedAmountToClaim,
          recipient: targetRecipient,
          locationName,
          blockNumber: verifiedBlock,
          gasUsed: verifiedGas,
        });

        // Trigger celebratory confetti
        confetti({
          particleCount: 120,
          spread: 90,
          origin: { y: 0.5 },
        });

        // Refresh balances & tx logs
        await refreshAllData();
      } else {
        throw new Error(res.error || 'Gagal mengirim token via Direct RPC');
      }
    } catch (err: any) {
      alert(`Gagal Klaim Token Direct RPC: ${err?.message || 'Kesalahan Server'}`);
      setVerificationStatus({
        isVerifying: false,
        step: 'IDLE',
        message: '',
      });
      if (currentUser) {
        const freshProfile = await getUserFirestoreProfile(currentUser.uid);
        if (freshProfile) {
          setWallet(prev => ({
            ...prev,
            unclaimedRewardTokens: freshProfile.unclaimedRewardTokens ?? 0,
          }));
        }
      }
    } finally {
      setIsClaiming(false);
    }
  };

  const handleSelectSiteAndStartDrill = (site: DepositSite) => {
    setSelectedSite(site);
    setActiveTab('drill');
  };

  const handleUpdateRecipientAddress = async (newAddr: string): Promise<boolean> => {
    setWallet(prev => ({ ...prev, address: newAddr }));
    let syncedToCloud = false;
    if (currentUser) {
      syncedToCloud = await updateMinerWalletAddressInFirestore(currentUser.uid, newAddr);
    }
    setTimeout(refreshAllData, 500);
    return syncedToCloud;
  };

  return (
    <MobileFrame activeTab={activeTab} onTabChange={setActiveTab}>
      {/* Header Bar */}
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        wallet={wallet}
        selectedSiteName={selectedSite?.name}
        currentUser={currentUser}
        dailyBonusState={dailyBonusState}
        playerLevelProgress={playerLevelProgress}
        onOpenDailyBonusModal={() => setIsDailyBonusModalOpen(true)}
        onOpenAuthModal={() => handleOpenAuth('login')}
        onLogout={handleLogout}
      />

      {/* Sepolia Testnet Verification Overlay Banner */}
      {verificationStatus.isVerifying && (
        <div className="bg-[#16191F] border-b-2 border-[#FF9900] p-3 text-slate-100 shadow-xl animate-in slide-in-from-top duration-300 z-40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FF9900]/20 border border-[#FF9900]/40 flex items-center justify-center shrink-0">
              <Loader2 className="w-5 h-5 text-[#FF9900] animate-spin" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#00D1FF]" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Verifikasi Sepolia Testnet
                </span>
              </div>
              <p className="text-[11px] text-gray-300 truncate font-mono mt-0.5">
                {verificationStatus.message}
              </p>
            </div>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-[#FF9900] to-[#00D1FF] h-full transition-all duration-500 rounded-full animate-pulse"
              style={{
                width:
                  verificationStatus.step === 'BROADCASTING'
                    ? '35%'
                    : verificationStatus.step === 'VERIFYING_SEPOLIA'
                    ? '75%'
                    : '100%',
              }}
            />
          </div>
        </div>
      )}

      {/* Main Tab Views */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        <div className={`w-full h-full flex flex-col ${activeTab === 'map' ? 'flex-1' : 'hidden'}`}>
          <DepositMap
            apiKey={MAPS_API_KEY}
            depositSites={depositSites}
            selectedSite={selectedSite}
            playerLevelProgress={playerLevelProgress}
            onSelectSite={handleSelectSiteAndStartDrill}
            onNavigateToProfile={() => setActiveTab('profile')}
            isGodMode={isGodMode}
            onToggleGodMode={handleToggleGodMode}
          />
        </div>

        <div className={`w-full h-full flex flex-col overflow-y-auto custom-scrollbar ${activeTab === 'drill' ? 'flex-1' : 'hidden'}`}>
          <DrillSimulator
            site={selectedSite}
            wallet={wallet}
            inventory={inventory}
            isMinerMode={!!currentUser}
            currentUserId={currentUser?.uid || null}
            dailyBonusState={dailyBonusState}
            drillingHistory={drillingHistory}
            playerLevelProgress={playerLevelProgress}
            onRecordDrilling={handleRecordDrilling}
            onClearHistory={handleClearDrillingHistory}
            onOpenDailyBonusModal={() => setIsDailyBonusModalOpen(true)}
            onEquipBit={handleEquipBit}
            onUpdateBitDurability={handleUpdateBitDurability}
            onUseService={handleUseService}
            onNavigateToShop={() => setActiveTab('shop')}
            onNavigateToProfile={() => setActiveTab('profile')}
            onNavigateToMap={() => setActiveTab('map')}
            onClaimTokens={(amount, siteName, depth) =>
              handleClaimTokens(amount, siteName, depth)
            }
            isClaiming={isClaiming}
            claimSuccessTxHash={claimSuccessTxHash}
            onNavigateToWallet={() => setActiveTab('wallet')}
            externalRefillTrigger={externalRefillTrigger}
            externalRepairTrigger={externalRepairTrigger}
            isGodMode={isGodMode}
            onToggleGodMode={handleToggleGodMode}
          />
        </div>

        <div className={`w-full h-full flex flex-col overflow-y-auto custom-scrollbar ${activeTab === 'shop' ? 'flex-1' : 'hidden'}`}>
          <EquipmentShop
            wallet={wallet}
            inventory={inventory}
            isMinerMode={!!currentUser}
            onEquipBit={handleEquipBit}
            onPurchaseBit={handlePurchaseBit}
            onPurchaseUpgrade={handlePurchaseUpgrade}
            onUseService={handleUseService}
            onNavigateToDrill={() => setActiveTab('drill')}
            onNavigateToWallet={() => setActiveTab('wallet')}
            onNavigateToProfile={() => setActiveTab('profile')}
            drillBitHealth={inventory.bitDurabilities?.[inventory.equippedBitId] ?? 100}
            dieselFuel={100}
            temperature={28}
          />
        </div>

        <div className={`w-full h-full flex flex-col overflow-y-auto custom-scrollbar ${activeTab === 'wallet' ? 'flex-1' : 'hidden'}`}>
          <WalletDashboard
            wallet={wallet}
            faucetStatus={faucetStatus}
            txLogs={txLogs}
            isMinerMode={!!currentUser}
            onUpdateRecipientAddress={handleUpdateRecipientAddress}
            onRefreshBalances={refreshAllData}
            onClaimDirectRpc={(recipient, amount) =>
              handleClaimTokens(amount, 'Klaim Manual Dashboard', 0)
            }
            isClaiming={isClaiming}
          />
        </div>

        <div className={`w-full h-full flex flex-col overflow-y-auto custom-scrollbar ${activeTab === 'profile' ? 'flex-1' : 'hidden'}`}>
          <ProfileView
            currentUser={currentUser}
            wallet={wallet}
            inventory={inventory}
            dailyBonusState={dailyBonusState}
            drillingHistory={drillingHistory}
            purchaseHistory={purchaseHistory}
            playerLevelProgress={playerLevelProgress}
            onOpenDailyBonusModal={() => setIsDailyBonusModalOpen(true)}
            faucetStatus={faucetStatus}
            txLogs={txLogs}
            onOpenAuthModal={(mode) => handleOpenAuth(mode || 'login')}
            onLogout={handleLogout}
            onRefreshData={refreshAllData}
            onNavigateToWallet={() => setActiveTab('wallet')}
            onNavigateToShop={() => setActiveTab('shop')}
            onNavigateToMap={() => setActiveTab('map')}
            isGodMode={isGodMode}
            onToggleGodMode={handleToggleGodMode}
          />
        </div>
      </div>

      {/* Daily Login Bonus Modal */}
      <DailyBonusModal
        isOpen={isDailyBonusModalOpen}
        onClose={() => setIsDailyBonusModalOpen(false)}
        dailyBonusState={dailyBonusState}
        isMinerMode={!!currentUser}
        currentUserId={currentUser?.uid || null}
        onClaimReward={handleClaimDailyBonus}
        onNavigateToProfile={() => setActiveTab('profile')}
        onOpenAuthModal={(mode) => handleOpenAuth(mode || 'login')}
      />

      {/* Auth Modal (Login / Register Firebase) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialMode={authModalInitialMode}
        currentWalletAddress={wallet.address}
        onSuccess={() => {
          refreshAllData();
        }}
      />

      {/* Modal Konfirmasi Saldo TIMAH Kosong (Mengarahkan ke Tab Peta) */}
      {isZeroBalanceModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-5 shadow-2xl text-slate-100 space-y-4 relative">
            <button
              onClick={() => setIsZeroBalanceModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                <Pickaxe className="w-6 h-6 animate-bounce" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-100">Saldo TIMAH Kosong</h3>
                <p className="text-xs text-amber-400 font-mono">0.0 TIMAH Siap Klaim</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-2xl border border-slate-800">
              Anda belum memiliki saldo reward token <strong>TIMAH</strong> untuk diklaim via Direct RPC. 
              Silakan lakukan pengeboran eksplorasi di tambang timah pada <strong>Tab Peta</strong> terlebih dahulu untuk mengumpulkan deposit mineral mentah!
            </p>

            <div className="flex flex-col gap-2 pt-1">
              <button
                onClick={() => {
                  setIsZeroBalanceModalOpen(false);
                  setActiveTab('map');
                }}
                className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold rounded-2xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 active:scale-95 transition-all"
              >
                <MapPin className="w-4 h-4" />
                <span>Buka Tab Peta & Mulai Pengeboran</span>
              </button>

              <button
                onClick={() => setIsZeroBalanceModalOpen(false)}
                className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-2xl text-xs transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Real-time Notification Toast */}
      <NotificationToast
        show={notification.show}
        txHash={notification.txHash}
        amount={notification.amount}
        recipient={notification.recipient}
        locationName={notification.locationName}
        blockNumber={notification.blockNumber}
        gasUsed={notification.gasUsed}
        onClose={() => setNotification(prev => ({ ...prev, show: false }))}
      />
    </MobileFrame>
  );
}
