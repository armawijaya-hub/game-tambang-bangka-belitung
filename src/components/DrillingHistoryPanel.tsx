import React, { useState } from 'react';
import { DrillingHistoryRecord } from '../types';
import {
  History,
  AlertTriangle,
  Flame,
  CheckCircle2,
  XCircle,
  Clock,
  Compass,
  Gauge,
  Pickaxe,
  Coins,
  ChevronDown,
  ChevronUp,
  Trash2,
  Sparkles,
  Layers,
  Activity,
  ArrowRight,
} from 'lucide-react';

interface DrillingHistoryPanelProps {
  historyRecords?: DrillingHistoryRecord[];
  history?: DrillingHistoryRecord[];
  onClearHistory: () => void;
  onClose?: () => void;
  embedded?: boolean;
}

export const DrillingHistoryPanel: React.FC<DrillingHistoryPanelProps> = ({
  historyRecords,
  history,
  onClearHistory,
  onClose,
  embedded = false,
}) => {
  const records = historyRecords || history || [];
  const [filter, setFilter] = useState<'ALL' | 'COMPLETED' | 'BROKEN' | 'OVERHEATED'>('ALL');
  const [expandedRecordId, setExpandedRecordId] = useState<string | null>(null);

  // Compute summary stats
  const totalSessions = records.length;
  const totalMetersDrilled = records.reduce((acc, r) => acc + (r.maxDepthAchieved || 0), 0);
  const totalTinMined = records.reduce((acc, r) => acc + (r.tinExtractedKg || 0), 0);
  const totalTokensEarned = records.reduce((acc, r) => acc + (r.tokensYield || 0), 0);
  const totalBreakages = records.filter(r => r.status === 'BIT_BROKEN').length;
  const totalOverheats = records.reduce((acc, r) => acc + (r.overheatCount || (r.status === 'OVERHEATED' ? 1 : 0)), 0);

  const filteredRecords = records.filter(r => {
    if (filter === 'COMPLETED') return r.status === 'COMPLETED';
    if (filter === 'BROKEN') return r.status === 'BIT_BROKEN';
    if (filter === 'OVERHEATED') return r.status === 'OVERHEATED' || ((r.overheatCount ?? 0) > 0);
    return true;
  });

  const formatDate = (ts: number) => {
    try {
      const d = new Date(ts);
      return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' • ' + d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    } catch {
      return 'Baru Saja';
    }
  };

  return (
    <div className={`space-y-3 font-sans text-slate-100 ${embedded ? '' : 'p-3 bg-slate-950 rounded-2xl border border-slate-800'}`}>
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <History className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
              <span>Log Riwayat Pengeboran & Insiden</span>
              <span className="text-[10px] font-mono font-normal px-1.5 py-0.2 rounded-full bg-slate-800 text-amber-400 border border-slate-700">
                {totalSessions} Sesi
              </span>
            </h3>
            <p className="text-[10px] text-slate-400 font-mono">
              Catatan kedalaman tercapai, suhu puncak, dan insiden patah/overheat
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {totalSessions > 0 && (
            <button
              onClick={() => {
                if (window.confirm('Hapus semua riwayat sesi pengeboran?')) {
                  onClearHistory();
                }
              }}
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-red-950/60 hover:text-red-300 text-slate-400 border border-slate-700 hover:border-red-800 text-[10px] transition-colors flex items-center gap-1"
              title="Bersihkan Log Riwayat"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Hapus</span>
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Aggregate Stats Metrics Grid */}
      <div className="grid grid-cols-4 gap-1.5">
        <div className="bg-slate-900/90 border border-slate-800/90 rounded-xl p-2">
          <span className="text-[9px] text-slate-500 font-mono block uppercase">Total Terbor</span>
          <span className="text-xs font-bold text-amber-400 font-mono">{totalMetersDrilled.toFixed(1)}m</span>
        </div>
        <div className="bg-slate-900/90 border border-slate-800/90 rounded-xl p-2">
          <span className="text-[9px] text-slate-500 font-mono block uppercase">Hasil Timah</span>
          <span className="text-xs font-bold text-emerald-400 font-mono">{totalTinMined.toFixed(1)} kg</span>
        </div>
        <div className="bg-slate-900/90 border border-slate-800/90 rounded-xl p-2">
          <span className="text-[9px] text-slate-500 font-mono block uppercase">Patah Stang</span>
          <span className={`text-xs font-bold font-mono ${totalBreakages > 0 ? 'text-red-400' : 'text-slate-400'}`}>
            {totalBreakages} Insiden
          </span>
        </div>
        <div className="bg-slate-900/90 border border-slate-800/90 rounded-xl p-2">
          <span className="text-[9px] text-slate-500 font-mono block uppercase">Overheat</span>
          <span className={`text-xs font-bold font-mono ${totalOverheats > 0 ? 'text-orange-400' : 'text-slate-400'}`}>
            {totalOverheats}x Kejadian
          </span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800 text-[10px] font-mono">
        <button
          onClick={() => setFilter('ALL')}
          className={`flex-1 py-1 px-2 rounded-lg font-bold transition-all ${
            filter === 'ALL' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Semua ({totalSessions})
        </button>
        <button
          onClick={() => setFilter('COMPLETED')}
          className={`flex-1 py-1 px-2 rounded-lg font-bold transition-all ${
            filter === 'COMPLETED' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Selesai ({historyRecords.filter(r => r.status === 'COMPLETED').length})
        </button>
        <button
          onClick={() => setFilter('BROKEN')}
          className={`flex-1 py-1 px-2 rounded-lg font-bold transition-all ${
            filter === 'BROKEN' ? 'bg-red-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Patah ({totalBreakages})
        </button>
        <button
          onClick={() => setFilter('OVERHEATED')}
          className={`flex-1 py-1 px-2 rounded-lg font-bold transition-all ${
            filter === 'OVERHEATED' ? 'bg-orange-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Overheat ({totalOverheats})
        </button>
      </div>

      {/* History Log List */}
      <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
        {filteredRecords.length === 0 ? (
          <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-xl p-6 text-center">
            <History className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-xs text-slate-400 font-medium">Belum ada riwayat pengeboran untuk filter ini.</p>
            <p className="text-[10px] text-slate-500 font-mono mt-0.5">
              Jalankan simulasi bor di lokasi tambang untuk mencatat data sesi.
            </p>
          </div>
        ) : (
          filteredRecords.map(record => {
            const isExpanded = expandedRecordId === record.id;
            const depthRatio = Math.min(100, (record.maxDepthAchieved / (record.targetDepth || 1)) * 100);
            const hasIncidents = record.incidents && record.incidents.length > 0;

            return (
              <div
                key={record.id}
                className="bg-slate-900/90 hover:bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-2 transition-all"
              >
                {/* Top Row: Location & Status */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono font-bold border border-amber-500/30">
                        {record.siteType}
                      </span>
                      <h4 className="text-xs font-bold text-slate-100 truncate">{record.siteName}</h4>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono mt-0.5">
                      <Clock className="w-3 h-3 text-slate-500" />
                      <span>{formatDate(record.timestamp)}</span>
                      <span>•</span>
                      <span>Kesulitan: {record.difficulty}</span>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="shrink-0">
                    {record.status === 'COMPLETED' ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold font-mono flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        <span>Selesai (100%)</span>
                      </span>
                    ) : record.status === 'BIT_BROKEN' ? (
                      <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/40 text-[10px] font-bold font-mono flex items-center gap-1 animate-pulse">
                        <XCircle className="w-3 h-3 text-red-400" />
                        <span>{record.brokenReason === 'ANGLE_SNAP' ? 'Patah Sudut' : 'Patah Aus'}</span>
                      </span>
                    ) : record.status === 'OVERHEATED' ? (
                      <span className="px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/40 text-[10px] font-bold font-mono flex items-center gap-1">
                        <Flame className="w-3 h-3 text-orange-400" />
                        <span>Overheat</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-bold font-mono">
                        Berhenti ({record.maxDepthAchieved.toFixed(1)}m)
                      </span>
                    )}
                  </div>
                </div>

                {/* Depth Achieved Progress Bar */}
                <div className="space-y-1 bg-slate-950 p-2 rounded-lg border border-slate-800/80 font-mono">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Gauge className="w-3 h-3 text-amber-400" />
                      <span>Kedalaman Tercapai:</span>
                    </span>
                    <span className="font-bold text-amber-300">
                      {record.maxDepthAchieved.toFixed(1)}m <span className="text-slate-500 font-normal">/ {record.targetDepth}m ({depthRatio.toFixed(0)}%)</span>
                    </span>
                  </div>
                  <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        record.status === 'COMPLETED'
                          ? 'bg-emerald-500'
                          : record.status === 'BIT_BROKEN'
                          ? 'bg-red-500'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${depthRatio}%` }}
                    ></div>
                  </div>
                </div>

                {/* Performance Badges: Suhu Puncak, Mata Bor, Reward */}
                <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono text-slate-300 flex-wrap">
                  <div className="flex items-center gap-1 bg-slate-950/80 px-2 py-1 rounded-lg border border-slate-800">
                    <Flame className={`w-3 h-3 ${record.peakTemperature > 90 ? 'text-red-400' : 'text-amber-400'}`} />
                    <span>Puncak: <strong className={record.peakTemperature > 100 ? 'text-red-400' : 'text-slate-200'}>{record.peakTemperature}°C</strong></span>
                  </div>

                  <div className="flex items-center gap-1 bg-slate-950/80 px-2 py-1 rounded-lg border border-slate-800">
                    <Pickaxe className="w-3 h-3 text-sky-400" />
                    <span className="truncate max-w-[120px]">{record.equippedBitName}</span>
                  </div>

                  <div className="flex items-center gap-1 bg-amber-500/10 text-amber-300 px-2 py-1 rounded-lg border border-amber-500/20 font-bold ml-auto">
                    <Coins className="w-3 h-3 text-amber-400" />
                    <span>+{record.tokensYield} TIMAH</span>
                  </div>
                </div>

                {/* Toggle Incident Details */}
                {hasIncidents && (
                  <div className="pt-1 border-t border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => setExpandedRecordId(isExpanded ? null : record.id)}
                      className="w-full flex items-center justify-between text-[10px] text-slate-400 hover:text-amber-300 font-mono py-0.5"
                    >
                      <span className="flex items-center gap-1 text-red-400">
                        <AlertTriangle className="w-3 h-3" />
                        <span>{record.incidents.length} Catatan Insiden Terjadi</span>
                      </span>
                      {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>

                    {isExpanded && (
                      <div className="mt-1.5 p-2 bg-red-950/20 border border-red-900/40 rounded-lg space-y-1 animate-in fade-in">
                        {record.incidents.map((incident, idx) => (
                          <div key={idx} className="flex items-start gap-1.5 text-[10px] text-red-300/90 font-mono leading-relaxed">
                            <span className="text-red-400 font-bold">•</span>
                            <span>{incident}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
