import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { VisualizerSettings, AiNoiseDetectionResult, WorkspaceTab } from './types';
import { useAudioEngine } from './hooks/useAudioEngine';
import { useNoiseBaseline } from './hooks/useNoiseBaseline';
import { useTheme } from './hooks/useTheme';
import { Sidebar } from './components/Sidebar';
import { SpectraLogo } from './components/SpectraLogo';
import { SettingsDrawer } from './components/SettingsDrawer';
import { CanvasVisualizer } from './components/CanvasVisualizer';
import { AudioControls } from './components/AudioControls';
import { VisualizerControls } from './components/VisualizerControls';
import { EqualizerPanel } from './components/EqualizerPanel';
import { NoiseBaselineMonitor } from './components/NoiseBaselineMonitor';
import { AcousticGuide } from './components/AcousticGuide';
import { ReportExporter } from './components/ReportExporter';
import { AudioMeters } from './components/AudioMeters';
import { DropZone } from './components/DropZone';
import { SoundTimelineProfiler } from './components/SoundTimelineProfiler';
import { AcousticRoomRt60 } from './components/AcousticRoomRt60';
import { HarmonicTuner } from './components/HarmonicTuner';
import { EventAnomalyLog } from './components/EventAnomalyLog';
import { UrlAudioAnalyzer } from './components/UrlAudioAnalyzer';
import { FrequencyToolsPanel } from './components/FrequencyToolsPanel';
import { StudioRecorder } from './components/StudioRecorder';
import { AiNoiseDetector } from './components/AiNoiseDetector';
import { TranscriptionPanel } from './components/TranscriptionPanel';
import {
  Menu,
  Mic,
  Settings,
  FileText,
  AlertCircle,
  Sun,
  Moon,
} from 'lucide-react';

const TAB_TITLES: Record<WorkspaceTab, { title: string; subtitle: string }> = {
  live: {
    title: 'Visualizer & Room Calibration',
    subtitle: 'Real-time FFT spectrum, pitch harmonics, ambient floor, and RT60 decay',
  },
  tools: {
    title: 'Frequency Workbench & RTA',
    subtitle: 'Precision signal generator, sweep oscillator, ISO 1/3-octave RTA, and bandpass isolator',
  },
  media: {
    title: 'Media & Stream Analyzer',
    subtitle: 'Inspect local lossless/compressed audio files, streams, and logged transient events',
  },
  recorder: {
    title: 'Studio WAV Recorder',
    subtitle: 'Lossless 32-bit float and 16-bit PCM capture with cue markers and normalization',
  },
  ai: {
    title: 'AI Acoustic Lab',
    subtitle: 'Multimodal sound classification, speech transcription, and room diagnostics',
  },
};

