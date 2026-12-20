import React, { useState, useEffect, useRef } from 'react';
import {
  History,
  Play,
  Square,
  Volume2,
  Clock,
  TrendingUp,
  Compass,
  Trash2,
  Zap,
  Info,
} from 'lucide-react';
import { AudioMetrics } from '../types';

interface SoundTimelineProfilerProps {
  metrics: AudioMetrics;
  isListening: boolean;
  getFrequencyData: () => Uint8Array | null;
}

interface SampledPoint {
  elapsedTimeSec: number;
  rmsDb: number;
  peakFrequencyHz: number;
  peakNoteName: string;
  subBass: number;
  bass: number;
  mid: number;
  treble: number;
  timestamp: string;
}

export const SoundTimelineProfiler: React.FC<SoundTimelineProfilerProps> = ({
  metrics,
  isListening,
}) => {
  const [targetDuration, setTargetDuration] = useState<number>(0);
  const [sampleInterval, setSampleInterval] = useState<number>(500);
  const [isProfiling, setIsProfiling] = useState<boolean>(false);
  const [profileHistory, setProfileHistory] = useState<SampledPoint[]>([]);
  const [activeTab, setActiveTab] = useState<'timeline' | 'waterfall' | 'comparison'>('timeline');

  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const startTimeRef = useRef<number>(0);
  const intervalIdRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const metricsRef = useRef<AudioMetrics>(metrics);

  const [hoveredPoint, setHoveredPoint] = useState<SampledPoint | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  useEffect(() => {
    metricsRef.current = metrics;
  }, [metrics]);

  const stopProfiling = () => {
    setIsProfiling(false);
    if (intervalIdRef.current) {
      clearInterval(intervalIdRef.current);
      intervalIdRef.current = null;
    }
  };

  const startProfiling = () => {
    stopProfiling();
    setProfileHistory([]);
    setElapsedTime(0);
    setHoveredPoint(null);
    setHoveredIndex(null);
    setIsProfiling(true);
    startTimeRef.current = performance.now();

    intervalIdRef.current = setInterval(() => {
      const elapsed = (performance.now() - startTimeRef.current) / 1000;
      setElapsedTime(elapsed);

      const m = metricsRef.current;
      const now = new Date();
      const timestampStr =
        now.toLocaleTimeString([], {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }) +
        '.' +
        String(now.getMilliseconds()).padStart(3, '0');

      const point: SampledPoint = {
        elapsedTimeSec: Number(elapsed.toFixed(2)),
        rmsDb: m.rmsDb,
        peakFrequencyHz: m.peakFrequencyHz,
        peakNoteName: m.peakNoteName,
        subBass: m.subBass,
        bass: m.bass,
        mid: m.mid,
        treble: m.treble,
        timestamp: timestampStr,
      };

      setProfileHistory((prev) => [...prev, point]);

      if (targetDuration > 0 && elapsed >= targetDuration) {
        stopProfiling();
      }
    }, sampleInterval);
  };

  useEffect(() => {
    return () => {
      if (intervalIdRef.current) clearInterval(intervalIdRef.current);
    };
  }, []);

  const getProfileSummary = () => {
    if (profileHistory.length === 0) return null;

    const startPoint = profileHistory[0];
    const endPoint = profileHistory[profileHistory.length - 1];
    const midPoint = profileHistory[Math.floor(profileHistory.length / 2)];

    const allRms = profileHistory.map((p) => p.rmsDb);
    const minRms = Math.min(...allRms);
    const maxRms = Math.max(...allRms);
    const avgRms = Number((allRms.reduce((a, b) => a + b, 0) / allRms.length).toFixed(1));
    const loudestPoint = profileHistory[allRms.indexOf(maxRms)];

    const freqShiftHz = endPoint.peakFrequencyHz - startPoint.peakFrequencyHz;
    const dbShift = Number((endPoint.rmsDb - startPoint.rmsDb).toFixed(1));

    const getDominantBandName = (pt: SampledPoint) => {
      const bands = [
        { name: 'Sub-Bass', val: pt.subBass },
        { name: 'Bass', val: pt.bass },
        { name: 'Midrange', val: pt.mid },
        { name: 'Treble', val: pt.treble },
      ];
      bands.sort((a, b) => b.val - a.val);
      return bands[0].name;
    };

    const startDominantBand = getDominantBandName(startPoint);
    const endDominantBand = getDominantBandName(endPoint);

    let soundBehavior = 'Constant / Balanced';
    const rmsVariance = maxRms - minRms;
    const absFreqShift = Math.abs(freqShiftHz);

    if (rmsVariance > 12) {
      if (endPoint.rmsDb < startPoint.rmsDb - 10) {
        soundBehavior = 'Decaying Envelope';
      } else if (endPoint.rmsDb > startPoint.rmsDb + 10) {
        soundBehavior = 'Rising Envelope';
      } else {
        soundBehavior = 'Dynamic / Pulsing';
      }
    } else if (absFreqShift > 150) {
      soundBehavior = freqShiftHz > 0 ? 'Upward Pitch Sweep' : 'Downward Pitch Sweep';
    } else if (rmsVariance < 4 && absFreqShift < 20) {
      soundBehavior = 'Stable Steady-State';
    }

    return {
      startPoint,
      midPoint,
      endPoint,
      minRms,
      maxRms,
      avgRms,
      loudestPoint,
      freqShiftHz,
      dbShift,
      startDominantBand,
      endDominantBand,
      soundBehavior,
    };
  };

  const summary = getProfileSummary();

  const renderLineChart = () => {
    if (profileHistory.length < 2) {
      return (
        <div className="flex flex-col items-center justify-center h-52 text-text-muted text-xs text-center gap-1">
          <History className="w-6 h-6 stroke-[1.5] mb-1" />
          <span>Collecting at least 2 sample points to draw the timeline...</span>
        </div>
      );
    }

    const paddingX = 44;
    const paddingY = 24;
    const chartWidth = 600;
    const chartHeight = 220;
    const minDb = -90;
    const maxDb = 0;
    const dbRange = maxDb - minDb;
    const maxFreqPlot = Math.max(1000, ...profileHistory.map((p) => p.peakFrequencyHz)) * 1.1;

    const rmsPoints: { x: number; y: number; pt: SampledPoint; idx: number }[] = [];
    const freqPoints: { x: number; y: number; pt: SampledPoint; idx: number }[] = [];

    profileHistory.forEach((pt, idx) => {
      const x = paddingX + (idx / (profileHistory.length - 1)) * (chartWidth - paddingX * 2);
      const rmsClamped = Math.max(minDb, Math.min(maxDb, pt.rmsDb));
      const rmsY =
        chartHeight - paddingY - ((rmsClamped - minDb) / dbRange) * (chartHeight - paddingY * 2);
      rmsPoints.push({ x, y: rmsY, pt, idx });

      const freqY =
        chartHeight -
        paddingY -
        (pt.peakFrequencyHz / maxFreqPlot) * (chartHeight - paddingY * 2);
      freqPoints.push({ x, y: freqY, pt, idx });
    });

    const createPath = (pts: { x: number; y: number }[]) => {
      if (pts.length === 0) return '';
      let d = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const xc = (pts[i].x + pts[i + 1].x) / 2;
        const yc = (pts[i].y + pts[i + 1].y) / 2;
        d += ` Q ${pts[i].x} ${pts[i].y}, ${xc} ${yc}`;
      }
      d += ` L ${pts[pts.length - 1].x} ${pts[pts.length - 1].y}`;
      return d;
    };

    const rmsPath = createPath(rmsPoints);
    const freqPath = createPath(freqPoints);
    const fillPath =
      profileHistory.length > 0
        ? `${rmsPath} L ${rmsPoints[rmsPoints.length - 1].x} ${chartHeight - paddingY} L ${rmsPoints[0].x} ${chartHeight - paddingY} Z`
        : '';

    const handleMouseMove = (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const mouseX = ((e.clientX - rect.left) / rect.width) * chartWidth;
      let closestIdx = 0;
      let minDistance = Infinity;

      rmsPoints.forEach((p, idx) => {
        const dist = Math.abs(p.x - mouseX);
        if (dist < minDistance) {
          minDistance = dist;
          closestIdx = idx;
        }
      });

      if (closestIdx >= 0 && closestIdx < profileHistory.length) {
        setHoveredPoint(profileHistory[closestIdx]);
        setHoveredIndex(closestIdx);
      }
    };

    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-text-muted px-0.5 flex-wrap gap-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-success inline-block" />
              Volume (RMS dB)
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="w-3 h-0.5 border-t-2 border-dashed border-accent inline-block"
              />
              Dominant Pitch (Hz)
            </span>
          </div>
          <span className="text-[11px]">Hover graph to inspect samples</span>
        </div>

        <div className="overflow-x-auto bg-surface-2/60 rounded-xl border border-border p-1.5">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-auto min-w-[500px] cursor-crosshair"
            onMouseMove={handleMouseMove}
            onMouseLeave={() => {
              setHoveredPoint(null);
              setHoveredIndex(null);
            }}
          >
            <line
              x1={paddingX}
              y1={paddingY}
              x2={chartWidth - paddingX}
              y2={paddingY}
              stroke="var(--border-strong)"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
            <line
              x1={paddingX}
              y1={chartHeight / 2}
              x2={chartWidth - paddingX}
              y2={chartHeight / 2}
              stroke="var(--border-strong)"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
            <line
              x1={paddingX}
              y1={chartHeight - paddingY}
              x2={chartWidth - paddingX}
              y2={chartHeight - paddingY}
              stroke="var(--border-strong)"
              strokeWidth={1}
            />

            <text x={paddingX - 8} y={paddingY + 4} fill="var(--text-muted)" fontSize={9} textAnchor="end">
              0 dB
            </text>
            <text x={paddingX - 8} y={chartHeight / 2 + 3} fill="var(--text-muted)" fontSize={9} textAnchor="end">
              -45 dB
            </text>
            <text x={paddingX - 8} y={chartHeight - paddingY + 3} fill="var(--text-muted)" fontSize={9} textAnchor="end">
              -90 dB
            </text>

            <text x={chartWidth - paddingX + 8} y={paddingY + 4} fill="var(--accent)" fontSize={9} textAnchor="start">
              {Math.round(maxFreqPlot)} Hz
            </text>
            <text x={chartWidth - paddingX + 8} y={chartHeight / 2 + 3} fill="var(--accent)" fontSize={9} textAnchor="start">
              {Math.round(maxFreqPlot / 2)} Hz
            </text>
            <text x={chartWidth - paddingX + 8} y={chartHeight - paddingY + 3} fill="var(--accent)" fontSize={9} textAnchor="start">
              0 Hz
            </text>

            <path d={fillPath} fill="url(#spectraVolumeGrad)" opacity={0.18} />
            <path d={rmsPath} fill="none" stroke="var(--success)" strokeWidth={2} />
            <path d={freqPath} fill="none" stroke="var(--accent)" strokeWidth={1.75} strokeDasharray="3 3" />

            {hoveredIndex !== null && rmsPoints[hoveredIndex] && (
              <g>
                <line
                  x1={rmsPoints[hoveredIndex].x}
                  y1={paddingY}
                  x2={rmsPoints[hoveredIndex].x}
                  y2={chartHeight - paddingY}
                  stroke="var(--accent)"
                  strokeWidth={1}
                  opacity={0.65}
                />
                <circle
                  cx={rmsPoints[hoveredIndex].x}
                  cy={rmsPoints[hoveredIndex].y}
                  r={4.5}
                  fill="var(--success)"
                  stroke="var(--surface)"
                  strokeWidth={1.5}
                />
                <circle
                  cx={freqPoints[hoveredIndex].x}
                  cy={freqPoints[hoveredIndex].y}
                  r={4.5}
                  fill="var(--accent)"
                  stroke="var(--surface)"
                  strokeWidth={1.5}
                />
              </g>
            )}

            <text x={paddingX} y={chartHeight - 6} fill="var(--text-muted)" fontSize={9} textAnchor="middle">
              0.0s
            </text>
            <text x={chartWidth / 2} y={chartHeight - 6} fill="var(--text-muted)" fontSize={9} textAnchor="middle">
              {(profileHistory[profileHistory.length - 1].elapsedTimeSec / 2).toFixed(1)}s
            </text>
            <text x={chartWidth - paddingX} y={chartHeight - 6} fill="var(--text-muted)" fontSize={9} textAnchor="middle">
              {profileHistory[profileHistory.length - 1].elapsedTimeSec.toFixed(1)}s
            </text>

            <defs>
              <linearGradient id="spectraVolumeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--success)" />
                <stop offset="100%" stopColor="var(--success)" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Hover Inspector */}
        <div className="bg-surface-2/60 px-3.5 py-2.5 rounded-xl border border-border flex flex-wrap items-center justify-between gap-3 text-xs">
          {hoveredPoint ? (
            <>
              <div className="flex items-center gap-1.5 text-text-muted">
                <Clock className="w-3.5 h-3.5 text-accent shrink-0" />
                <span className="font-mono tabular-nums text-text font-medium">
                  {hoveredPoint.elapsedTimeSec}s
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-text-muted">
                <Volume2 className="w-3.5 h-3.5 text-success shrink-0" />
                <span className="font-mono tabular-nums text-success font-medium">
                  {hoveredPoint.rmsDb} dB
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-text-muted">
                <Zap className="w-3.5 h-3.5 text-accent shrink-0" />
                <span className="font-mono tabular-nums text-accent font-medium">
                  {Math.round(hoveredPoint.peakFrequencyHz)} Hz ({hoveredPoint.peakNoteName})
                </span>
              </div>
              <span className="font-mono tabular-nums text-[11px] text-text-muted">
                B {hoveredPoint.bass}% · M {hoveredPoint.mid}% · T {hoveredPoint.treble}%
              </span>
            </>
          ) : (
            <div className="text-text-muted mx-auto text-xs flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0" />
              <span>Hover over the timeline graph to inspect individual samples.</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderWaterfallChart = () => {
    if (profileHistory.length < 2) {
      return (
        <div className="flex flex-col items-center justify-center h-52 text-text-muted text-xs text-center">
          <History className="w-6 h-6 stroke-[1.5] mb-1.5" />
          <span>Band heatmap populates once profiling begins.</span>
        </div>
      );
    }

    const list = [...profileHistory].reverse().slice(0, 24);

    return (
      <div className="flex flex-col gap-3">
        <div className="flex justify-between items-center text-[11px] text-text-muted px-0.5">
          <span>Most Recent</span>
          <span>Older Samples</span>
        </div>

        <div className="bg-surface-2/60 p-3.5 rounded-xl border border-border flex flex-col gap-2 overflow-x-auto">
          {(['subBass', 'bass', 'mid', 'treble'] as const).map((bandName) => {
            const label =
              bandName === 'subBass'
                ? 'Sub-Bass'
                : bandName === 'bass'
                ? 'Bass'
                : bandName === 'mid'
                ? 'Midrange'
                : 'Treble';

            return (
              <div key={bandName} className="flex items-center gap-3">
                <span className="text-xs font-medium text-text-muted w-16 shrink-0">{label}</span>
                <div className="flex-1 flex gap-1 min-h-[22px]">
                  {list.map((pt, i) => {
                    const val = pt[bandName] || 0;
                    const opacity = Math.max(0.1, val / 100);
                    return (
                      <div
                        key={i}
                        className="flex-1 rounded-sm min-w-[10px] h-[22px] bg-accent transition-opacity"
                        style={{ opacity }}
                        title={`${pt.elapsedTimeSec}s · ${label}: ${val}%`}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderComparisonChart = () => {
    if (!summary) {
      return (
        <div className="flex flex-col items-center justify-center h-52 text-text-muted text-xs text-center">
          <History className="w-6 h-6 stroke-[1.5] mb-1.5" />
          <span>Start profiling to compare Start, Mid, and End signatures.</span>
        </div>
      );
    }

    const stages = [
      { label: 'Start (0.0s)', point: summary.startPoint },
      { label: `Mid (${summary.midPoint.elapsedTimeSec.toFixed(1)}s)`, point: summary.midPoint },
      { label: `End (${summary.endPoint.elapsedTimeSec.toFixed(1)}s)`, point: summary.endPoint },
    ];

    return (
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {stages.map((stage) => {
            const pt = stage.point;
            return (
              <div
                key={stage.label}
                className="bg-surface-2/60 border border-border p-3.5 rounded-xl flex flex-col gap-3"
              >
                <div className="flex items-center justify-between border-b border-border pb-2 text-xs">
                  <span className="font-semibold text-accent">{stage.label}</span>
                  <span className="font-mono tabular-nums text-[11px] text-text-muted">
                    {pt.timestamp}
                  </span>
                </div>

                <div className="flex flex-col gap-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-text-muted">RMS Level</span>
                    <span className="font-mono tabular-nums text-text font-medium">{pt.rmsDb} dB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Peak Pitch</span>
                    <span className="font-mono tabular-nums text-text font-medium">
                      {Math.round(pt.peakFrequencyHz)} Hz ({pt.peakNoteName})
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 border-t border-border pt-2 text-[11px]">
                  {[
                    { name: 'Bass', val: pt.bass },
                    { name: 'Mid', val: pt.mid },
                    { name: 'Treble', val: pt.treble },
                  ].map((b) => (
                    <div key={b.name} className="flex items-center gap-2">
                      <span className="text-text-muted w-11">{b.name}</span>
                      <div className="flex-1 h-1.5 bg-bg rounded-full overflow-hidden">
                        <div className="h-full bg-accent rounded-full" style={{ width: `${b.val}%` }} />
                      </div>
                      <span className="font-mono tabular-nums text-text w-8 text-right">{b.val}%</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap text-xs pt-2 border-t border-border">
          <div className="flex items-center gap-2 text-text-muted">
            <TrendingUp className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>
              Drift Delta:{' '}
              <strong className={`font-mono tabular-nums ${summary.dbShift >= 0 ? 'text-success' : 'text-danger'}`}>
                {summary.dbShift >= 0 ? `+${summary.dbShift}` : summary.dbShift} dB
              </strong>{' '}
              ·{' '}
              <strong className="font-mono tabular-nums text-accent">
                {summary.freqShiftHz >= 0
                  ? `+${Math.round(summary.freqShiftHz)}`
                  : Math.round(summary.freqShiftHz)}{' '}
                Hz
              </strong>
            </span>
          </div>
          <span className="text-text font-medium">{summary.soundBehavior}</span>
        </div>
      </div>
    );
  };

  return (
    <section className="bg-surface border border-border rounded-2xl p-5 flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-border pb-4 flex-wrap">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-accent-soft border border-accent-border text-accent flex items-center justify-center shrink-0">
            <History className="w-4 h-4 stroke-[1.75]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-text">Sound Timeline Profiler</h3>
            <p className="text-xs text-text-muted mt-0.5">
              Log amplitude, dominant pitch drift, and band balance over time
            </p>
          </div>
        </div>

        {isProfiling && (
          <div className="flex items-center gap-2 text-xs font-mono tabular-nums font-medium text-danger shrink-0">
            <span className="w-2 h-2 rounded-full bg-danger" aria-hidden="true" />
            <span>Logging {elapsedTime.toFixed(1)}s</span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-text-muted">Duration</span>
          <select
            value={targetDuration}
            onChange={(e) => setTargetDuration(Number(e.target.value))}
            disabled={isProfiling}
            className="h-10 bg-surface-2 border border-border text-text text-xs rounded-xl px-3 cursor-pointer disabled:opacity-50"
          >
            <option value={0}>Free Run (Manual Stop)</option>
            <option value={10}>10 Seconds</option>
            <option value={20}>20 Seconds</option>
            <option value={30}>30 Seconds</option>
            <option value={60}>60 Seconds</option>
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-text-muted">Sample Interval</span>
          <select
            value={sampleInterval}
            onChange={(e) => setSampleInterval(Number(e.target.value))}
            disabled={isProfiling}
            className="h-10 bg-surface-2 border border-border text-text text-xs rounded-xl px-3 cursor-pointer disabled:opacity-50"
          >
            <option value={250}>Fast (4/sec)</option>
            <option value={500}>Balanced (2/sec)</option>
            <option value={1000}>Detailed (1/sec)</option>
            <option value={2000}>Eco (1/2s)</option>
          </select>
        </label>

        <div>
          {!isProfiling ? (
            <button
              type="button"
              onClick={startProfiling}
              disabled={!isListening}
              id="btn-start-timeline-profiler"
              className="min-h-[40px] w-full px-3 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg font-medium text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 stroke-[1.75]" />
              <span>Start Logging</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopProfiling}
              id="btn-stop-timeline-profiler"
              className="min-h-[40px] w-full px-3 rounded-xl bg-danger-soft hover:bg-danger/20 border border-danger/35 text-danger font-medium text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5 stroke-[1.75]" />
              <span>Stop &amp; Finalize</span>
            </button>
          )}
        </div>
      </div>

      {/* Results or Empty State */}
      {profileHistory.length > 0 ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-1 bg-surface-2 p-1 rounded-xl border border-border w-fit overflow-x-auto max-w-full">
            {(
              [
                { id: 'timeline', label: 'Volume & Pitch' },
                { id: 'waterfall', label: 'Band Heatmap' },
                { id: 'comparison', label: 'Stage Signatures' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-surface text-text shadow-xs'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'timeline' && renderLineChart()}
          {activeTab === 'waterfall' && renderWaterfallChart()}
          {activeTab === 'comparison' && renderComparisonChart()}

          {summary && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-border pt-4 text-xs">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-text-muted">Starting Level</span>
                <span className="font-mono tabular-nums font-semibold text-text">
                  {summary.startPoint.rmsDb} dB · {summary.startPoint.peakNoteName}
                </span>
                <span className="text-[11px] text-text-muted">{summary.startDominantBand}</span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-text-muted">Ending Level</span>
                <span className="font-mono tabular-nums font-semibold text-text">
                  {summary.endPoint.rmsDb} dB · {summary.endPoint.peakNoteName}
                </span>
                <span className="text-[11px] text-text-muted">{summary.endDominantBand}</span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-text-muted">Peak Spike</span>
                <span className="font-mono tabular-nums font-semibold text-accent">
                  {summary.maxRms} dB at {summary.loudestPoint.elapsedTimeSec}s
                </span>
                <span className="text-[11px] font-mono tabular-nums text-text-muted">
                  {Math.round(summary.loudestPoint.peakFrequencyHz)} Hz
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-text-muted flex items-center gap-1">
                  <Compass className="w-3 h-3 text-accent" /> Evolution
                </span>
                <span className="font-semibold text-text">{summary.soundBehavior}</span>
                <span className="text-[11px] font-mono tabular-nums text-text-muted">
                  {(summary.freqShiftHz / (elapsedTime || 1)).toFixed(1)} Hz/s
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setProfileHistory([])}
              id="btn-clear-timeline-profiler"
              className="min-h-[36px] px-3 rounded-xl bg-surface-2 hover:bg-border border border-border text-text-muted hover:text-text text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 stroke-[1.75]" />
              <span>Clear History</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="py-6 px-4 text-center flex flex-col items-center justify-center gap-2 bg-surface-2/50 rounded-xl border border-border">
          <History className="w-6 h-6 text-text-muted stroke-[1.5]" />
          <h4 className="text-xs font-semibold text-text">Timeline Profiling Ready</h4>
          <p className="text-xs text-text-muted max-w-sm leading-relaxed">
            Choose a capture duration and start logging while audio is playing to inspect amplitude and pitch drift over time.
          </p>
        </div>
      )}
    </section>
  );
};
