import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  signInWithPopup,
  updateProfile,
  User,
  onAuthStateChanged
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, googleProvider, db } from '../firebase';
import { InventoryState, DrillingHistoryRecord, DailyBonusState, DailyBonusRecord, PurchaseRecord } from '../types';
import { ethers } from 'ethers';

export function generateDeterministicMinerAddress(uid: string): string {
  try {
    const hash = ethers.keccak256(ethers.toUtf8Bytes(`timah-miner-acc-${uid}`));
    return ethers.getAddress('0x' + hash.substring(26));
  } catch {
    return '0x' + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  }
}

export interface UserProfileData {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL?: string | null;
  walletAddress?: string;
  inventory?: InventoryState;
  drillingHistory?: DrillingHistoryRecord[];
  purchaseHistory?: PurchaseRecord[];
  dailyBonus?: DailyBonusState;
  totalTinExtractedKg?: number;
  totalTokensEarned?: number;
  unclaimedRewardTokens?: number;
  totalClaimedDirectRpcTokens?: number;
  lastClaimDirectRpcTimestamp?: number;
  mode?: 'miner';
  createdAt?: any;
  lastLoginAt?: any;
  updatedAt?: any;
}

// Map Firebase Auth errors to friendly Indonesian messages
export function getFriendlyAuthErrorMessage(errorCode: string): string {
  switch (errorCode) {
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Silakan login atau gunakan email lain.';
    case 'auth/invalid-email':
      return 'Format email tidak valid.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email atau kata sandi tidak cocok.';
    case 'auth/weak-password':
      return 'Kata sandi terlalu pendek (minimal 6 karakter).';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Jendela autentikasi Google ditutup sebelum selesai.';
    case 'auth/popup-blocked':
      return 'Jendela popup Google diblokir oleh browser. Harap izinkan popup atau gunakan login Email & Sandi.';
    case 'auth/unauthorized-domain':
      return 'Domain aplikasi belum diizinkan di Firebase Console. Anda dapat masuk menggunakan Email & Sandi.';
    case 'auth/network-request-failed':
      return 'Gagal terhubung ke server Firebase. Periksa koneksi internet Anda.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan gagal. Silakan coba beberapa saat lagi.';
    default:
      return 'Terjadi kendala saat autentikasi. Silakan coba lagi atau gunakan login Email.';
  }
}

// Sign up with Email and Password
export async function registerWithEmail(
  email: string,
  pass: string,
  displayName: string,
  initialWalletAddress?: string
): Promise<User> {
  const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), pass);
  const user = userCredential.user;

  if (displayName) {
    await updateProfile(user, { displayName });
  }

  const minerWallet = initialWalletAddress && initialWalletAddress !== '0x3A2199f7d4574efD58C0A9d42B5b2633Efe8D6B7'
    ? initialWalletAddress
    : generateDeterministicMinerAddress(user.uid);

  // Initialize user profile in Firestore
  const userDocRef = doc(db, 'users', user.uid);
  await setDoc(userDocRef, {
    uid: user.uid,
    email: user.email,
    displayName: displayName || user.email?.split('@')[0] || 'Penambang Timah',
    walletAddress: minerWallet,
    inventory: {
      equippedBitId: 'bit_carbon_steel',
      ownedBitIds: ['bit_carbon_steel'],
      ownedUpgradeIds: [],
      bitDurabilities: { bit_carbon_steel: 100 },
    },
    drillingHistory: [],
    purchaseHistory: [],
    createdAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
  }, { merge: true });

  return user;
}

