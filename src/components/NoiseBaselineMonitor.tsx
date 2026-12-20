import React from 'react';
import { VolumeX, RefreshCw, Activity } from 'lucide-react';
import { NoiseBaselineProfile, AudioMetrics } from '../types';

interface NoiseBaselineMonitorProps {
  profile: NoiseBaselineProfile;
  metrics: AudioMetrics;
  isCalibrating: boolean;
  startCalibration: () => void;
  resetTransients?: () => void;
  setTransientSensitivity?: (mode: 'strict' | 'balanced' | 'sensitive') => void;
  isListening: boolean;
}

export const NoiseBaselineMonitor: React.FC<NoiseBaselineMonitorProps> = ({
  profile,
  isCalibrating,
  startCalibration,
  resetTransients,
  setTransientSensitivity,
  isListening,
}) => {
  const getSnrStatus = (snr: number) => {
    if (snr >= 25) return { label: 'Pristine', color: 'text-success' };
    if (snr >= 15) return { label: 'Good Headroom', color: 'text-accent' };
    if (snr >= 8) return { label: 'Moderate Floor', color: 'text-warning' };
    return { label: 'High Noise Floor', color: 'text-danger' };
  };

  const snrStatus = getSnrStatus(profile.snrDb);
  const currentSensitivity = profile.transientSensitivity || 'balanced';

  return (
    <section className="bg-surface border border-border rounded-2xl p-5 flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-border pb-4 flex-wrap">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-accent-soft border border-accent-border text-accent flex items-center justify-center shrink-0">
            <VolumeX className="w-4 h-4 stroke-[1.75]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-text">
              Background Noise Baseline
            </h3>
            <p className="text-xs text-text-muted mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span>Ambient floor profiling, NC rating, and SNR tracking</span>
              {profile.isCalibrated && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-success font-medium">
                    Calibrated{profile.lastCalibratedTime ? ` ${profile.lastCalibratedTime}` : ''}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={startCalibration}
          disabled={isCalibrating || !isListening}
          id="btn-calibrate-noise-baseline"
          className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            isCalibrating
              ? 'bg-accent-soft border-accent-border text-accent'
              : 'bg-surface-2 border-border text-text hover:bg-border'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
          title="Sample room ambient silence for 3 seconds to establish baseline floor"
        >
          <RefreshCw className={`w-3.5 h-3.5 stroke-[1.75] ${isCalibrating ? 'animate-spin' : ''}`} />
          <span>
            {isCalibrating ? `Calibrating (${profile.calibrationProgress}%)` : 'Calibrate Floor'}
          </span>
        </button>
      </div>

      {/* Calibration Progress */}
      {isCalibrating && (
        <div className="w-full bg-surface-2 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-accent h-full transition-all duration-100"
            style={{ width: `${profile.calibrationProgress}%` }}
          />
        </div>
      )}

      {/* Flat 4-Metric Telemetry Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-border">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-text-muted">Noise Floor</span>
          <div className="text-xl font-semibold font-mono tabular-nums text-text">
            {profile.noiseFloorDb} <span className="text-xs font-normal text-text-muted">dB</span>
          </div>
          <span className="text-[11px] text-text-muted">Ambient quiet floor</span>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-text-muted">Signal / Noise</span>
          <div className="text-xl font-semibold font-mono tabular-nums text-text">
            +{profile.snrDb} <span className="text-xs font-normal text-text-muted">dB</span>
          </div>
          <span className={`text-[11px] font-medium ${snrStatus.color}`}>{snrStatus.label}</span>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-text-muted">Room NC Rating</span>
          <div className="text-sm font-semibold text-text truncate mt-1" title={profile.noiseCriteriaRating}>
            {profile.noiseCriteriaRating}
          </div>
          <span className="text-[11px] text-text-muted">Noise Criteria</span>
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-medium text-text-muted">Transients</span>
            {resetTransients && profile.transientCount > 0 && (
              <button
                type="button"
                onClick={resetTransients}
                className="text-[11px] text-accent hover:underline font-medium cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-semibold font-mono tabular-nums text-accent">
              {profile.transientCount}
            </span>
            {profile.transientsPerMin !== undefined && profile.transientsPerMin > 0 && (
              <span className="text-[11px] font-mono tabular-nums text-text-muted">
                ({profile.transientsPerMin}/m)
              </span>
            )}
          </div>
          {setTransientSensitivity ? (
            <select
              aria-label="Transient detection sensitivity"
              value={currentSensitivity}
              onChange={(e) =>
                setTransientSensitivity(e.target.value as 'strict' | 'balanced' | 'sensitive')
              }
              className="h-7 bg-surface-2 border border-border text-[11px] text-text rounded-lg px-1.5 cursor-pointer w-fit"
            >
              <option value="strict">Strict</option>
              <option value="balanced">Balanced</option>
              <option value="sensitive">Sensitive</option>
            </select>
          ) : (
            <span className="text-[11px] text-text-muted truncate">
              {profile.lastTransientTime ? `Last ${profile.lastTransientTime}` : 'Impulsive spikes'}
            </span>
          )}
        </div>
      </div>

      {/* Dominant Source Summary Line */}
      <div className="flex items-center justify-between gap-3 flex-wrap text-xs">
        <div className="flex items-center gap-2 text-text-muted">
          <span>Dominant Noise Band:</span>
          <span className="font-semibold text-accent">{profile.dominantNoiseBand}</span>
        </div>
        <span className="font-mono tabular-nums text-text-muted">
          Average RMS {profile.averageRmsDb} dB
        </span>
      </div>

      {/* 32-Band Noise Floor Bar Graph */}
      <div className="bg-surface-2/60 border border-border rounded-xl p-3.5 flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs text-text-muted">
          <span className="font-medium text-text flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-accent stroke-[1.75]" />
            32-Band Environmental Floor
          </span>
          <span className="font-mono tabular-nums text-[11px]">20 Hz – 20 kHz</span>
        </div>

        <div className="h-14 flex items-end gap-1 pt-2">
          {profile.bandFloors.map((floorVal, idx) => {
            const heightPct = Math.max(8, floorVal);
            return (
              <div
                key={idx}
                className="flex-1 bg-bg/70 rounded-t-sm relative"
                style={{ height: '100%' }}
              >
                <div
                  className="bg-accent/85 rounded-t-sm w-full absolute bottom-0 transition-all duration-300"
                  style={{ height: `${heightPct}%` }}
                />
              </div>
            );
          })}
        </div>

        <div className="flex justify-between text-[10px] text-text-muted font-mono tabular-nums">
          <span>20 Hz</span>
          <span>250 Hz</span>
          <span>2 kHz</span>
          <span>20 kHz</span>
        </div>
      </div>
    </section>
  );
};
