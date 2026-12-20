import React, { useRef, useEffect, useState, useCallback } from 'react';
import { VisualizerSettings, AudioMetrics, SpectrogramColorMap, TIME_DOMAIN_MODES } from '../types';
import { COLOR_PRESETS, getPresetById, createCanvasGradient, getPeakColor } from '../utils/colorGradients';
import { 
  frequencyToRatio, 
  ratioToFrequency, 
  frequencyToBin, 
  binToFrequency,
  getBinForRatio, 
  getMagnitudeForRatio 
} from '../utils/frequencyTools';
import { frequencyToNote } from '../utils/audioPresets';
import { 
  Maximize2, 
  Minimize2, 
  Camera, 
  Sparkles, 
  Pin, 
  RefreshCw, 
  Layers, 
  Plus, 
  Trash2, 
  Eye, 
  EyeOff, 
  X
} from 'lucide-react';

interface SpectrumLayer {
  id: string;
  name: string;
  data: Uint8Array;
  color: string;
  timestamp: string;
  visible: boolean;
}

const blendHexColors = (color1: string, color2: string, ratio: number): string => {
  ratio = Math.max(0, Math.min(1, ratio));
  const c1 = color1.startsWith('#') ? color1.slice(1) : color1;
  const c2 = color2.startsWith('#') ? color2.slice(1) : color2;
  
  const r1 = parseInt(c1.substring(0, 2), 16) || 0;
  const g1 = parseInt(c1.substring(2, 4), 16) || 0;
  const b1 = parseInt(c1.substring(4, 6), 16) || 0;
  
  const r2 = parseInt(c2.substring(0, 2), 16) || 0;
  const g2 = parseInt(c2.substring(2, 4), 16) || 0;
  const b2 = parseInt(c2.substring(4, 6), 16) || 0;
  
  const r = Math.round(r1 + (r2 - r1) * ratio);
  const g = Math.round(g1 + (g2 - g1) * ratio);
  const b = Math.round(b1 + (b2 - b1) * ratio);
  
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
};

/**
 * Scientific Perceptual Colormap Transfer Function for 2D Spectrogram & 3D Waterfall
 */
const mapSpectrogramColor = (tRaw: number, colormap: SpectrogramColorMap = 'spectra'): [number, number, number] => {
  const t = Math.max(0, Math.min(1, tRaw));

  if (colormap === 'spectra') {
    // Signature Spectra Gold: Obsidian -> Burnished Bronze -> Signal Gold -> Warm Ivory
    if (t < 0.25) {
      const u = t / 0.25;
      return [
        Math.round(9 + 58 * u),
        Math.round(10 + 30 * u),
        Math.round(13 + 3 * u),
      ];
    } else if (t < 0.6) {
      const u = (t - 0.25) / 0.35;
      return [
        Math.round(67 + 162 * u),
        Math.round(40 + 129 * u),
        Math.round(16 + 44 * u),
      ];
    } else if (t < 0.85) {
      const u = (t - 0.6) / 0.25;
      return [
        Math.round(229 + 18 * u),
        Math.round(169 + 54 * u),
        Math.round(60 + 111 * u),
      ];
    } else {
      const u = (t - 0.85) / 0.15;
      return [
        Math.round(247 + 8 * u),
        Math.round(223 + 26 * u),
        Math.round(171 + 65 * u),
      ];
    }
  }

  if (colormap === 'viridis') {
    // ISO Perceptually Uniform Viridis: Deep Purple -> Blue -> Teal -> Green -> Yellow
    if (t < 0.25) {
      const u = t / 0.25;
      return [Math.round(68 + (59 - 68) * u), Math.round(1 + (82 - 1) * u), Math.round(84 + (139 - 84) * u)];
    } else if (t < 0.5) {
      const u = (t - 0.25) / 0.25;
      return [Math.round(59 + (33 - 59) * u), Math.round(82 + (145 - 82) * u), Math.round(139 + (140 - 139) * u)];
    } else if (t < 0.75) {
      const u = (t - 0.5) / 0.25;
      return [Math.round(33 + (94 - 33) * u), Math.round(145 + (201 - 145) * u), Math.round(140 + (98 - 140) * u)];
    } else {
      const u = (t - 0.75) / 0.25;
      return [Math.round(94 + (253 - 94) * u), Math.round(201 + (231 - 201) * u), Math.round(98 + (37 - 98) * u)];
    }
  }

  if (colormap === 'inferno') {
    // High-contrast laboratory Inferno: Black -> Dark Purple -> Crimson -> Orange -> Bright Yellow
    if (t < 0.25) {
      const u = t / 0.25;
      return [Math.round(4 + 83 * u), Math.round(3 + 13 * u), Math.round(20 + 87 * u)];
    } else if (t < 0.5) {
      const u = (t - 0.25) / 0.25;
      return [Math.round(87 + 99 * u), Math.round(16 + 39 * u), Math.round(107 - 21 * u)];
    } else if (t < 0.75) {
      const u = (t - 0.5) / 0.25;
      return [Math.round(186 + 63 * u), Math.round(55 + 85 * u), Math.round(86 - 76 * u)];
    } else {
      const u = (t - 0.75) / 0.25;
      return [Math.round(249 + 6 * u), Math.round(140 + 115 * u), Math.round(10 + 154 * u)];
    }
  }

  if (colormap === 'magma') {
    // Magma Acoustic: Obsidian -> Indigo -> Magenta -> Coral -> Pale Yellow
    if (t < 0.25) {
      const u = t / 0.25;
      return [Math.round(5 + 75 * u), Math.round(4 + 14 * u), Math.round(24 + 98 * u)];
    } else if (t < 0.5) {
      const u = (t - 0.25) / 0.25;
      return [Math.round(80 + 105 * u), Math.round(18 + 37 * u), Math.round(122 + 3 * u)];
    } else if (t < 0.75) {
      const u = (t - 0.5) / 0.25;
      return [Math.round(185 + 66 * u), Math.round(55 + 80 * u), Math.round(125 - 30 * u)];
    } else {
      const u = (t - 0.75) / 0.25;
      return [Math.round(251 + 4 * u), Math.round(135 + 118 * u), Math.round(95 + 105 * u)];
    }
  }

  if (colormap === 'matrix') {
    // Phosphor CRT Sonar Green
    if (t < 0.15) {
      const u = t / 0.15;
      return [2, Math.round(8 + 35 * u), Math.round(6 + 15 * u)];
    } else if (t < 0.7) {
      const u = (t - 0.15) / 0.55;
      return [Math.round(10 + 30 * u), Math.round(43 + 185 * u), Math.round(21 + 60 * u)];
    } else {
      const u = (t - 0.7) / 0.3;
      return [Math.round(40 + 190 * u), Math.round(228 + 27 * u), Math.round(81 + 140 * u)];
    }
  }

  // Default: 'thermal' (Navy -> Cyan -> Gold -> Hot Pink)
  if (t < 0.1) {
    return [Math.floor(9 + t * 100), Math.floor(13 + t * 100), Math.floor(22 + t * 300)];
  } else if (t < 0.4) {
    return [Math.floor((t - 0.1) * 3 * 30), Math.floor(100 + (t - 0.1) * 3 * 155), 210];
  } else if (t < 0.75) {
    return [255, Math.floor(160 + (t - 0.4) * 2.8 * 95), Math.floor(30 + (t - 0.4) * 2.8 * 80)];
  } else {
    return [255, Math.floor(255 - (t - 0.75) * 4 * 180), Math.floor(200 + (t - 0.75) * 4 * 55)];
  }
};

