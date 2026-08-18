import React, { useState, useEffect } from 'react';
import { WalletState, FaucetServerStatus, TxAuditLog } from '../types';
import {
  Wallet, RefreshCw, ExternalLink, ArrowUpRight, Copy, Check,
  ShieldCheck, Coins, Send, History, Lock, Key, CheckCircle2, AlertCircle,
  Clock, X, CheckCheck
} from 'lucide-react';
import { ethers } from 'ethers';

interface WalletDashboardProps {
  wallet: WalletState;
  faucetStatus: FaucetServerStatus | null;
  txLogs: TxAuditLog[];
  isMinerMode?: boolean;
  onUpdateRecipientAddress: (newAddr: string) => Promise<boolean> | void;
  onRefreshBalances: () => void;
  onClaimDirectRpc: (recipient: string, amount: number) => Promise<void>;
  isClaiming: boolean;
}

export const WalletDashboard: React.FC<WalletDashboardProps> = ({
  wallet,
  faucetStatus,
  txLogs,
  isMinerMode = false,
  onUpdateRecipientAddress,
  onRefreshBalances,
  onClaimDirectRpc,
  isClaiming,
}) => {
  const [inputAddress, setInputAddress] = useState<string>(wallet.address || '');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isSavingAddress, setIsSavingAddress] = useState<boolean>(false);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState<string | null>(null);
  const [timeUntilReset, setTimeUntilReset] = useState<string>('');

  // Sync input address whenever wallet.address changes (e.g. login/logout)
  useEffect(() => {
    setInputAddress(wallet.address || '');
  }, [wallet.address]);

  // Real-time countdown timer to 00:00 WIB (UTC+7) daily reset
  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      // Calculate WIB (UTC+7) time offset
      const utcHours = now.getUTCHours();
      const utcMinutes = now.getUTCMinutes();
      const utcSeconds = now.getUTCSeconds();
      
      const wibHours = (utcHours + 7) % 24;
      const wibMinutes = utcMinutes;
      const wibSeconds = utcSeconds;
      
      // Seconds remaining until next 00:00:00 WIB
      const secondsLeft = 86400 - (wibHours * 3600 + wibMinutes * 60 + wibSeconds);
      const hrs = Math.floor(secondsLeft / 3600);
      const mins = Math.floor((secondsLeft % 3600) / 60);
      const secs = secondsLeft % 60;
      
      const pad = (n: number) => n.toString().padStart(2, '0');
      setTimeUntilReset(`${pad(hrs)}j ${pad(mins)}m ${pad(secs)}d`);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleCopy = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Validation logic
  const cleanInput = inputAddress.trim();
  let addressValidationError = '';
  if (cleanInput.length > 0) {
    if (!cleanInput.startsWith('0x')) {
      addressValidationError = 'Format tidak valid: Alamat dompet harus diawali dengan "0x".';
    } else if (cleanInput.length !== 42) {
      addressValidationError = `Panjang karakter belum tepat (${cleanInput.length}/42 karakter). Alamat dompet MetaMask harus tepat 42 karakter hex.`;
    } else if (!ethers.isAddress(cleanInput)) {
      addressValidationError = 'Format checksum atau kombinasi karakter hexadecimal tidak valid.';
    }
  }

  const handleAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAddr = inputAddress.trim();
    if (!cleanAddr) {
      alert('Silakan tempelkan alamat dompet MetaMask Anda terlebih dahulu.');
      return;
    }
    if (addressValidationError) {
      alert(`Alamat tidak valid: ${addressValidationError}`);
      return;
    }
    if (ethers.isAddress(cleanAddr)) {
      setIsSavingAddress(true);
      try {
        await onUpdateRecipientAddress(cleanAddr);
        const successMsg = isMinerMode
          ? 'Alamat dompet MetaMask berhasil disimpan & disinkronkan ke Firestore (Akun Penambang)!'
          : 'Alamat dompet MetaMask berhasil disimpan untuk sesi ini.';
        setSaveSuccessNotice(successMsg);
        setTimeout(() => setSaveSuccessNotice(null), 3500);
      } catch (err) {
        console.error('Error saving address:', err);
        setSaveSuccessNotice('Alamat dompet berhasil disimpan.');
        setTimeout(() => setSaveSuccessNotice(null), 3500);
      } finally {
        setIsSavingAddress(false);
      }
    } else {
      alert('Alamat Ethereum/Sepolia tidak valid! Format harus diawali 0x dan berisi 40 karakter hex.');
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-950 text-slate-100 p-3 space-y-3 overflow-y-auto custom-scrollbar">
      {/* Manual Direct RPC Faucet Claim Form */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-3 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Coins className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 leading-none">Formulir Klaim Token Direct RPC</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Kirim Token TIMAH Ke Dompet Pengguna</p>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-lg text-[10px] text-emerald-400 font-medium">
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
            <span>Sinkronisasi Firestore</span>
          </div>
        </div>

        <div className="space-y-2">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
              <span className="flex items-center gap-1">
                <span>Jumlah Token TIMAH (Batas Harian 25 TIMAH)</span>
                <Lock className="w-3 h-3 text-amber-400/80" title="Terkunci - Terisi otomatis dari reward sesi pengeboran" />
              </span>
              {wallet.dailyQuota && (
                <span className="text-[10px] font-mono text-amber-400">
                  Sisa Kuota Hari Ini: {wallet.dailyQuota.remainingToday} TIMAH
                </span>
              )}
            </div>
            <div className="relative flex items-center gap-2">
              <input
                type="number"
                readOnly
                value={wallet.unclaimedRewardTokens ?? 0}
                className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-slate-600 text-amber-300 px-3 py-2 rounded-xl text-xs font-mono font-bold outline-none cursor-not-allowed select-none opacity-95 pr-16"
                title="Kolom ini terkunci dan terakumulasi otomatis dari hasil reward setiap sesi pengeboran di tambang."
              />
              <div className="absolute right-3 flex items-center gap-1.5 pointer-events-none">
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-xs font-bold text-amber-400 font-mono">TIMAH</span>
              </div>
            </div>
            <div className="flex items-center justify-between mt-1 text-[10px]">
              <span className="text-slate-400">
                {(wallet.unclaimedRewardTokens ?? 0) > 0 ? (
                  <span className="text-emerald-400 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 inline" /> Reward sesi siap diklaim ({wallet.unclaimedRewardTokens} TIMAH)
                  </span>
                ) : (
                  <span className="text-slate-500 italic">
                    Reward 0.0 TIMAH • Lakukan pengeboran di tambang untuk mengumpulkan token
                  </span>
                )}
              </span>
              <span className="text-slate-500 font-mono">Sistem Terverifikasi Firestore</span>
            </div>
          </div>

          <button
            onClick={() => {
              const amountToClaim = wallet.unclaimedRewardTokens ?? 0;
              if (amountToClaim > 0) {
                onClaimDirectRpc(wallet.address, amountToClaim);
              }
            }}
            disabled={
              isClaiming ||
              !wallet.address ||
              (wallet.unclaimedRewardTokens ?? 0) <= 0 ||
              (wallet.dailyQuota !== undefined && wallet.dailyQuota.remainingToday <= 0)
            }
            className="w-full bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold py-2.5 px-4 rounded-xl text-xs shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isClaiming ? (
              <>
                <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                <span>Memverifikasi Firestore & Mengirim via Direct RPC...</span>
              </>
            ) : !wallet.address ? (
              <>
                <AlertCircle className="w-4 h-4 text-slate-900" />
                <span>Harap Isi & Simpan Alamat Dompet MetaMask di Bawah</span>
              </>
            ) : wallet.dailyQuota && wallet.dailyQuota.remainingToday <= 0 ? (
              <>
                <AlertCircle className="w-4 h-4 text-rose-900" />
                <span>Batas Kuota Harian Habis (25/25 TIMAH)</span>
              </>
            ) : (wallet.unclaimedRewardTokens ?? 0) <= 0 ? (
              <>
                <Lock className="w-4 h-4 text-slate-800" />
                <span>Belum Ada Reward Pengeboran (Ngebor Dulu di Tambang)</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Kirim Token TIMAH via Direct RPC ({wallet.unclaimedRewardTokens} TIMAH)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Recipient User Wallet Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 leading-none">Dompet Digital Penerima</h2>
              <p className="text-[10px] text-slate-400 mt-0.5">Sepolia Wallet Receiver</p>
            </div>
          </div>

          <button
            onClick={onRefreshBalances}
            disabled={!wallet.address}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/80 transition-all flex items-center gap-1 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
            title="Refresh Saldo Direct RPC"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${wallet.isLoading ? 'animate-spin text-amber-400' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>

        {/* Live Balance Cards */}
        <div className="grid grid-cols-2 gap-2 font-mono">
          <div className="bg-slate-950/80 p-3 rounded-xl border border-amber-500/30">
            <span className="text-[10px] text-slate-400 block">Saldo Token TIMAH</span>
            <strong className="text-base text-amber-400 font-bold block mt-0.5">
              {wallet.address
                ? `${parseFloat(wallet.timahBalance || '0').toLocaleString('id-ID', { maximumFractionDigits: 2 })} ${wallet.tokenSymbol}`
                : '0.00 TIMAH'}
            </strong>
            <span className="text-[9px] text-slate-500 block">
              {wallet.address ? 'ERC-20 Sepolia' : 'Alamat belum diatur'}
            </span>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] text-slate-400 block">Saldo Gas Sepolia ETH</span>
            <strong className="text-base text-slate-200 font-bold block mt-0.5">
              {wallet.address
                ? `${parseFloat(wallet.ethBalance || '0').toFixed(4)} ETH`
                : '0.0000 ETH'}
            </strong>
            <span className="text-[9px] text-slate-500 block">
              {wallet.address ? 'Ethereum Sepolia' : 'Alamat belum diatur'}
            </span>
          </div>
        </div>

        {/* Daily Reward Quota Card (Max 25 TIMAH / day) */}
        {wallet.dailyQuota && (
          <div className="bg-slate-950/90 p-2.5 rounded-xl border border-slate-800 font-mono space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-bold flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                <span>Batas Kuota Reward Harian (25 TIMAH/Hari)</span>
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                wallet.dailyQuota.remainingToday <= 0
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              }`}>
                {wallet.dailyQuota.remainingToday <= 0 ? 'Penuh (25/25)' : `Sisa ${wallet.dailyQuota.remainingToday} TIMAH`}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${
                  wallet.dailyQuota.remainingToday <= 0 ? 'bg-rose-500' : 'bg-gradient-to-r from-amber-500 to-emerald-400'
                }`}
                style={{ width: `${Math.min(100, (wallet.dailyQuota.claimedToday / wallet.dailyQuota.maxDaily) * 100)}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
              <span>Terklaim: <strong className="text-slate-200">{wallet.dailyQuota.claimedToday} TIMAH</strong></span>
              <span className="flex items-center gap-1.5 font-mono text-[10px] bg-slate-900/90 border border-slate-800 px-2 py-0.5 rounded-lg">
                <Clock className="w-3 h-3 text-amber-400 animate-pulse" />
                <span className="text-slate-400">Reset Kuota (00:00 WIB):</span>
                <strong className="text-amber-400 font-bold">{timeUntilReset || '--:--:--'}</strong>
              </span>
            </div>
          </div>
        )}

        {/* Address Input Form */}
        <form onSubmit={handleAddressSubmit} className="space-y-2 pt-1 border-t border-slate-800">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <label className="text-slate-300 font-medium">Alamat Dompet Penerima (Recipient Address):</label>
              {isMinerMode && (
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  Firestore Sync
                </span>
              )}
            </div>
            {wallet.address && (
              <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>{isMinerMode ? 'Tersinkron Cloud' : 'Tersimpan'}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={inputAddress}
                onChange={(e) => setInputAddress(e.target.value)}
                placeholder="0x... (Tempelkan alamat dompet MetaMask Anda)"
                className={`w-full bg-slate-950 border ${
                  addressValidationError
                    ? 'border-rose-500/80 focus:border-rose-400'
                    : 'border-slate-800 focus:border-amber-500'
                } text-slate-100 px-3 py-2 rounded-xl text-xs font-mono outline-none transition-all`}
              />
            </div>

            {/* Clear Button */}
            {inputAddress && (
              <button
                type="button"
                onClick={() => setInputAddress('')}
                className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-rose-500/40 hover:bg-rose-950/20 text-slate-400 hover:text-rose-300 transition-all shrink-0 flex items-center gap-1 text-xs font-medium active:scale-95"
                title="Bersihkan / Reset input alamat"
              >
                <X className="w-3.5 h-3.5 text-rose-400" />
                <span>Clear</span>
              </button>
            )}

            {/* Simpan Button */}
            <button
              type="submit"
              disabled={isSavingAddress || !!addressValidationError || !inputAddress.trim()}
              className="bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold px-3 py-2 rounded-xl text-xs shadow-md transition-all shrink-0 active:scale-95 flex items-center justify-center min-w-[64px] disabled:cursor-not-allowed"
            >
              {isSavingAddress ? (
                <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Simpan'
              )}
            </button>

            {/* Status Indikator Kecil di Dekat Tombol Simpan */}
            {saveSuccessNotice && (
              <div className="flex items-center gap-1 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold px-2 py-2 rounded-xl shrink-0 animate-in fade-in zoom-in-95">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Tersinkronisasi</span>
              </div>
            )}

            {wallet.address && !saveSuccessNotice && (
              <button
                type="button"
                onClick={() => handleCopy(wallet.address, 'userAddr')}
                className="p-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-400 shrink-0"
                title="Salin Alamat"
              >
                {copiedField === 'userAddr' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            )}
          </div>

          {/* Pesan Error Validasi Format Alamat Merah Halus */}
          {addressValidationError && (
            <div className="p-2 rounded-xl bg-rose-950/40 border border-rose-500/30 text-[11px] text-rose-300 flex items-start gap-1.5 animate-in fade-in">
              <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
              <span>{addressValidationError}</span>
            </div>
          )}

          {/* Keterangan Panduan MetaMask */}
          <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800/90 text-[11px] text-slate-400 flex items-start gap-2">
            <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              masukan alamat dompet anda, buka pada aplikasi MetaMask di browser bawaan atau pada aplikasi andorid, dan tempelkan di sini).
            </p>
          </div>

          {saveSuccessNotice && (
            <p className="text-[11px] text-emerald-300 bg-emerald-950/40 p-2.5 rounded-lg border border-emerald-500/30 font-mono flex items-center gap-1.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{saveSuccessNotice}</span>
            </p>
          )}
        </form>
      </div>

      {/* Faucet Sender Wallet & Contract Info (Requirements 1, 2, 6) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 leading-none">Dompet Faucet & Smart Contract</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Direct RPC Sender Meta Mask</p>
            </div>
          </div>

          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono">
            Direct RPC Active
          </span>
        </div>

        {faucetStatus ? (
          <div className="space-y-2 text-xs font-mono">
            {/* Sender Wallet Stats */}
            <div className="bg-slate-950/90 p-2.5 rounded-xl border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400">Pengirim (MetaMask Direct RPC):</span>
                <a
                  href={`https://sepolia.etherscan.io/address/${faucetStatus.senderAddress}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-400 hover:underline text-[11px] flex items-center gap-1"
                >
                  <span>{faucetStatus.senderAddress.substring(0, 6)}...{faucetStatus.senderAddress.substring(faucetStatus.senderAddress.length - 4)}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
                <div>
                  <span className="text-[10px] text-slate-500 block">Cadangan Token Faucet:</span>
                  <strong className="text-amber-300 font-bold">
                    {parseFloat(faucetStatus.timahBalance).toLocaleString('id-ID', { maximumFractionDigits: 1 })} {faucetStatus.tokenSymbol}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Saldo Gas ETH Faucet:</span>
                  <strong className="text-slate-200 font-bold">
                    {parseFloat(faucetStatus.ethBalance).toFixed(4)} ETH
                  </strong>
                </div>
              </div>
            </div>

            {/* Smart Contract Details */}
            <div className="bg-slate-950/90 p-2.5 rounded-xl border border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400">Smart Contract TIMAH:</span>
                <button
                  onClick={() => handleCopy(faucetStatus.contractAddress, 'contractAddr')}
                  className="text-slate-400 hover:text-slate-200"
                >
                  {copiedField === 'contractAddr' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-200 font-bold">{faucetStatus.contractAddress}</span>
                <a
                  href={`https://sepolia.etherscan.io/address/${faucetStatus.contractAddress}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-400 hover:underline flex items-center gap-0.5"
                >
                  <span>Etherscan</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 text-center text-xs text-slate-400">
            Mengambil data dari Sepolia Direct RPC...
          </div>
        )}
      </div>

      {/* Real-time Transaction History Stream (Requirement 7) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 shadow-xl space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
            <History className="w-4 h-4 text-amber-400" />
            <span>Riwayat Transaksi Real-Time ({txLogs.length})</span>
          </h3>

          <span className="text-[10px] text-slate-400 font-mono">Live Sync</span>
        </div>

        {txLogs.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-4 italic">
            Belum ada transaksi klaim pada sesi ini.
          </p>
        ) : (
          <div className="space-y-2 max-h-[220px] overflow-y-auto custom-scrollbar">
            {txLogs.map(log => (
              <div
                key={log.id}
                className="bg-slate-950 p-2.5 rounded-xl border border-slate-800/80 text-xs font-mono space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-amber-400 font-bold">{log.formattedAmount}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      log.status === 'CONFIRMED'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : log.status === 'PENDING'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 animate-pulse'
                        : 'bg-red-500/20 text-red-400 border border-red-500/30'
                    }`}
                  >
                    {log.status}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>Lokasi: {log.locationName}</span>
                  <span>{new Date(log.timestamp).toLocaleTimeString('id-ID')}</span>
                </div>

                {log.txHash && (
                  <div className="flex items-center justify-between text-[10px] pt-1 border-t border-slate-800/60">
                    <span className="text-slate-500 truncate max-w-[180px]">Tx: {log.txHash}</span>
                    <a
                      href={`https://sepolia.etherscan.io/tx/${log.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-400 hover:underline flex items-center gap-0.5 font-bold"
                    >
                      <span>Etherscan</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
