import { PALETTES } from '../constants/visualizer';
import { OrbPresetConfig, ScenePreset, StudioFramePresetConfig, VisualDNA } from '../types/audio';
import { OrbShape } from './orbEffectsRenderer';
import {
  createInitialStudioFrame,
  LiveOrbSnapshot,
  traceStudioFramePath,
} from './studioFrameRenderer';
import {
  createVisualizerSimState,
  fillIdleSpectrum,
  stepAndRenderVisualizerFrame,
} from './visualizerEngine';

const THUMB_WIDTH = 192;
const THUMB_HEIGHT = 120;
const MAX_THUMB_DATA_URL_LEN = 32000;

const proceduralThumbCache = new Map<string, string>();

function encodeCanvasCompact(canvas: HTMLCanvasElement): string | undefined {
  try {
    const webp = canvas.toDataURL('image/webp', 0.65);
    if (webp.startsWith('data:image/webp;base64,') && webp.length <= MAX_THUMB_DATA_URL_LEN) {
      return webp;
    }
    if (webp.startsWith('data:image/webp;base64,')) {
      const webpLow = canvas.toDataURL('image/webp', 0.44);
      if (webpLow.startsWith('data:image/webp;base64,') && webpLow.length <= MAX_THUMB_DATA_URL_LEN) {
        return webpLow;
      }
    }
  } catch {
    // Tainted canvas or unsupported codec
  }

  try {
    const jpeg = canvas.toDataURL('image/jpeg', 0.66);
    if (jpeg.startsWith('data:image/jpeg;base64,') && jpeg.length <= MAX_THUMB_DATA_URL_LEN) {
      return jpeg;
    }
    const jpegLow = canvas.toDataURL('image/jpeg', 0.45);
    if (jpegLow.startsWith('data:image/jpeg;base64,') && jpegLow.length <= MAX_THUMB_DATA_URL_LEN) {
      return jpegLow;
    }
  } catch {
    // Tainted canvas
  }

  return undefined;
}

