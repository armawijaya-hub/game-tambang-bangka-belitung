import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { DepositSite } from '../types';
import { Activity, Layers, ChevronDown, BarChart2, Compass, Sparkles, Info, TrendingUp } from 'lucide-react';

interface DepositDensityChartProps {
  site: DepositSite;
  currentDepth: number;
  targetDepth: number;
  isDrilling: boolean;
  embedded?: boolean;
}

interface DensityDataPoint {
  depth: number;
  density: number; // in g/cm³
  snGrade: number; // in %
  layerName: string;
  isDrilled: boolean;
  drillingResistance: string;
}

export const DepositDensityChart: React.FC<DepositDensityChartProps> = ({
  site,
  currentDepth,
  targetDepth,
  isDrilling,
  embedded = false,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [metricMode, setMetricMode] = useState<'density' | 'grade'>('density');

  // Compute stratigraphic downhole log data
  const { chartData, currentStats, orePayzoneDepth } = useMemo(() => {
    const totalDepth = Math.max(20, targetDepth || 60);
    const pointsCount = 25;
    const step = totalDepth / pointsCount;

    const data: DensityDataPoint[] = [];

    // Parse base tin grade number (e.g. "1.8% Sn" -> 1.8)
    const rawGradeMatch = site.tinGrade.match(/[\d.]+/);
    const baseGradeTarget = rawGradeMatch ? parseFloat(rawGradeMatch[0]) : 1.8;

    let payzoneDepth = totalDepth * 0.75;
    if (site.type === 'Laut') payzoneDepth = totalDepth * 0.80;
    else if (site.type === 'Aluvial') payzoneDepth = totalDepth * 0.78;

    // Helper to calculate theoretical point at depth d
    const calculatePoint = (d: number): DensityDataPoint => {
      const r = d / totalDepth;
      let layerName = 'Topsoil';
      let baseDensity = 1.6;
      let grade = 0.05;
      let resistance = 'Rendah';

      // Wave fluctuation for realistic borehole geophysical wireline log
      const wave = Math.sin(d * 0.45) * 0.15 + Math.cos(d * 0.9) * 0.08;

      if (site.type === 'Laut') {
        if (r < 0.25) {
          layerName = 'Lumpur Laut';
          baseDensity = 1.45 + wave * 0.5;
          grade = 0.05 + Math.abs(wave) * 0.05;
          resistance = 'Sangat Rendah';
        } else if (r < 0.55) {
          layerName = 'Lempung Laut';
          baseDensity = 1.95 + wave;
          grade = 0.18 + Math.abs(wave) * 0.1;
          resistance = 'Sedang';
        } else if (r < 0.80) {
          layerName = 'Kerikil Kasiterit';
          baseDensity = 2.70 + wave * 1.2;
          grade = baseGradeTarget * 0.45 + Math.abs(wave) * 0.2;
          resistance = 'Tinggi';
        } else {
          layerName = 'Zona Bijih SnO2';
          const peakProg = (r - 0.80) / 0.20;
          baseDensity = 4.8 + peakProg * 1.8 + wave * 0.8;
          grade = baseGradeTarget * (0.8 + peakProg * 0.4) + Math.abs(wave) * 0.3;
          resistance = 'Sangat Padat';
        }
      } else if (site.type === 'Aluvial') {
        if (r < 0.25) {
          layerName = 'Pasir Kuarsa';
          baseDensity = 1.60 + wave * 0.6;
          grade = 0.06 + Math.abs(wave) * 0.04;
          resistance = 'Rendah';
        } else if (r < 0.55) {
          layerName = 'Lempung Kaolin';
          baseDensity = 2.15 + wave;
          grade = 0.22 + Math.abs(wave) * 0.12;
          resistance = 'Sedang';
        } else if (r < 0.78) {
          layerName = 'Pasir & Kerikil Kuarsa';
          baseDensity = 2.80 + wave * 1.1;
          grade = baseGradeTarget * 0.5 + Math.abs(wave) * 0.25;
          resistance = 'Tinggi';
        } else {
          layerName = 'Lapisan Kaksa Timah';
          const peakProg = (r - 0.78) / 0.22;
          baseDensity = 4.6 + peakProg * 1.9 + wave * 0.7;
          grade = baseGradeTarget * (0.85 + peakProg * 0.35) + Math.abs(wave) * 0.35;
          resistance = 'Sangat Padat (Kaksa)';
        }
      } else {
        // Darat / Granit
        if (r < 0.22) {
          layerName = 'Lempung Merah';
          baseDensity = 1.70 + wave * 0.6;
          grade = 0.08 + Math.abs(wave) * 0.05;
          resistance = 'Rendah';
        } else if (r < 0.48) {
          layerName = 'Lempung Padat & Skis';
          baseDensity = 2.35 + wave;
          grade = 0.35 + Math.abs(wave) * 0.15;
          resistance = 'Sedang';
        } else if (r < 0.75) {
          layerName = site.soilDifficulty === 'Ekstrem' ? 'Granit Tektonik' : 'Batuan Granit';
          baseDensity = 3.10 + wave * 1.3;
          grade = baseGradeTarget * 0.55 + Math.abs(wave) * 0.3;
          resistance = 'Keras (Granit)';
        } else {
          layerName = 'Urat Kuarsa Kasiterit';
          const peakProg = (r - 0.75) / 0.25;
          baseDensity = 5.2 + peakProg * 1.7 + wave * 0.9;
          grade = baseGradeTarget * (0.9 + peakProg * 0.4) + Math.abs(wave) * 0.4;
          resistance = 'Urat Kuarsa Sangat Keras';
        }
      }

      return {
        depth: Number(d.toFixed(1)),
        density: Number(Math.max(1.0, Math.min(7.2, baseDensity)).toFixed(2)),
        snGrade: Number(Math.max(0.01, Math.min(6.5, grade)).toFixed(2)),
        layerName,
        isDrilled: d <= currentDepth,
        drillingResistance: resistance,
      };
    };

    // Build data points
    for (let i = 0; i <= pointsCount; i++) {
      const d = i * step;
      data.push(calculatePoint(d));
    }

    // Current real-time reading at drill bit
    const currentPoint = calculatePoint(currentDepth);

    return {
      chartData: data,
      currentStats: currentPoint,
      orePayzoneDepth: Number(payzoneDepth.toFixed(1)),
    };
  }, [site, currentDepth, targetDepth]);

  return (
    <div className={`${embedded ? 'bg-slate-950/90 border border-slate-800/90 rounded-xl p-2' : 'bg-slate-900/90 border border-slate-800 rounded-2xl p-2.5 shadow-md'} space-y-2`}>
      {/* Header Bar with Toggle & Live Density Badge */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setIsExpanded(prev => !prev)}
          className="flex items-center gap-1.5 text-left group"
        >
          <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <BarChart2 className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-200 group-hover:text-amber-300 transition-colors">
                Kerapatan Deposit & Stratigrafi (*Density Log*)
              </span>
              <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
                Recharts Live
              </span>
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1.5">
          {/* Metric Selector Mode */}
          <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[10px] font-mono">
            <button
              type="button"
              onClick={() => setMetricMode('density')}
              className={`px-2 py-0.5 rounded transition-all ${
                metricMode === 'density'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Kerapatan (g/cm³)
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('grade')}
              className={`px-2 py-0.5 rounded transition-all ${
                metricMode === 'grade'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Kadar Sn (%)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded(prev => !prev)}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 transition-colors"
          >
            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-2 animate-in fade-in zoom-in-95 duration-150">
          {/* Quick Analytical Badges Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-center font-mono">
            <div className="bg-slate-950/80 p-1.5 rounded-xl border border-slate-800/80">
              <span className="text-[9px] text-slate-500 uppercase block">Kerapatan Saat Ini</span>
              <span className="text-xs font-bold text-amber-300">
                {currentStats.density} <span className="text-[9px] text-slate-400 font-normal">g/cm³</span>
              </span>
            </div>

            <div className="bg-slate-950/80 p-1.5 rounded-xl border border-slate-800/80">
              <span className="text-[9px] text-slate-500 uppercase block">Kadar Sn Kedalaman</span>
              <span className="text-xs font-bold text-emerald-400">
                {currentStats.snGrade}% <span className="text-[9px] text-slate-400 font-normal">SnO2</span>
              </span>
            </div>

            <div className="bg-slate-950/80 p-1.5 rounded-xl border border-slate-800/80">
              <span className="text-[9px] text-slate-500 uppercase block">Zona Payzone Timah</span>
              <span className="text-xs font-bold text-sky-400">
                ≥ {orePayzoneDepth} <span className="text-[9px] text-slate-400 font-normal">Meter</span>
              </span>
            </div>

            <div className="bg-slate-950/80 p-1.5 rounded-xl border border-slate-800/80">
              <span className="text-[9px] text-slate-500 uppercase block">Resistensi Batuan</span>
              <span className="text-[11px] font-bold text-slate-300 truncate block">
                {currentStats.drillingResistance}
              </span>
            </div>
          </div>

          {/* Recharts Downhole Density Chart */}
          <div className="bg-slate-950 p-2 rounded-xl border border-slate-800/80 relative">
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mb-1 px-1">
              <span className="flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-amber-400" />
                <span>{metricMode === 'density' ? 'Variasi Kerapatan Massa Batuan (g/cm³)' : 'Variasi Konsentrasi Mineral Kasiterit (% Sn)'}</span>
              </span>
              <span className="text-amber-400 font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                <span>Posisi Bor: {currentDepth.toFixed(1)}m</span>
              </span>
            </div>

            <div className="w-full h-36">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="densityGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.5} />
                      <stop offset="60%" stopColor="#0284c7" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#0f172a" stopOpacity={0.05} />
                    </linearGradient>
                    <linearGradient id="gradeGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.6} />
                      <stop offset="60%" stopColor="#f59e0b" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#0f172a" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="2 2" stroke="#1e293b" opacity={0.6} />

                  <XAxis
                    dataKey="depth"
                    stroke="#64748b"
                    fontSize={10}
                    tickFormatter={(val) => `${val}m`}
                    tickLine={false}
                  />

                  <YAxis
                    stroke="#64748b"
                    fontSize={10}
                    domain={metricMode === 'density' ? [1, 7.5] : [0, 'auto']}
                    tickLine={false}
                    tickFormatter={(val) => metricMode === 'density' ? `${val}` : `${val}%`}
                  />

                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload as DensityDataPoint;
                        return (
                          <div className="bg-slate-900 border border-slate-700 p-2 rounded-lg shadow-xl text-[10px] font-mono space-y-1">
                            <div className="flex items-center justify-between gap-3 text-slate-200 font-bold border-b border-slate-800 pb-1">
                              <span>Kedalaman: {d.depth}m</span>
                              <span className="text-amber-400">{d.layerName}</span>
                            </div>
                            <div className="flex justify-between text-slate-400">
                              <span>Kerapatan Batuan:</span>
                              <span className="text-amber-300 font-bold">{d.density} g/cm³</span>
                            </div>
                            <div className="flex justify-between text-slate-400">
                              <span>Konsentrasi Sn:</span>
                              <span className="text-emerald-400 font-bold">{d.snGrade}% Sn</span>
                            </div>
                            <div className="flex justify-between text-slate-400">
                              <span>Resistensi:</span>
                              <span className="text-sky-300">{d.drillingResistance}</span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />

                  {/* Active Drill Bit Reference Line */}
                  <ReferenceLine
                    x={Number(currentDepth.toFixed(1))}
                    stroke="#38bdf8"
                    strokeWidth={2}
                    strokeDasharray="3 3"
                    label={{
                      value: `Bor: ${currentDepth.toFixed(1)}m`,
                      position: 'top',
                      fill: '#38bdf8',
                      fontSize: 9,
                      fontWeight: 'bold',
                    }}
                  />

                  {/* Payzone Target Threshold Line */}
                  <ReferenceLine
                    x={orePayzoneDepth}
                    stroke="#10b981"
                    strokeDasharray="4 4"
                    label={{
                      value: 'Bijih Sn (Payzone)',
                      position: 'insideBottomRight',
                      fill: '#34d399',
                      fontSize: 8,
                    }}
                  />

                  <Area
                    type="monotone"
                    dataKey={metricMode === 'density' ? 'density' : 'snGrade'}
                    stroke={metricMode === 'density' ? '#f59e0b' : '#10b981'}
                    strokeWidth={2}
                    fillOpacity={1}
                    fill={metricMode === 'density' ? 'url(#densityGradient)' : 'url(#gradeGradient)'}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Bottom Chart Legend & Strata Explanation */}
            <div className="flex flex-wrap items-center justify-between text-[9px] text-slate-500 font-mono pt-1 border-t border-slate-900">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-0.5 bg-amber-400 inline-block"></span>
                  <span>Lapisan Stratigrafi</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-0.5 bg-sky-400 inline-block border-t border-dashed"></span>
                  <span>Mata Bor Aktif</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-0.5 bg-emerald-400 inline-block"></span>
                  <span>Zona Kasiterit Tinggi</span>
                </span>
              </div>
              <span className="text-slate-400">
                Log Geofisika Lubang Bor (Wireline Telemetry)
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
