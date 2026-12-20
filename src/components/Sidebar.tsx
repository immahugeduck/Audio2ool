import React from 'react';
import {
  Activity,
  Mic,
  Music,
  Sliders,
  Disc,
  Settings,
  BookOpen,
  FileText,
  RefreshCw,
  Volume2,
  VolumeX,
  Bluetooth,
  Palette,
  AlertCircle,
  Sparkles,
  Sun,
  Moon,
  X,
} from 'lucide-react';
import {
  AudioEngineState,
  AudioMetrics,
  FrequencyWeighting,
  NoiseBaselineProfile,
  VisualizerSettings,
  WorkspaceTab,
} from '../types';
import { getPresetById } from '../utils/colorGradients';
import { SpectraLogo } from './SpectraLogo';

interface SidebarProps {
  engineState: AudioEngineState;
  metrics: AudioMetrics;
  settings: VisualizerSettings;
  weighting: FrequencyWeighting;
  setWeighting: (w: FrequencyWeighting) => void;
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  enableMicrophone: (deviceId?: string) => Promise<void>;
  toggleMicMonitoring: () => void;
  loadSampleTrack?: (trackId: string) => Promise<void>;
  profile: NoiseBaselineProfile;
  isCalibrating: boolean;
  startCalibration: () => void;
  onOpenSettings: (initialSection?: 'color' | 'mic' | 'audio') => void;
  onOpenGuide: () => void;
  onOpenReport: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onCloseMobile?: () => void;
  isMobileDrawer?: boolean;
}

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'live', label: 'Visualizer', icon: Activity },
  { id: 'tools', label: 'Frequency Tools', icon: Sliders },
  { id: 'media', label: 'Media & Stream', icon: Music },
  { id: 'recorder', label: 'Studio Recorder', icon: Disc },
  { id: 'ai', label: 'AI Acoustic Lab', icon: Sparkles },
];