export default function App() {
  const { mode: themeMode, isDark, setThemeMode, toggleTheme } = useTheme();

  const [settings, setSettings] = useState<VisualizerSettings>({
    mode: 'bars',
    fftSize: 2048,
    smoothing: 0.8,
    minDecibels: -90,
    maxDecibels: -10,
    showHzScale: true,
    showDbGrid: true,
    showPeaks: true,
    colorPresetId: 'spectra',
    customGradient: {
      start: '#7C4A10',
      middle: '#E5A93C',
      end: '#F7DFAB',
      peak: '#FFF9EC',
    },
    useCustomGradient: false,
    sensitivity: 1.0,
    logScale: true,
    reactiveColors: true,
    beatPulseAnimation: false,
    fillOpacity: 0.6,
    barSpacing: 3,
    barWidthMultiplier: 1.0,
    zoomPreset: 'full',
    minFreqHz: 20,
    maxFreqHz: 20000,
    spectrogramColorMap: 'spectra',
  });

  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<'color' | 'mic' | 'audio'>('color');
  const [latestAiResult, setLatestAiResult] = useState<AiNoiseDetectionResult | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('live');

  const updateSettings = useCallback((partial: Partial<VisualizerSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const openSettingsDrawer = useCallback((section: 'color' | 'mic' | 'audio' = 'color') => {
    setSettingsSection(section);
    setIsSettingsOpen(true);
  }, []);

  const {
    engineState,
    metrics,
    play,
    pause,
    seek,
    setVolume,
    toggleMute,
    setEq,
    setPlaybackRate,
    setPan,
    loadSampleTrack,
    loadAudioFile,
    loadAudioFromUrl,
    enableMicrophone,
    toggleMicMonitoring,
    getFrequencyData,
    getFloatFrequencyData,
    getTimeDomainData,
    weighting,
    setWeighting,
    signalGenState,
    startSignalGen,
    stopSignalGen,
    updateSignalGen,
    isolatorState,
    updateIsolator,
    getAudioContext,
    getMasterStream,
    getMicStream,
    loadedFile,
  } = useAudioEngine(settings);

  const {
    profile,
    isCalibrating,
    startCalibration,
    resetTransients,
    setTransientSensitivity,
  } = useNoiseBaseline(
    getFrequencyData,
    metrics,
    engineState.sourceType === 'mic' || engineState.isPlaying
  );

  // Start with procedural sample track so the visualizer has active signal immediately
  useEffect(() => {
    if (activeTab === 'media' && engineState.sourceType !== 'file' && engineState.sourceType !== 'url') {
      loadSampleTrack('synthwave');
    } else if (
      activeTab === 'live' &&
      !engineState.micActive &&
      engineState.sourceType !== 'mic' &&
      !engineState.isPlaying
    ) {
      loadSampleTrack('synthwave');
    }
  }, [activeTab]);

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!isMobileNavOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileNavOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMobileNavOpen]);

  const currentTabMeta = TAB_TITLES[activeTab];

  return (
    <MotionConfig reducedMotion="user">
      <DropZone onFileDrop={loadAudioFile}>
        <div className="min-h-screen bg-bg text-text font-sans antialiased flex flex-col lg:flex-row selection:bg-accent selection:text-accent-fg">
          {/* Desktop Persistent Left Sidebar */}
          <div className="hidden lg:block shrink-0">
            <Sidebar
              engineState={engineState}
              metrics={metrics}
              settings={settings}
              weighting={weighting}
              setWeighting={setWeighting}
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              enableMicrophone={enableMicrophone}
              toggleMicMonitoring={toggleMicMonitoring}
              loadSampleTrack={loadSampleTrack}
              profile={profile}
              isCalibrating={isCalibrating}
              startCalibration={startCalibration}
              onOpenSettings={openSettingsDrawer}
              onOpenGuide={() => setIsGuideOpen(true)}
              onOpenReport={() => setIsReportOpen(true)}
              isDark={isDark}
              onToggleTheme={toggleTheme}
            />
          </div>

          {/* Mobile Compact Sticky Header (<= 56px, well within 15% mobile sticky cap) */}
          <header className="lg:hidden sticky top-0 z-30 h-14 px-3 glass-panel border-b border-border safe-top flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(true)}
                aria-label="Open navigation menu"
                className="w-11 h-11 rounded-xl hover:bg-surface-2 text-text flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <Menu className="w-5 h-5 stroke-[1.5]" />
              </button>
              <SpectraLogo size="sm" />
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                className="w-10 h-10 rounded-xl hover:bg-surface-2 text-text-muted hover:text-text flex items-center justify-center cursor-pointer transition-colors"
              >
                {isDark ? <Sun className="w-4 h-4 stroke-[1.5]" /> : <Moon className="w-4 h-4 stroke-[1.5]" />}
              </button>
              <button
                type="button"
                onClick={() => enableMicrophone(engineState.selectedDeviceId || undefined)}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  engineState.micActive
                    ? 'bg-success-soft text-success border border-success/30'
                    : 'bg-accent text-accent-fg hover:bg-accent-hover'
                }`}
              >
                <Mic className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>{engineState.micActive ? 'Mic Live' : 'Enable Mic'}</span>
              </button>
            </div>
          </header>

          {/* Mobile Slide-Over Navigation Sheet */}
          <AnimatePresence>
            {isMobileNavOpen && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Mobile navigation"
                className="lg:hidden fixed inset-0 z-50 flex"
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="fixed inset-0 bg-black/55 backdrop-blur-sm"
                  onClick={() => setIsMobileNavOpen(false)}
                />
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '-100%' }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-10 h-full"
                >
                  <Sidebar
                    engineState={engineState}
                    metrics={metrics}
                    settings={settings}
                    weighting={weighting}
                    setWeighting={setWeighting}
                    activeTab={activeTab}
                    onSelectTab={setActiveTab}
                    enableMicrophone={enableMicrophone}
                    toggleMicMonitoring={toggleMicMonitoring}
                    loadSampleTrack={loadSampleTrack}
                    profile={profile}
                    isCalibrating={isCalibrating}
                    startCalibration={startCalibration}
                    onOpenSettings={openSettingsDrawer}
                    onOpenGuide={() => setIsGuideOpen(true)}
                    onOpenReport={() => setIsReportOpen(true)}
                    isDark={isDark}
                    onToggleTheme={toggleTheme}
                    isMobileDrawer
                    onCloseMobile={() => setIsMobileNavOpen(false)}
                  />
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Primary Main Content Area */}
          <div className="flex-1 min-w-0 flex flex-col">
            <div className="max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col gap-6 flex-1 safe-bottom">
              {/* Contextual Workspace Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-text">
                    {currentTabMeta.title}
                  </h1>
                  <p className="text-xs sm:text-sm text-text-muted mt-0.5">
                    {currentTabMeta.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {activeTab === 'ai' ? (
                    <button
                      type="button"
                      onClick={() => setIsReportOpen(true)}
                      id="btn-open-audit-from-ai"
                      className="min-h-[40px] px-4 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap active:scale-[0.97]"
                    >
                      <FileText className="w-4 h-4 stroke-[1.5]" />
                      <span>Acoustic Audit Report</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        openSettingsDrawer(activeTab === 'recorder' ? 'mic' : 'audio')
                      }
                      className="min-h-[40px] px-3.5 rounded-xl bg-surface hover:bg-surface-2 border border-border text-text text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap active:scale-[0.97]"
                    >
                      <Settings className="w-4 h-4 stroke-[1.5] text-text-muted" />
                      <span>
                        {activeTab === 'recorder' ? 'Mic Settings' : 'Audio & EQ'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Microphone Permission Notice Banner */}
              {engineState.micError && (
                <div
                  role="alert"
                  className="bg-danger-soft border border-danger/25 rounded-xl px-4 py-3 text-xs text-danger flex items-center justify-between gap-3 flex-wrap"
                >
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 stroke-[1.5] shrink-0" />
                    <span>{engineState.micError}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => enableMicrophone(engineState.selectedDeviceId || undefined)}
                      className="min-h-[36px] px-3 rounded-lg bg-surface text-text text-xs font-medium border border-border hover:bg-surface-2 cursor-pointer transition-colors"
                    >
                      Enable Mic
                    </button>
                    <button
                      type="button"
                      onClick={() => loadSampleTrack('synthwave')}
                      className="min-h-[36px] px-3 rounded-lg bg-surface text-text-muted hover:text-text text-xs font-medium border border-border cursor-pointer transition-colors"
                    >
                      Demo Audio
                    </button>
                  </div>
                </div>
              )}

              {/* 1. Primary Focal Anchor: Real-Time Spectrum / Oscilloscope / Spectrogram */}
              <CanvasVisualizer
                settings={settings}
                getFrequencyData={getFrequencyData}
                getTimeDomainData={getTimeDomainData}
                metrics={metrics}
                isPlaying={engineState.isPlaying}
                sampleRate={getAudioContext()?.sampleRate || 44100}
              />

              {/* 2. Visualizer Mode & Scope Calibration Controls */}
              <VisualizerControls
                settings={settings}
                updateSettings={updateSettings}
                onOpenSettings={openSettingsDrawer}
              />

              {/* 3. Workspace View Content with Smooth Composited Transition */}
              <main className="flex flex-col gap-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="flex flex-col gap-6"
                  >
                    {/* VIEW 1: VISUALIZER & ROOM CALIBRATION */}
                    {activeTab === 'live' && (
                      <>
                        <AudioMeters
                          metrics={metrics}
                          weighting={weighting}
                          setWeighting={setWeighting}
                        />

                        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                          <div className="xl:col-span-6 flex flex-col gap-6">
                            <HarmonicTuner
                              metrics={metrics}
                              getFrequencyData={getFrequencyData}
                              sampleRate={getAudioContext()?.sampleRate || 44100}
                            />
                            <SoundTimelineProfiler
                              metrics={metrics}
                              isListening={engineState.sourceType === 'mic' || engineState.isPlaying}
                              getFrequencyData={getFrequencyData}
                            />
                          </div>

                          <div className="xl:col-span-6 flex flex-col gap-6">
                            <NoiseBaselineMonitor
                              profile={profile}
                              metrics={metrics}
                              isCalibrating={isCalibrating}
                              startCalibration={startCalibration}
                              resetTransients={resetTransients}
                              setTransientSensitivity={setTransientSensitivity}
                              isListening={engineState.sourceType === 'mic' || engineState.isPlaying}
                            />
                            <AcousticRoomRt60
                              metrics={metrics}
                              isListening={engineState.sourceType === 'mic' || engineState.isPlaying}
                              getFrequencyData={getFrequencyData}
                              sampleRate={getAudioContext()?.sampleRate || 44100}
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {/* VIEW 2: PRECISION FREQUENCY WORKBENCH & RTA */}
                    {activeTab === 'tools' && (
                      <>
                        <FrequencyToolsPanel
                          signalGenState={signalGenState}
                          startSignalGen={startSignalGen}
                          stopSignalGen={stopSignalGen}
                          updateSignalGen={updateSignalGen}
                          isolatorState={isolatorState}
                          updateIsolator={updateIsolator}
                          getFrequencyData={getFrequencyData}
                          getFloatFrequencyData={getFloatFrequencyData}
                          metrics={metrics}
                          sampleRate={getAudioContext()?.sampleRate || 44100}
                        />

                        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                          <div className="xl:col-span-6">
                            <HarmonicTuner
                              metrics={metrics}
                              getFrequencyData={getFrequencyData}
                              sampleRate={getAudioContext()?.sampleRate || 44100}
                            />
                          </div>
                          <div className="xl:col-span-6">
                            <EqualizerPanel
                              engineState={engineState}
                              setEq={setEq}
                              setPlaybackRate={setPlaybackRate}
                              setPan={setPan}
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {/* VIEW 3: MEDIA FILE & STREAM ANALYZER */}
                    {activeTab === 'media' && (
                      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                        <div className="xl:col-span-6 flex flex-col gap-6">
                          <AudioControls
                            engineState={engineState}
                            play={play}
                            pause={pause}
                            seek={seek}
                            setVolume={setVolume}
                            toggleMute={toggleMute}
                            loadSampleTrack={loadSampleTrack}
                            loadAudioFile={loadAudioFile}
                            enableMicrophone={enableMicrophone}
                            toggleMicMonitoring={toggleMicMonitoring}
                          />
                          <UrlAudioAnalyzer
                            engineState={engineState}
                            loadAudioFromUrl={loadAudioFromUrl}
                            loadSampleTrack={loadSampleTrack}
                            enableMicrophone={enableMicrophone}
                            play={play}
                            pause={pause}
                          />
                        </div>

                        <div className="xl:col-span-6 flex flex-col gap-6">
                          <HarmonicTuner
                            metrics={metrics}
                            getFrequencyData={getFrequencyData}
                            sampleRate={getAudioContext()?.sampleRate || 44100}
                          />
                          <EventAnomalyLog
                            metrics={metrics}
                            currentTime={engineState.currentTime}
                            isPlaying={engineState.isPlaying}
                          />
                        </div>
                      </div>
                    )}

                    {/* VIEW 4: STUDIO WAV RECORDER */}
                    {activeTab === 'recorder' && (
                      <StudioRecorder
                        getMasterStream={getMasterStream}
                        getMicStream={getMicStream}
                        getAudioContext={getAudioContext}
                        enableMicrophone={enableMicrophone}
                        loadAudioFile={loadAudioFile}
                      />
                    )}

                    {/* VIEW 5: AI ACOUSTIC LAB */}
                    {activeTab === 'ai' && (
                      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                        <div className="xl:col-span-6 flex flex-col gap-6">
                          <AiNoiseDetector
                            engineState={engineState}
                            metrics={metrics}
                            profile={profile}
                            enableMicrophone={enableMicrophone}
                            getMicStream={getMicStream}
                            getMasterStream={getMasterStream}
                            onDetectResult={setLatestAiResult}
                          />
                        </div>
                        <div className="xl:col-span-6 flex flex-col gap-6">
                          <TranscriptionPanel
                            engineState={engineState}
                            loadedFile={loadedFile}
                            getMicStream={getMicStream}
                            getMasterStream={getMasterStream}
                            enableMicrophone={enableMicrophone}
                          />
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </main>
            </div>
          </div>

          {/* Slide-Out Settings Drawer */}
          <SettingsDrawer
            isOpen={isSettingsOpen}
            initialSection={settingsSection}
            onClose={() => setIsSettingsOpen(false)}
            settings={settings}
            updateSettings={updateSettings}
            engineState={engineState}
            metrics={metrics}
            enableMicrophone={enableMicrophone}
            toggleMicMonitoring={toggleMicMonitoring}
            weighting={weighting}
            setWeighting={setWeighting}
            profile={profile}
            isCalibrating={isCalibrating}
            startCalibration={startCalibration}
            resetTransients={resetTransients}
            setTransientSensitivity={setTransientSensitivity}
            setVolume={setVolume}
            toggleMute={toggleMute}
            setEq={setEq}
            setPlaybackRate={setPlaybackRate}
            setPan={setPan}
            themeMode={themeMode}
            setThemeMode={setThemeMode}
          />

          {/* Interactive Acoustic Diagnostic Guide Modal */}
          <AcousticGuide isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />

          {/* Exportable Sound Audit Report Modal */}
          <ReportExporter
            metrics={metrics}
            profile={profile}
            latestAiResult={latestAiResult}
            isOpen={isReportOpen}
            onClose={() => setIsReportOpen(false)}
          />
        </div>
      </DropZone>
    </MotionConfig>
  );
}