// Sign in with Email and Password
export async function loginWithEmail(email: string, pass: string): Promise<User> {
  const userCredential = await signInWithEmailAndPassword(auth, email.trim(), pass);
  const user = userCredential.user;

  // Update or create user document with last login
  try {
    const userDocRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userDocRef);
    if (!snap.exists()) {
      await setDoc(userDocRef, {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || user.email?.split('@')[0] || 'Penambang Timah',
        walletAddress: generateDeterministicMinerAddress(user.uid),
        inventory: {
          equippedBitId: 'bit_carbon_steel',
          ownedBitIds: ['bit_carbon_steel'],
          ownedUpgradeIds: [],
          bitDurabilities: { bit_carbon_steel: 100 },
        },
        drillingHistory: [],
        purchaseHistory: [],
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      }, { merge: true });
    } else {
      await setDoc(userDocRef, {
        lastLoginAt: serverTimestamp(),
      }, { merge: true });
    }
  } catch (err) {
    console.error('Error recording email login:', err);
  }

  return user;
}

// Sign in with Google Popup
export async function loginWithGoogle(initialWalletAddress?: string): Promise<User> {
  const userCredential = await signInWithPopup(auth, googleProvider);
  const user = userCredential.user;

  try {
    const userDocRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userDocRef);

    if (!userSnap.exists()) {
      const minerWallet = initialWalletAddress && initialWalletAddress !== '0x3A2199f7d4574efD58C0A9d42B5b2633Efe8D6B7'
        ? initialWalletAddress
        : generateDeterministicMinerAddress(user.uid);

      await setDoc(userDocRef, {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || 'Penambang Timah',
        photoURL: user.photoURL || null,
        walletAddress: minerWallet,
        inventory: {
          equippedBitId: 'bit_carbon_steel',
          ownedBitIds: ['bit_carbon_steel'],
          ownedUpgradeIds: [],
          bitDurabilities: { bit_carbon_steel: 100 },
        },
        drillingHistory: [],
        purchaseHistory: [],
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      }, { merge: true });
    } else {
      await setDoc(userDocRef, {
        lastLoginAt: serverTimestamp(),
        photoURL: user.photoURL || null,
      }, { merge: true });
    }
  } catch (err) {
    console.error('Error recording Google login to Firestore:', err);
  }

  return user;
}

// Logout user
export async function logoutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

// Fetch user data from Firestore
export async function getUserFirestoreProfile(uid: string): Promise<UserProfileData | null> {
  try {
    const userDocRef = doc(db, 'users', uid);
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      return snap.data() as UserProfileData;
    }
    return null;
  } catch (e) {
    console.error('Error fetching user profile:', e);
    return null;
  }
}

// Save user inventory, wallet, and history to Firestore
export async function syncUserDataToFirestore(
  uid: string,
  walletAddress?: string,
  inventory?: InventoryState,
  drillingHistory?: DrillingHistoryRecord[],
  purchaseHistory?: PurchaseRecord[]
): Promise<void> {
  try {
    const userDocRef = doc(db, 'users', uid);
    const updatePayload: Record<string, any> = {
      mode: 'miner',
      updatedAt: serverTimestamp(),
    };
    if (walletAddress) updatePayload.walletAddress = walletAddress;
    if (inventory) updatePayload.inventory = inventory;
    if (drillingHistory) updatePayload.drillingHistory = drillingHistory.slice(0, 50);
    if (purchaseHistory) updatePayload.purchaseHistory = purchaseHistory.slice(0, 50);

    await setDoc(userDocRef, updatePayload, { merge: true });
  } catch (e) {
    console.error('Error syncing user data:', e);
  }
}

