import React, { useState } from 'react';
import { Music, Layers, Power } from 'lucide-react';
import { AudioMetrics } from '../types';

interface HarmonicTunerProps {
  metrics: AudioMetrics;
  getFrequencyData: () => Uint8Array | null;
  sampleRate?: number;
}

export const HarmonicTuner: React.FC<HarmonicTunerProps> = ({
  metrics,
  getFrequencyData,
  sampleRate = 44100,
}) => {
  const [isActive, setIsActive] = useState<boolean>(true);

  const peakHz = metrics.peakFrequencyHz;
  const noteName = metrics.peakNoteName;

  const getTuningInfo = () => {
    if (!isActive || peakHz < 20) {
      return { targetNote: '---', targetHz: 0, centsOffset: 0, isTuned: false };
    }

    const midiNum = Math.round(69 + 12 * Math.log2(peakHz / 440));
    const targetHz = 440 * Math.pow(2, (midiNum - 69) / 12);
    const centsOffset = Math.round(1200 * Math.log2(peakHz / targetHz));
    const isTuned = Math.abs(centsOffset) <= 3;

    return { targetNote: noteName, targetHz, centsOffset, isTuned };
  };

  const tuning = getTuningInfo();

  const getHarmonicsData = () => {
    if (!isActive) return [];
    const freqData = getFrequencyData();
    if (!freqData || peakHz < 30) return [];

    const harmonicsList: {
      order: number;
      expectedHz: number;
      actualHz: number;
      amplitude: number;
      isOdd: boolean;
    }[] = [];
    const binCount = freqData.length;
    const nyquist = sampleRate / 2;
    const hzPerBin = nyquist / binCount;

    for (let order = 1; order <= 8; order++) {
      const expectedHz = peakHz * order;
      if (expectedHz > nyquist) break;

      const expectedBin = Math.round(expectedHz / hzPerBin);
      let maxVal = 0;
      let actualBin = expectedBin;

      for (let offset = -3; offset <= 3; offset++) {
        const b = expectedBin + offset;
        if (b >= 0 && b < binCount && freqData[b] > maxVal) {
          maxVal = freqData[b];
          actualBin = b;
        }
      }

      let delta = 0;
      if (actualBin > 0 && actualBin < binCount - 1 && maxVal > 15) {
        const a = freqData[actualBin - 1];
        const b = freqData[actualBin];
        const c = freqData[actualBin + 1];
        const denom = a - 2 * b + c;
        if (denom < 0) {
          delta = Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / denom));
        }
      }

      const amplitude = Math.round((maxVal / 255) * 100);
      const actualHz = (actualBin + delta) * hzPerBin;

      harmonicsList.push({
        order,
        expectedHz: Math.round(expectedHz),
        actualHz: Math.round(actualHz * 10) / 10,
        amplitude,
        isOdd: order % 2 !== 0,
      });
    }

    return harmonicsList;
  };

  const harmonics = getHarmonicsData();

  const evenEnergy = harmonics
    .filter((h) => !h.isOdd && h.order > 1)
    .reduce((acc, h) => acc + h.amplitude, 0);
  const oddEnergy = harmonics
    .filter((h) => h.isOdd && h.order > 1)
    .reduce((acc, h) => acc + h.amplitude, 0);
  const totalHarmonicEnergy = evenEnergy + oddEnergy;

  const evenPct =
    totalHarmonicEnergy > 0 ? Math.round((evenEnergy / totalHarmonicEnergy) * 100) : 50;
  const oddPct =
    totalHarmonicEnergy > 0 ? Math.round((oddEnergy / totalHarmonicEnergy) * 100) : 50;

  return (
    <section className="bg-surface border border-border rounded-2xl p-5 flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-border pb-4 flex-wrap">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-accent-soft border border-accent-border text-accent flex items-center justify-center shrink-0">
            <Music className="w-4 h-4 stroke-[1.75]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-text">
              Harmonic Overtones &amp; Pitch Tuner
            </h3>
            <p className="text-xs text-text-muted mt-0.5">
              A440 chromatic cents meter and 1x–8x overtone series mapping
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsActive((prev) => !prev)}
          id="btn-toggle-harmonizer"
          className={`min-h-[36px] px-3 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            isActive
              ? 'bg-success-soft text-success border-success/30'
              : 'bg-surface-2 text-text-muted border-border hover:text-text'
          }`}
        >
          <Power className="w-3.5 h-3.5 stroke-[1.75]" />
          <span>{isActive ? 'Active' : 'Paused'}</span>
        </button>
      </div>

      {!isActive ? (
        <div className="py-8 px-4 text-center flex flex-col items-center justify-center gap-2">
          <Power className="w-7 h-7 text-text-muted stroke-[1.5]" />
          <h4 className="text-xs font-semibold text-text">Harmonizer Paused</h4>
          <p className="text-xs text-text-muted max-w-sm leading-relaxed">
            Overtone detection and pitch calculation are paused to save CPU. Toggle Active above to resume.
          </p>
        </div>
      ) : (
        <>
          {/* Pitch & Cents Readout */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-border">
            <div className="flex flex-col items-center justify-center text-center py-2 sm:border-r sm:border-border sm:pr-4">
              <span className="text-[11px] font-medium text-text-muted">Detected Pitch</span>
              <div
                className={`text-4xl font-semibold font-mono tabular-nums mt-1 transition-colors ${
                  tuning.isTuned ? 'text-success' : 'text-text'
                }`}
              >
                {tuning.targetNote}
              </div>
              <div className="text-xs text-text-muted font-mono tabular-nums mt-1 flex items-center gap-1.5">
                <span>{peakHz > 0 ? `${Math.round(peakHz)} Hz` : '---'}</span>
                {tuning.isTuned && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-success font-medium">In Tune</span>
                  </>
                )}
              </div>
            </div>

            <div className="sm:col-span-2 flex flex-col justify-between gap-3 py-1">
              <div className="flex justify-between items-center text-xs">
                <span className="font-medium text-text-muted">Chromatic Calibration</span>
                <span
                  className={`font-mono tabular-nums font-semibold ${
                    tuning.isTuned
                      ? 'text-success'
                      : Math.abs(tuning.centsOffset) > 15
                      ? 'text-warning'
                      : 'text-accent'
                  }`}
                >
                  {tuning.centsOffset > 0 ? `+${tuning.centsOffset}` : tuning.centsOffset} cents
                </span>
              </div>

              {/* Calibrated Needle Meter */}
              <div className="relative w-full h-10 bg-surface-2 rounded-xl border border-border flex items-center px-4 overflow-hidden">
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-success/75 z-10" />
                <div className="w-full flex justify-between text-[10px] font-mono tabular-nums text-text-muted z-0">
                  <span>-50</span>
                  <span>-25</span>
                  <span className="text-success font-semibold">0</span>
                  <span>+25</span>
                  <span>+50</span>
                </div>
                <div
                  className="absolute top-1.5 bottom-1.5 w-1.5 rounded-full bg-accent transition-all duration-150 z-20"
                  style={{
                    left: `calc(${Math.min(95, Math.max(5, 50 + tuning.centsOffset))}% - 3px)`,
                  }}
                />
              </div>

              <div className="flex justify-between text-xs text-text-muted font-mono tabular-nums">
                <span>Reference A4 = 440 Hz</span>
                <span>Target {tuning.targetHz > 0 ? `${Math.round(tuning.targetHz)} Hz` : '---'}</span>
              </div>
            </div>
          </div>

          {/* Harmonic Overtones Series */}
          {harmonics.length > 0 ? (
            <div className="flex flex-col gap-3">
              <div className="flex justify-between items-center text-xs flex-wrap gap-2">
                <span className="font-medium text-text flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-accent stroke-[1.75]" />
                  Overtone Series (1x–8x)
                </span>
                <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-text-muted">
                  <span className="text-success">Even {evenPct}%</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-accent">Odd {oddPct}%</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {harmonics.map((h) => (
                  <div
                    key={h.order}
                    className={`p-2.5 rounded-xl border flex flex-col justify-between gap-2 ${
                      h.order === 1
                        ? 'bg-accent-soft border-accent-border'
                        : 'bg-surface-2/70 border-border'
                    }`}
                  >
                    <div className="flex justify-between items-center text-[11px]">
                      <span
                        className={`font-medium ${
                          h.order === 1
                            ? 'text-accent'
                            : h.isOdd
                            ? 'text-text'
                            : 'text-success'
                        }`}
                      >
                        {h.order === 1 ? '1x Fund.' : `${h.order}x`}
                      </span>
                      <span className="font-mono tabular-nums text-text-muted">
                        {h.amplitude}%
                      </span>
                    </div>

                    <div className="text-xs font-mono tabular-nums font-semibold text-text">
                      {h.expectedHz} <span className="text-[10px] font-normal text-text-muted">Hz</span>
                    </div>

                    <div className="w-full h-1.5 bg-bg rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-150 ${
                          h.order === 1
                            ? 'bg-accent'
                            : h.isOdd
                            ? 'bg-text-muted'
                            : 'bg-success'
                        }`}
                        style={{ width: `${h.amplitude}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-5 px-4 text-center text-xs text-text-muted bg-surface-2/60 rounded-xl border border-border">
              Play a sustained note or reference tone to inspect its harmonic overtone series.
            </div>
          )}
        </>
      )}
    </section>
  );
};