function drawVectorOrbsOverlay(
  ctx: CanvasRenderingContext2D,
  liveOrbs: LiveOrbSnapshot[],
  orbPreset: OrbPresetConfig | null,
  paletteColors: readonly string[],
  vw: number,
  vh: number,
  tw: number,
  th: number
): void {
  if (liveOrbs.length === 0 || vw <= 0 || vh <= 0) return;

  const scale = Math.min(tw / vw, th / vh);
  let companionIdx = 0;

  for (let i = 0; i < liveOrbs.length; i++) {
    const snap = liveOrbs[i];
    if (snap.opacity <= 0.04) continue;

    const ox = tw * 0.5 + (snap.cx - vw * 0.5) * scale;
    const oy = th * 0.5 + (snap.cy - vh * 0.5) * scale;
    const radius = Math.max(5.5, Math.min(26, snap.radius * scale * 1.15));

    let glowRgb = '';
    if (snap.isActive) {
      glowRgb = orbPreset?.active?.glowRgb || '';
    } else {
      glowRgb = orbPreset?.companions?.[companionIdx]?.glowRgb || '';
      companionIdx++;
    }

    const fallbackHex = paletteColors[i % paletteColors.length] || '#a855f7';
    const glowStroke = glowRgb ? `rgba(${glowRgb}, 0.92)` : fallbackHex;
    const glowSoft = glowRgb ? `rgba(${glowRgb}, 0.45)` : `${fallbackHex}66`;

    ctx.save();
    ctx.globalAlpha = Math.max(0.25, Math.min(1, snap.opacity));

    // Soft outer halo
    const aura = ctx.createRadialGradient(ox, oy, radius * 0.5, ox, oy, radius * 1.9);
    aura.addColorStop(0, glowSoft);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(ox, oy, radius * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Orb body & neon contour
    ctx.translate(ox, oy);
    ctx.rotate(snap.rotRad || 0);
    traceStudioFramePath(ctx, snap.shape, radius, radius);

    const coreGrad = ctx.createRadialGradient(-radius * 0.28, -radius * 0.28, 1, 0, 0, radius);
    coreGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
    coreGrad.addColorStop(0.45, 'rgba(20,22,34,0.86)');
    coreGrad.addColorStop(1, 'rgba(9,10,16,0.95)');
    ctx.fillStyle = coreGrad;
    ctx.fill();

    ctx.lineWidth = snap.isActive ? 1.8 : 1.15;
    ctx.strokeStyle = glowStroke;
    ctx.stroke();

    ctx.restore();
  }
}

export interface ProceduralThumbSpec {
  vizMode: number;
  paletteIndex: number;
  mixEnabled: boolean;
  visualDna: VisualDNA;
  orbPreset?: OrbPresetConfig | null;
  studioFrame?: StudioFramePresetConfig | null;
  showOrbs?: boolean;
}

function drawProceduralSceneToCanvas(canvas: HTMLCanvasElement, spec: ProceduralThumbSpec): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const sim = createVisualizerSimState(w, h);
  sim.smoothBass = 0.42;
  sim.smoothMid = 0.38;
  sim.smoothHigh = 0.34;

  // Step 2 frames so particle / wave trails are visible
  for (let f = 0; f < 2; f++) {
    const t = 4.2 + f * 0.05;
    fillIdleSpectrum(
      sim.freqData,
      sim.timeData,
      t,
      spec.visualDna.dynamics,
      spec.visualDna.seed,
      false
    );
    stepAndRenderVisualizerFrame({
      ctx,
      sim,
      width: w,
      height: h,
      nowSec: 4.2 + f * 0.05,
      dtSec: 0.033,
      isPlaying: true,
      vizMode: spec.vizMode,
      paletteIndex: spec.paletteIndex,
      visualDna: spec.visualDna,
      isZenMode: true,
      isRecordArmed: false,
      isRecording: false,
      studioActive: false,
      layeredBg: spec.mixEnabled && spec.visualDna.mixLayers.length > 0,
      prefersReducedMotion: false,
      studioFrame: null,
      mediaSource: null,
      mediaWidth: 0,
      mediaHeight: 0,
      skipFallbackCenterOrb: true,
    });
  }

  const palette = PALETTES[spec.paletteIndex] ?? PALETTES[0];

  if (spec.showOrbs !== false && spec.orbPreset && spec.orbPreset.totalOrbs > 0) {
    const count = Math.max(1, Math.min(5, spec.orbPreset.totalOrbs));
    const specs = [spec.orbPreset.active, ...(spec.orbPreset.companions || [])].slice(0, count);
    const positions =
      count === 1
        ? [{ x: 0.5, y: 0.5, r: 22 }]
        : [
            { x: 0.5, y: 0.5, r: 21 },
            { x: 0.22, y: 0.32, r: 12 },
            { x: 0.78, y: 0.34, r: 12 },
            { x: 0.24, y: 0.72, r: 11 },
            { x: 0.76, y: 0.7, r: 11 },
          ];

    for (let i = 0; i < specs.length; i++) {
      const item = specs[i];
      const pos = positions[i] || positions[0];
      const ox = pos.x * w;
      const oy = pos.y * h;
      const r = pos.r;
      const glowRgb = item?.glowRgb || '';
      const fallbackHex = palette.colors[i % palette.colors.length] || '#a855f7';

      ctx.save();
      const aura = ctx.createRadialGradient(ox, oy, r * 0.4, ox, oy, r * 1.9);
      aura.addColorStop(0, glowRgb ? `rgba(${glowRgb}, 0.55)` : `${fallbackHex}88`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(ox, oy, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(ox, oy);
      traceStudioFramePath(ctx, (item?.shape as OrbShape) || 'circle', r, r);
      const fill = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r);
      fill.addColorStop(0, 'rgba(255,255,255,0.22)');
      fill.addColorStop(0.5, 'rgba(18,20,30,0.88)');
      fill.addColorStop(1, 'rgba(8,9,15,0.96)');
      ctx.fillStyle = fill;
      ctx.fill();

      ctx.lineWidth = i === 0 ? 1.8 : 1.1;
      ctx.strokeStyle = glowRgb ? `rgba(${glowRgb}, 0.95)` : fallbackHex;
      ctx.stroke();
      ctx.restore();
    }
  } else if (spec.studioFrame) {
    const sf = createInitialStudioFrame(w, h);
    const rx = Math.max(18, Math.min(44, 28 * (spec.studioFrame.scaleX || 1)));
    const ry = Math.max(18, Math.min(44, 28 * (spec.studioFrame.scaleY || 1)));
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(spec.studioFrame.rotation || 0);
    traceStudioFramePath(ctx, (spec.studioFrame.shape as OrbShape) || sf.shape, rx, ry);
    ctx.fillStyle = 'rgba(14,16,26,0.85)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = palette.colors[0] || '#a855f7';
    ctx.stroke();
    ctx.restore();
  }
}

export function captureStageThumbnailDataUrl(params: {
  sourceCanvas: HTMLCanvasElement | null;
  liveOrbs: LiveOrbSnapshot[];
  orbPreset: OrbPresetConfig | null;
  viewportWidth: number;
  viewportHeight: number;
  fallback: ProceduralThumbSpec;
}): string | undefined {
  if (typeof document === 'undefined') return undefined;

  const out = document.createElement('canvas');
  out.width = THUMB_WIDTH;
  out.height = THUMB_HEIGHT;
  const ctx = out.getContext('2d');
  if (!ctx) return undefined;

  const { sourceCanvas, liveOrbs, orbPreset, viewportWidth, viewportHeight, fallback } = params;
  const palette = PALETTES[fallback.paletteIndex] ?? PALETTES[0];

  if (sourceCanvas && sourceCanvas.width > 0 && sourceCanvas.height > 0) {
    try {
      ctx.fillStyle = '#090a10';
      ctx.fillRect(0, 0, THUMB_WIDTH, THUMB_HEIGHT);

      const sw = sourceCanvas.width;
      const sh = sourceCanvas.height;
      const coverScale = Math.max(THUMB_WIDTH / sw, THUMB_HEIGHT / sh);
      const dw = sw * coverScale;
      const dh = sh * coverScale;
      const dx = (THUMB_WIDTH - dw) * 0.5;
      const dy = (THUMB_HEIGHT - dh) * 0.5;

      ctx.drawImage(sourceCanvas, dx, dy, dw, dh);

      if (liveOrbs.length > 0) {
        drawVectorOrbsOverlay(
          ctx,
          liveOrbs,
          orbPreset,
          palette.colors,
          viewportWidth,
          viewportHeight,
          THUMB_WIDTH,
          THUMB_HEIGHT
        );
      }

      const encoded = encodeCanvasCompact(out);
      if (encoded) return encoded;
    } catch {
      // Fall back to clean procedural canvas if sourceCanvas is tainted by cross-origin media
    }
  }

  try {
    const cleanOut = document.createElement('canvas');
    cleanOut.width = THUMB_WIDTH;
    cleanOut.height = THUMB_HEIGHT;
    drawProceduralSceneToCanvas(cleanOut, fallback);
    return encodeCanvasCompact(cleanOut);
  } catch {
    return undefined;
  }
}

export function getPresetPreviewDataUrl(preset: ScenePreset): string | undefined {
  if (preset.previewDataUrl) return preset.previewDataUrl;

  const cacheKey = `${preset.id}_${preset.vizMode}_${preset.paletteIndex}_${preset.orbPreset?.totalOrbs ?? 0}`;
  const cached = proceduralThumbCache.get(cacheKey);
  if (cached) return cached;

  if (typeof document === 'undefined') return undefined;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = THUMB_WIDTH;
    canvas.height = THUMB_HEIGHT;
    drawProceduralSceneToCanvas(canvas, {
      vizMode: preset.vizMode,
      paletteIndex: preset.paletteIndex,
      mixEnabled: preset.mixEnabled,
      visualDna: preset.visualDna,
      orbPreset: preset.orbPreset,
      studioFrame: preset.studioFrame,
      showOrbs: preset.showOrbs,
    });
    const encoded = encodeCanvasCompact(canvas);
    if (encoded) {
      if (proceduralThumbCache.size > 80) {
        proceduralThumbCache.clear();
      }
      proceduralThumbCache.set(cacheKey, encoded);
    }
    return encoded;
  } catch {
    return undefined;
  }
}