// Update only miner wallet address in Firestore
export async function updateMinerWalletAddressInFirestore(
  uid: string,
  walletAddress: string
): Promise<boolean> {
  try {
    const userDocRef = doc(db, 'users', uid);
    await setDoc(
      userDocRef,
      {
        walletAddress: walletAddress.trim(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (e) {
    console.error('Error updating miner wallet address in Firestore:', e);
    return false;
  }
}

// Record a new purchase / upgrade / service to Firestore for miner mode
export async function recordPurchaseToFirestore(
  uid: string,
  purchase: PurchaseRecord,
  updatedInventory?: InventoryState
): Promise<void> {
  try {
    const userDocRef = doc(db, 'users', uid);
    const snap = await getDoc(userDocRef);
    let existingPurchases: PurchaseRecord[] = [];
    if (snap.exists()) {
      const data = snap.data();
      if (Array.isArray(data.purchaseHistory)) {
        existingPurchases = data.purchaseHistory;
      }
    }

    const updatedPurchases = [purchase, ...existingPurchases.filter(p => p.id !== purchase.id)].slice(0, 50);
    const updatePayload: Record<string, any> = {
      purchaseHistory: updatedPurchases,
      lastPurchaseTimestamp: purchase.timestamp,
      lastPurchaseItem: purchase.itemName,
      mode: 'miner',
      updatedAt: serverTimestamp(),
    };

    if (updatedInventory) {
      updatePayload.inventory = updatedInventory;
    }

    await setDoc(userDocRef, updatePayload, { merge: true });
  } catch (e) {
    console.error('Error recording purchase to Firestore:', e);
  }
}

// Record a new drilling session to Firestore for miner mode
export async function recordDrillingToFirestore(
  uid: string,
  record: DrillingHistoryRecord,
  updatedInventory?: InventoryState
): Promise<{ unclaimedRewardTokens: number }> {
  try {
    const userDocRef = doc(db, 'users', uid);
    const snap = await getDoc(userDocRef);
    let existingHistory: DrillingHistoryRecord[] = [];
    let currentUnclaimed = 0;
    let currentTotalTokens = 0;
    let currentTinKg = 0;

    if (snap.exists()) {
      const data = snap.data();
      if (Array.isArray(data.drillingHistory)) {
        existingHistory = data.drillingHistory;
      }
      currentUnclaimed = typeof data.unclaimedRewardTokens === 'number' ? data.unclaimedRewardTokens : 0;
      currentTotalTokens = typeof data.totalTokensEarned === 'number' ? data.totalTokensEarned : 0;
      currentTinKg = typeof data.totalTinExtractedKg === 'number' ? data.totalTinExtractedKg : 0;
    }

    const sessionYield = record.tokensYield > 0 ? Number(record.tokensYield.toFixed(1)) : 0;
    const newUnclaimed = Number((currentUnclaimed + sessionYield).toFixed(1));
    const newTotalTokens = Number((currentTotalTokens + sessionYield).toFixed(1));
    const newTinKg = Number((currentTinKg + (record.tinExtractedKg || 0)).toFixed(1));

    const updatedHistory = [record, ...existingHistory.filter(h => h.id !== record.id)].slice(0, 50);
    const updatePayload: Record<string, any> = {
      drillingHistory: updatedHistory,
      unclaimedRewardTokens: newUnclaimed,
      totalTokensEarned: newTotalTokens,
      totalTinExtractedKg: newTinKg,
      lastDrillTimestamp: record.timestamp,
      lastDrillSite: record.siteName,
      lastDrillDepth: record.maxDepthAchieved,
      lastDrillYield: record.tokensYield,
      mode: 'miner',
      updatedAt: serverTimestamp(),
    };

    if (updatedInventory) {
      updatePayload.inventory = updatedInventory;
    }

    await setDoc(userDocRef, updatePayload, { merge: true });
    return { unclaimedRewardTokens: newUnclaimed };
  } catch (e) {
    console.error('Error recording drilling to Firestore:', e);
    return { unclaimedRewardTokens: 0 };
  }
}

// Accumulate drilling reward directly in Firestore
export async function accumulateUnclaimedRewardInFirestore(
  uid: string,
  rewardTokens: number
): Promise<number> {
  if (rewardTokens <= 0) return 0;
  try {
    const userDocRef = doc(db, 'users', uid);
    const snap = await getDoc(userDocRef);
    let currentUnclaimed = 0;
    let currentTotalTokens = 0;

    if (snap.exists()) {
      const data = snap.data();
      currentUnclaimed = typeof data.unclaimedRewardTokens === 'number' ? data.unclaimedRewardTokens : 0;
      currentTotalTokens = typeof data.totalTokensEarned === 'number' ? data.totalTokensEarned : 0;
    }

    const newUnclaimed = Number((currentUnclaimed + rewardTokens).toFixed(1));
    const newTotalTokens = Number((currentTotalTokens + rewardTokens).toFixed(1));

    await setDoc(userDocRef, {
      unclaimedRewardTokens: newUnclaimed,
      totalTokensEarned: newTotalTokens,
      updatedAt: serverTimestamp(),
    }, { merge: true });

    return newUnclaimed;
  } catch (e) {
    console.error('Error accumulating unclaimed reward in Firestore:', e);
    return 0;
  }
}

// Verify and deduct claim reward in Firestore
export async function verifyAndDeductClaimRewardInFirestore(
  uid: string,
  requestedAmount: number
): Promise<{
  success: boolean;
  verifiedAmount: number;
  remainingUnclaimed: number;
  error?: string;
}> {
  try {
    const userDocRef = doc(db, 'users', uid);
    const snap = await getDoc(userDocRef);

    if (!snap.exists()) {
      return {
        success: false,
        verifiedAmount: 0,
        remainingUnclaimed: 0,
        error: 'Akun penambang tidak ditemukan di database Firestore.',
      };
    }

    const data = snap.data();
    const currentUnclaimed = typeof data.unclaimedRewardTokens === 'number' ? data.unclaimedRewardTokens : 0;
    const currentClaimedTotal = typeof data.totalClaimedDirectRpcTokens === 'number' ? data.totalClaimedDirectRpcTokens : 0;

    // Check with slight floating precision tolerance (0.01)
    if (requestedAmount <= 0) {
      return {
        success: false,
        verifiedAmount: 0,
        remainingUnclaimed: currentUnclaimed,
        error: 'Jumlah token yang diminta harus lebih besar dari 0 TIMAH.',
      };
    }

    if (currentUnclaimed < requestedAmount - 0.05) {
      return {
        success: false,
        verifiedAmount: 0,
        remainingUnclaimed: currentUnclaimed,
        error: `Verifikasi Gagal: Jumlah token yang di-request (${requestedAmount} TIMAH) melebihi reward sesi pengeboran yang tercatat di Firestore (${currentUnclaimed} TIMAH).`,
      };
    }

    const effectiveDeduction = Math.min(requestedAmount, currentUnclaimed);
    const remainingUnclaimed = Number(Math.max(0, currentUnclaimed - effectiveDeduction).toFixed(1));
    const newClaimedTotal = Number((currentClaimedTotal + effectiveDeduction).toFixed(1));

    await setDoc(userDocRef, {
      unclaimedRewardTokens: remainingUnclaimed,
      totalClaimedDirectRpcTokens: newClaimedTotal,
      lastClaimDirectRpcTimestamp: Date.now(),
      updatedAt: serverTimestamp(),
    }, { merge: true });

    return {
      success: true,
      verifiedAmount: effectiveDeduction,
      remainingUnclaimed,
    };
  } catch (err: any) {
    console.error('Error verifying and deducting claim in Firestore:', err);
    return {
      success: false,
      verifiedAmount: 0,
      remainingUnclaimed: 0,
      error: err?.message || 'Gagal memverifikasi akun penambang di Firestore.',
    };
  }
}

// Persist Daily Login Bonus Claim to Firestore
export async function claimDailyBonusInFirestore(
  uid: string,
  bonusState: DailyBonusState
): Promise<void> {
  try {
    const userDocRef = doc(db, 'users', uid);
    const updatePayload: Record<string, any> = {
      dailyBonus: {
        lastClaimDate: bonusState.lastClaimDate,
        lastClaimTimestamp: bonusState.lastClaimTimestamp,
        streakDays: bonusState.streakDays,
        totalClaimedCount: bonusState.totalClaimedCount,
        speedBoostExpiresAt: bonusState.speedBoostExpiresAt || 0,
        speedMultiplier: bonusState.speedMultiplier || 1.0,
        history: (bonusState.history || []).slice(0, 20),
      },
      lastLoginAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userDocRef, updatePayload, { merge: true });
  } catch (e) {
    console.error('Error saving daily bonus to Firestore:', e);
  }
}
