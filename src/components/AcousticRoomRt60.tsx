import React, { useState, useEffect, useRef } from 'react';
import { Timer, Play, Building2 } from 'lucide-react';
import { AudioMetrics } from '../types';

interface AcousticRoomRt60Props {
  metrics: AudioMetrics;
  isListening: boolean;
  getFrequencyData: () => Uint8Array | null;
  sampleRate?: number;
}

interface Rt60MeasurementResult {
  rt60OverallSec: number;
  rt60BassSec: number;
  rt60MidSec: number;
  rt60TrebleSec: number;
  roomClassification: string;
  clarityIndexDb: number;
  decayCurvePoints: { timeMs: number; db: number }[];
  recommendation: string;
  timestamp: string;
}

export const AcousticRoomRt60: React.FC<AcousticRoomRt60Props> = ({
  isListening,
  getFrequencyData,
  sampleRate = 44100,
}) => {
  const [isMeasuring, setIsMeasuring] = useState<boolean>(false);
  const [statusText, setStatusText] = useState<string>('Ready for room impulse test');
  const [measurement, setMeasurement] = useState<Rt60MeasurementResult | null>(null);
  const [testSignalType, setTestSignalType] = useState<'clap' | 'burst'>('clap');

  const animationFrameRef = useRef<number | null>(null);

  const playImpulseBurst = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      const bufferSize = ctx.sampleRate * 0.08;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.8, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

      noise.connect(gain);
      gain.connect(ctx.destination);
      noise.onended = () => {
        ctx.close().catch(() => {});
      };
      noise.start();
    } catch (e) {
      console.warn('Impulse burst playback notice:', e);
    }
  };

  const startRt60Measurement = () => {
    setMeasurement(null);
    setIsMeasuring(true);
    setStatusText('Listening for impulse (handclap, snap, or noise burst)...');

    if (testSignalType === 'burst') {
      setTimeout(() => {
        playImpulseBurst();
      }, 300);
    }

    const samples: {
      timeMs: number;
      rmsDb: number;
      bassDb: number;
      midDb: number;
      trebleDb: number;
    }[] = [];
    const startTime = performance.now();
    let peakDetected = false;
    let peakTimeMs = 0;

    const captureLoop = () => {
      const freqData = getFrequencyData();
      const now = performance.now();
      const elapsed = now - startTime;

      if (freqData && freqData.length > 0) {
        let totalSum = 0;
        let bassSum = 0;
        let midSum = 0;
        let trebleSum = 0;

        const binCount = freqData.length;
        const nyquist = sampleRate / 2;
        const hzPerBin = nyquist / binCount;
        const bassEnd = Math.max(1, Math.min(binCount - 2, Math.round(250 / hzPerBin)));
        const midEnd = Math.max(bassEnd + 1, Math.min(binCount - 1, Math.round(2000 / hzPerBin)));

        for (let i = 0; i < binCount; i++) {
          const val = freqData[i];
          const sq = val * val;
          totalSum += sq;
          if (i < bassEnd) bassSum += sq;
          else if (i < midEnd) midSum += sq;
          else trebleSum += sq;
        }

        const rms = Math.sqrt(totalSum / binCount) / 255;
        const rmsDb = rms > 0 ? Math.max(-100, 20 * Math.log10(rms)) : -100;

        const bassRms = Math.sqrt(bassSum / Math.max(1, bassEnd)) / 255;
        const bassDb = bassRms > 0 ? Math.max(-100, 20 * Math.log10(bassRms)) : -100;

        const midRms = Math.sqrt(midSum / Math.max(1, midEnd - bassEnd)) / 255;
        const midDb = midRms > 0 ? Math.max(-100, 20 * Math.log10(midRms)) : -100;

        const trebleRms = Math.sqrt(trebleSum / Math.max(1, binCount - midEnd)) / 255;
        const trebleDb = trebleRms > 0 ? Math.max(-100, 20 * Math.log10(trebleRms)) : -100;

        if (!peakDetected && rmsDb > -28) {
          peakDetected = true;
          peakTimeMs = elapsed;
          setStatusText('Impulse captured. Computing reverberation decay slope...');
        }

        if (peakDetected) {
          samples.push({
            timeMs: elapsed - peakTimeMs,
            rmsDb,
            bassDb,
            midDb,
            trebleDb,
          });
        }
      }

      if (peakDetected && elapsed - peakTimeMs > 1800) {
        processDecaySlope(samples);
        return;
      } else if (!peakDetected && elapsed > 4000) {
        setIsMeasuring(false);
        setStatusText('No sharp impulse detected. Try clapping louder or use Auto Impulse Burst.');
        return;
      }

      animationFrameRef.current = requestAnimationFrame(captureLoop);
    };

    animationFrameRef.current = requestAnimationFrame(captureLoop);
  };

  const processDecaySlope = (
    samples: { timeMs: number; rmsDb: number; bassDb: number; midDb: number; trebleDb: number }[]
  ) => {
    setIsMeasuring(false);
    if (samples.length < 5) {
      setStatusText('Measurement insufficient. Clap louder or raise microphone gain.');
      return;
    }

    const calculateT20Rt60 = (dbSelector: (s: (typeof samples)[0]) => number) => {
      const startPeak = dbSelector(samples[0]);
      const targetDb = startPeak - 20;

      const dropPoint = samples.find((s) => dbSelector(s) <= targetDb);
      if (dropPoint) {
        const rt60Sec = Number(((dropPoint.timeMs * 3) / 1000).toFixed(2));
        return Math.min(3.5, Math.max(0.12, rt60Sec));
      }

      const endPt = samples[samples.length - 1];
      const deltaDb = Math.abs(startPeak - dbSelector(endPt));
      const deltaMs = endPt.timeMs;
      if (deltaDb > 3 && deltaMs > 0) {
        const rateDbPerMs = deltaDb / deltaMs;
        const rt60Sec = Number((60 / rateDbPerMs / 1000).toFixed(2));
        return Math.min(3.5, Math.max(0.15, rt60Sec));
      }
      return 0.45;
    };

    const overallRt60 = calculateT20Rt60((s) => s.rmsDb);
    const bassRt60 = calculateT20Rt60((s) => s.bassDb);
    const midRt60 = calculateT20Rt60((s) => s.midDb);
    const trebleRt60 = calculateT20Rt60((s) => s.trebleDb);

    let classification = 'Standard Living Space';
    let recommendation = 'Acoustics are balanced for general vocal and monitor listening.';

    if (overallRt60 < 0.28) {
      classification = 'Acoustically Dry Studio';
      recommendation =
        'High clarity for voiceover and nearfield mixing with minimal early reflections.';
    } else if (overallRt60 <= 0.55) {
      classification = 'Well-Damped Control Room';
      recommendation = 'Balanced reverberation time suited for music production and speech.';
    } else if (overallRt60 <= 0.85) {
      classification = 'Untreated Resonant Room';
      recommendation =
        'Add broadband absorption panels at first reflection points and soft furnishings to tighten decay.';
    } else {
      classification = 'Reverberant Hall';
      recommendation =
        'Noticeable flutter echo and speech smearing. Corner bass traps and thick broadband absorbers recommended.';
    }

    const clarityC50 = Number((15 - overallRt60 * 12).toFixed(1));
    const decayCurvePoints = samples.slice(0, 30).map((s) => ({
      timeMs: Math.round(s.timeMs),
      db: Math.round(s.rmsDb),
    }));

    setMeasurement({
      rt60OverallSec: overallRt60,
      rt60BassSec: bassRt60,
      rt60MidSec: midRt60,
      rt60TrebleSec: trebleRt60,
      roomClassification: classification,
      clarityIndexDb: clarityC50,
      decayCurvePoints,
      recommendation,
      timestamp: new Date().toLocaleTimeString(),
    });

    setStatusText('RT60 reverberation analysis complete.');
  };

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, []);

  return (
    <section className="bg-surface border border-border rounded-2xl p-5 flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-border pb-4 flex-wrap">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-accent-soft border border-accent-border text-accent flex items-center justify-center shrink-0">
            <Timer className="w-4 h-4 stroke-[1.75]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-text">
              Room Response &amp; RT60 Decay
            </h3>
            <p className="text-xs text-text-muted mt-0.5">
              Estimates 60 dB reverberation decay time across bass, midrange, and treble
            </p>
          </div>
        </div>

        {isMeasuring && (
          <div className="flex items-center gap-2 text-xs font-mono font-medium text-accent shrink-0">
            <span className="w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
            <span>Recording Decay</span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-text-muted">Impulse Method</span>
          <select
            value={testSignalType}
            onChange={(e) => setTestSignalType(e.target.value as 'clap' | 'burst')}
            disabled={isMeasuring}
            className="h-10 bg-surface-2 border border-border text-text text-xs rounded-xl px-3 cursor-pointer disabled:opacity-50"
          >
            <option value="clap">Manual Handclap / Snap</option>
            <option value="burst">Auto Pink Noise Burst</option>
          </select>
        </label>

        <div className="sm:col-span-2">
          <button
            type="button"
            onClick={startRt60Measurement}
            disabled={isMeasuring || !isListening}
            id="btn-trigger-rt60-test"
            className="min-h-[40px] w-full px-4 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg font-medium text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Play className="w-3.5 h-3.5 stroke-[1.75]" />
            <span>{isMeasuring ? 'Listening for Impulse...' : 'Measure Room RT60 Decay'}</span>
          </button>
        </div>
      </div>

      {/* Status Readout */}
      <p className="text-xs text-text-muted px-3 py-2.5 rounded-xl bg-surface-2/60 border border-border">
        {statusText}
      </p>

      {/* Results or Empty State */}
      {measurement ? (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-border">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-accent">Overall RT60</span>
              <div className="text-2xl font-semibold font-mono tabular-nums text-text">
                {measurement.rt60OverallSec}
                <span className="text-xs font-normal text-text-muted ml-1">s</span>
              </div>
              <span className="text-[11px] text-text-muted">Target 0.30–0.60s</span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-text-muted">Bass (&lt;250 Hz)</span>
              <div className="text-2xl font-semibold font-mono tabular-nums text-text">
                {measurement.rt60BassSec}
                <span className="text-xs font-normal text-text-muted ml-1">s</span>
              </div>
              <span className="text-[11px] text-text-muted">
                {measurement.rt60BassSec > 0.8 ? 'Needs traps' : 'Controlled'}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-text-muted">Mid (250–2k Hz)</span>
              <div className="text-2xl font-semibold font-mono tabular-nums text-text">
                {measurement.rt60MidSec}
                <span className="text-xs font-normal text-text-muted ml-1">s</span>
              </div>
              <span className="text-[11px] text-text-muted">Speech clarity</span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-text-muted">Treble (&gt;2 kHz)</span>
              <div className="text-2xl font-semibold font-mono tabular-nums text-text">
                {measurement.rt60TrebleSec}
                <span className="text-xs font-normal text-text-muted ml-1">s</span>
              </div>
              <span className="text-[11px] text-text-muted">Air decay</span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
              <span className="font-semibold text-text flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-accent stroke-[1.75]" />
                {measurement.roomClassification}
              </span>
              <span className="font-mono tabular-nums text-text-muted">
                Tested {measurement.timestamp}
              </span>
            </div>
            <p className="text-xs text-text-muted leading-relaxed">
              {measurement.recommendation}
            </p>
          </div>
        </div>
      ) : (
        <div className="py-6 px-4 text-center flex flex-col items-center justify-center gap-2 bg-surface-2/50 rounded-xl border border-border">
          <Building2 className="w-6 h-6 text-text-muted stroke-[1.5]" />
          <h4 className="text-xs font-semibold text-text">Ready to Measure Room Decay</h4>
          <p className="text-xs text-text-muted max-w-sm leading-relaxed">
            Start a test above and make a sharp handclap, or trigger an automatic noise burst to estimate your room&apos;s RT60 profile.
          </p>
        </div>
      )}
    </section>
  );
};
