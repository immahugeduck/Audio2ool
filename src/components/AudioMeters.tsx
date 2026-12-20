import React from 'react';
import { AudioMetrics, FrequencyWeighting } from '../types';

interface AudioMetersProps {
  metrics: AudioMetrics;
  weighting?: FrequencyWeighting;
  setWeighting?: (w: FrequencyWeighting) => void;
}

export const AudioMeters: React.FC<AudioMetersProps> = ({
  metrics,
  weighting = 'Z',
  setWeighting,
}) => {
  const bands = [
    { label: 'Sub-Bass', range: '20–60 Hz', value: metrics.subBass },
    { label: 'Bass', range: '60–250 Hz', value: metrics.bass },
    { label: 'Midrange', range: '250 Hz–4 kHz', value: metrics.mid },
    { label: 'Treble', range: '4–20 kHz', value: metrics.treble },
  ];

  const currentWeighting = metrics.weighting || weighting;
  const weightingUnit =
    currentWeighting === 'A' ? 'dBA' : currentWeighting === 'C' ? 'dBC' : 'dBFS';

  const rmsStatus =
    metrics.rmsDb > -6
      ? { label: 'Clipping', color: 'text-danger', bar: 'bg-danger' }
      : metrics.rmsDb > -18
      ? { label: 'Hot', color: 'text-warning', bar: 'bg-warning' }
      : { label: 'Nominal', color: 'text-success', bar: 'bg-success' };

  const peakStatus =
    metrics.peakDb > -3
      ? { label: 'Over', color: 'text-danger', bar: 'bg-danger' }
      : metrics.peakDb > -12
      ? { label: 'High', color: 'text-warning', bar: 'bg-warning' }
      : { label: 'Safe', color: 'text-accent', bar: 'bg-accent' };

  const thdStatus =
    metrics.distortion && metrics.distortion.isToneDetected
      ? metrics.distortion.thdPercent < 0.1
        ? { label: 'Clean', color: 'text-success' }
        : metrics.distortion.thdPercent < 1.0
        ? { label: 'Moderate', color: 'text-warning' }
        : { label: 'Distorted', color: 'text-danger' }
      : { label: 'Standby', color: 'text-text-muted' };

  return (
    <section
      aria-label="Multi-band energy and precision VU telemetry"
      className="bg-surface border border-border rounded-xl p-4 sm:p-6 flex flex-col gap-5"
    >
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-text">
            Multi-Band Energy &amp; VU Telemetry
          </h2>
          <p className="text-xs text-text-muted mt-0.5">
            32-bit float spectral integration · IEC 61672 weighting standard
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {setWeighting && (
            <div
              role="group"
              aria-label="Acoustic frequency weighting"
              className="flex items-center gap-0.5 bg-surface-2 p-1 rounded-xl border border-border"
            >
              {(['Z', 'A', 'C'] as FrequencyWeighting[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWeighting(w)}
                  id={`btn-weighting-${w.toLowerCase()}`}
                  className={`min-h-[32px] px-2.5 rounded-lg text-xs font-mono font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    currentWeighting === w
                      ? 'bg-accent text-accent-fg'
                      : 'text-text-muted hover:text-text'
                  }`}
                  title={
                    w === 'Z'
                      ? 'Z-Weighting (Linear unweighted 20Hz–20kHz)'
                      : w === 'A'
                      ? 'A-Weighting (dBA — Human ear sensitivity curve)'
                      : 'C-Weighting (dBC — High-SPL low-frequency sensitivity)'
                  }
                >
                  {w === 'Z' ? 'Z Flat' : w === 'A' ? 'A (dBA)' : 'C (dBC)'}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 text-xs font-mono tabular-nums whitespace-nowrap">
            <span className="text-text-muted font-sans">Prominent</span>
            <span className="font-semibold text-text">
              {metrics.peakFrequencyHz > 16
                ? `${metrics.peakFrequencyFormatted} (${metrics.peakNoteName})`
                : '0.0 Hz (---)'}
            </span>
          </div>
        </div>
      </div>

      {/* 4-Band Spectral Energy Meters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {bands.map((band) => (
          <div key={band.label} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <div className="min-w-0 truncate">
                <span className="font-medium text-text">{band.label}</span>
                <span className="text-text-muted ml-1.5 font-mono text-[11px]">{band.range}</span>
              </div>
              <span className="font-mono tabular-nums font-semibold text-text shrink-0">
                {band.value}%
              </span>
            </div>

            <div className="w-full h-2 bg-surface-2 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-accent transition-all duration-100"
                style={{ width: `${Math.min(100, Math.max(0, band.value))}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Master RMS, Peak & Crest Meters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-border">
        {/* Master RMS */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-text">Master RMS ({weightingUnit})</span>
            <span className="font-mono tabular-nums font-semibold text-text">
              {metrics.rmsDb} {weightingUnit}
              <span className={`ml-2 font-sans font-medium ${rmsStatus.color}`}>
                {rmsStatus.label}
              </span>
            </span>
          </div>

          <div className="w-full h-2 bg-surface-2 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-100 ${rmsStatus.bar}`}
              style={{ width: `${Math.min(100, Math.max(0, metrics.rmsDb + 100))}%` }}
            />
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-text-muted">
            <span>A: {metrics.rmsDba} dBA</span>
            <span aria-hidden="true">·</span>
            <span>C: {metrics.rmsDbc} dBC</span>
          </div>
        </div>

        {/* Instantaneous Peak */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-text">Instantaneous Peak</span>
            <span className="font-mono tabular-nums font-semibold text-text">
              {metrics.peakDb} dBFS
              <span className={`ml-2 font-sans font-medium ${peakStatus.color}`}>
                {peakStatus.label}
              </span>
            </span>
          </div>

          <div className="w-full h-2 bg-surface-2 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-100 ${peakStatus.bar}`}
              style={{ width: `${Math.min(100, Math.max(0, metrics.peakDb + 100))}%` }}
            />
          </div>
        </div>

        {/* Crest Factor */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-text">Crest Factor</span>
            <span className="font-mono tabular-nums font-semibold text-text">
              +{metrics.crestFactorDb} dB
            </span>
          </div>

          <div className="w-full h-2 bg-surface-2 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-accent transition-all duration-100"
              style={{ width: `${Math.min(100, (metrics.crestFactorDb / 30) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Live THD & Distortion Telemetry Strip (Unboxed metadata, fixed height) */}
      <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs min-h-[28px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-text shrink-0">Harmonic Distortion</span>
          <span aria-hidden="true" className="text-text-muted">·</span>
          {metrics.distortion && metrics.distortion.isToneDetected ? (
            <span className="text-text-muted font-mono tabular-nums truncate">
              Carrier {metrics.distortion.fundamentalFormatted} ({metrics.distortion.fundamentalNote}) at{' '}
              {metrics.distortion.fundamentalDb} dBFS
            </span>
          ) : (
            <span className="text-text-muted truncate">
              Waiting for sustained carrier tone (&gt; -65 dBFS)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 font-mono tabular-nums text-xs flex-wrap">
          <span className="text-text-muted">
            THD{' '}
            <strong className={thdStatus.color}>
              {metrics.distortion && metrics.distortion.isToneDetected
                ? `${metrics.distortion.thdPercent}% (${metrics.distortion.thdDb} dB · ${thdStatus.label})`
                : '0.000%'}
            </strong>
          </span>
          <span aria-hidden="true" className="text-text-muted">·</span>
          <span className="text-text-muted">
            THD+N{' '}
            <strong className="text-text">
              {metrics.distortion && metrics.distortion.isToneDetected
                ? `${metrics.distortion.thdPlusNDb} dB`
                : '-100 dB'}
            </strong>
          </span>
          <span aria-hidden="true" className="text-text-muted">·</span>
          <span className="text-text-muted">
            SNR{' '}
            <strong className="text-text">
              {metrics.distortion && metrics.distortion.isToneDetected
                ? `+${metrics.distortion.snrDb} dB`
                : '0.0 dB'}
            </strong>
          </span>
        </div>
      </div>
    </section>
  );
};
