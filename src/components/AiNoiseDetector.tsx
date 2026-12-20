import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Sparkles,
  Mic,
  RefreshCw,
  History,
  AlertCircle,
  Radio,
  Volume2,
  AudioWaveform,
} from 'lucide-react';
import {
  AudioEngineState,
  AudioMetrics,
  AiNoiseDetectionResult,
  NoiseBaselineProfile,
} from '../types';

interface AiNoiseDetectorProps {
  engineState: AudioEngineState;
  metrics: AudioMetrics;
  profile?: NoiseBaselineProfile;
  enableMicrophone: () => void;
  getMicStream?: () => MediaStream | null;
  getMasterStream?: () => MediaStream | null;
  onDetectResult?: (result: AiNoiseDetectionResult) => void;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        const parts = reader.result.split(',');
        if (parts[1]) {
          resolve(parts[1]);
          return;
        }
      }
      reject(new Error('Failed to encode audio stream to base64.'));
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio clip.'));
    reader.readAsDataURL(blob);
  });
}

export const AiNoiseDetector: React.FC<AiNoiseDetectorProps> = ({
  engineState,
  metrics,
  profile,
  enableMicrophone,
  getMicStream,
  getMasterStream,
  onDetectResult,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [autoMode, setAutoMode] = useState(false);
  const [captureSource, setCaptureSource] = useState<'mic' | 'master'>('mic');
  const [latestResult, setLatestResult] = useState<AiNoiseDetectionResult | null>(null);
  const [history, setHistory] = useState<AiNoiseDetectionResult[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recordProgress, setRecordProgress] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const autoIntervalRef = useRef<number | null>(null);
  const progressIntervalRef = useRef<number | null>(null);
  const isBusyRef = useRef(false);

  const metricsRef = useRef(metrics);
  metricsRef.current = metrics;

  const profileRef = useRef(profile);
  profileRef.current = profile;

  useEffect(() => {
    if (!engineState.micActive && engineState.isPlaying && captureSource === 'mic') {
      setCaptureSource('master');
    }
  }, [engineState.micActive, engineState.isPlaying, captureSource]);

  useEffect(() => {
    return () => {
      if (progressIntervalRef.current !== null) {
        window.clearInterval(progressIntervalRef.current);
      }
      if (autoIntervalRef.current !== null) {
        window.clearInterval(autoIntervalRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const captureAndClassify = useCallback(async () => {
    if (isBusyRef.current) return;
    isBusyRef.current = true;
    setErrorMsg(null);

    let activeStream: MediaStream | null = null;
    let localStreamCreated = false;

    try {
      if (captureSource === 'master' && getMasterStream) {
        activeStream = getMasterStream();
      } else if (captureSource === 'mic' && getMicStream) {
        activeStream = getMicStream();
      }

      if (!activeStream || activeStream.getAudioTracks().length === 0) {
        if (captureSource === 'mic') {
          try {
            activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            localStreamCreated = true;
          } catch {
            if (getMasterStream && getMasterStream()) {
              activeStream = getMasterStream();
              setCaptureSource('master');
            } else {
              throw new Error(
                'Microphone access is unavailable. Click Enable Mic or switch to Master Output.'
              );
            }
          }
        } else if (getMasterStream && getMasterStream()) {
          activeStream = getMasterStream();
        } else {
          throw new Error('No active audio source found. Play a track or enable your microphone.');
        }
      }

      if (!activeStream || activeStream.getAudioTracks().length === 0) {
        throw new Error('No audio track available for capture.');
      }

      audioChunksRef.current = [];

      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        mimeType = 'audio/webm;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        mimeType = 'audio/mp4';
      } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
        mimeType = 'audio/ogg';
      }

      const mediaRecorder = new MediaRecorder(activeStream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      setIsRecording(true);
      setRecordProgress(0);
      mediaRecorder.start(100);

      const startTime = Date.now();
      const recordDurationMs = 2200;

      progressIntervalRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startTime;
        const pct = Math.min(100, Math.round((elapsed / recordDurationMs) * 100));
        setRecordProgress(pct);
        if (elapsed >= recordDurationMs && progressIntervalRef.current !== null) {
          window.clearInterval(progressIntervalRef.current);
          progressIntervalRef.current = null;
        }
      }, 50);

      await new Promise<void>((resolve) => {
        window.setTimeout(() => resolve(), recordDurationMs);
      });

      if (mediaRecorder.state !== 'inactive') {
        await new Promise<void>((resolve) => {
          mediaRecorder.onstop = () => resolve();
          mediaRecorder.stop();
        });
      }

      if (localStreamCreated && activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }

      setIsRecording(false);
      setIsAnalyzing(true);

      const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
      const base64Audio = await blobToBase64(audioBlob);

      const currentMetrics = metricsRef.current;
      const currentProfile = profileRef.current;

      const response = await fetch('/api/classify-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64Audio,
          mimeType,
          spectralMetrics: {
            peakHz: currentMetrics.peakFrequencyHz,
            peakNote: currentMetrics.peakNoteName,
            prominenceDb: currentMetrics.prominenceDb,
            rmsDb: currentMetrics.rmsDb,
            weighting: currentMetrics.weighting,
            crestFactorDb: currentMetrics.crestFactorDb,
            spectralCentroidHz: currentMetrics.spectralCentroidHz,
            thdPercent: currentMetrics.distortion?.thdPercent,
            subBass: currentMetrics.subBass,
            bass: currentMetrics.bass,
            mid: currentMetrics.mid,
            treble: currentMetrics.treble,
            noiseFloorDb: currentProfile?.noiseFloorDb,
            snrDb: currentProfile?.snrDb,
            transientCount: currentProfile?.transientCount,
          },
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Server responded with status ${response.status}`);
      }

      const data = await response.json();
      if (data.success && data.detection) {
        const result: AiNoiseDetectionResult = {
          ...data.detection,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        };
        setLatestResult(result);
        setHistory((prev) => [result, ...prev.slice(0, 9)]);
        onDetectResult?.(result);
      } else {
        throw new Error('Unexpected response format from acoustic classifier.');
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to classify audio stream.');
    } finally {
      if (progressIntervalRef.current !== null) {
        window.clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
      setIsRecording(false);
      setIsAnalyzing(false);
      isBusyRef.current = false;
    }
  }, [captureSource, getMasterStream, getMicStream, onDetectResult]);

  useEffect(() => {
    if (autoMode) {
      captureAndClassify();
      autoIntervalRef.current = window.setInterval(() => {
        captureAndClassify();
      }, 7500);
    } else if (autoIntervalRef.current !== null) {
      window.clearInterval(autoIntervalRef.current);
      autoIntervalRef.current = null;
    }

    return () => {
      if (autoIntervalRef.current !== null) {
        window.clearInterval(autoIntervalRef.current);
        autoIntervalRef.current = null;
      }
    };
  }, [autoMode, captureAndClassify]);

  const isSourceActive =
    captureSource === 'mic'
      ? engineState.micActive
      : engineState.isPlaying || Boolean(getMasterStream && getMasterStream() !== null);

  return (
    <section
      aria-label="Acoustic sound classifier"
      className="bg-surface border border-border rounded-xl p-4 sm:p-6 flex flex-col gap-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-text">
            Acoustic Sound Classifier
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            Multimodal signature classification, psychoacoustics, and corrective EQ guidance
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div
            role="group"
            aria-label="Classification audio source"
            className="inline-flex rounded-xl bg-surface-2 p-1 border border-border text-xs"
          >
            <button
              type="button"
              onClick={() => setCaptureSource('mic')}
              className={`min-h-[34px] px-3 rounded-lg font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                captureSource === 'mic'
                  ? 'bg-surface text-text shadow-xs'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              <Mic className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Mic</span>
            </button>
            <button
              type="button"
              onClick={() => setCaptureSource('master')}
              className={`min-h-[34px] px-3 rounded-lg font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                captureSource === 'master'
                  ? 'bg-surface text-text shadow-xs'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Master</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAutoMode(!autoMode)}
            id="btn-toggle-auto-noise-ai"
            className={`min-h-[42px] px-3 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap active:scale-[0.97] ${
              autoMode
                ? 'bg-accent-soft border-accent-border text-accent'
                : 'bg-surface-2 border-border text-text-muted hover:text-text'
            }`}
          >
            <Radio className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>{autoMode ? 'Auto On' : 'Auto Off'}</span>
          </button>
        </div>
      </div>

      {/* Inactive Mic Prompt */}
      {!isSourceActive && captureSource === 'mic' && (
        <div className="bg-surface-2/70 border border-border rounded-xl p-3.5 text-xs text-text-muted flex items-center justify-between gap-3 flex-wrap">
          <span>
            Microphone is on standby. Enable it for ambient room analysis or switch to Master Output.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={enableMicrophone}
              className="min-h-[36px] px-3 rounded-lg bg-accent text-accent-fg font-medium cursor-pointer hover:bg-accent-hover transition-colors"
            >
              Enable Mic
            </button>
            <button
              type="button"
              onClick={() => setCaptureSource('master')}
              className="min-h-[36px] px-3 rounded-lg bg-surface border border-border text-text font-medium cursor-pointer hover:bg-surface-2 transition-colors"
            >
              Use Master
            </button>
          </div>
        </div>
      )}

      {/* Primary Action Row */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={captureAndClassify}
          disabled={isRecording || isAnalyzing}
          id="btn-guess-mic-noise-now"
          className={`min-h-[44px] flex-1 px-4 rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed ${
            isRecording
              ? 'bg-danger-soft border border-danger/30 text-danger'
              : 'bg-accent hover:bg-accent-hover text-accent-fg'
          }`}
        >
          <Sparkles className="w-4 h-4 stroke-[1.5] shrink-0" />
          <span>
            {isRecording
              ? `Capturing ${captureSource === 'mic' ? 'Microphone' : 'Master'} (${recordProgress}%)`
              : isAnalyzing
              ? 'Analyzing Acoustic Signature...'
              : `Classify ${captureSource === 'mic' ? 'Live Microphone' : 'Master Audio'}`}
          </span>
        </button>

        {(latestResult || history.length > 0 || errorMsg) && (
          <button
            type="button"
            onClick={() => {
              setLatestResult(null);
              setHistory([]);
              setErrorMsg(null);
            }}
            id="btn-clear-ai-history"
            aria-label="Clear classification results"
            title="Clear results"
            className="w-11 h-11 rounded-xl bg-surface-2 border border-border text-text-muted hover:text-text flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <RefreshCw className="w-4 h-4 stroke-[1.5]" />
          </button>
        )}
      </div>

      {/* Capture Progress Bar */}
      {isRecording && (
        <div className="w-full bg-surface-2 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-danger h-full transition-all duration-75"
            style={{ width: `${recordProgress}%` }}
          />
        </div>
      )}

      {/* Inline Error State */}
      {errorMsg && (
        <div
          role="alert"
          className="bg-danger-soft border border-danger/25 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-danger"
        >
          <AlertCircle className="w-4 h-4 stroke-[1.5] shrink-0 mt-0.5" />
          <div>{errorMsg}</div>
        </div>
      )}

      {/* Loading Skeleton (Matches Final Result Geometry) */}
      {isAnalyzing && (
        <div className="pt-4 border-t border-border flex flex-col gap-4" aria-busy="true">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-2 flex-1">
              <div className="h-3 w-32 rounded skeleton-shimmer" />
              <div className="h-6 w-52 rounded skeleton-shimmer" />
            </div>
            <div className="h-6 w-20 rounded skeleton-shimmer" />
          </div>
          <div className="h-4 w-full rounded skeleton-shimmer" />
          <div className="h-4 w-5/6 rounded skeleton-shimmer" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-10 rounded-lg skeleton-shimmer" />
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!isAnalyzing && !latestResult && !errorMsg && (
        <div className="py-8 px-4 border border-dashed border-border rounded-xl flex flex-col items-center justify-center text-center gap-2.5">
          <AudioWaveform className="w-7 h-7 stroke-[1.5] text-text-muted" />
          <p className="text-xs text-text-muted max-w-sm leading-relaxed">
            Capture a 2.2-second sample to identify sound sources, measure psychoacoustic traits, and receive corrective EQ guidance.
          </p>
        </div>
      )}

      {/* Populated Classification Result */}
      {!isAnalyzing && latestResult && (
        <div className="pt-4 border-t border-border flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-text-muted">
                <span>{latestResult.category}</span>
                {latestResult.timestamp && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{latestResult.timestamp}</span>
                  </>
                )}
              </div>
              <h4 className="text-lg font-semibold text-text capitalize mt-0.5">
                {latestResult.primarySound}
              </h4>
            </div>

            <div className="text-right shrink-0">
              <div className="text-sm font-mono tabular-nums font-semibold text-accent">
                {latestResult.confidence}% match
              </div>
              <div className="w-24 bg-surface-2 rounded-full h-1.5 mt-1.5 overflow-hidden">
                <div
                  className="bg-accent h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(5, latestResult.confidence))}%` }}
                />
              </div>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-text leading-relaxed">
            {latestResult.description}
          </p>

          {latestResult.acousticCharacteristics && (
            <div className="text-xs text-text-muted leading-relaxed">
              <span className="font-medium text-text">Signature: </span>
              {latestResult.acousticCharacteristics}
            </div>
          )}

          {/* Psychoacoustic Profile */}
          {latestResult.psychoacoustics && (
            <div className="pt-4 border-t border-border flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-text">Psychoacoustic Profile</span>
                <span className="font-mono tabular-nums text-text-muted">
                  {latestResult.psychoacoustics.soundPurity} ·{' '}
                  {latestResult.psychoacoustics.perceivedLoudnessLufs} LUFS
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {[
                  { label: 'Sharpness', val: latestResult.psychoacoustics.sharpnessScore },
                  { label: 'Brightness', val: latestResult.psychoacoustics.brightnessScore },
                  { label: 'Warmth', val: latestResult.psychoacoustics.warmthScore },
                  { label: 'Harshness', val: latestResult.psychoacoustics.harshnessScore },
                ].map((metric) => (
                  <div key={metric.label} className="flex flex-col gap-1.5">
                    <div className="flex justify-between">
                      <span className="text-text-muted">{metric.label}</span>
                      <span className="font-mono tabular-nums font-medium text-text">
                        {metric.val}%
                      </span>
                    </div>
                    <div className="w-full bg-surface-2 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-accent h-full rounded-full"
                        style={{ width: `${Math.min(100, Math.max(0, metric.val))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Remediation Recommendations */}
          {latestResult.recommendedFixes && (
            <div className="pt-4 border-t border-border grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="bg-surface-2/60 p-3 rounded-xl">
                <span className="font-semibold text-text block mb-1">EQ Filtering</span>
                <span className="text-text-muted leading-relaxed">
                  {latestResult.recommendedFixes.eqAction}
                </span>
              </div>
              <div className="bg-surface-2/60 p-3 rounded-xl">
                <span className="font-semibold text-text block mb-1">Room Treatment</span>
                <span className="text-text-muted leading-relaxed">
                  {latestResult.recommendedFixes.roomTreatment}
                </span>
              </div>
              <div className="bg-surface-2/60 p-3 rounded-xl">
                <span className="font-semibold text-text block mb-1">Hardware / Gain</span>
                <span className="text-text-muted leading-relaxed">
                  {latestResult.recommendedFixes.hardwareFix}
                </span>
              </div>
            </div>
          )}

          {/* Secondary Candidates */}
          {latestResult.top2OtherNoises && latestResult.top2OtherNoises.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-text-muted flex-wrap">
              <span className="font-medium text-text">Also considered:</span>
              <span>{latestResult.top2OtherNoises.join(' · ')}</span>
            </div>
          )}
        </div>
      )}

      {/* Classification History */}
      {history.length > 1 && (
        <div className="pt-4 border-t border-border flex flex-col gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-text-muted">
            <History className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Recent Classifications</span>
          </div>
          <div className="flex flex-col divide-y divide-border max-h-40 overflow-y-auto">
            {history.slice(1).map((item, index) => (
              <div
                key={`${item.timestamp}-${index}`}
                className="flex items-center justify-between py-2 text-xs gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium text-text capitalize truncate">
                    {item.primarySound}
                  </span>
                  <span aria-hidden="true" className="text-text-muted">·</span>
                  <span className="text-text-muted shrink-0">{item.category}</span>
                </div>
                <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
                  <span className="text-accent font-medium">{item.confidence}%</span>
                  <span className="text-text-muted">{item.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
