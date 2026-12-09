import { StageMediaTransition } from '../types/audio';
import { drawMediaCover } from './studioFrameRenderer';

export interface MediaTransitionState {
  prevSource: CanvasImageSource;
  prevWidth: number;
  prevHeight: number;
  progress: number;
  transition: StageMediaTransition;
}

export interface MediaTransitionScratchBuffers {
  prevCanvas?: HTMLCanvasElement;
  nextCanvas?: HTMLCanvasElement;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function fract(x: number): number {
  return x - Math.floor(x);
}

function computeCoverCrop(
  sourceW: number,
  sourceH: number,
  destW: number,
  destH: number
): { sx: number; sy: number; sw: number; sh: number } {
  const srcAspect = sourceW / Math.max(1, sourceH);
  const dstAspect = destW / Math.max(1, destH);
  let sx = 0;
  let sy = 0;
  let sw = sourceW;
  let sh = sourceH;

  if (srcAspect > dstAspect) {
    sw = sourceH * dstAspect;
    sx = (sourceW - sw) * 0.5;
  } else {
    sh = sourceW / dstAspect;
    sy = (sourceH - sh) * 0.5;
  }
  return { sx, sy, sw, sh };
}

function renderFittedToScratch(
  canvas: HTMLCanvasElement,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  targetW: number,
  targetH: number
): boolean {
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const sctx = canvas.getContext('2d');
  if (!sctx) return false;
  const { sx, sy, sw, sh } = computeCoverCrop(srcW, srcH, targetW, targetH);
  try {
    sctx.clearRect(0, 0, targetW, targetH);
    sctx.drawImage(source, sx, sy, sw, sh, 0, 0, targetW, targetH);
    return true;
  } catch {
    return false;
  }
}

export function drawMediaCoverWithTransition(
  ctx: CanvasRenderingContext2D,
  nextSource: CanvasImageSource | null,
  nextW: number,
  nextH: number,
  rx: number,
  ry: number,
  transitionState?: MediaTransitionState | null,
  scratch?: MediaTransitionScratchBuffers,
  prefersReducedMotion = false
): void {
  const hasNext = Boolean(nextSource && nextW > 0 && nextH > 0);
  const hasPrev = Boolean(
    transitionState &&
      transitionState.prevSource &&
      transitionState.prevWidth > 0 &&
      transitionState.prevHeight > 0
  );

  if (!transitionState || !hasPrev) {
    if (hasNext && nextSource) {
      drawMediaCover(ctx, nextSource, nextW, nextH, rx, ry);
    }
    return;
  }

  const { prevSource, prevWidth, prevHeight, progress, transition } = transitionState;

  // Keep outgoing frame solid while incoming video/image finishes decoding its first frame
  if (!hasNext || !nextSource) {
    drawMediaCover(ctx, prevSource, prevWidth, prevHeight, rx, ry);
    return;
  }

  const t = clamp01(progress);
  if (t >= 0.999) {
    drawMediaCover(ctx, nextSource, nextW, nextH, rx, ry);
    return;
  }
  if (t <= 0.001) {
    drawMediaCover(ctx, prevSource, prevWidth, prevHeight, rx, ry);
    return;
  }

  const destW = rx * 2;
  const destH = ry * 2;
  if (destW <= 0 || destH <= 0) return;

  const effect: StageMediaTransition = prefersReducedMotion ? 'dissolve' : transition;
  const baseAlpha = ctx.globalAlpha;
  const ease = 0.5 - 0.5 * Math.cos(Math.PI * t);
  const easeOut = 1 - Math.pow(1 - t, 3);

  if (effect === 'dissolve') {
    ctx.save();
    if (baseAlpha >= 0.99) {
      ctx.globalAlpha = baseAlpha;
      drawMediaCover(ctx, prevSource, prevWidth, prevHeight, rx, ry);
      ctx.globalAlpha = baseAlpha * ease;
      drawMediaCover(ctx, nextSource, nextW, nextH, rx, ry);
    } else {
      ctx.globalAlpha = baseAlpha * Math.max(0, 1 - ease * 0.92);
      drawMediaCover(ctx, prevSource, prevWidth, prevHeight, rx, ry);
      ctx.globalAlpha = baseAlpha * ease;
      drawMediaCover(ctx, nextSource, nextW, nextH, rx, ry);
    }
    ctx.restore();
    return;
  }

  if (effect === 'slide-left' || effect === 'slide-right') {
    const dir = effect === 'slide-left' ? -1 : 1;
    const shift = ease * destW;

    ctx.save();
    ctx.beginPath();
    ctx.rect(-rx, -ry, destW, destH);
    ctx.clip();

    // Outgoing slide glides out slightly receding
    ctx.save();
    ctx.translate(dir * shift * 0.85, 0);
    const prevScale = 1 - 0.045 * ease;
    ctx.scale(prevScale, prevScale);
    ctx.globalAlpha = baseAlpha * (1 - 0.35 * ease);
    drawMediaCover(ctx, prevSource, prevWidth, prevHeight, rx, ry);
    ctx.restore();

    // Incoming slide glides cleanly in
    ctx.save();
    ctx.translate(-dir * destW + dir * shift, 0);
    ctx.globalAlpha = baseAlpha;
    drawMediaCover(ctx, nextSource, nextW, nextH, rx, ry);
    ctx.restore();

    // Soft luminous seam along wipe boundary
    const seamX = -dir * rx + dir * shift;
    const seamAlpha = Math.sin(Math.PI * t) * 0.28 * baseAlpha;
    if (seamAlpha > 0.01) {
      const seamHalf = Math.max(8, Math.min(26, destW * 0.04));
      const seamGrad = ctx.createLinearGradient(seamX - seamHalf, 0, seamX + seamHalf, 0);
      seamGrad.addColorStop(0, 'rgba(255,255,255,0)');
      seamGrad.addColorStop(0.5, `rgba(255,255,255,${seamAlpha.toFixed(3)})`);
      seamGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = seamGrad;
      ctx.fillRect(seamX - seamHalf, -ry, seamHalf * 2, destH);
    }

    ctx.restore();
    return;
  }

  if (effect === 'zoom-center') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-rx, -ry, destW, destH);
    ctx.clip();

