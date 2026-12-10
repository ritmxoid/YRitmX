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

  const effect: StageMediaTransition = transition;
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

    // Outgoing slide pushes cleanly off-screen
    ctx.save();
    ctx.translate(dir * shift, 0);
    const prevScale = 1 - 0.03 * ease;
    ctx.scale(prevScale, prevScale);
    ctx.globalAlpha = baseAlpha * (1 - 0.25 * ease);
    drawMediaCover(ctx, prevSource, prevWidth, prevHeight, rx, ry);
    ctx.restore();

    // Incoming slide glides cleanly in edge-to-edge
    ctx.save();
    ctx.translate(-dir * destW + dir * shift, 0);
    ctx.globalAlpha = baseAlpha;
    drawMediaCover(ctx, nextSource, nextW, nextH, rx, ry);
    ctx.restore();

    // Soft luminous seam along wipe boundary
    const seamX = -dir * rx + dir * shift;
    const seamAlpha = Math.sin(Math.PI * t) * 0.38 * baseAlpha;
    if (seamAlpha > 0.01) {
      const seamHalf = Math.max(10, Math.min(30, destW * 0.045));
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
    const inScale = 0.08 + 0.92 * easeOut;

    ctx.save();
    ctx.beginPath();
    ctx.rect(-rx, -ry, destW, destH);
    ctx.clip();

    // Outgoing frame expands outward and dims smoothly behind incoming frame
    ctx.save();
    const outScale = 1 + 0.12 * ease;
    ctx.scale(outScale, outScale);
    ctx.globalAlpha = baseAlpha * (1 - 0.55 * ease);
    drawMediaCover(ctx, prevSource, prevWidth, prevHeight, rx, ry);
    ctx.restore();

    // Incoming frame emerges crisply from exact center
    ctx.save();
    ctx.scale(inScale, inScale);
    ctx.globalAlpha = baseAlpha * Math.min(1, t * 5);
    drawMediaCover(ctx, nextSource, nextW, nextH, rx, ry);
    ctx.restore();

    // Crisp luminous expansion border on the incoming frame
    const ringAlpha = Math.sin(Math.PI * t) * 0.32 * baseAlpha;
    if (ringAlpha > 0.01) {
      ctx.strokeStyle = `rgba(255,255,255,${ringAlpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(2, Math.min(destW, destH) * 0.014);
      ctx.strokeRect(-rx * inScale, -ry * inScale, destW * inScale, destH * inScale);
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

    // Incoming scene settles smoothly behind opening curtain halves
    ctx.save();
    const backScale = 1.06 - 0.06 * ease;
    ctx.scale(backScale, backScale);
    ctx.globalAlpha = baseAlpha;
    drawMediaCover(ctx, nextSource, nextW, nextH, rx, ry);
    ctx.restore();

    // Subtle shutter depth shadow just inside the parting curtain gap
    const shadowAlpha = Math.sin(Math.PI * t) * 0.34 * baseAlpha;
    if (shadowAlpha > 0.01 && openDx > 1) {
      const shW = Math.min(openDx, Math.max(12, destW * 0.06));
      const leftSh = ctx.createLinearGradient(-openDx, 0, -openDx + shW, 0);
      leftSh.addColorStop(0, `rgba(0,0,0,${shadowAlpha.toFixed(3)})`);
      leftSh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = leftSh;
      ctx.fillRect(-openDx, -ry, shW, destH);

      const rightSh = ctx.createLinearGradient(openDx, 0, openDx - shW, 0);
      rightSh.addColorStop(0, `rgba(0,0,0,${shadowAlpha.toFixed(3)})`);
      rightSh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rightSh;
      ctx.fillRect(openDx - shW, -ry, shW, destH);
    }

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
    const edgeAlpha = Math.sin(Math.PI * t) * 0.42 * baseAlpha;
    if (edgeAlpha > 0.01) {
      const glowW = Math.max(7, Math.min(20, destW * 0.028));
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

  // 'dots' (Disassemble into floating circular dots & reassemble into next frame)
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
  const targetDots = 160;
  const cols = Math.max(8, Math.min(18, Math.round(Math.sqrt(targetDots * aspect))));
  const rows = Math.max(8, Math.min(18, Math.round(targetDots / cols)));
  const cellW = destW / cols;
  const cellH = destH / rows;
  const srcCellW = bufW / cols;
  const srcCellH = bufH / rows;
  const restDotR = Math.hypot(cellW, cellH) * 0.52;
  const flightDotR = Math.min(cellW, cellH) * 0.44;

  ctx.save();
  ctx.beginPath();
  ctx.rect(-rx, -ry, destW, destH);
  ctx.clip();

  // Rapidly dissolve solid background seam at start & seal crisply at end so dot scatter stands out
  const prevBaseAlpha = baseAlpha * (1 - smoothstep(0.0, 0.14, t));
  if (prevBaseAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = prevBaseAlpha;
    ctx.drawImage(prevBuf, -rx, -ry, destW, destH);
    ctx.restore();
  }

  const nextBaseAlpha = baseAlpha * smoothstep(0.84, 1.0, t);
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
      const stagger = diag * 0.42 + h1 * 0.58;

      const cx = -rx + (c + 0.5) * cellW;
      const cy = -ry + (r + 0.5) * cellH;
      const sx = c * srcCellW;
      const sy = r * srcCellH;

      // Disassemble outgoing dots outward with clear separation
      const pOut = clamp01((t - stagger * 0.22) / 0.48);
      if (pOut < 0.98) {
        const eo = pOut * pOut;
        const scatterOut = smoothstep(0.0, 0.25, pOut);
        const ox =
          ((h1 - 0.5) * cellW * 4.6 + Math.cos(h2 * Math.PI * 2) * cellW * 1.6) * eo;
        const oy =
          ((h2 - 0.5) * cellH * 4.6 +
            Math.sin(h1 * Math.PI * 2) * cellH * 1.6 -
            cellH * 0.9) *
          eo;
        const rOut =
          (restDotR * (1 - scatterOut) + flightDotR * scatterOut) * (1 - 0.78 * eo);
        const alphaOut = baseAlpha * (1 - eo * 0.95);
        if (alphaOut > 0.02 && rOut > 0.8) {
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

      // Assemble incoming dots back into exact grid cells
      const pIn = clamp01((t - 0.26 - stagger * 0.22) / 0.48);
      if (pIn > 0.02) {
        const ei = 1 - Math.pow(1 - pIn, 3);
        const rem = 1 - ei;
        const lockIn = smoothstep(0.74, 1.0, pIn);
        const ix =
          ((h2 - 0.5) * cellW * 4.6 + Math.sin(h1 * Math.PI * 2) * cellW * 1.5) * rem;
        const iy =
          ((h1 - 0.5) * cellH * 4.6 +
            Math.cos(h2 * Math.PI * 2) * cellH * 1.5 +
            cellH * 0.9) *
          rem;
        const rIn =
          (flightDotR * (1 - lockIn) + restDotR * lockIn) * (0.22 + 0.78 * ei);
        const alphaIn = baseAlpha * Math.min(1, pIn * 1.75);
        if (alphaIn > 0.02 && rIn > 0.8) {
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
