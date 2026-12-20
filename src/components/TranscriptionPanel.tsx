import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  Square,
  FileText,
  Upload,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Download,
  Trash2,
  Volume2,
} from 'lucide-react';
import { AudioEngineState } from '../types';

interface TranscriptionPanelProps {
  engineState: AudioEngineState;
  loadedFile: File | null;
  getMicStream?: () => MediaStream | null;
  getMasterStream?: () => MediaStream | null;
  enableMicrophone?: () => void;
}

function readBlobAsBase64(blobOrFile: Blob | File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.split(',')[1];
      if (!base64) {
        reject(new Error('Failed to encode audio payload to base64.'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Unable to read audio data.'));
    reader.readAsDataURL(blobOrFile);
  });
}

export const TranscriptionPanel: React.FC<TranscriptionPanelProps> = ({
  loadedFile,
  getMicStream,
  getMasterStream,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcription, setTranscription] = useState<string | null>(null);
  const [sourceType, setSourceType] = useState<'mic' | 'master'>('master');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const handleTranscription = async (blobOrFile: Blob | File) => {
    setIsTranscribing(true);
    setError(null);

    try {
      const base64data = await readBlobAsBase64(blobOrFile);
      const cleanMime = (blobOrFile.type || 'audio/webm').split(';')[0].trim();

      const response = await fetch('/api/transcribe-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64data,
          mimeType: cleanMime,
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Server responded with status ${response.status}`);
      }

      const data = await response.json();
      if (data.success && typeof data.transcription === 'string') {
        setTranscription(data.transcription);
      } else {
        throw new Error(data.error || 'Failed to transcribe audio.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred during transcription.');
    } finally {
      setIsTranscribing(false);
    }
  };

  const startRecording = async () => {
    setError(null);
    setTranscription(null);

    let stream: MediaStream | null = null;
    let localStreamCreated = false;

    try {
      if (sourceType === 'master' && getMasterStream) {
        stream = getMasterStream();
      } else if (sourceType === 'mic' && getMicStream) {
        stream = getMicStream();
      }

      if (!stream || stream.getAudioTracks().length === 0) {
        if (sourceType === 'mic') {
          try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            localStreamCreated = true;
          } catch {
            if (getMasterStream && getMasterStream()) {
              stream = getMasterStream();
              setSourceType('master');
            } else {
              throw new Error(
                'Microphone stream is unavailable. Enable your microphone or switch to Master.'
              );
            }
          }
        } else if (getMasterStream && getMasterStream()) {
          stream = getMasterStream();
        } else {
          throw new Error('No active audio playback found. Start playback or switch to Mic.');
        }
      }

      if (!stream || stream.getAudioTracks().length === 0) {
        throw new Error('No active audio tracks found in stream.');
      }

      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        mimeType = 'audio/webm;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        mimeType = 'audio/mp4';
      } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
        mimeType = 'audio/ogg';
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        if (localStreamCreated && stream) {
          stream.getTracks().forEach((t) => t.stop());
        }
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        await handleTranscription(audioBlob);
      };

      mediaRecorder.start(200);
      setIsRecording(true);
      setRecordSeconds(0);

      timerRef.current = window.setInterval(() => {
        setRecordSeconds((sec) => sec + 1);
      }, 1000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Recording is unavailable in this environment.');
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleDirectFileTranscription = async () => {
    if (!loadedFile) {
      setError('No audio file is currently loaded. Drop or upload an audio file first.');
      return;
    }
    setTranscription(null);
    await handleTranscription(loadedFile);
  };

  const copyTranscription = () => {
    if (!transcription) return;
    navigator.clipboard.writeText(transcription);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const downloadTranscription = () => {
    if (!transcription) return;
    const blob = new Blob([transcription], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    try {
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Audio_Transcript_${Date.now()}.txt`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  return (
    <section
      aria-label="Audio transcription and speech analyzer"
      className="bg-surface border border-border rounded-xl p-4 sm:p-6 flex flex-col gap-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-text">
            Audio Transcription &amp; Speech Log
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            Timestamped speech-to-text and non-verbal acoustic event tagging
          </p>
        </div>

        {isRecording && (
          <div className="flex items-center gap-2 text-xs font-mono tabular-nums font-medium text-danger shrink-0">
            <span className="w-2 h-2 rounded-full bg-danger" aria-hidden="true" />
            <span>Recording {recordSeconds}s</span>
          </div>
        )}
      </div>

      {/* Capture Options */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Live Stream Column */}
        <div className="bg-surface-2/60 p-4 rounded-xl flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold text-text">Live Stream Capture</h4>

              <div className="inline-flex rounded-lg bg-surface p-0.5 border border-border text-xs">
                <button
                  type="button"
                  onClick={() => setSourceType('mic')}
                  disabled={isRecording}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                    sourceType === 'mic'
                      ? 'bg-accent-soft text-accent'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  <Mic className="w-3 h-3 stroke-[1.5]" />
                  <span>Mic</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSourceType('master')}
                  disabled={isRecording}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                    sourceType === 'master'
                      ? 'bg-accent-soft text-accent'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  <Volume2 className="w-3 h-3 stroke-[1.5]" />
                  <span>Master</span>
                </button>
              </div>
            </div>

            <p className="text-xs text-text-muted leading-relaxed">
              Capture {sourceType === 'mic' ? 'live microphone audio' : 'active master playback'} to generate a timestamped transcript.
            </p>
          </div>

          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              disabled={isTranscribing}
              id="btn-start-transcription-recording"
              className="min-h-[42px] w-full px-3 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg font-medium text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98]"
            >
              <Mic className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Start Capture</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              id="btn-stop-transcription-recording"
              className="min-h-[42px] w-full px-3 rounded-xl bg-danger-soft border border-danger/35 text-danger font-medium text-xs flex items-center justify-center gap-2 hover:bg-danger/20 transition-colors cursor-pointer active:scale-[0.98]"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Stop &amp; Transcribe ({recordSeconds}s)</span>
            </button>
          )}
        </div>

        {/* Direct File Column */}
        <div className="bg-surface-2/60 p-4 rounded-xl flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-semibold text-text">Uploaded Audio File</h4>
            {loadedFile ? (
              <div className="text-xs text-success flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 stroke-[1.5] shrink-0" />
                <span className="font-medium truncate">{loadedFile.name}</span>
                <span className="text-text-muted font-mono tabular-nums shrink-0">
                  ({(loadedFile.size / 1024 / 1024).toFixed(2)} MB)
                </span>
              </div>
            ) : (
              <p className="text-xs text-text-muted leading-relaxed">
                Drop any WAV, MP3, WebM, OGG, or M4A file onto the window to transcribe it directly.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleDirectFileTranscription}
            disabled={isTranscribing || isRecording || !loadedFile}
            id="btn-transcribe-file-direct"
            className="min-h-[42px] w-full px-3 rounded-xl bg-surface hover:bg-surface-2 border border-border text-text font-medium text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98]"
          >
            <Upload className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Transcribe Loaded File</span>
          </button>
        </div>
      </div>

      {/* Inline Error Banner */}
      {error && (
        <div
          role="alert"
          className="bg-danger-soft border border-danger/25 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-danger"
        >
          <AlertCircle className="w-4 h-4 stroke-[1.5] shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      {/* Output Section */}
      <div className="pt-4 border-t border-border flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-text">Transcript</span>

          {transcription && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={copyTranscription}
                id="btn-copy-transcription"
                className="min-h-[34px] px-2.5 rounded-lg bg-surface-2 hover:bg-border border border-border text-xs font-medium text-text flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-success" />
                ) : (
                  <Copy className="w-3.5 h-3.5 stroke-[1.5]" />
                )}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                type="button"
                onClick={downloadTranscription}
                id="btn-download-transcription"
                className="min-h-[34px] px-2.5 rounded-lg bg-surface-2 hover:bg-border border border-border text-xs font-medium text-text flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Save .txt</span>
              </button>

              <button
                type="button"
                onClick={() => setTranscription(null)}
                id="btn-clear-transcription"
                aria-label="Clear transcript"
                className="w-9 h-9 rounded-lg bg-surface-2 hover:bg-danger-soft border border-border text-text-muted hover:text-danger flex items-center justify-center cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
              </button>
            </div>
          )}
        </div>

        <div className="bg-surface-2/50 border border-border rounded-xl p-4 min-h-[144px] flex flex-col">
          {isTranscribing ? (
            <div className="flex flex-col gap-2.5 py-1" aria-busy="true">
              <div className="h-3.5 w-24 rounded skeleton-shimmer" />
              <div className="h-4 w-full rounded skeleton-shimmer" />
              <div className="h-4 w-11/12 rounded skeleton-shimmer" />
              <div className="h-4 w-3/4 rounded skeleton-shimmer" />
            </div>
          ) : transcription ? (
            <div className="text-xs sm:text-sm text-text leading-relaxed whitespace-pre-wrap">
              {transcription}
            </div>
          ) : (
            <div className="m-auto flex flex-col items-center gap-2 text-center py-4">
              <FileText className="w-7 h-7 stroke-[1.5] text-text-muted" />
              <p className="text-xs text-text-muted max-w-sm leading-relaxed">
                Record a live snippet or transcribe a loaded file to inspect speech timestamps and acoustic cues.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
