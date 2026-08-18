import { FaucetServerStatus, TxAuditLog } from '../types';

export async function fetchFaucetStatus(): Promise<FaucetServerStatus> {
  const res = await fetch('/api/faucet-status');
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || 'Gagal mengambil status faucet');
  }
  return data;
}

export async function fetchWalletBalance(address: string) {
  const res = await fetch(`/api/wallet-balance/${encodeURIComponent(address)}`);
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || 'Gagal mengambil saldo wallet');
  }
  return data;
}

export async function claimTinTokens(params: {
  recipientAddress: string;
  amount: number;
  locationName: string;
  drillingDepthMeters: number;
}) {
  const res = await fetch('/api/claim-tin', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Gagal memproses klaim token TIMAH');
  }
  return data;
}

export async function fetchDailyQuota(address: string) {
  const res = await fetch(`/api/daily-quota/${encodeURIComponent(address)}`);
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || 'Gagal mengambil kuota harian');
  }
  return data.quota;
}

export async function fetchTxAuditHistory(address?: string): Promise<TxAuditLog[]> {
  const url = address ? `/api/tx-history?address=${encodeURIComponent(address)}` : '/api/tx-history';
  const res = await fetch(url);
  const data = await res.json();
  if (!data.success) {
    return [];
  }
  return data.logs || [];
}

export async function verifyTxStatusOnchain(txHash: string) {
  const res = await fetch(`/api/verify-tx/${encodeURIComponent(txHash)}`);
  const data = await res.json();
  return data;
}

export async function addMinedTokens(address: string, amount: number) {
  const res = await fetch('/api/add-mined-tokens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address, amount }),
  });
  return res.json();
}

export async function spendTokens(address: string, amount: number, itemName?: string) {
  const res = await fetch('/api/spend-tokens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address, amount, itemName }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Gagal memproses pembayaran toko');
  }
  return data;
}
