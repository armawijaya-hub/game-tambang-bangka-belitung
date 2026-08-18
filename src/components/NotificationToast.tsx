import React from 'react';
import { ExternalLink, CheckCircle2, X, Sparkles, ShieldCheck } from 'lucide-react';

interface NotificationToastProps {
  show: boolean;
  txHash: string;
  amount: number;
  recipient: string;
  locationName: string;
  blockNumber?: number;
  gasUsed?: string;
  onClose: () => void;
}

export const NotificationToast: React.FC<NotificationToastProps> = ({
  show,
  txHash,
  amount,
  recipient,
  locationName,
  blockNumber,
  gasUsed,
  onClose,
}) => {
  if (!show) return null;

  return (
    <div className="fixed top-12 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-3 animate-in slide-in-from-top duration-300">
      <div className="bg-[#16191F]/95 border-2 border-[#FF9900] text-slate-100 p-3.5 rounded-3xl shadow-[0_0_35px_rgba(255,153,0,0.35)] backdrop-blur-md space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#FF9900]/20 text-[#FF9900] flex items-center justify-center shrink-0 border border-[#FF9900]/30 shadow-[0_0_15px_rgba(255,153,0,0.3)]">
              <Sparkles className="w-4 h-4 animate-spin text-[#FF9900]" />
            </div>
            <div>
              <div className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                <h4 className="text-xs font-extrabold text-white tracking-tight">
                  Terkonfirmasi di Sepolia Testnet!
                </h4>
              </div>
              <p className="text-[10px] text-gray-400 font-mono flex items-center gap-1 mt-0.5">
                <ShieldCheck className="w-3 h-3 text-[#00D1FF]" />
                <span>Status On-Chain Mined & Verified</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-[#0A0C10] p-2.5 rounded-2xl border border-white/10 font-mono text-xs grid grid-cols-2 gap-2">
          <div>
            <span className="text-[10px] text-gray-400 block uppercase font-bold">Hasil Klaim:</span>
            <strong className="text-[#00D1FF] font-extrabold">{amount} TIMAH</strong>
          </div>
          <div>
            <span className="text-[10px] text-gray-400 block uppercase font-bold">Lokasi Tambang:</span>
            <strong className="text-white text-[11px] truncate block">{locationName}</strong>
          </div>
          {blockNumber && (
            <div>
              <span className="text-[10px] text-gray-400 block uppercase font-bold">Sepolia Block:</span>
              <strong className="text-[#FF9900] font-bold">#{blockNumber}</strong>
            </div>
          )}
          {gasUsed && (
            <div>
              <span className="text-[10px] text-gray-400 block uppercase font-bold">Gas Used:</span>
              <strong className="text-gray-300 font-bold">{gasUsed}</strong>
            </div>
          )}
        </div>

        {txHash && (
          <div className="flex items-center justify-between text-[11px] pt-1 font-mono">
            <span className="text-gray-400 text-[10px]">
              Tx: {txHash.substring(0, 10)}...{txHash.substring(txHash.length - 6)}
            </span>
            <a
              href={`https://sepolia.etherscan.io/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#FF9900] hover:bg-[#FFB340] text-black font-extrabold px-3 py-1.5 rounded-xl text-[10px] flex items-center gap-1 shadow-[0_0_12px_rgba(255,153,0,0.3)] transition-all"
            >
              <span>Sepolia Etherscan</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
