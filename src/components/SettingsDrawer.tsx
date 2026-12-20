import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Palette,
  Mic,
  Sliders,
  Check,
  RefreshCw,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react';
import {
  VisualizerSettings,
  AudioEngineState,
  AudioMetrics,
  FrequencyWeighting,
  NoiseBaselineProfile,
  SpectrogramColorMap,
} from '../types';
import { COLOR_PRESETS } from '../utils/colorGradients';
import { MicSettingsSelector } from './MicSettingsSelector';
import { EqualizerPanel } from './EqualizerPanel';
import { ThemeMode } from '../hooks/useTheme';
import { SpectraLogo } from './SpectraLogo';

interface SettingsDrawerProps {
  isOpen: boolean;
  initialSection?: 'color' | 'mic' | 'audio';
  onClose: () => void;
  settings: VisualizerSettings;
  updateSettings: (partial: Partial<VisualizerSettings>) => void;
  engineState: AudioEngineState;
  metrics: AudioMetrics;
  enableMicrophone: (deviceId?: string) => Promise<void>;
  toggleMicMonitoring: () => void;
  weighting: FrequencyWeighting;
  setWeighting: (w: FrequencyWeighting) => void;
  profile: NoiseBaselineProfile;
  isCalibrating: boolean;
  startCalibration: () => void;
  resetTransients?: () => void;
  setTransientSensitivity?: (mode: 'strict' | 'balanced' | 'sensitive') => void;
  setVolume: (val: number) => void;
  toggleMute: () => void;
  setEq: (index: number, gain: number) => void;
  setPlaybackRate: (rate: number) => void;
  setPan: (pan: number) => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  isOpen,
  initialSection = 'color',
  onClose,
  settings,
  updateSettings,
  engineState,
  metrics,
  enableMicrophone,
  toggleMicMonitoring,
  weighting,
  setWeighting,
  profile,
  isCalibrating,
  startCalibration,
  resetTransients,
  setTransientSensitivity,
  setVolume,
  toggleMute,
  setEq,
  setPlaybackRate,
  setPan,
  themeMode,
  setThemeMode,
}) => {
  const [activeSection, setActiveSection] = useState<'color' | 'mic' | 'audio'>(initialSection);

  useEffect(() => {
    if (isOpen && initialSection) {
      setActiveSection(initialSection);
    }
  }, [isOpen, initialSection]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const fftSizes = [128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768];
  const activeColorId = (settings.spectrogramColorMap || settings.colorPresetId) as SpectrogramColorMap;

  const handleSelectColorMap = (id: SpectrogramColorMap) => {
    updateSettings({
      spectrogramColorMap: id,
      colorPresetId: id,
      useCustomGradient: false,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-drawer-title"
          className="fixed inset-0 z-50 flex justify-end"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Slide-out Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-xl bg-surface border-l border-border h-full flex flex-col shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-4">
              <div>
                <h2 id="settings-drawer-title" className="text-base font-semibold text-text">
                  Instrument Settings
                </h2>
                <p className="text-xs text-text-muted mt-0.5">
                  Appearance, scientific color maps, microphone hardware, and EQ
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                id="btn-close-settings-drawer"
                aria-label="Close settings"
                className="w-10 h-10 rounded-xl bg-surface-2 hover:bg-border border border-border text-text-muted hover:text-text flex items-center justify-center cursor-pointer transition-colors duration-150 shrink-0"
              >
                <X className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            {/* Section Tabs */}
            <div className="px-6 py-3 border-b border-border">
              <div className="grid grid-cols-3 gap-1 bg-surface-2 p-1 rounded-xl border border-border">
                {[
                  { id: 'color' as const, label: 'Display', icon: Palette },
                  { id: 'mic' as const, label: 'Microphone', icon: Mic },
                  { id: 'audio' as const, label: 'Audio & EQ', icon: Sliders },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeSection === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveSection(tab.id)}
                      id={`tab-settings-${tab.id}`}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-surface text-text shadow-xs'
                          : 'text-text-muted hover:text-text'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 stroke-[1.5]" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
              {activeSection === 'color' && (
                <div className="flex flex-col gap-6">
                  {/* Brand & Theme Identity Preview */}
                  <div className="p-4 rounded-xl bg-surface-2/70 border border-border flex items-center justify-between gap-4">
                    <SpectraLogo size="lg" />
                    <div className="flex items-center gap-1.5 shrink-0" aria-label="Theme color swatches">
                      <span
                        title="Canvas"
                        className="w-5 h-5 rounded-full bg-bg border border-border-strong"
                      />
                      <span
                        title="Surface"
                        className="w-5 h-5 rounded-full bg-surface border border-border-strong"
                      />
                      <span
                        title="Signal Accent"
                        className="w-5 h-5 rounded-full bg-accent border border-border-strong"
                      />
                      <span
                        title="Nominal"
                        className="w-5 h-5 rounded-full bg-success border border-border-strong"
                      />
                    </div>
                  </div>

                  {/* Interface Appearance Toggle */}
                  <div className="flex flex-col gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-text">Interface Appearance</h3>
                      <p className="text-xs text-text-muted mt-0.5">
                        Obsidian &amp; Signal Gold (Dark) or Lab Alabaster &amp; Burnished Brass (Light)
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'dark', label: 'Dark', icon: Moon },
                          { id: 'light', label: 'Light', icon: Sun },
                          { id: 'system', label: 'System', icon: Monitor },
                        ] as const
                      ).map((opt) => {
                        const Icon = opt.icon;
                        const active = themeMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setThemeMode(opt.id)}
                            className={`min-h-[42px] px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors duration-150 active:scale-[0.97] ${
                              active
                                ? 'bg-accent-soft border-accent-border text-accent'
                                : 'bg-surface-2 border-border text-text-muted hover:text-text'
                            }`}
                          >
                            <Icon className="w-4 h-4 stroke-[1.5]" />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Scientific Heatmap Colormaps */}
                  <div className="pt-5 border-t border-border flex flex-col gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-text">
                        Scientific Heatmap Color Maps
                      </h3>
                      <p className="text-xs text-text-muted mt-0.5">
                        Perceptual transfer functions applied across spectrum, waterfall, and spectrogram views
                      </p>
                    </div>

                    <div className="flex flex-col gap-2">
                      {COLOR_PRESETS.map((preset) => {
                        const isSelected = activeColorId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleSelectColorMap(preset.id)}
                            id={`btn-drawer-colormap-${preset.id}`}
                            className={`p-3 rounded-xl border text-left transition-colors duration-150 cursor-pointer flex flex-col gap-2 active:scale-[0.99] ${
                              isSelected
                                ? 'bg-accent-soft border-accent-border'
                                : 'bg-surface-2/60 border-border hover:bg-surface-2'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="text-xs font-semibold text-text flex items-center gap-2">
                                  <span>{preset.name}</span>
                                  {isSelected && (
                                    <span className="text-[11px] font-mono text-accent font-medium">
                                      Active
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-text-muted mt-0.5">
                                  {preset.description}
                                </div>
                              </div>
                              {isSelected && <Check className="w-4 h-4 text-accent shrink-0" />}
                            </div>

                            <div
                              className={`w-full h-2.5 rounded-md bg-gradient-to-r ${preset.previewGradient}`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Scope Parameters */}
                  <div className="pt-5 border-t border-border flex flex-col gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-text">Scope Parameters</h3>
                      <p className="text-xs text-text-muted mt-0.5">
                        Configure FFT bin resolution, temporal decay, and grid reticles
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="flex flex-col gap-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-text-muted font-medium">FFT Resolution</span>
                          <span className="font-mono tabular-nums text-text font-medium">
                            {settings.fftSize / 2} bands
                          </span>
                        </div>
                        <select
                          value={settings.fftSize}
                          onChange={(e) => updateSettings({ fftSize: parseInt(e.target.value, 10) })}
                          className="h-10 bg-surface-2 border border-border text-xs text-text rounded-lg px-2.5 cursor-pointer"
                        >
                          {fftSizes.map((size) => (
                            <option key={size} value={size}>
                              {size} bins ({size / 2} bands)
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="flex flex-col gap-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-text-muted font-medium">Smoothing Decay</span>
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
                          className="w-full h-1.5 bg-surface-2 rounded-lg appearance-none cursor-pointer accent-accent mt-1.5"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        { key: 'logScale' as const, label: 'Logarithmic Hz Scale' },
                        { key: 'showHzScale' as const, label: 'Show Hz Axis Labels' },
                        { key: 'showDbGrid' as const, label: 'Show dB Reticle Grid' },
                        { key: 'showPeaks' as const, label: 'Peak Hold Caps' },
                      ].map((item) => (
                        <label
                          key={item.key}
                          className="min-h-[42px] flex items-center gap-2.5 text-xs text-text bg-surface-2/60 px-3 rounded-xl border border-border cursor-pointer hover:bg-surface-2 transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={settings[item.key]}
                            onChange={(e) => updateSettings({ [item.key]: e.target.checked })}
                            className="accent-accent cursor-pointer w-4 h-4"
                          />
                          <span>{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'mic' && (
                <div className="flex flex-col gap-6">
                  <MicSettingsSelector
                    engineState={engineState}
                    enableMicrophone={enableMicrophone}
                    toggleMicMonitoring={toggleMicMonitoring}
                    metrics={metrics}
                  />

                  <div className="pt-5 border-t border-border flex flex-col gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-text">
                        Acoustic Weighting &amp; Calibration
                      </h3>
                      <p className="text-xs text-text-muted mt-0.5">
                        Configure IEC 61672 weighting filters and transient onset sensitivity
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(['Z', 'A', 'C'] as FrequencyWeighting[]).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => setWeighting(w)}
                          className={`min-h-[42px] px-3 rounded-xl border text-xs font-mono font-medium cursor-pointer transition-colors ${
                            weighting === w
                              ? 'bg-accent-soft border-accent-border text-accent'
                              : 'bg-surface-2 border-border text-text-muted hover:text-text'
                          }`}
                        >
                          {w === 'Z' ? 'Z Flat' : w === 'A' ? 'A (dBA)' : 'C (dBC)'}
                        </button>
                      ))}
                    </div>

                    {setTransientSensitivity && (
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-text">Transient Sensitivity</span>
                          {resetTransients && (
                            <button
                              type="button"
                              onClick={resetTransients}
                              className="text-accent hover:underline font-medium cursor-pointer"
                            >
                              Reset count ({profile.transientCount})
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {(['strict', 'balanced', 'sensitive'] as const).map((mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => setTransientSensitivity(mode)}
                              className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium capitalize cursor-pointer transition-colors ${
                                (profile.transientSensitivity || 'balanced') === mode
                                  ? 'bg-accent-soft border-accent-border text-accent'
                                  : 'bg-surface-2 border-border text-text-muted hover:text-text'
                              }`}
                            >
                              {mode}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-text">
                          Ambient Room Floor Calibration
                        </div>
                        <div className="text-xs text-text-muted font-mono tabular-nums mt-0.5 truncate">
                          {profile.noiseFloorDb} dB · {profile.noiseCriteriaRating}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={startCalibration}
                        disabled={isCalibrating}
                        className="min-h-[40px] px-4 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg font-medium text-xs flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isCalibrating ? 'animate-spin' : ''}`} />
                        <span>{isCalibrating ? `${profile.calibrationProgress}%` : 'Calibrate'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'audio' && (
                <div className="flex flex-col gap-6">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-text">Master Output Volume</h3>
                        <p className="text-xs text-text-muted mt-0.5">
                          Controls media playback and signal generator output level
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={toggleMute}
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-medium border flex items-center gap-1.5 cursor-pointer transition-colors ${
                          engineState.isMuted
                            ? 'bg-danger-soft border-danger/30 text-danger'
                            : 'bg-surface-2 border-border text-text'
                        }`}
                      >
                        {engineState.isMuted ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 stroke-[1.5]" />
                            <span>Muted</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 stroke-[1.5] text-accent" />
                            <span className="font-mono tabular-nums">
                              {Math.round(engineState.volume * 100)}%
                            </span>
                          </>
                        )}
                      </button>
                    </div>

                    <input
                      type="range"
                      aria-label="Master output volume"
                      min={0}
                      max={1}
                      step={0.01}
                      value={engineState.isMuted ? 0 : engineState.volume}
                      onChange={(e) => setVolume(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-surface-2 rounded-lg appearance-none cursor-pointer accent-accent"
                    />
                  </div>

                  <div className="pt-4 border-t border-border">
                    <EqualizerPanel
                      engineState={engineState}
                      setEq={setEq}
                      setPlaybackRate={setPlaybackRate}
                      setPan={setPan}
                    />
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