const LAYER_COLORS = [
  '#E5A93C', // Signal Gold
  '#34C785', // Emerald
  '#60A5FA', // Cobalt
  '#F472B6', // Rose
  '#A78BFA', // Violet
  '#F97316', // Copper
];

interface CanvasVisualizerProps {
  settings: VisualizerSettings;
  getFrequencyData: () => Uint8Array;
  getTimeDomainData: () => Uint8Array;
  metrics: AudioMetrics;
  isPlaying: boolean;
  sampleRate?: number;
  getFloatFrequencyData?: () => Float32Array;
  getFloatTimeDomainData?: () => Float32Array;
  getStereoTimeData?: () => { left: Float32Array; right: Float32Array } | null;
}

export const CanvasVisualizer: React.FC<CanvasVisualizerProps> = ({
  settings,
  getFrequencyData,
  getTimeDomainData,
  metrics,
  isPlaying,
  sampleRate = 44100,
  getFloatFrequencyData,
  getFloatTimeDomainData,
  getStereoTimeData,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoverStateRef = useRef<{ active: boolean; x: number; y: number } | null>(null);

  // Offscreen canvas for Spectrogram Waterfall scrolling
  const spectrogramCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // History buffer for 3D Waterfall & Spectrogram Rainfall depth
  const waterfallHistoryRef = useRef<Uint8Array[]>([]);

  // Peak hold array for frequency bars
  const peakValuesRef = useRef<number[]>([]);
  const peakHoldTimeRef = useRef<number[]>([]);

  // Peak hold array for smooth curve modes
  const curvePeakValuesRef = useRef<number[]>([]);
  const curvePeakHoldTimeRef = useRef<number[]>([]);

  // Particles for curve / radial mode
  const particlesRef = useRef<{ x: number; y: number; vx: number; vy: number; size: number; alpha: number; color: string }[]>([]);

  // Beat Detection Algorithm Refs
  const bassHistoryRef = useRef<number[]>([]);
  const lastBeatTimeRef = useRef<number>(0);
  const beatScaleRef = useRef<number>(1.0);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  // Custom interactive features
  const [infinitePeakHold, setInfinitePeakHold] = useState(false);
  const [savedLayers, setSavedLayers] = useState<SpectrumLayer[]>([]);
  const [showLayersManager, setShowLayersManager] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => current === msg ? null : current);
    }, 2000);
  };

  // Capture current frequency spectrum as reference overlay layer
  const captureCurrentLayer = () => {
    const freqData = getFrequencyData();
    if (!freqData || freqData.length === 0) {
      showToast('No frequency data to capture');
      return;
    }

    // Capture clone of current data
    const dataClone = new Uint8Array(freqData);

    const newLayer: SpectrumLayer = {
      id: `layer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: `Ref Spectrum ${savedLayers.length + 1}`,
      data: dataClone,
      color: LAYER_COLORS[savedLayers.length % LAYER_COLORS.length],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      visible: true,
    };

    setSavedLayers((prev) => [...prev, newLayer]);
    setShowLayersManager(true);
    showToast('Reference layer captured!');
  };

  // Reset absolute peak holds to zero
  const resetPeaks = () => {
    peakValuesRef.current = peakValuesRef.current.map(() => 0);
    curvePeakValuesRef.current = curvePeakValuesRef.current.map(() => 0);
    showToast('Peak values cleared');
  };

  // Layer manipulation utilities
  const renameLayer = (id: string, newName: string) => {
    setSavedLayers((prev) =>
      prev.map((layer) => (layer.id === id ? { ...layer, name: newName } : layer))
    );
  };

  const changeLayerColor = (id: string, color: string) => {
    setSavedLayers((prev) =>
      prev.map((layer) => (layer.id === id ? { ...layer, color } : layer))
    );
  };

  const toggleLayerVisibility = (id: string) => {
    setSavedLayers((prev) =>
      prev.map((layer) => (layer.id === id ? { ...layer, visible: !layer.visible } : layer))
    );
  };

  const deleteLayer = (id: string) => {
    setSavedLayers((prev) => prev.filter((layer) => layer.id !== id));
  };

  // Initialize spectrogram offscreen canvas
  useEffect(() => {
    if (!spectrogramCanvasRef.current) {
      spectrogramCanvasRef.current = document.createElement('canvas');
      spectrogramCanvasRef.current.width = 1000;
      spectrogramCanvasRef.current.height = 500;
    }
  }, []);

  // Fullscreen Handler
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Screenshot capture function
  const exportSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `spectrum-analyzer-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.png`;
    link.href = dataUrl;
    link.click();

    showToast('High-res PNG frame exported!');
  };

  // Main Render Loop
  useEffect(() => {
    let animationFrameId: number;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    // Handle high DPI display sizing
    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      
      const width = Math.floor(rect.width);
      const height = Math.floor(rect.height);

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    handleResize();

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Deep studio dark background
      ctx.fillStyle = '#020408';
      ctx.fillRect(0, 0, width, height);

      // Fetch raw data
      const freqData = getFrequencyData();
      const timeData = getTimeDomainData();
      const binCount = freqData.length;

      // Beat Detection Algorithm (Internal State Tracking)
      const instantBass = metrics.subBass * 0.65 + metrics.bass * 0.35;
      const history = bassHistoryRef.current;
      history.push(instantBass);
      if (history.length > 35) history.shift();

      const avgBass = history.reduce((a, b) => a + b, 0) / (history.length || 1);
      const now = performance.now();

      if (
        instantBass > 30 &&
        instantBass > avgBass * 1.35 &&
        now - lastBeatTimeRef.current > 220
      ) {
        lastBeatTimeRef.current = now;
        beatScaleRef.current = 1.0;
      }

      // Ensure container transform/shadow remains completely stable without shaking
      if (containerRef.current && containerRef.current.style.transform) {
        containerRef.current.style.transform = '';
        containerRef.current.style.borderColor = '';
        containerRef.current.style.boxShadow = '';
      }

      const preset = getPresetById(settings.spectrogramColorMap || settings.colorPresetId);
      const peakColor = getPeakColor(preset, settings.customGradient, false);

      // Smooth & subtle background reactive ambient glow (toned down)
      if (settings.reactiveColors && metrics.bass > 40) {
        const glowRadius = Math.min(width, height) * 0.5;
        const radialGlow = ctx.createRadialGradient(
          width / 2,
          height / 2,
          10,
          width / 2,
          height / 2,
          glowRadius
        );
        const glowOpacity = Math.min(0.12, (metrics.bass / 1000)).toFixed(2);
        radialGlow.addColorStop(0, `rgba(6, 182, 212, ${glowOpacity})`);
        radialGlow.addColorStop(1, 'rgba(9, 13, 22, 0)');
        ctx.fillStyle = radialGlow;
        ctx.fillRect(0, 0, width, height);
      }

      // Unified coordinate space
      const plotTopY = 28;
      const plotBottomY = height - 35;
      const plotHeight = Math.max(10, plotBottomY - plotTopY);

      // Active Sub-Band Frequency Span
      const minHz = Math.max(20, settings.minFreqHz || 20);
      const maxHz = Math.min(20000, Math.max(minHz + 50, settings.maxFreqHz || 20000));
      const colorMap = settings.spectrogramColorMap || 'spectra';

      // -------------------------------------------------------------
      // DRAW SAVED REFERENCE SPECTRUM LAYERS
      // -------------------------------------------------------------
      if (savedLayers.length > 0 && (settings.mode === 'bars' || settings.mode === 'curve' || settings.mode === 'hybrid')) {
        savedLayers.forEach((layer) => {
          if (!layer.visible) return;

          const pointsCount = 128; // standard comparative resolution
          const points: { x: number; y: number }[] = [];

          for (let i = 0; i < pointsCount; i++) {
            const ratio = i / (pointsCount - 1);
            const ratioStart = Math.max(0, ratio - 0.5 / pointsCount);
            const ratioEnd = Math.min(1, ratio + 0.5 / pointsCount);
            const rawValue = getMagnitudeForRatio(layer.data, ratioStart, ratioEnd, settings.logScale, sampleRate, layer.data.length, minHz, maxHz);
            const normalized = Math.min(1.0, (rawValue / 255) * settings.sensitivity);
            const h = normalized * plotHeight;

            const x = ratio * width;
            const y = plotBottomY - h;
            points.push({ x, y });
          }

          if (points.length > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(points[0].x, points[0].y);
            for (let i = 0; i < points.length - 1; i++) {
              const xc = (points[i].x + points[i + 1].x) / 2;
              const yc = (points[i].y + points[i + 1].y) / 2;
              ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
            }
            
            // Subtle comparative fill
            ctx.globalAlpha = 0.04;
            ctx.fillStyle = layer.color;
            ctx.lineTo(width, plotBottomY);
            ctx.lineTo(0, plotBottomY);
            ctx.closePath();
            ctx.fill();

            // Distinctive comparative outline
            ctx.beginPath();
            ctx.moveTo(points[0].x, points[0].y);
            for (let i = 0; i < points.length - 1; i++) {
              const xc = (points[i].x + points[i + 1].x) / 2;
              const yc = (points[i].y + points[i + 1].y) / 2;
              ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
            }
            ctx.globalAlpha = 0.45;
            ctx.strokeStyle = layer.color;
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.restore();
          }
        });
      }

      // -------------------------------------------------------------
      // BARS SPECTRUM MODE
      // -------------------------------------------------------------
      if (settings.mode === 'bars') {
        const numBars = Math.min(binCount, Math.floor(width / (settings.barSpacing + 3)));
        const barWidth = Math.max(2, (width / numBars) - settings.barSpacing);

        // Ensure peak values array length matches numBars
        if (peakValuesRef.current.length !== numBars) {
          peakValuesRef.current = new Array(numBars).fill(0);
          peakHoldTimeRef.current = new Array(numBars).fill(0);
        }

        const gradient = createCanvasGradient(ctx, width, height, preset, settings.customGradient, settings.useCustomGradient);

        for (let i = 0; i < numBars; i++) {
          const ratioStart = i / numBars;
          const ratioEnd = (i + 1) / numBars;
          const rawValue = getMagnitudeForRatio(freqData, ratioStart, ratioEnd, settings.logScale, sampleRate, binCount, minHz, maxHz);
          const normalized = Math.min(1.0, (rawValue / 255) * settings.sensitivity);
          const barHeight = Math.max(2, normalized * plotHeight);

          const x = i * (barWidth + settings.barSpacing) + (width - numBars * (barWidth + settings.barSpacing)) / 2;
          const y = plotBottomY - barHeight;

          // Draw Bar
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, [3, 3, 0, 0]);
          ctx.fill();

          // Bar top accent cap
          ctx.fillStyle = peakColor;
          ctx.fillRect(x, y, barWidth, Math.min(2, barHeight));

          // Peak cap hold & decay physics
          if (settings.showPeaks) {
            if (barHeight > peakValuesRef.current[i]) {
              peakValuesRef.current[i] = barHeight;
              peakHoldTimeRef.current[i] = performance.now();
            } else if (!infinitePeakHold) {
              const elapsed = performance.now() - peakHoldTimeRef.current[i];
              if (elapsed > 400) {
                peakValuesRef.current[i] = Math.max(0, peakValuesRef.current[i] - 2.5);
              }
            }

            const peakY = plotBottomY - peakValuesRef.current[i];
            if (peakValuesRef.current[i] > 2) {
              ctx.fillStyle = peakColor;
              ctx.shadowColor = preset.glowColor;
              ctx.shadowBlur = 6;
              ctx.fillRect(x, peakY - 3, barWidth, 3);
              ctx.shadowBlur = 0;
            }
          }
        }
      }

      // -------------------------------------------------------------
      // SMOOTH CURVE SPECTRUM MODE
      // -------------------------------------------------------------
      else if (settings.mode === 'curve' || settings.mode === 'hybrid') {
        const pointsCount = Math.min(binCount, 160);
        const points: { x: number; y: number }[] = [];

        // Ensure peak values array length matches pointsCount
        if (curvePeakValuesRef.current.length !== pointsCount) {
          curvePeakValuesRef.current = new Array(pointsCount).fill(0);
          curvePeakHoldTimeRef.current = new Array(pointsCount).fill(0);
        }

        for (let i = 0; i < pointsCount; i++) {
          const ratio = i / (pointsCount - 1);
          const ratioStart = Math.max(0, ratio - 0.5 / pointsCount);
          const ratioEnd = Math.min(1, ratio + 0.5 / pointsCount);
          const rawValue = getMagnitudeForRatio(freqData, ratioStart, ratioEnd, settings.logScale, sampleRate, binCount, minHz, maxHz);
          const normalized = Math.min(1.0, (rawValue / 255) * settings.sensitivity);
          const h = normalized * plotHeight;

          // Update peak values
          if (h > curvePeakValuesRef.current[i]) {
            curvePeakValuesRef.current[i] = h;
            curvePeakHoldTimeRef.current[i] = performance.now();
          } else if (!infinitePeakHold) {
            const elapsed = performance.now() - curvePeakHoldTimeRef.current[i];
            if (elapsed > 400) {
              curvePeakValuesRef.current[i] = Math.max(0, curvePeakValuesRef.current[i] - 1.5);
            }
          }

          const x = ratio * width;
          const y = plotBottomY - h;
          points.push({ x, y });
        }

        if (points.length > 0) {
          const gradient = createCanvasGradient(ctx, width, height, preset, settings.customGradient, settings.useCustomGradient);

          ctx.beginPath();
          ctx.moveTo(points[0].x, plotBottomY);
          ctx.lineTo(points[0].x, points[0].y);

          // Bezier curve interpolation
          for (let i = 0; i < points.length - 1; i++) {
            const xc = (points[i].x + points[i + 1].x) / 2;
            const yc = (points[i].y + points[i + 1].y) / 2;
            ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
          }

          ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
          ctx.lineTo(points[points.length - 1].x, plotBottomY);
          ctx.closePath();

          // Gradient fill
          ctx.save();
          ctx.globalAlpha = settings.fillOpacity;
          ctx.fillStyle = gradient;
          ctx.fill();
          ctx.restore();

          // Glowing contour line
          ctx.beginPath();
          ctx.moveTo(points[0].x, points[0].y);
          for (let i = 0; i < points.length - 1; i++) {
            const xc = (points[i].x + points[i + 1].x) / 2;
            const yc = (points[i].y + points[i + 1].y) / 2;
            ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
          }
          ctx.strokeStyle = peakColor;
          ctx.lineWidth = 2.5;
          ctx.shadowColor = preset.glowColor;
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Draw Curve Peak Hold Line
          if (settings.showPeaks) {
            ctx.beginPath();
            const peakY0 = plotBottomY - curvePeakValuesRef.current[0];
            ctx.moveTo(points[0].x, peakY0);
            for (let i = 0; i < points.length - 1; i++) {
              const xc = (points[i].x + points[i + 1].x) / 2;
              const peakYc = plotBottomY - (curvePeakValuesRef.current[i] + curvePeakValuesRef.current[i + 1]) / 2;
              ctx.quadraticCurveTo(points[i].x, plotBottomY - curvePeakValuesRef.current[i], xc, peakYc);
            }
            ctx.strokeStyle = peakColor + 'bb'; // semi-transparent
            ctx.lineWidth = 1.5;
            ctx.setLineDash([3, 4]); // Dashed line for peaks
            ctx.stroke();
            ctx.setLineDash([]); // Reset
          }
        }

        // Particle dynamics on heavy audio hits
        if (metrics.bass > 40 && isPlaying) {
          if (particlesRef.current.length < 40) {
            particlesRef.current.push({
              x: Math.random() * width,
              y: height - 40 - Math.random() * (metrics.bass * 2),
              vx: (Math.random() - 0.5) * 1.5,
              vy: -Math.random() * 2 - 1,
              size: Math.random() * 3 + 1.5,
              alpha: 1,
              color: preset.colors[Math.floor(Math.random() * preset.colors.length)],
            });
          }
        }

        // Render particles
        particlesRef.current.forEach((p, index) => {
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= 0.02;

          if (p.alpha <= 0) {
            particlesRef.current.splice(index, 1);
            return;
          }

          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }

      // -------------------------------------------------------------
      // 3D WATERFALL & SPECTROGRAM RAINFALL MODE
      // -------------------------------------------------------------
      else if (settings.mode === 'waterfall') {
        const historyDepth = 60; // Deeper history buffer for smooth waterfall trails
        // Push frame into waterfall history buffer
        if (freqData && freqData.length > 0) {
          const frameCopy = new Uint8Array(freqData);
          waterfallHistoryRef.current.unshift(frameCopy);
          if (waterfallHistoryRef.current.length > historyDepth) {
            waterfallHistoryRef.current.pop();
          }
        }

        const history = waterfallHistoryRef.current;
        const currentHistoryLength = history.length;
        const numBins = Math.min(binCount, 80); // Optimal bin resolution for high-performance mesh

        // Precompute all grid vertex coordinates
        const grid: { x: number; y: number; val: number; color: string }[][] = [];

        for (let f = 0; f < currentHistoryLength; f++) {
          const frameData = history[f];
          // depthVal goes from 0.0 (newest frame at back horizon) to 1.0 (oldest frame at front)
          const depthVal = f / (currentHistoryLength - 1 || 1);
          
          const scale = 0.32 + depthVal * 0.68; // perspective scaling factor
          const frameBaseY = (height * 0.36) + depthVal * (height * 0.48);
          const frameWidth = width * 0.84 * scale;
          const startX = (width - frameWidth) / 2;

          const frameRow: { x: number; y: number; val: number; color: string }[] = [];

          for (let i = 0; i < numBins; i++) {
            const ratioStart = i / numBins;
            const ratioEnd = (i + 1) / numBins;
            const rawVal = getMagnitudeForRatio(frameData, ratioStart, ratioEnd, settings.logScale, sampleRate, frameData.length, minHz, maxHz);
            const normalized = (rawVal / 255) * settings.sensitivity;
            const barH = normalized * (120 * scale); // 3D mountain peak height displacement

            const px = startX + (i / (numBins - 1 || 1)) * frameWidth;
            const py = frameBaseY - barH;

            // Compute vertex color using active scientific colormap
            const valNorm = Math.min(1.0, normalized);
            const [cr, cg, cb] = mapSpectrogramColor(valNorm, colorMap);
            const vertexColor = `rgb(${cr},${cg},${cb})`;

            frameRow.push({ x: px, y: py, val: rawVal, color: vertexColor });
          }
          grid.push(frameRow);
        }

        ctx.save();
        
        // Render from back (f = 0, horizon, depthVal = 0.0) to front (f = last, foreground, depthVal = 1.0)
        // This ensures proper 3D depth overlapping/masking
        for (let f = 0; f < currentHistoryLength; f++) {
          const depthVal = f / (currentHistoryLength - 1 || 1);
          const scale = 0.32 + depthVal * 0.68;
          const frameBaseY = (height * 0.36) + depthVal * (height * 0.48);
          
          const row = grid[f];
          if (!row || row.length === 0) continue;

          // 1. Draw solid masking shape below the mountains to obscure background peaks
          ctx.beginPath();
          ctx.moveTo(row[0].x, frameBaseY);
          for (let i = 0; i < numBins; i++) {
            ctx.lineTo(row[i].x, row[i].y);
          }
          ctx.lineTo(row[numBins - 1].x, frameBaseY);
          ctx.closePath();

          // Smooth depth fog to occlude background shapes completely
          const alphaFog = Math.min(0.98, 0.76 + depthVal * 0.22);
          ctx.fillStyle = `rgba(9, 13, 22, ${alphaFog})`;
          ctx.fill();

          // 2. Draw Longitudinal Grid Lines (Z-axis connectors/ribbons) connecting back-to-front
          if (f > 0) {
            const prevRow = grid[f - 1];
            ctx.beginPath();
            // Connect every 4th bin to create a beautiful grid spacing
            for (let i = 0; i < numBins; i += 4) {
              ctx.moveTo(row[i].x, row[i].y);
              ctx.lineTo(prevRow[i].x, prevRow[i].y);
            }
            ctx.lineWidth = Math.max(0.5, 0.8 * scale);
            // Dynamic grid connectors opacity
            ctx.strokeStyle = `rgba(56, 189, 248, ${0.08 + depthVal * 0.22})`;
            ctx.stroke();
          }

          // 3. Draw Transverse Contour Line (mountain peaks)
          ctx.beginPath();
          ctx.moveTo(row[0].x, row[0].y);
          for (let i = 1; i < numBins; i++) {
            ctx.lineTo(row[i].x, row[i].y);
          }
          
          // Symmetrical linear gradient for the crest line
          const crestGradient = ctx.createLinearGradient(row[0].x, 0, row[numBins - 1].x, 0);
          if (colorMap !== 'thermal') {
            const [r0, g0, b0] = mapSpectrogramColor(0.35, colorMap);
            const [r1, g1, b1] = mapSpectrogramColor(0.65, colorMap);
            const [r2, g2, b2] = mapSpectrogramColor(0.95, colorMap);
            crestGradient.addColorStop(0, `rgb(${r0},${g0},${b0})`);
            crestGradient.addColorStop(0.5, `rgb(${r1},${g1},${b1})`);
            crestGradient.addColorStop(1, `rgb(${r2},${g2},${b2})`);
          } else {
            preset.colors.forEach((c, idx) => {
              crestGradient.addColorStop(idx / (preset.colors.length - 1 || 1), c);
            });
          }

          ctx.strokeStyle = crestGradient;
          ctx.lineWidth = Math.max(1.0, 2.2 * scale);
          ctx.globalAlpha = 0.25 + depthVal * 0.75; // Horizon lines are slightly faded for atmospheric perspective
          ctx.stroke();
          ctx.globalAlpha = 1.0;

          // 4. Glow peaks - add bright glowing dots at the high spectral peaks of each frame
          for (let i = 2; i < numBins - 2; i += 2) {
            const pt = row[i];
            if (pt.val > 140) { // High amplitude signals get neon hot spots
              ctx.fillStyle = pt.color;
              ctx.shadowColor = pt.color;
              ctx.shadowBlur = Math.min(10, (pt.val - 120) * 0.15);
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, Math.max(1, 2.5 * scale), 0, Math.PI * 2);
              ctx.fill();
              ctx.shadowBlur = 0;
            }
          }
        }
        ctx.restore();
      }

      // -------------------------------------------------------------
      // SPECTROGRAM / WATERFALL MODE
      // -------------------------------------------------------------
      else if (settings.mode === 'spectrogram') {
        const sCanvas = spectrogramCanvasRef.current;
        if (sCanvas) {
          if (sCanvas.width !== width || sCanvas.height !== height) {
            sCanvas.width = width;
            sCanvas.height = height;
          }
          const sCtx = sCanvas.getContext('2d');
          if (sCtx) {
            // Scroll existing image down by 2 pixels
            sCtx.drawImage(sCanvas, 0, 0, width, height, 0, 2, width, height);

            // Render new line at top (y=0). Uses the float spectrum with a 0 dBFS ceiling so loud
            // content keeps its detail instead of clipping at the byte analyser's maxDecibels.
            const floatSpec = getFloatFrequencyData ? getFloatFrequencyData() : null;
            const heatFloorDb = settings.minDecibels;
            const heatCeilDb = 0;
            for (let x = 0; x < width; x++) {
              const binIdx = getBinForRatio(x / width, settings.logScale, sampleRate, binCount, minHz, maxHz);
              let normalized: number;
              if (floatSpec && floatSpec.length > binIdx) {
                const db = floatSpec[binIdx];
                normalized = isFinite(db) ? Math.max(0, Math.min(1, (db - heatFloorDb) / (heatCeilDb - heatFloorDb))) : 0;
              } else {
                const intensity = freqData[binIdx] || 0;
                normalized = Math.min(1.0, (intensity / 255) * settings.sensitivity);
              }
              const [r, g, b] = mapSpectrogramColor(normalized, colorMap);

              sCtx.fillStyle = `rgb(${r},${g},${b})`;
              sCtx.fillRect(x, 0, 1, 2);
            }
            ctx.drawImage(sCanvas, 0, 0);

            // dB colour legend
            const legendW = 140, legendH = 8, lx = width - legendW - 110, ly = 12;
            for (let i = 0; i < legendW; i++) {
              const [r, g, b] = mapSpectrogramColor(i / (legendW - 1), colorMap);
              ctx.fillStyle = `rgb(${r},${g},${b})`;
              ctx.fillRect(lx + i, ly, 1, legendH);
            }
            ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
            ctx.font = '9px monospace';
            ctx.textAlign = 'left';
            ctx.fillText(`${heatFloorDb} dB`, lx, ly + legendH + 10);
            ctx.textAlign = 'right';
            ctx.fillText(floatSpec ? '0 dBFS' : `${settings.maxDecibels} dB`, lx + legendW, ly + legendH + 10);
          }
        }
      }

      // -------------------------------------------------------------
      // OSCILLOSCOPE (CONTINUOUS NEON TIME-DOMAIN BEAM & RETICLE)
      // -------------------------------------------------------------
      else if (settings.mode === 'oscilloscope') {
        const centerY = height / 2 - 15;
        const availableHeight = height - 70;

        // 1. Draw Laboratory CRT Oscilloscope Reticle Grid
        if (settings.showDbGrid) {
          ctx.save();
          const gridCols = 10;
          const gridRows = 8;
          const colWidth = width / gridCols;
          const rowHeight = (height - 50) / gridRows;

          ctx.strokeStyle = 'rgba(6, 182, 212, 0.12)';
          ctx.lineWidth = 1;

          // Vertical grid lines
          for (let c = 1; c < gridCols; c++) {
            const gx = c * colWidth;
            ctx.beginPath();
            ctx.moveTo(gx, 10);
            ctx.lineTo(gx, height - 40);
            ctx.stroke();
          }

          // Horizontal grid lines
          for (let r = 1; r < gridRows; r++) {
            const gy = 10 + r * rowHeight;
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(width, gy);
            ctx.stroke();
          }

          // Center Crosshair Axis with Graduation Ticks
          ctx.strokeStyle = 'rgba(6, 182, 212, 0.28)';
          ctx.lineWidth = 1.2;

          // Center Horizontal Axis
          ctx.beginPath();
          ctx.moveTo(0, centerY);
          ctx.lineTo(width, centerY);
          ctx.stroke();

          // Center Vertical Axis
          const centerX = width / 2;
          ctx.beginPath();
          ctx.moveTo(centerX, 10);
          ctx.lineTo(centerX, height - 40);
          ctx.stroke();

          // Horizontal Axis Sub-ticks
          const subTickSpacing = colWidth / 5;
          for (let tx = 0; tx <= width; tx += subTickSpacing) {
            ctx.beginPath();
            ctx.moveTo(tx, centerY - 3);
            ctx.lineTo(tx, centerY + 3);
            ctx.stroke();
          }

          // Vertical Axis Sub-ticks
          const vSubTickSpacing = rowHeight / 5;
          for (let ty = 10; ty <= height - 40; ty += vSubTickSpacing) {
            ctx.beginPath();
            ctx.moveTo(centerX - 3, ty);
            ctx.lineTo(centerX + 3, ty);
            ctx.stroke();
          }

          // Zero-Volt Channel Marker Flags on left and right edges
          ctx.fillStyle = preset.colors[0] || '#00f0ff';
          ctx.beginPath();
          ctx.moveTo(0, centerY - 6);
          ctx.lineTo(10, centerY);
          ctx.lineTo(0, centerY + 6);
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(width, centerY - 6);
          ctx.lineTo(width - 10, centerY);
          ctx.lineTo(width, centerY + 6);
          ctx.closePath();
          ctx.fill();

          ctx.restore();
        }

        // 2. Trigger Stabilization (Find positive slope zero-crossing)
        let triggerIndex = 0;
        const searchLimit = Math.min(timeData.length / 2, 200);
        for (let i = 0; i < searchLimit; i++) {
          if (timeData[i] < 128 && timeData[i + 1] >= 128) {
            triggerIndex = i;
            break;
          }
        }

        // 3. Compute continuous waveform points
        const numSamples = Math.min(timeData.length - triggerIndex, 512);
        const points: { x: number; y: number }[] = [];
        let minVal = 255;
        let maxVal = 0;

        for (let i = 0; i < numSamples; i++) {
          const raw = timeData[triggerIndex + i];
          if (raw < minVal) minVal = raw;
          if (raw > maxVal) maxVal = raw;

          const normalized = (raw - 128) / 128.0; // -1.0 to +1.0
          const amplified = normalized * settings.sensitivity;
          const y = centerY - (amplified * (availableHeight / 2.2));
          const x = (i / (numSamples - 1)) * width;
          points.push({ x, y });
        }

        if (points.length > 1) {
          const beamColor = preset.colors[0] || '#00ff66';

          // Pass 1: Wide diffuse phosphor bloom
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(points[0].x, points[0].y);
          for (let i = 1; i < points.length; i++) {
            ctx.lineTo(points[i].x, points[i].y);
          }
          ctx.strokeStyle = beamColor;
          ctx.lineWidth = 6;
          ctx.globalAlpha = 0.25;
          ctx.stroke();

          // Pass 2: Main glowing neon beam with intense shadow glow
          ctx.beginPath();
          ctx.moveTo(points[0].x, points[0].y);
          for (let i = 1; i < points.length; i++) {
            ctx.lineTo(points[i].x, points[i].y);
          }
          ctx.strokeStyle = beamColor;
          ctx.lineWidth = 2.8;
          ctx.globalAlpha = 0.95;
          ctx.shadowColor = preset.glowColor || beamColor;
          ctx.shadowBlur = 16;
          ctx.stroke();

          // Pass 3: Intense hot-white electron beam core
          ctx.beginPath();
          ctx.moveTo(points[0].x, points[0].y);
          for (let i = 1; i < points.length; i++) {
            ctx.lineTo(points[i].x, points[i].y);
          }
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.0;
          ctx.globalAlpha = 0.9;
          ctx.shadowBlur = 0;
          ctx.stroke();
          ctx.restore();
        }

        // 4. Oscilloscope HUD Telemetry Box
        ctx.save();
        ctx.fillStyle = 'rgba(5, 10, 20, 0.85)';
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(14, 14, 220, 52, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = preset.colors[0] || '#00f0ff';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`CH1: 500 mV/DIV (AC)`, 24, 30);

        const vppEstimated = Math.max(0, ((maxVal - minVal) / 255) * 2.0).toFixed(2);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px monospace';
        ctx.fillText(`Vpp: ${vppEstimated}V | TRIG: AUTO ↗`, 24, 44);
        ctx.fillText(`TIME: 1.0 ms/div | SENS: ${settings.sensitivity.toFixed(1)}x`, 24, 57);
        ctx.restore();
      }

      // -------------------------------------------------------------
      // WAVEFORM TIME-DOMAIN MODE
      // -------------------------------------------------------------
      else if (settings.mode === 'waveform') {
        // Real time-domain plot: zero-centred, full float window, time axis in ms, L and R when available.
        const centerY = plotTopY + plotHeight / 2;
        const halfH = plotHeight / 2;
        const stereoData = getStereoTimeData ? getStereoTimeData() : null;
        const mono = getFloatTimeDomainData ? getFloatTimeDomainData() : null;
        const traces: { data: ArrayLike<number>; color: string }[] = stereoData
          ? [
              { data: stereoData.left, color: 'rgba(34, 211, 238, 0.9)' },
              { data: stereoData.right, color: 'rgba(244, 114, 182, 0.75)' },
            ]
          : mono && mono.length
          ? [{ data: mono, color: preset.colors[0] || '#00f0ff' }]
          : [{ data: Array.from(timeData as ArrayLike<number>, (v: number) => v / 128 - 1), color: preset.colors[0] || '#00f0ff' }];
        const n = traces[0].data.length || 1;

        // amplitude grid: 0, ±0.5 (-6 dBFS), ±1 (0 dBFS)
        ctx.save();
        ctx.font = '10px monospace';
        ctx.textAlign = 'left';
        [1, 0.5, 0, -0.5, -1].forEach((a) => {
          const y = centerY - a * halfH;
          ctx.strokeStyle = a === 0 ? 'rgba(148, 163, 184, 0.45)' : 'rgba(51, 65, 85, 0.35)';
          ctx.setLineDash(a === 0 ? [] : [4, 4]);
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
          const lbl = a === 0 ? '0' : Math.abs(a) === 1 ? `${a > 0 ? '+' : '-'}1 (0 dBFS)` : `${a > 0 ? '+' : '-'}0.5 (-6 dBFS)`;
          ctx.fillText(lbl, 6, y - 3);
        });
        // time axis
        const totalMs = (n / sampleRate) * 1000;
        const steps = 8;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
        for (let i = 0; i <= steps; i++) {
          const x = (i / steps) * width;
          const ms = (i / steps) * totalMs;
          ctx.fillText(`${ms < 10 ? ms.toFixed(1) : Math.round(ms)} ms`, Math.min(width - 22, Math.max(18, x)), height - 12);
        }
        ctx.restore();

        traces.forEach((t) => {
          ctx.beginPath();
          const len = t.data.length;
          for (let i = 0; i < len; i++) {
            const x = (i / Math.max(1, len - 1)) * width;
            const y = centerY - Math.max(-1, Math.min(1, t.data[i])) * halfH;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = t.color;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        });
        if (stereoData) {
          ctx.font = '10px monospace';
          ctx.textAlign = 'right';
          ctx.fillStyle = 'rgba(34, 211, 238, 0.9)';
          ctx.fillText('L', width - 30, plotTopY + 4);
          ctx.fillStyle = 'rgba(244, 114, 182, 0.9)';
          ctx.fillText('R', width - 16, plotTopY + 4);
        }
      }

      // -------------------------------------------------------------
      // GONIOMETER (LISSAJOUS: MID UP, SIDE ACROSS) + CORRELATION BAR
      // -------------------------------------------------------------
      else if (settings.mode === 'goniometer') {
        const stereoData = getStereoTimeData ? getStereoTimeData() : null;
        const size = Math.min(width, plotHeight) * 0.9;
        const cx = width / 2;
        const cy = plotTopY + plotHeight / 2;
        const r = size / 2;
        ctx.save();
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.5)';
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.stroke();
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(cx - r * Math.SQRT1_2, cy - r * Math.SQRT1_2); ctx.lineTo(cx + r * Math.SQRT1_2, cy + r * Math.SQRT1_2);
        ctx.moveTo(cx + r * Math.SQRT1_2, cy - r * Math.SQRT1_2); ctx.lineTo(cx - r * Math.SQRT1_2, cy + r * Math.SQRT1_2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '10px monospace';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
        ctx.textAlign = 'center';
        ctx.fillText('M (L+R)', cx, cy - r - 4);
        ctx.fillText('L', cx - r * Math.SQRT1_2 - 8, cy - r * Math.SQRT1_2);
        ctx.fillText('R', cx + r * Math.SQRT1_2 + 8, cy - r * Math.SQRT1_2);
        ctx.fillText('S', cx + r + 10, cy + 3);
        if (stereoData) {
          const { left, right } = stereoData;
          ctx.fillStyle = 'rgba(34, 211, 238, 0.55)';
          const step = Math.max(1, Math.floor(left.length / 4096));
          for (let i = 0; i < left.length; i += step) {
            const mid = (left[i] + right[i]) * Math.SQRT1_2;
            const side = (left[i] - right[i]) * Math.SQRT1_2;
            ctx.fillRect(cx + Math.max(-1, Math.min(1, side)) * r, cy - Math.max(-1, Math.min(1, mid)) * r, 1.5, 1.5);
          }
        } else {
          ctx.fillText('No stereo data', cx, cy + 4);
        }
        // correlation bar
        const corr = metrics.stereo?.correlation ?? null;
        const barW = Math.min(360, width - 80), bx = (width - barW) / 2, by = height - 24;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.fillRect(bx, by, barW, 8);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
        ctx.textAlign = 'center';
        ctx.fillText('-1', bx - 12, by + 8);
        ctx.fillText('+1', bx + barW + 14, by + 8);
        ctx.fillText('0', bx + barW / 2, by - 3);
        if (corr !== null) {
          const x = bx + ((corr + 1) / 2) * barW;
          ctx.fillStyle = corr < 0 ? '#f43f5e' : corr < 0.3 ? '#f59e0b' : '#34d399';
          ctx.fillRect(Math.min(x, bx + barW / 2), by, Math.abs(x - (bx + barW / 2)), 8);
          ctx.fillStyle = 'rgba(226, 232, 240, 0.95)';
          ctx.fillText(`Correlation ${corr >= 0 ? '+' : ''}${corr.toFixed(2)}`, bx + barW / 2, by + 20);
        }
        ctx.restore();
      }

      // -------------------------------------------------------------
      // HYBRID MODE OVERLAY: WAVEFORM MINI OSCILLOSCOPE
      // -------------------------------------------------------------
      if (settings.mode === 'hybrid') {
        const miniHeight = 60;
        const miniY = 25;

        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.4)';
        ctx.roundRect(15, miniY, width - 30, miniHeight, 6);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        const sliceWidth = (width - 40) / timeData.length;
        let x = 20;

        for (let i = 0; i < timeData.length; i++) {
          const v = timeData[i] / 128.0;
          const y = miniY + (miniHeight / 2) + ((v - 1) * (miniHeight / 2.2));

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
          x += sliceWidth;
        }

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // -------------------------------------------------------------
      // OVERLAYS: Hz FREQUENCY SCALE & dB GRID
      // -------------------------------------------------------------
      const isTimeDomainMode = TIME_DOMAIN_MODES.includes(settings.mode);
      if (settings.showHzScale && !isTimeDomainMode) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';

        const allCandidateHz = [
          20, 30, 40, 50, 60, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800,
          1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500, 16000, 20000,
        ];
        const filteredMarkers = allCandidateHz.filter((hz) => hz >= minHz && hz <= maxHz);

        // Bottom axis border line
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.6)';
        ctx.beginPath();
        ctx.moveTo(0, plotBottomY + 2);
        ctx.lineTo(width, plotBottomY + 2);
        ctx.stroke();

        let lastLabelX = -100;
        filteredMarkers.forEach((hz) => {
          const ratio = frequencyToRatio(hz, settings.logScale, minHz, maxHz);
          const labelX = ratio * width;
          if (labelX >= 14 && labelX <= width - 14 && labelX - lastLabelX >= 42) {
            lastLabelX = labelX;
            const labelText = hz >= 1000 ? `${(hz / 1000).toFixed(hz % 1000 === 0 ? 0 : 1)}k` : `${hz}`;
            ctx.fillText(labelText, labelX, height - 12);

            // Tick line
            ctx.beginPath();
            ctx.moveTo(labelX, plotBottomY + 2);
            ctx.lineTo(labelX, plotBottomY + 8);
            ctx.stroke();
          }
        });
      }

      if (settings.showDbGrid && !isTimeDomainMode && settings.mode !== 'spectrogram') {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.font = '10px monospace';
        ctx.textAlign = 'left';

        const dbSteps = [0, -3, -6, -12, -18, -24, -36, -48, -60, -72, -84, -96];
        dbSteps.forEach((db) => {
          if (db >= settings.minDecibels && db <= settings.maxDecibels) {
            const norm = (db - settings.minDecibels) / (settings.maxDecibels - settings.minDecibels);
            const lineY = plotBottomY - norm * plotHeight;

            if (lineY > plotTopY && lineY < plotBottomY) {
              ctx.strokeStyle = 'rgba(51, 65, 85, 0.25)';
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              ctx.moveTo(0, lineY);
              ctx.lineTo(width, lineY);
              ctx.stroke();
              ctx.setLineDash([]);

              ctx.fillText(`${db} dB`, 8, lineY - 3);
            }
          }
        });
      }

      // -------------------------------------------------------------
      // INTERACTIVE CURSOR INSPECTION CROSSHAIR & READOUT BADGE
      // -------------------------------------------------------------
      if (hoverStateRef.current && hoverStateRef.current.active && !isTimeDomainMode) {
        const hx = hoverStateRef.current.x;
        const hy = hoverStateRef.current.y;

        if (hx >= 0 && hx <= width && hy >= plotTopY && hy <= plotBottomY) {
          const ratio = Math.max(0, Math.min(1, hx / width));
          const hoverHz = Math.round(ratioToFrequency(ratio, settings.logScale, minHz, maxHz));
          const bin = frequencyToBin(hoverHz, sampleRate, binCount);
          const mag = freqData[bin] || 0;
          const hoverDb = Math.round(settings.minDecibels + (mag / 255) * (settings.maxDecibels - settings.minDecibels));
          const noteInfo = frequencyToNote(hoverHz);

          ctx.save();
          // Crosshair lines
          ctx.strokeStyle = 'rgba(6, 182, 212, 0.45)';
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);

          // Vertical frequency tracking reticle
          ctx.beginPath();
          ctx.moveTo(hx, plotTopY);
          ctx.lineTo(hx, plotBottomY);
          ctx.stroke();

          // Horizontal amplitude tracking reticle
          ctx.beginPath();
          ctx.moveTo(0, hy);
          ctx.lineTo(width, hy);
          ctx.stroke();

          // Readout Badge Pill
          const hzText = hoverHz >= 1000 ? `${(hoverHz / 1000).toFixed(2)} kHz` : `${hoverHz} Hz`;
          const badgeText = `${hzText} (${noteInfo.formatted})  ${hoverDb} dBFS`;
          ctx.font = 'bold 10px monospace';
          const textWidth = ctx.measureText(badgeText).width;
          const badgeWidth = textWidth + 16;
          const badgeHeight = 22;
          const badgeX = Math.min(width - badgeWidth - 10, Math.max(10, hx - badgeWidth / 2));
          const badgeY = Math.max(plotTopY + 4, Math.min(plotBottomY - badgeHeight - 4, hy - 30));

          ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
          ctx.strokeStyle = 'rgba(6, 182, 212, 0.65)';
          ctx.lineWidth = 1;
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.roundRect(badgeX, badgeY, badgeWidth, badgeHeight, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#38bdf8';
          ctx.textAlign = 'center';
          ctx.fillText(badgeText, badgeX + badgeWidth / 2, badgeY + 15);
          ctx.restore();
        }
      }

      ctx.restore();
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
    };
  }, [settings, getFrequencyData, getTimeDomainData, metrics, isPlaying, savedLayers, infinitePeakHold, sampleRate]);

  return (
    <div
      ref={containerRef}
      id="spectrum-canvas-container"
      className="relative w-full h-[360px] sm:h-[440px] md:h-[520px] bg-[#07090D] rounded-xl border border-border shadow-[var(--shadow-soft)] overflow-hidden flex flex-col group"
    >
      {/* Top Bar Floating Controls on Canvas */}
      <div className="absolute top-3 right-3 flex items-center gap-2 z-10 pointer-events-auto">
        <button
          type="button"
          onClick={exportSnapshot}
          aria-label="Export PNG snapshot"
          title="Export PNG Snapshot"
          id="btn-export-snapshot"
          className="w-10 h-10 bg-black/55 hover:bg-black/75 backdrop-blur-md text-white/80 hover:text-white rounded-xl border border-white/10 transition-colors duration-150 active:scale-[0.97] flex items-center justify-center cursor-pointer"
        >
          <Camera className="w-4 h-4 stroke-[1.5]" />
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Display'}
          id="btn-toggle-fullscreen"
          className="w-10 h-10 bg-black/55 hover:bg-black/75 backdrop-blur-md text-white/80 hover:text-white rounded-xl border border-white/10 transition-colors duration-150 active:scale-[0.97] flex items-center justify-center cursor-pointer"
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4 stroke-[1.5]" />
          ) : (
            <Maximize2 className="w-4 h-4 stroke-[1.5]" />
          )}
        </button>
      </div>

      {/* Toast Notification Banner */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="absolute top-14 left-1/2 -translate-x-1/2 z-20 glass-panel text-text px-4 py-2 rounded-xl font-medium text-xs shadow-lg flex items-center gap-2 border border-border-strong"
        >
          <Sparkles className="w-3.5 h-3.5 text-accent shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HTML5 Canvas */}
      <div className="flex-1 w-full min-h-0 relative">
        <canvas
          ref={canvasRef}
          className="w-full h-full block cursor-crosshair"
          onMouseMove={(e) => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const rect = canvas.getBoundingClientRect();
            hoverStateRef.current = {
              active: true,
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
            };
          }}
          onMouseLeave={() => {
            hoverStateRef.current = null;
          }}
        />
      </div>

      {/* Collapsible Layers Manager Drawer */}
      {showLayersManager && savedLayers.length > 0 && (
        <div className="bg-surface border-t border-border p-3 max-h-[168px] overflow-y-auto z-10">
          <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-border">
            <h4 className="text-xs font-semibold text-text flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 stroke-[1.5] text-accent" />
              Spectrum Overlays
            </h4>
            <button
              type="button"
              onClick={() => setShowLayersManager(false)}
              aria-label="Close overlays panel"
              className="p-1.5 text-text-muted hover:text-text hover:bg-surface-2 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5 stroke-[1.5]" />
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            {savedLayers.map((layer) => (
              <div
                key={layer.id}
                className="flex items-center justify-between gap-3 bg-surface-2/60 border border-border px-2.5 py-1.5 rounded-lg text-xs"
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: layer.color }}
                  />
                  <input
                    type="text"
                    aria-label="Overlay layer name"
                    value={layer.name}
                    onChange={(e) => renameLayer(layer.id, e.target.value)}
                    className="bg-transparent border-b border-transparent hover:border-border-strong focus:border-accent focus:outline-none text-text font-medium px-1 py-0.5 rounded transition-colors w-full max-w-[160px] sm:max-w-xs truncate"
                  />
                  <span className="text-[11px] font-mono text-text-muted hidden sm:inline shrink-0">
                    {layer.timestamp}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1 bg-surface p-1 rounded-md border border-border">
                    {LAYER_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Set overlay color ${color}`}
                        onClick={() => changeLayerColor(layer.id, color)}
                        className={`w-3 h-3 rounded-full hover:scale-110 transition-transform shrink-0 cursor-pointer ${
                          layer.color === color ? 'ring-2 ring-accent scale-110' : 'opacity-65 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleLayerVisibility(layer.id)}
                    aria-label={layer.visible ? 'Hide overlay' : 'Show overlay'}
                    className={`p-1.5 rounded-lg hover:bg-surface border border-transparent transition-colors cursor-pointer ${
                      layer.visible ? 'text-text' : 'text-text-muted opacity-60'
                    }`}
                    title={layer.visible ? 'Hide overlay' : 'Show overlay'}
                  >
                    {layer.visible ? (
                      <Eye className="w-3.5 h-3.5 stroke-[1.5]" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 stroke-[1.5]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteLayer(layer.id)}
                    aria-label="Delete overlay"
                    className="p-1.5 rounded-lg hover:bg-danger-soft text-text-muted hover:text-danger transition-colors cursor-pointer"
                    title="Delete reference layer"
                  >
                    <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Analyzer Toolbar */}
      <div className="bg-surface border-t border-border px-4 py-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 text-xs text-text">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-text-muted">Peak Hold</span>
          <button
            type="button"
            onClick={() => setInfinitePeakHold(!infinitePeakHold)}
            id="btn-toggle-infinite-peak"
            className={`min-h-[36px] px-3 rounded-lg border flex items-center gap-1.5 font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap active:scale-[0.97] ${
              infinitePeakHold
                ? 'bg-accent-soft border-accent-border text-accent'
                : 'bg-surface-2 border-border text-text-muted hover:text-text'
            }`}
            title="Toggle infinite peak hold"
          >
            <Pin className={`w-3.5 h-3.5 stroke-[1.5] ${infinitePeakHold ? 'rotate-45' : ''}`} />
            <span>{infinitePeakHold ? 'Infinite Hold' : 'Decaying Peak'}</span>
          </button>

          <button
            type="button"
            onClick={resetPeaks}
            id="btn-reset-peaks"
            className="min-h-[36px] px-3 rounded-lg bg-surface-2 border border-border hover:bg-border text-text-muted hover:text-text font-medium flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap active:scale-[0.97]"
            title="Reset current peak levels"
          >
            <RefreshCw className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Reset Peaks</span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap justify-between sm:justify-end">
          <button
            type="button"
            onClick={captureCurrentLayer}
            disabled={!isPlaying && metrics.peakFrequencyHz === 0}
            id="btn-capture-layer"
            className="min-h-[36px] px-3 rounded-lg bg-accent-soft hover:bg-accent/20 border border-accent-border text-accent font-medium flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.97]"
            title="Capture current frequency spectrum envelope as a comparative overlay"
          >
            <Plus className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Capture Layer</span>
          </button>

          {savedLayers.length > 0 && (
            <button
              type="button"
              onClick={() => setShowLayersManager(!showLayersManager)}
              id="btn-toggle-layers-manager"
              className={`min-h-[36px] px-3 rounded-lg border flex items-center gap-1.5 font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap active:scale-[0.97] ${
                showLayersManager
                  ? 'bg-accent-soft border-accent-border text-accent'
                  : 'bg-surface-2 border-border text-text-muted hover:text-text'
              }`}
            >
              <Layers className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Overlays ({savedLayers.length})</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
