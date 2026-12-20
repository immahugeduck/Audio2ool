import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Download,
  FileText,
  Copy,
  Check,
  FileCode,
  Sparkles,
  X,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import {
  AudioMetrics,
  NoiseBaselineProfile,
  AiNoiseDetectionResult,
  AcousticDiagnosticReport,
} from '../types';
import { SpectraLogo } from './SpectraLogo';

interface ReportExporterProps {
  metrics: AudioMetrics;
  profile: NoiseBaselineProfile;
  latestAiResult: AiNoiseDetectionResult | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ReportExporter: React.FC<ReportExporterProps> = ({
  metrics,
  profile,
  latestAiResult,
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [aiReport, setAiReport] = useState<AcousticDiagnosticReport | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const timestamp = new Date().toLocaleString();

  const buildReportMarkdown = () => {
    let md = `# Acoustic Sound Audit Report
**Generated:** ${timestamp}
**Application:** Spectra Lab Audio Analysis Suite

---

## 1. Spectral & Audio Telemetry Metrics
- **Peak Prominent Frequency:** ${metrics.peakFrequencyFormatted || `${metrics.peakFrequencyHz} Hz`} (${metrics.peakNoteName})
- **Peak Prominence Level:** ${metrics.prominenceDb || metrics.peakDb} dBFS
- **Spectral Centroid:** ${metrics.spectralCentroidHz || 'N/A'} Hz
- **RMS Volume Level:** ${metrics.rmsDb} dBFS (Weighting: ${metrics.weighting || 'Z'})
- **Instantaneous Peak Level:** ${metrics.peakDb} dBFS
- **Crest Factor:** +${metrics.crestFactorDb} dB
- **Sub-Bass (20–60 Hz):** ${metrics.subBass}%
- **Bass (60–250 Hz):** ${metrics.bass}%
- **Midrange (250 Hz–4 kHz):** ${metrics.mid}%
- **Treble (4–20 kHz):** ${metrics.treble}%
- **Harmonic Distortion (THD):** ${metrics.distortion?.isToneDetected ? `${metrics.distortion.thdPercent}% (${metrics.distortion.thdDb} dB)` : 'Broadband / Inharmonic'}
- **Analyzer Frame Rate:** ${metrics.fps} fps

---

## 2. Ambient Noise Baseline & Transient Audit
- **Calibration Status:** ${profile.isCalibrated ? `Calibrated (${profile.lastCalibratedTime || 'Active'})` : 'Uncalibrated (Real-Time Estimate)'}
- **Measured Noise Floor:** ${profile.noiseFloorDb} dBFS
- **Signal-to-Noise Ratio (SNR):** +${profile.snrDb} dB
- **Noise Criteria Rating:** ${profile.noiseCriteriaRating}
- **Dominant Noise Band:** ${profile.dominantNoiseBand}
- **Impulsive Transients Detected:** ${profile.transientCount}${profile.transientsPerMin ? ` (${profile.transientsPerMin} events/min)` : ''}

---

## 3. Acoustic Sound Classification
${
  latestAiResult
    ? `- **Primary Sound:** ${latestAiResult.primarySound}
- **Category:** ${latestAiResult.category}
- **Confidence:** ${latestAiResult.confidence}%
- **Description:** ${latestAiResult.description}
${latestAiResult.acousticCharacteristics ? `- **Acoustic Signature:** ${latestAiResult.acousticCharacteristics}` : ''}`
    : '*No sound classification recorded during this session.*'
}`;

    if (aiReport) {
      md += `

---

## 4. AI Acoustic Consultation
- **Overall Rating:** ${aiReport.overallRating}
- **Executive Summary:** ${aiReport.summary}

### Room Resonance & Modes
- **Resonant Frequencies:** ${aiReport.roomModesAnalysis.resonantPeakFrequencies.join(', ')}
- **Room Analysis:** ${aiReport.roomModesAnalysis.roomProblemSummary}
- **Bass Trapping:** ${aiReport.roomModesAnalysis.bassTrappingAdvice}

### Corrective EQ Blueprint
| Type | Frequency (Hz) | Q Factor | Gain (dB) | Rationale |
|------|----------------|----------|-----------|-----------|
${aiReport.correctiveEqBlueprint.suggestedFilters
  .map(
    (f) =>
      `| ${f.type.toUpperCase()} | ${f.frequencyHz} Hz | ${f.q} | ${f.gainDb > 0 ? `+${f.gainDb}` : f.gainDb} dB | ${f.reason} |`
  )
  .join('\n')}

### Prioritized Remediation Steps
${aiReport.actionableRemediationSteps.map((step, idx) => `${idx + 1}. ${step}`).join('\n')}`;
    }

    return md.trim();
  };

  const reportText = buildReportMarkdown();

  const buildConsultationPrompt = () =>
    `Please analyze this Acoustic Sound Audit Report:

1. Evaluate the dominant frequency (${metrics.peakFrequencyFormatted || `${metrics.peakFrequencyHz} Hz`}), RMS levels, and noise floor (${profile.noiseFloorDb} dBFS).
2. Interpret the Noise Criteria (${profile.noiseCriteriaRating}), SNR (+${profile.snrDb} dB), and transient count (${profile.transientCount}).
3. Prescribe concrete room acoustic treatment and corrective EQ filters.

--- REPORT ---
${reportText}`;

  const handleGenerateAiConsultation = async () => {
    setIsGeneratingAi(true);
    setAiError(null);

    try {
      const response = await fetch('/api/diagnose-acoustics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportMarkdown: reportText,
          telemetry: { metrics, profile, latestAiResult },
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Server responded with status ${response.status}`);
      }

      const data = await response.json();
      if (data.success && data.report) {
        setAiReport(data.report);
      } else {
        throw new Error('Failed to parse diagnostic report.');
      }
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate acoustic diagnosis.');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(buildConsultationPrompt());
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const triggerDownload = (content: string, mime: string, filename: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    try {
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  const downloadMarkdown = () => {
    triggerDownload(reportText, 'text/markdown;charset=utf-8;', `Acoustic_Sound_Audit_${Date.now()}.md`);
  };

  const downloadJson = () => {
    const data = {
      reportType: 'ACOUSTIC_SOUND_AUDIT',
      timestamp,
      metrics,
      profile,
      aiNoiseResult: latestAiResult,
      consultation: aiReport,
    };
    triggerDownload(JSON.stringify(data, null, 2), 'application/json', `Acoustic_Sound_Audit_${Date.now()}.json`);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(reportText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-exporter-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 bg-surface border border-border rounded-[20px] max-w-4xl w-full shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <SpectraLogo size="sm" showWordmark={false} />
                <div className="min-w-0">
                  <h3 id="report-exporter-title" className="text-base font-semibold text-text truncate">
                    Acoustic Audit &amp; Diagnostic Report
                  </h3>
                  <p className="text-xs text-text-muted mt-0.5 truncate">
                    Spectral telemetry snapshot, room noise criteria, and corrective EQ consultation
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                id="btn-close-report-modal"
                aria-label="Close report modal"
                className="w-10 h-10 rounded-xl bg-surface-2 hover:bg-border border border-border text-text-muted hover:text-text flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <X className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            {/* AI Consultation Action Bar */}
            <div className="px-6 py-3.5 border-b border-border bg-surface-2/50 flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <span className="text-xs font-semibold text-text block">
                  AI Acoustic Consultation
                </span>
                <span className="text-xs text-text-muted">
                  Diagnose room resonance modes, SNR headroom, and prescriptive EQ filters
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleGenerateAiConsultation}
                  disabled={isGeneratingAi}
                  id="btn-run-gemini-consultation"
                  className="min-h-[40px] px-4 rounded-xl text-xs font-medium bg-accent hover:bg-accent-hover text-accent-fg flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-50 active:scale-[0.97]"
                >
                  <Sparkles className="w-4 h-4 stroke-[1.5]" />
                  <span>
                    {isGeneratingAi
                      ? 'Evaluating Acoustics...'
                      : aiReport
                      ? 'Re-Run Consultation'
                      : 'Generate Consultation'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="min-h-[40px] px-3 rounded-xl text-xs font-medium bg-surface hover:bg-surface-2 border border-border text-text flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {copiedPrompt ? (
                    <Check className="w-3.5 h-3.5 text-success" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 stroke-[1.5] text-text-muted" />
                  )}
                  <span>{copiedPrompt ? 'Copied' : 'Copy Prompt'}</span>
                </button>
              </div>
            </div>

            {/* Error Alert */}
            {aiError && (
              <div
                role="alert"
                className="mx-6 mt-4 bg-danger-soft border border-danger/25 rounded-xl p-3 text-xs text-danger flex items-start gap-2"
              >
                <ShieldAlert className="w-4 h-4 stroke-[1.5] shrink-0 mt-0.5" />
                <div>{aiError}</div>
              </div>
            )}

            {/* Skeleton Loader while generating */}
            {isGeneratingAi && (
              <div className="mx-6 mt-4 p-4 rounded-xl border border-border bg-surface-2/40 flex flex-col gap-3" aria-busy="true">
                <div className="flex justify-between">
                  <div className="h-4 w-44 rounded skeleton-shimmer" />
                  <div className="h-4 w-28 rounded skeleton-shimmer" />
                </div>
                <div className="h-4 w-full rounded skeleton-shimmer" />
                <div className="h-4 w-4/5 rounded skeleton-shimmer" />
              </div>
            )}

            {/* Consultation Result */}
            {!isGeneratingAi && aiReport && (
              <div className="mx-6 mt-4 bg-surface-2/50 border border-border rounded-xl p-4 flex flex-col gap-4 max-h-72 overflow-y-auto">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 stroke-[1.5] text-success" />
                    <span className="text-xs font-semibold text-text">Space Evaluation</span>
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      aiReport.overallRating.includes('Optimal')
                        ? 'text-success'
                        : aiReport.overallRating.includes('Good')
                        ? 'text-accent'
                        : 'text-warning'
                    }`}
                  >
                    {aiReport.overallRating}
                  </span>
                </div>

                <p className="text-xs text-text leading-relaxed">{aiReport.summary}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="font-semibold text-text block mb-1">Room Modes &amp; Resonance</span>
                    <p className="text-text-muted leading-relaxed">
                      {aiReport.roomModesAnalysis.roomProblemSummary}
                    </p>
                    {aiReport.roomModesAnalysis.resonantPeakFrequencies.length > 0 && (
                      <div className="mt-1.5 font-mono tabular-nums text-accent text-[11px]">
                        {aiReport.roomModesAnalysis.resonantPeakFrequencies.join(' · ')}
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="font-semibold text-text block mb-1">Noise Floor &amp; Headroom</span>
                    <p className="text-text-muted leading-relaxed">
                      {aiReport.noiseFloorAndDynamicRange.noiseFloorAssessment}
                    </p>
                    <p className="text-text-muted mt-1 leading-relaxed">
                      {aiReport.noiseFloorAndDynamicRange.snrQuality}
                    </p>
                  </div>
                </div>

                {aiReport.correctiveEqBlueprint.suggestedFilters.length > 0 && (
                  <div className="pt-3 border-t border-border">
                    <span className="text-xs font-semibold text-text block mb-2">
                      Corrective EQ Blueprint
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {aiReport.correctiveEqBlueprint.suggestedFilters.map((f, idx) => (
                        <div key={idx} className="bg-surface p-2.5 rounded-lg border border-border text-xs">
                          <div className="flex justify-between font-mono tabular-nums font-medium text-text">
                            <span className="uppercase">{f.type}</span>
                            <span>{f.frequencyHz} Hz</span>
                            <span className={f.gainDb < 0 ? 'text-accent' : 'text-success'}>
                              {f.gainDb > 0 ? `+${f.gainDb}` : f.gainDb} dB
                            </span>
                          </div>
                          <span className="text-[11px] text-text-muted block mt-1 leading-snug">
                            {f.reason} (Q {f.q})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {aiReport.actionableRemediationSteps.length > 0 && (
                  <div className="pt-3 border-t border-border text-xs">
                    <span className="font-semibold text-text block mb-1.5">Remediation Steps</span>
                    <ul className="space-y-1.5 text-text-muted">
                      {aiReport.actionableRemediationSteps.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 stroke-[1.5] text-success shrink-0 mt-0.5" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Report Preview */}
            <div className="p-6 overflow-y-auto flex-1 font-mono text-xs text-text-muted whitespace-pre-wrap leading-relaxed">
              {reportText}
            </div>

            {/* Footer Export Actions */}
            <div className="px-6 py-4 border-t border-border bg-surface-2/40 flex items-center justify-between gap-3 flex-wrap">
              <button
                type="button"
                onClick={handleCopy}
                id="btn-copy-report"
                className="min-h-[40px] px-4 rounded-xl text-xs font-medium bg-surface border border-border hover:bg-surface-2 text-text flex items-center gap-2 cursor-pointer transition-colors"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-success" />
                ) : (
                  <Copy className="w-4 h-4 stroke-[1.5] text-text-muted" />
                )}
                <span>{copied ? 'Copied Report' : 'Copy Markdown'}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={downloadJson}
                  id="btn-download-report-json"
                  className="min-h-[40px] px-4 rounded-xl text-xs font-medium bg-surface border border-border hover:bg-surface-2 text-text flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <FileCode className="w-4 h-4 stroke-[1.5] text-text-muted" />
                  <span>Export JSON</span>
                </button>

                <button
                  type="button"
                  onClick={downloadMarkdown}
                  id="btn-download-report-md"
                  className="min-h-[40px] px-4 rounded-xl text-xs font-medium bg-accent hover:bg-accent-hover text-accent-fg flex items-center gap-2 cursor-pointer transition-colors active:scale-[0.97]"
                >
                  <Download className="w-4 h-4 stroke-[1.5]" />
                  <span>Download Markdown</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