    // Outgoing frame gently expands forward and softens
    ctx.save();
    const outScale = 1 + 0.08 * ease;
    ctx.scale(outScale, outScale);
    ctx.globalAlpha = baseAlpha * (1 - 0.45 * ease);
    drawMediaCover(ctx, prevSource, prevWidth, prevHeight, rx, ry);
    ctx.restore();

    // Incoming frame emerges smoothly from center point
    ctx.save();
    const inScale = 0.06 + 0.94 * easeOut;
    ctx.scale(inScale, inScale);
    ctx.globalAlpha = baseAlpha * Math.min(1, ease * 1.4);
    drawMediaCover(ctx, nextSource, nextW, nextH, rx, ry);
    ctx.restore();

    // Soft glowing center pulse ring on expansion
    const ringAlpha = Math.sin(Math.PI * t) * 0.22 * baseAlpha;
    if (ringAlpha > 0.01) {
      ctx.strokeStyle = `rgba(255,255,255,${ringAlpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, Math.min(destW, destH) * 0.01);
      ctx.strokeRect(-rx * (0.06 + 0.94 * easeOut), -ry * (0.06 + 0.94 * easeOut), destW * (0.06 + 0.94 * easeOut), destH * (0.06 + 0.94 * easeOut));
    }

    ctx.restore();
    return;
  }

  if (effect === 'curtain') {
    const openDx = ease * rx;
    const panelW = Math.max(0, rx - openDx + 0.75);

    ctx.save();
    ctx.beginPath();
    ctx.rect(-rx, -ry, destW, destH);
    ctx.clip();

    // Incoming scene settles smoothly behind opening curtain panels
    ctx.save();
    const backScale = 1.05 - 0.05 * ease;
    ctx.scale(backScale, backScale);
    ctx.globalAlpha = baseAlpha;
    drawMediaCover(ctx, nextSource, nextW, nextH, rx, ry);
    ctx.restore();

    if (panelW > 0.5) {
      // Left curtain panel
      ctx.save();
      ctx.beginPath();
      ctx.rect(-rx, -ry, panelW, destH);
      ctx.clip();
      ctx.translate(-openDx, 0);
      drawMediaCover(ctx, prevSource, prevWidth, prevHeight, rx, ry);
      ctx.restore();

      // Right curtain panel
      ctx.save();
      ctx.beginPath();
      ctx.rect(openDx - 0.75, -ry, panelW, destH);
      ctx.clip();
      ctx.translate(openDx, 0);
      drawMediaCover(ctx, prevSource, prevWidth, prevHeight, rx, ry);
      ctx.restore();
    }

    // Dual curtain split shimmer lines
    const edgeAlpha = Math.sin(Math.PI * t) * 0.34 * baseAlpha;
    if (edgeAlpha > 0.01) {
      const glowW = Math.max(6, Math.min(18, destW * 0.025));
      for (const seamX of [-openDx, openDx]) {
        const edgeGrad = ctx.createLinearGradient(seamX - glowW, 0, seamX + glowW, 0);
        edgeGrad.addColorStop(0, 'rgba(255,255,255,0)');
        edgeGrad.addColorStop(0.5, `rgba(255,255,255,${edgeAlpha.toFixed(3)})`);
        edgeGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = edgeGrad;
        ctx.fillRect(seamX - glowW, -ry, glowW * 2, destH);
      }
    }

    ctx.restore();
    return;
  }

  // 'dots' (Disassemble into dots & reassemble into next frame)
  if (typeof document === 'undefined' || !scratch) {
    ctx.save();
    drawMediaCover(ctx, prevSource, prevWidth, prevHeight, rx, ry);
    ctx.globalAlpha = baseAlpha * ease;
    drawMediaCover(ctx, nextSource, nextW, nextH, rx, ry);
    ctx.restore();
    return;
  }

  if (!scratch.prevCanvas) {
    scratch.prevCanvas = document.createElement('canvas');
  }
  if (!scratch.nextCanvas) {
    scratch.nextCanvas = document.createElement('canvas');
  }

  const maxBufSide = 320;
  const bufScale = Math.min(1, maxBufSide / Math.max(destW, destH, 1));
  const bufW = Math.max(24, Math.round(destW * bufScale));
  const bufH = Math.max(24, Math.round(destH * bufScale));

  const prevOk = renderFittedToScratch(
    scratch.prevCanvas,
    prevSource,
    prevWidth,
    prevHeight,
    bufW,
    bufH
  );
  const nextOk = renderFittedToScratch(scratch.nextCanvas, nextSource, nextW, nextH, bufW, bufH);

  if (!prevOk || !nextOk) {
    ctx.save();
    drawMediaCover(ctx, prevSource, prevWidth, prevHeight, rx, ry);
    ctx.globalAlpha = baseAlpha * ease;
    drawMediaCover(ctx, nextSource, nextW, nextH, rx, ry);
    ctx.restore();
    return;
  }

  const prevBuf = scratch.prevCanvas;
  const nextBuf = scratch.nextCanvas;
  const aspect = Math.max(0.3, Math.min(3.5, destW / destH));
  const targetDots = 144;
  const cols = Math.max(8, Math.min(16, Math.round(Math.sqrt(targetDots * aspect))));
  const rows = Math.max(8, Math.min(16, Math.round(targetDots / cols)));
  const cellW = destW / cols;
  const cellH = destH / rows;
  const srcCellW = bufW / cols;
  const srcCellH = bufH / rows;
  const dotBaseR = Math.hypot(cellW, cellH) * 0.56;

  ctx.save();
  ctx.beginPath();
  ctx.rect(-rx, -ry, destW, destH);
  ctx.clip();

  // Gentle foundation cross-fade at start and finish so edges never flash empty
  const prevBaseAlpha = baseAlpha * (1 - smoothstep(0.06, 0.34, t));
  if (prevBaseAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = prevBaseAlpha;
    ctx.drawImage(prevBuf, -rx, -ry, destW, destH);
    ctx.restore();
  }

  const nextBaseAlpha = baseAlpha * smoothstep(0.68, 0.96, t);
  if (nextBaseAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = nextBaseAlpha;
    ctx.drawImage(nextBuf, -rx, -ry, destW, destH);
    ctx.restore();
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const h1 = fract(Math.sin(c * 12.9898 + r * 78.233) * 43758.5453);
      const h2 = fract(Math.sin((c + 19) * 39.346 + (r + 7) * 11.135) * 24634.6345);
      const diag = (c / Math.max(1, cols - 1) + r / Math.max(1, rows - 1)) * 0.5;
      const stagger = diag * 0.45 + h1 * 0.55;

      const cx = -rx + (c + 0.5) * cellW;
      const cy = -ry + (r + 0.5) * cellH;
      const sx = c * srcCellW;
      const sy = r * srcCellH;

      // Disassemble outgoing dots
      const pOut = clamp01((t - stagger * 0.24) / 0.52);
      if (pOut < 0.98) {
        const eo = pOut * pOut;
        const ox =
          (h1 - 0.5) * cellW * 3.8 * eo + Math.cos(h2 * Math.PI * 2) * cellW * 1.4 * eo;
        const oy =
          (h2 - 0.5) * cellH * 3.8 * eo +
          Math.sin(h1 * Math.PI * 2) * cellH * 1.4 * eo -
          cellH * 0.7 * eo;
        const rOut = dotBaseR * (1 - 0.88 * eo);
        const alphaOut = baseAlpha * (1 - eo);
        if (alphaOut > 0.02 && rOut > 0.6) {
          const dx = cx + ox;
          const dy = cy + oy;
          ctx.save();
          ctx.globalAlpha = alphaOut;
          ctx.beginPath();
          ctx.arc(dx, dy, rOut, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(
            prevBuf,
            sx,
            sy,
            srcCellW,
            srcCellH,
            dx - cellW * 0.62,
            dy - cellH * 0.62,
            cellW * 1.24,
            cellH * 1.24
          );
          ctx.restore();
        }
      }

      // Assemble incoming dots
      const pIn = clamp01((t - 0.24 - stagger * 0.24) / 0.52);
      if (pIn > 0.02) {
        const ei = 1 - Math.pow(1 - pIn, 3);
        const rem = 1 - ei;
        const ix =
          (h2 - 0.5) * cellW * 4.0 * rem + Math.sin(h1 * Math.PI * 2) * cellW * 1.3 * rem;
        const iy =
          (h1 - 0.5) * cellH * 4.0 * rem +
          Math.cos(h2 * Math.PI * 2) * cellH * 1.3 * rem +
          cellH * 0.7 * rem;
        const rIn = dotBaseR * (0.14 + 0.86 * ei);
        const alphaIn = baseAlpha * Math.min(1, pIn * 1.55);
        if (alphaIn > 0.02 && rIn > 0.6) {
          const dx = cx + ix;
          const dy = cy + iy;
          ctx.save();
          ctx.globalAlpha = alphaIn;
          ctx.beginPath();
          ctx.arc(dx, dy, rIn, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(
            nextBuf,
            sx,
            sy,
            srcCellW,
            srcCellH,
            dx - cellW * 0.62,
            dy - cellH * 0.62,
            cellW * 1.24,
            cellH * 1.24
          );
          ctx.restore();
        }
      }
    }
  }

  ctx.restore();
}
