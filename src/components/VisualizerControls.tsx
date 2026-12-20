import React from 'react';
import { VisualizerSettings, VisualizationMode, FrequencyZoomPreset } from '../types';
import {
  BarChart2,
  Layers,
  Waves,
  Sun,
  Grid,
  Eye,
  Activity,
  Palette,
} from 'lucide-react';
import { getPresetById } from '../utils/colorGradients';

interface VisualizerControlsProps {
  settings: VisualizerSettings;
  updateSettings: (partial: Partial<VisualizerSettings>) => void;
  onOpenSettings?: (section?: 'color' | 'mic' | 'audio') => void;
}

export const VisualizerControls: React.FC<VisualizerControlsProps> = ({
  settings,
  updateSettings,
  onOpenSettings,
}) => {
  const modes: {
    id: VisualizationMode;
    label: string;
    desc: string;
    icon: React.ReactNode;
  }[] = [
    { id: 'bars', label: 'Precision Bars', desc: 'FFT Spectrum', icon: <BarChart2 className="w-4 h-4 stroke-[1.5]" /> },
    { id: 'curve', label: 'Spectral Spline', desc: 'SPL Contour', icon: <Waves className="w-4 h-4 stroke-[1.5]" /> },
    { id: 'oscilloscope', label: 'Oscilloscope', desc: 'Zero-Cross Wave', icon: <Activity className="w-4 h-4 stroke-[1.5]" /> },
    { id: 'waveform', label: 'Waveform', desc: 'Time Envelope', icon: <Eye className="w-4 h-4 stroke-[1.5]" /> },
    { id: 'waterfall', label: '3D Waterfall', desc: 'Spectral Depth', icon: <Layers className="w-4 h-4 stroke-[1.5]" /> },
    { id: 'spectrogram', label: '2D Heatmap', desc: 'Time-Frequency', icon: <Grid className="w-4 h-4 stroke-[1.5]" /> },
    { id: 'hybrid', label: 'Dual Scope', desc: 'FFT + Scope', icon: <Sun className="w-4 h-4 stroke-[1.5]" /> },
  ];

  const zoomPresets: {
    id: FrequencyZoomPreset;
    label: string;
    rangeLabel: string;
    min: number;
    max: number;
  }[] = [
    { id: 'full', label: 'Full', rangeLabel: '20 Hz – 20 kHz', min: 20, max: 20000 },
    { id: 'sub-bass', label: 'Sub & Bass', rangeLabel: '20 – 250 Hz', min: 20, max: 250 },
    { id: 'mid-vocal', label: 'Speech & Mid', rangeLabel: '200 Hz – 4 kHz', min: 200, max: 4000 },
    { id: 'treble-air', label: 'Treble & Air', rangeLabel: '4 – 20 kHz', min: 4000, max: 20000 },
    {
      id: 'custom',
      label: 'Custom',
      rangeLabel: `${settings.minFreqHz} Hz – ${
        settings.maxFreqHz >= 1000
          ? `${(settings.maxFreqHz / 1000).toFixed(1)}k`
          : settings.maxFreqHz
      } Hz`,
      min: settings.minFreqHz,
      max: settings.maxFreqHz,
    },
  ];

  const fftSizes = [256, 512, 1024, 2048, 4096, 8192];
  const activeColorPreset = getPresetById(settings.spectrogramColorMap || settings.colorPresetId);

  const handleZoomSelect = (preset: (typeof zoomPresets)[0]) => {
    if (preset.id === 'custom') {
      updateSettings({ zoomPreset: 'custom' });
    } else {
      updateSettings({
        zoomPreset: preset.id,
        minFreqHz: preset.min,
        maxFreqHz: preset.max,
      });
    }
  };

  return (
    <section
      aria-label="Visualizer views and scope calibration"
      className="bg-surface border border-border rounded-xl p-4 sm:p-6 flex flex-col gap-5"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-text">
            Display Mode &amp; Scope Calibration
          </h2>
          <p className="text-xs text-text-muted mt-0.5">
            Select visualization geometry, inspect frequency spans, and tune FFT scaling
          </p>
        </div>

        {onOpenSettings && (
          <button
            type="button"
            onClick={() => onOpenSettings('color')}
            id="btn-controls-open-settings"
            className="min-h-[40px] px-3.5 rounded-xl bg-surface-2 hover:bg-border border border-border text-xs font-medium text-text flex items-center gap-2 cursor-pointer transition-colors duration-150 self-start sm:self-auto shrink-0 whitespace-nowrap active:scale-[0.97]"
          >
            <Palette className="w-4 h-4 stroke-[1.5] text-accent shrink-0" />
            <span>Color Map: {activeColorPreset.name}</span>
          </button>
        )}
      </div>

      {/* 1. Display / View Mode Selector */}
      <div
        role="radiogroup"
        aria-label="Visualization mode"
        className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2"
      >
        {modes.map((m) => {
          const isSelected = settings.mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => updateSettings({ mode: m.id })}
              id={`btn-mode-${m.id}`}
              className={`min-h-[48px] flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left border transition-colors duration-150 cursor-pointer active:scale-[0.97] ${
                isSelected
                  ? 'bg-accent-soft border-accent-border text-accent'
                  : 'bg-surface-2/60 border-transparent text-text-muted hover:text-text hover:bg-surface-2'
              }`}
            >
              <span className="shrink-0">{m.icon}</span>
              <span className="min-w-0">
                <span className={`block font-medium text-xs truncate ${isSelected ? 'text-accent' : 'text-text'}`}>
                  {m.label}
                </span>
                <span className="block text-[11px] text-text-muted truncate">{m.desc}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* 2. Sub-Band Frequency Span Zoom (Flat divider, no nested box) */}
      <div className="pt-4 border-t border-border flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-text">Frequency Span</span>
            <span aria-hidden="true" className="text-text-muted">·</span>
            <span className="font-mono tabular-nums text-accent font-medium">
              {settings.minFreqHz} Hz –{' '}
              {settings.maxFreqHz >= 1000
                ? `${(settings.maxFreqHz / 1000).toFixed(1)} kHz`
                : `${settings.maxFreqHz} Hz`}
            </span>
          </div>

          <div
            role="group"
            aria-label="Frequency span presets"
            className="flex items-center gap-1 flex-wrap bg-surface-2 p-1 rounded-xl border border-border"
          >
            {zoomPresets.map((zp) => {
              const active = settings.zoomPreset === zp.id;
              return (
                <button
                  key={zp.id}
                  type="button"
                  onClick={() => handleZoomSelect(zp)}
                  id={`btn-zoom-${zp.id}`}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap active:scale-[0.97] ${
                    active
                      ? 'bg-accent text-accent-fg shadow-xs'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  {zp.label}
                </button>
              );
            })}
          </div>
        </div>

        {settings.zoomPreset === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-text-muted font-medium">Low Cutoff</span>
                <span className="font-mono tabular-nums text-text font-medium">
                  {settings.minFreqHz} Hz
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={Math.max(40, settings.maxFreqHz - 100)}
                step={10}
                value={settings.minFreqHz}
                onChange={(e) =>
                  updateSettings({ zoomPreset: 'custom', minFreqHz: parseInt(e.target.value, 10) })
                }
                className="w-full h-1.5 bg-surface-2 rounded-lg appearance-none cursor-pointer accent-accent"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-text-muted font-medium">High Cutoff</span>
                <span className="font-mono tabular-nums text-text font-medium">
                  {settings.maxFreqHz} Hz
                </span>
              </div>
              <input
                type="range"
                min={Math.min(19900, settings.minFreqHz + 100)}
                max={20000}
                step={50}
                value={settings.maxFreqHz}
                onChange={(e) =>
                  updateSettings({ zoomPreset: 'custom', maxFreqHz: parseInt(e.target.value, 10) })
                }
                className="w-full h-1.5 bg-surface-2 rounded-lg appearance-none cursor-pointer accent-accent"
              />
            </label>
          </div>
        )}
      </div>

      {/* 3. Direct Calibration Controls */}
      <div className="pt-4 border-t border-border grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <label className="flex flex-col gap-2">
          <div className="flex justify-between text-xs">
            <span className="text-text-muted font-medium">Floor</span>
            <span className="font-mono tabular-nums text-text font-medium">
              {settings.minDecibels} dB
            </span>
          </div>
          <input
            type="range"
            min={-110}
            max={Math.min(-40, settings.maxDecibels - 15)}
            step={2}
            value={settings.minDecibels}
            onChange={(e) => updateSettings({ minDecibels: parseInt(e.target.value, 10) })}
            className="w-full h-1.5 bg-surface-2 rounded-lg appearance-none cursor-pointer accent-accent"
          />
        </label>

        <label className="flex flex-col gap-2">
          <div className="flex justify-between text-xs">
            <span className="text-text-muted font-medium">Ceiling</span>
            <span className="font-mono tabular-nums text-text font-medium">
              {settings.maxDecibels} dB
            </span>
          </div>
          <input
            type="range"
            min={Math.max(-60, settings.minDecibels + 15)}
            max={0}
            step={2}
            value={settings.maxDecibels}
            onChange={(e) => updateSettings({ maxDecibels: parseInt(e.target.value, 10) })}
            className="w-full h-1.5 bg-surface-2 rounded-lg appearance-none cursor-pointer accent-accent"
          />
        </label>

        <label className="flex flex-col gap-2">
          <div className="flex justify-between text-xs">
            <span className="text-text-muted font-medium">Smoothing</span>
            <span className="font-mono tabular-nums text-text font-medium">
              {settings.smoothing.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min={0.0}
            max={0.95}
            step={0.01}
            value={settings.smoothing}
            onChange={(e) => updateSettings({ smoothing: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-surface-2 rounded-lg appearance-none cursor-pointer accent-accent"
          />
        </label>

        <label className="flex flex-col gap-2">
          <div className="flex justify-between text-xs">
            <span className="text-text-muted font-medium">Visual Gain</span>
            <span className="font-mono tabular-nums text-text font-medium">
              {settings.sensitivity.toFixed(1)}x
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={2.5}
            step={0.1}
            value={settings.sensitivity}
            onChange={(e) => updateSettings({ sensitivity: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-surface-2 rounded-lg appearance-none cursor-pointer accent-accent"
          />
        </label>

        <label className="flex flex-col gap-1.5 col-span-2 sm:col-span-1">
          <div className="flex justify-between text-xs">
            <span className="text-text-muted font-medium">FFT Size</span>
            <span className="font-mono tabular-nums text-text font-medium">
              {settings.fftSize}
            </span>
          </div>
          <select
            value={settings.fftSize}
            onChange={(e) => updateSettings({ fftSize: parseInt(e.target.value, 10) })}
            className="h-10 bg-surface-2 border border-border text-xs text-text rounded-lg px-2.5 cursor-pointer"
          >
            {fftSizes.map((size) => (
              <option key={size} value={size}>
                {size} ({size / 2} bins)
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
};