export const Sidebar: React.FC<SidebarProps> = ({
  engineState,
  metrics,
  settings,
  weighting,
  setWeighting,
  activeTab,
  onSelectTab,
  enableMicrophone,
  toggleMicMonitoring,
  loadSampleTrack,
  profile,
  isCalibrating,
  startCalibration,
  onOpenSettings,
  onOpenGuide,
  onOpenReport,
  isDark,
  onToggleTheme,
  onCloseMobile,
  isMobileDrawer = false,
}) => {
  const currentWeighting = metrics.weighting || weighting;
  const weightingUnit =
    currentWeighting === 'A' ? 'dBA' : currentWeighting === 'C' ? 'dBC' : 'dBFS';
  const activeColorPreset = getPresetById(settings.spectrogramColorMap || settings.colorPresetId);

  const bands = [
    { label: 'Sub-Bass (20–60 Hz)', value: metrics.subBass },
    { label: 'Bass (60–250 Hz)', value: metrics.bass },
    { label: 'Midrange (250–4k Hz)', value: metrics.mid },
    { label: 'Treble (4k–20k Hz)', value: metrics.treble },
  ];

  const isListening = engineState.sourceType === 'mic' || engineState.isPlaying;

  const handleSelectNav = (tab: WorkspaceTab) => {
    onSelectTab(tab);
    onCloseMobile?.();
  };

  return (
    <aside
      aria-label="Workspace navigation and live telemetry"
      className={`bg-surface text-text flex flex-col select-none overflow-y-auto ${
        isMobileDrawer
          ? 'w-[300px] max-w-[85vw] h-full border-r border-border'
          : 'w-full lg:w-[276px] shrink-0 border-r border-border lg:h-screen lg:sticky lg:top-0'
      }`}
    >
      {/* 1. Brand Wordmark & Utility Controls */}
      <div className="px-4 h-16 border-b border-border flex items-center justify-between gap-2 shrink-0">
        <SpectraLogo size="md" />

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            id="btn-sidebar-theme-toggle"
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="w-10 h-10 rounded-xl hover:bg-surface-2 text-text-muted hover:text-text flex items-center justify-center cursor-pointer transition-colors duration-150 active:scale-[0.97]"
          >
            {isDark ? <Sun className="w-4 h-4 stroke-[1.5]" /> : <Moon className="w-4 h-4 stroke-[1.5]" />}
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenSettings('color');
              onCloseMobile?.();
            }}
            id="btn-sidebar-open-settings-top"
            aria-label="Open instrument settings"
            title="Settings"
            className="w-10 h-10 rounded-xl hover:bg-surface-2 text-text-muted hover:text-text flex items-center justify-center cursor-pointer transition-colors duration-150 active:scale-[0.97]"
          >
            <Settings className="w-4 h-4 stroke-[1.5]" />
          </button>

          {isMobileDrawer && onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="w-10 h-10 rounded-xl hover:bg-surface-2 text-text-muted hover:text-text flex items-center justify-center cursor-pointer transition-colors duration-150 active:scale-[0.97]"
            >
              <X className="w-4 h-4 stroke-[1.5]" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Primary Workspace Navigation */}
      <nav aria-label="Primary workspace views" className="p-3 border-b border-border flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              id={`sidebar-tab-${item.id}`}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] px-3 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors duration-150 cursor-pointer whitespace-nowrap active:scale-[0.98] ${
                isActive
                  ? 'bg-accent-soft text-accent'
                  : 'text-text-muted hover:text-text hover:bg-surface-2'
              }`}
            >
              <Icon className="w-4 h-4 stroke-[1.5] shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 3. Live Input Control Section (Flat separation, no nested cards) */}
      <div className="px-4 py-4 border-b border-border flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {engineState.micActive && (
              <span
                className="w-2 h-2 rounded-full bg-success shrink-0"
                aria-hidden="true"
              />
            )}
            <span className="text-xs font-medium text-text truncate">
              {engineState.sourceType === 'mic'
                ? engineState.micActive
                  ? 'Live Microphone'
                  : 'Mic Standby'
                : engineState.sourceType === 'sample'
                ? 'Demo Signal'
                : engineState.sourceType === 'file'
                ? 'Audio File'
                : 'Stream Input'}
            </span>
          </div>

          <span className="text-xs font-mono tabular-nums text-text-muted shrink-0">
            {metrics.fps} fps
          </span>
        </div>

        {engineState.isBluetoothConnected && (
          <div className="flex items-center gap-1.5 text-xs text-accent truncate">
            <Bluetooth className="w-3.5 h-3.5 stroke-[1.5] shrink-0" />
            <span className="truncate">
              {engineState.bluetoothDeviceName || 'Bluetooth Audio Input'}
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => enableMicrophone(engineState.selectedDeviceId || undefined)}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 cursor-pointer transition-colors duration-150 whitespace-nowrap active:scale-[0.97] ${
              engineState.sourceType === 'mic' && engineState.micActive
                ? 'bg-success-soft border-success/30 text-success'
                : 'bg-accent text-accent-fg border-transparent hover:bg-accent-hover'
            }`}
          >
            <Mic className="w-3.5 h-3.5 stroke-[1.5] shrink-0" />
            <span>{engineState.micActive ? 'Mic Live' : 'Enable Mic'}</span>
          </button>

          <button
            type="button"
            onClick={toggleMicMonitoring}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 cursor-pointer transition-colors duration-150 whitespace-nowrap active:scale-[0.97] ${
              engineState.micMonitoring
                ? 'bg-warning-soft border-warning/30 text-warning'
                : 'bg-surface-2 hover:bg-border text-text-muted hover:text-text border-border'
            }`}
            title="Toggle live speaker pass-through monitoring"
          >
            {engineState.micMonitoring ? (
              <Volume2 className="w-3.5 h-3.5 stroke-[1.5] shrink-0" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 stroke-[1.5] shrink-0" />
            )}
            <span>{engineState.micMonitoring ? 'Monitor On' : 'Monitor Off'}</span>
          </button>
        </div>

        {engineState.micError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-danger-soft border border-danger/25 text-danger text-xs flex flex-col gap-2"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 stroke-[1.5] shrink-0 mt-0.5" />
              <span className="leading-snug">{engineState.micError}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => enableMicrophone(engineState.selectedDeviceId || undefined)}
                className="px-2.5 py-1.5 rounded-lg bg-surface text-text text-xs font-medium border border-border hover:bg-surface-2 cursor-pointer transition-colors"
              >
                Retry Mic
              </button>
              {loadSampleTrack && (
                <button
                  type="button"
                  onClick={() => loadSampleTrack('synthwave')}
                  className="px-2.5 py-1.5 rounded-lg bg-surface text-text-muted hover:text-text text-xs font-medium border border-border cursor-pointer transition-colors"
                >
                  Demo Audio
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 4. Compact Tabular Telemetry Section */}
      <div className="px-4 py-4 border-b border-border flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-text-muted">Peak Frequency</span>
          <div
            role="group"
            aria-label="Frequency weighting"
            className="flex items-center gap-0.5 bg-surface-2 p-0.5 rounded-lg border border-border"
          >
            {(['Z', 'A', 'C'] as FrequencyWeighting[]).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWeighting(w)}
                className={`px-2 py-1 rounded-md text-xs font-mono font-medium cursor-pointer transition-colors duration-150 ${
                  currentWeighting === w
                    ? 'bg-surface text-text shadow-xs'
                    : 'text-text-muted hover:text-text'
                }`}
                title={`Switch to ${w}-Weighting`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        {/* Fixed-geometry primary peak readout */}
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-mono tabular-nums font-semibold text-text tracking-tight whitespace-nowrap">
              {metrics.peakFrequencyHz > 16 ? metrics.peakFrequencyFormatted : '0.0 Hz'}
            </span>
            <span className="text-xs font-mono tabular-nums font-medium text-accent whitespace-nowrap">
              {metrics.peakFrequencyHz > 16 ? metrics.peakNoteName : '---'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-text-muted">
            <span>{metrics.peakFrequencyHz > 16 ? `${metrics.prominenceDb} dBFS` : '-100 dBFS'}</span>
            <span aria-hidden="true">·</span>
            <span>
              {metrics.distortion?.isToneDetected
                ? `${metrics.distortion.thdPercent}% THD`
                : `Floor ${profile.noiseFloorDb} dB`}
            </span>
          </div>
        </div>

        {/* 3-Column Tabular Readouts */}
        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border">
          <div>
            <div className="text-[11px] text-text-muted">RMS ({weightingUnit})</div>
            <div className="text-sm font-mono tabular-nums font-semibold text-text mt-0.5">
              {metrics.rmsDb}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-text-muted">Peak dBFS</div>
            <div className="text-sm font-mono tabular-nums font-semibold text-text mt-0.5">
              {metrics.peakDb}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-text-muted">Crest</div>
            <div className="text-sm font-mono tabular-nums font-semibold text-text mt-0.5">
              +{metrics.crestFactorDb} dB
            </div>
          </div>
        </div>

        {/* 4-Band Live Energy Bars */}
        <div className="flex flex-col gap-2.5 pt-3 border-t border-border">
          {bands.map((b) => (
            <div key={b.label} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-text-muted truncate">{b.label}</span>
                <span className="font-mono tabular-nums font-medium text-text w-10 text-right">
                  {b.value}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-surface-2 rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent rounded-full transition-all duration-100"
                  style={{ width: `${Math.min(100, Math.max(0, b.value))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Footer Utility Actions */}
      <div className="p-4 mt-auto flex flex-col gap-2">
        <button
          type="button"
          onClick={startCalibration}
          disabled={isCalibrating || !isListening}
          id="btn-sidebar-calibrate"
          className={`min-h-[40px] w-full px-3 rounded-xl text-xs font-medium border flex items-center justify-between gap-2 transition-colors duration-150 cursor-pointer active:scale-[0.98] ${
            isCalibrating
              ? 'bg-warning-soft border-warning/30 text-warning'
              : 'bg-surface-2 hover:bg-border border-border text-text'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          <span className="flex items-center gap-2 truncate">
            <RefreshCw className={`w-3.5 h-3.5 stroke-[1.5] shrink-0 ${isCalibrating ? 'animate-spin' : ''}`} />
            <span className="truncate">
              {isCalibrating
                ? `Calibrating (${profile.calibrationProgress}%)`
                : 'Calibrate Room Floor'}
            </span>
          </span>
          <span className="text-[11px] font-mono text-text-muted shrink-0">
            {profile.isCalibrated ? 'Ready' : '3s'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenSettings('color');
            onCloseMobile?.();
          }}
          id="btn-sidebar-open-color-settings"
          className="min-h-[40px] w-full px-3 rounded-xl bg-surface-2 hover:bg-border border border-border text-xs font-medium text-text flex items-center justify-between gap-2 cursor-pointer transition-colors duration-150 active:scale-[0.98]"
        >
          <span className="flex items-center gap-2 truncate">
            <Palette className="w-3.5 h-3.5 stroke-[1.5] text-accent shrink-0" />
            <span className="truncate">Color Map &amp; Audio</span>
          </span>
          <span className="text-[11px] font-mono text-text-muted shrink-0">
            {activeColorPreset.name.split(' ')[0]}
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onOpenGuide();
              onCloseMobile?.();
            }}
            id="btn-sidebar-guide"
            className="min-h-[40px] px-3 rounded-xl bg-surface hover:bg-surface-2 border border-border text-xs font-medium text-text-muted hover:text-text flex items-center justify-center gap-1.5 cursor-pointer transition-colors duration-150 whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 stroke-[1.5] shrink-0" />
            <span>Guide</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenReport();
              onCloseMobile?.();
            }}
            id="btn-sidebar-report"
            className="min-h-[40px] px-3 rounded-xl bg-surface hover:bg-surface-2 border border-border text-xs font-medium text-text-muted hover:text-text flex items-center justify-center gap-1.5 cursor-pointer transition-colors duration-150 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 stroke-[1.5] shrink-0" />
            <span>Audit Report</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
