import { DEFAULT_COVER_IMAGE, PALETTES } from '../constants/visualizer';
import {
  BackdropOverlayMode,
  FrameMotionMode,
  FrameRotationTarget,
  VisualDNA,
} from '../types/audio';
import { OrbFxState, renderOrbFxFrame } from './orbEffectsRenderer';
import {
  drawMediaCoverWithTransition,
  MediaTransitionScratchBuffers,
  MediaTransitionState,
} from './stageTransitionRenderer';
import {
  createInitialStudioFrame,
  drawMediaCover,
  drawStudioEditOverlay,
  getStudioShapeRadii,
  LiveOrbSnapshot,
  StudioFrameState,
  traceStudioFramePath,
} from './studioFrameRenderer';

export interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  colorIdx: number;
}

export interface StarPoint {
  x: number;
  y: number;
  z: number;
  colorIdx: number;
}

export interface MeteorItem {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  colorIdx: number;
}

export interface NeuralNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  colorIdx: number;
}

export interface HexSubBranch {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  cx: number;
  cy: number;
  r: number;
  theta: number;
  hasInnerRing: boolean;
  glowTip: boolean;
}

export interface HexBranch {
  vertexIdx: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  cx: number;
  cy: number;
  r: number;
  theta: number;
  hasInnerRing: boolean;
  glowTip: boolean;
  subBranch: HexSubBranch | null;
}

export interface HexPrimaryNode {
  ox: number;
  oy: number;
  r: number;
  theta: number;
  lineWidth: number;
  glowVertexIdx: number;
  hasSecondaryFlare: boolean;
  secondaryVertexIdx: number;
  hasInnerRing: boolean;
  innerRingRatio: number;
}

export interface HexCluster {
  id: number;
  mode: 'linear' | 'orbital' | 'arc';
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  orbitRadiusX: number;
  orbitRadiusY: number;
  orbitFreq: number;
  arcAmpX: number;
  arcAmpY: number;
  arcFreq: number;
  phase: number;
  speedMult: number;
  minFactor: number;
  maxFactor: number;
  scaleFreq: number;
  rotBase: number;
  rotSpeed: number;
  hueOffset: number;
  hexNodes: HexPrimaryNode[];
  branches: HexBranch[];
}

export interface HexBokehItem {
  isRing: boolean;
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  phase: number;
  radiusFactor: number;
  scaleAmp: number;
  scaleFreq: number;
  alphaBase: number;
  hueOffset: number;
  layer: number;
}

export interface HexLatticeCache {
  seedKey: number;
  baseHue: number;
  hueDriftRate: number;
  bokehItems: HexBokehItem[];
  clusters: HexCluster[];
}

export interface SnowflakePlexusNode {
  relAngleFrac: number;
  baseLen: number;
  anchorOffsets: number[];
  dotSize: number;
  freqPos: number;
  alphaScale: number;
  tier: 0 | 1 | 2;
  phaseOffset: number;
  crossLinkIdx: number;
}

export interface SnowflakeSpire {
  relAngleFrac: number;
  len: number;
  shoulderOffset: number;
  shoulderLen: number;
  anchorSpread: number;
  chordCount: number;
  freqPos: number;
  tipSize: number;
  isPrimary: boolean;
}

export interface SnowflakeCache {
  seedKey: number;
  symmetry: number;
  scaleMult: number;
  innerRatio: number;
  gradAxisAngle: number;
  rotSpeed: number;
  hueBaseOffset: number;
  poleSpread: number;
  hueDriftRate: number;
  spires: SnowflakeSpire[];
  halfSectorNodes: SnowflakePlexusNode[];
}

export interface CyberstormWaveMode {
  kx: number;
  kz: number;
  speed: number;
  amp: number;
  phaseOffset: number;
  ridgeMix: number;
}

export type CyberstormVariant = 'dots' | 'dots-silk' | 'neon-mesh' | 'bokeh-dunes';

export interface CyberstormCache {
  seedKey: number;
  rows: number;
  cols: number;
  variant: CyberstormVariant;
  colorMode: 0 | 1 | 2 | 3;
  horizonFrac: number;
  cameraRoll: number;
  camHeightFactor: number;
  fovFactor: number;
  zNear: number;
  zFar: number;
  gridWidthFactor: number;
  flowSpeed: number;
  lateralDrift: number;
  ridgePower: number;
  hueBaseOffset: number;
  hueSpreadFlank: number;
  hueSpreadPeak: number;
  hueDriftRate: number;
  dotScale: number;
  waveModes: CyberstormWaveMode[];
}

export type NeuralTopology = 'ganglia-vortex' | 'double-cortex' | 'spiral-bloom' | 'aurora-web';

export interface NeuralVoid {
  nx: number;
  ny: number;
  radius: number;
  swirl: number;
  strength: number;
}

export interface NeuralStrand {
  hubIdx: number;
  parentIdx: number;
  spawnAt: number;
  depth: 0 | 1 | 2;
  ptsX: Float32Array;
  ptsY: Float32Array;
  segCount: number;
  growthProgress: number;
  growSpeed: number;
  fadeAlpha: number;
  depthTier: 0 | 1 | 2;
  hueBand: 0 | 1 | 2;
  widthScale: number;
  freqPos: number;
  phaseOffset: number;
  beadTs: Float32Array;
  beadSizes: Float32Array;
  beadAlphas: Float32Array;
  isActive: boolean;
  flashBoost: number;
}

export interface NeuralHub {
  baseNx: number;
  baseNy: number;
  nx: number;
  ny: number;
  driftPhaseX: number;
  driftPhaseY: number;
  driftSpeed: number;
  driftAmp: number;
  coreSize: number;
  hueBand: 0 | 1 | 2;
  cycleAge: number;
  growDuration: number;
  fireDuration: number;
  dissolveDuration: number;
  generation: number;
  pulseCharge: number;
  state: 'growing' | 'firing' | 'dissolving';
}

export interface NeuralPulse {
  strandIdx: number;
  t: number;
  speed: number;
  dir: 1 | -1;
  hueBand: 0 | 1 | 2;
  size: number;
  alpha: number;
  splitDone: boolean;
}

export interface NeuralBridge {
  hubA: number;
  hubB: number;
  life: number;
  maxLife: number;
  arcBend: number;
  hueBand: 0 | 1 | 2;
  intensity: number;
  travelT: number;
}

export interface NeuralRipple {
  nx: number;
  ny: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  hueBand: 0 | 1 | 2;
}

export interface NeuralBokehOrb {
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  layer: 0 | 1;
  hueBand: 0 | 1 | 2;
  twinklePhase: number;
  twinkleSpeed: number;
}

export interface NeuralGrowthCache {
  seedKey: number;
  topology: NeuralTopology;
  hueBaseOffset: number;
  hueSpreadMid: number;
  hueSpreadAccent: number;
  hueDriftRate: number;
  scaleMult: number;
  growthSpeedMult: number;
  globalSwirl: number;
  voids: NeuralVoid[];
  hubs: NeuralHub[];
  strands: NeuralStrand[];
  pulses: NeuralPulse[];
  bridges: NeuralBridge[];
  ripples: NeuralRipple[];
  bokehOrbs: NeuralBokehOrb[];
  simTime: number;
  bridgeCooldown: number;
  pulseSpawnTimer: number;
  rippleCooldown: number;
  initialized: boolean;
}

export type SingularityVariant = 'vortex-ribbon' | 'dual-helix' | 'hyper-funnel' | 'folded-veil';

export interface SingularityRibbon {
  tiltAngle: number;
  widthNear: number;
  widthThroat: number;
  twistTurns: number;
  depthCurve: number;
  phaseOffset: number;
  flowMult: number;
  crossBands: number;
  hueBand: 0 | 1 | 2;
  alphaScale: number;
  isHero: boolean;
  archOffset: number;
}

export interface SingularityPhoton {
  x: number;
  y: number;
  z: number;
  speed: number;
  swirlBias: number;
  hueBand: 0 | 1 | 2;
  alpha: number;
  size: number;
}

export interface SingularityTendril {
  angle: number;
  length: number;
  curve: number;
  width: number;
  phase: number;
  speed: number;
}

export interface SingularityCache {
  seedKey: number;
  variant: SingularityVariant;
  colorMode: 0 | 1 | 2 | 3;
  hueBaseOffset: number;
  hueSpreadMid: number;
  hueSpreadRim: number;
  hueDriftRate: number;
  flowSpeed: number;
  twistStrength: number;
  swirlDir: 1 | -1;
  funnelRings: number;
  funnelLongs: number;
  funnelWarpHarmonic: number;
  funnelTiltX: number;
  funnelTiltY: number;
  cameraSwayAmp: number;
  scaleMult: number;
  throatRadiusFrac: number;
  coreOffsetX: number;
  coreOffsetY: number;
  ribbons: SingularityRibbon[];
  photons: SingularityPhoton[];
  tendrils: SingularityTendril[];
  simTime: number;
  travelTime: number;
  // 5-tier random warp speed cycling (slow cosmic drift -> blazing hyperspace)
  speedTier: 0 | 1 | 2 | 3 | 4;
  currentSpeedMult: number;
  tierTimer: number;
  tierHoldSec: number;
  tierRngState: number;
  // Pre-allocated scratch buffers for zero per-frame GC spikes
  ringX: Float32Array;
  ringY: Float32Array;
  ribbonPtsX: Float32Array;
  ribbonPtsY: Float32Array;
}

export type MagicSmokeVariant = 'arcane-ring' | 'twin-vortex' | 'nebula-crown' | 'ether-veil';

export interface MagicSmokeEddy {
  orbitRadius: number;
  orbitAngle: number;
  orbitSpeed: number;
  strength: number;
  radius: number;
  sign: 1 | -1;
}

export interface MagicSmokeWisp {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  age: number;
  maxAge: number;
  speedMult: number;
  width: number;
  colorGroup: 0 | 1 | 2;
  alpha: number;
  phase: number;
  ringTarget: number;
}

export interface MagicSmokeSparkle {
  angle: number;
  radius: number;
  angSpeed: number;
  radDrift: number;
  size: number;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
  colorGroup: 0 | 1 | 2;
  isStar: boolean;
}

export interface MagicSmokeCache {
  seedKey: number;
  variant: MagicSmokeVariant;
  colorMode: 0 | 1 | 2 | 3;
  hueBaseOffset: number;
  hueDriftRate: number;
  swirlDir: 1 | -1;
  speedMult: number;
  turbulence: number;
  curlScale: number;
  eyeRadiusFrac: number;
  ringWidthFrac: number;
  dissolveRate: number;
  scaleMult: number;
  eddies: MagicSmokeEddy[];
  wisps: MagicSmokeWisp[];
  sparkles: MagicSmokeSparkle[];
  simTime: number;
  smokeCanvas?: HTMLCanvasElement;
  smokeCtx?: CanvasRenderingContext2D | null;
  bufferW: number;
  bufferH: number;
  warmedUp: boolean;
  lastHueA: number;
  lastHueB: number;
}

export interface VisualizerSimState {
  freqData: Uint8Array<ArrayBuffer>;
  timeData: Uint8Array<ArrayBuffer>;
  peakCaps: Float32Array;
  stars: StarPoint[];
  sparks: SparkParticle[];
  meteors: MeteorItem[];
  neuralNodes: NeuralNode[];
  smoothBass: number;
  smoothMid: number;
  smoothHigh: number;
  prevBass: number;
  phase: number;
  songHue: number;
  frameCounter: number;
  anchorX: number;
  anchorY: number;
  softFrameCanvas?: HTMLCanvasElement;
  softMaskCanvas?: HTMLCanvasElement;
  spectrumCanvas?: HTMLCanvasElement;
  transScratch?: MediaTransitionScratchBuffers;
  hexLatticeCaches?: Record<number, HexLatticeCache>;
  snowflakeCaches?: Record<number, SnowflakeCache>;
  cyberstormCaches?: Record<number, CyberstormCache>;
  neuralGrowthCaches?: Record<number, NeuralGrowthCache>;
  singularityCaches?: Record<number, SingularityCache>;
  magicSmokeCaches?: Record<number, MagicSmokeCache>;
}

export interface RenderVisualizerFrameParams {
  ctx: CanvasRenderingContext2D;
  sim: VisualizerSimState;
  width: number;
  height: number;
  nowSec: number;
  dtSec: number;
  isPlaying: boolean;
  vizMode: number;
  paletteIndex: number;
  visualDna: VisualDNA;
  isZenMode: boolean;
  isRecordArmed: boolean;
  isRecording: boolean;
  studioActive: boolean;
  layeredBg: boolean;
  prefersReducedMotion: boolean;
  /** Optional active studio frame state (mutated smoothly for drift unless paused/editing). */
  studioFrame: StudioFrameState | null;
  frameMotion?: FrameMotionMode;
  frameRotationTarget?: FrameRotationTarget;
  isEditingStudioFrame?: boolean;
  /** Media source rendered inside the studio frame or centered orb. */
  mediaSource: CanvasImageSource | null;
  mediaWidth: number;
  mediaHeight: number;
  mediaTransition?: MediaTransitionState | null;
  /** Optional track caption rendered beneath the cover frame/orb when enabled. */
  coverCaptionTitle?: string | null;
  coverCaptionArtist?: string | null;
  /** Optional fullscreen photo/video backdrop rendered behind all visualizer themes. */
  backdropSource?: CanvasImageSource | null;
  backdropWidth?: number;
  backdropHeight?: number;
  backdropTransition?: MediaTransitionState | null;
  backdropOverlay?: BackdropOverlayMode;
  /** Skips drawing the default centered cover orb when recording with a fullscreen custom backdrop. */
  skipFallbackCenterOrb?: boolean;
  showStudioOverlay?: boolean;
  /** Optional Zen Mode flying orbs snapshot list + resolver for orb cover images. */
  orbSnapshots?: LiveOrbSnapshot[] | null;
  orbViewportWidth?: number;
  orbViewportHeight?: number;
  resolveOrbImage?: (src: string) => { img: HTMLImageElement; ok: boolean } | null;
  /** Advances Zen orb positions slightly per frame during offline rendering. */
  advanceOrbPhysics?: boolean;
}

function hexToHsl(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  return [h, s * 100, l * 100];
}

function hsla(hex: string, hueShift: number, alpha: number, satBoost = 0, lightBoost = 0): string {
  const [h, s, l] = hexToHsl(hex);
  const nh = (((h + hueShift) % 360) + 360) % 360;
  const ns = s < 5 ? s : Math.min(100, Math.max(15, s + satBoost));
  const nl = Math.min(96, Math.max(12, l + lightBoost));
  return `hsla(${nh.toFixed(1)}, ${ns.toFixed(0)}%, ${nl.toFixed(0)}%, ${alpha.toFixed(3)})`;
}

function seededUnit(seed: number, index: number): number {
  const x = Math.sin(seed * 12.9898 + index * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const HEX_SCALE_REGIMES = ['small-to-medium', 'medium', 'large-to-medium', 'extreme'] as const;

function hexWrapHue(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function createHexSeededRandom(seedValue: number): () => number {
  let a = Math.imul(Math.floor(Number(seedValue) * 1000) ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  if (a === 0) a = 0x12345678;

  return function nextRand(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getHexSeedConfig(seedValue: number) {
  const rand = createHexSeededRandom(Number(seedValue) || 1);
  const regimeIndex = Math.floor(rand() * HEX_SCALE_REGIMES.length);
  const regime = HEX_SCALE_REGIMES[regimeIndex];
  const zoomProfile = Math.pow(rand(), 1.05);
  const structureCount = 1 + Math.floor(rand() * 10);

  return {
    regime,
    zoomProfile,
    structureCount,
  };
}

function getHexVertex(
  cx: number,
  cy: number,
  r: number,
  k: number,
  rotation = 0,
  theta = -Math.PI / 6
): { x: number; y: number; angle: number } {
  const angle = theta + rotation + (k * Math.PI) / 3;
  return {
    x: cx + Math.cos(angle) * r,
    y: cy + Math.sin(angle) * r,
    angle,
  };
}

function buildHexLatticeCache(seedKey: number): HexLatticeCache {
  const rand = createHexSeededRandom(seedKey);
  const { regime, zoomProfile, structureCount } = getHexSeedConfig(seedKey);

  const baseHue = 196 + (rand() - 0.5) * 38;
  const hueDriftRate = 7 + rand() * 14;
  const trajectoryModes: Array<'linear' | 'orbital' | 'arc'> = ['linear', 'orbital', 'arc'];

  const bokehCount = 18 + Math.floor(rand() * 8);
  const bokehItems: HexBokehItem[] = Array.from({ length: bokehCount }, (_, idx) => ({
    isRing: rand() > 0.55,
    nx: rand(),
    ny: rand(),
    vx: (rand() - 0.5) * 0.022,
    vy: (rand() - 0.5) * 0.022,
    phase: rand() * Math.PI * 2,
    radiusFactor: 0.02 + rand() * 0.08,
    scaleAmp: 0.12 + rand() * 0.22,
    scaleFreq: 0.4 + rand() * 0.75,
    alphaBase: 0.045 + rand() * 0.085,
    hueOffset: (rand() - 0.5) * 48,
    layer: idx % 2,
  }));

  const clusters: HexCluster[] = Array.from({ length: structureCount }, (_, cIdx) => {
    const mode = trajectoryModes[Math.floor(rand() * trajectoryModes.length)];
    const baseRadius = 22 + rand() * 28;
    const speedMult = 0.55 + rand() * 1.1;
    const theta = -Math.PI / 6;

    let minFactor = 0.08;
    let maxFactor = 0.24;

    if (regime === 'small-to-medium') {
      const microFloor = 0.032 + rand() * 0.028;
      const medCeiling = 0.16 + rand() * 0.11;
      const spanBlend = 0.45 + 0.55 * zoomProfile;
      minFactor = microFloor;
      maxFactor = microFloor + (medCeiling - microFloor) * spanBlend;
    } else if (regime === 'medium') {
      const centerMed = 0.22 + rand() * 0.14;
      const halfSpan = (0.045 + rand() * 0.065) * (0.45 + 0.65 * zoomProfile);
      minFactor = Math.max(0.11, centerMed - halfSpan);
      maxFactor = Math.min(0.46, centerMed + halfSpan);
    } else if (regime === 'large-to-medium') {
      const medFloor = 0.24 + rand() * 0.12;
      const largeCeiling = 0.52 + rand() * 0.26;
      const spanBlend = 0.45 + 0.55 * zoomProfile;
      minFactor = medFloor;
      maxFactor = medFloor + (largeCeiling - medFloor) * spanBlend;
    } else {
      const pinpointFloor = 0.025 + rand() * 0.025;
      const oversizedCeiling = 1.05 + rand() * 0.2;
      const spanBlend = 0.55 + 0.45 * zoomProfile;
      minFactor = pinpointFloor;
      maxFactor = pinpointFloor + (oversizedCeiling - pinpointFloor) * spanBlend;
    }

    const scaleFreq = 0.22 + rand() * 0.42;
    const rotSpeed = (rand() - 0.5) * 0.26;
    const hueOffset = (rand() - 0.5) * 68;

    const primaryHex: HexPrimaryNode = {
      ox: 0,
      oy: 0,
      r: baseRadius,
      theta,
      lineWidth: 2.2 + rand() * 1.0,
      glowVertexIdx: Math.floor(rand() * 6),
      hasSecondaryFlare: rand() > 0.4,
      secondaryVertexIdx: Math.floor(rand() * 6),
      hasInnerRing: rand() > 0.62,
      innerRingRatio: 0.58 + rand() * 0.16,
    };

    const hexNodes: HexPrimaryNode[] = [primaryHex];
    const usedVertices = new Set<number>();
    const desiredSpokes = 2 + Math.floor(rand() * 4);
    const branches: HexBranch[] = [];

    for (let bIdx = 0; bIdx < desiredSpokes; bIdx++) {
      let k = Math.floor(rand() * 6);
      let guard = 0;
      while (usedVertices.has(k) && guard < 12) {
        k = (k + 1) % 6;
        guard++;
      }
      if (usedVertices.has(k)) break;
      usedVertices.add(k);

      const vertex = getHexVertex(primaryHex.ox, primaryHex.oy, primaryHex.r, k, 0, theta);
      const radialAngle = vertex.angle;
      const armLen = primaryHex.r * (0.72 + rand() * 0.85);
      const childHexRadius = primaryHex.r * (0.34 + rand() * 0.28);

      const childCenterDist = armLen + childHexRadius;
      const childCx = vertex.x + Math.cos(radialAngle) * childCenterDist;
      const childCy = vertex.y + Math.sin(radialAngle) * childCenterDist;

      const oppositeK = (k + 3) % 6;
      const childAnchor = getHexVertex(childCx, childCy, childHexRadius, oppositeK, 0, theta);

      let subBranch: HexSubBranch | null = null;
      if (rand() > 0.46) {
        const subK = (k + (rand() > 0.5 ? 1 : 5)) % 6;
        if (subK !== oppositeK) {
          const subStart = getHexVertex(childCx, childCy, childHexRadius, subK, 0, theta);
          const subLen = childHexRadius * (1.05 + rand() * 1.15);
          const subHexR = Math.max(5, childHexRadius * (0.42 + rand() * 0.22));
          const subCenterDist = subLen + subHexR;
          const subCx = subStart.x + Math.cos(subStart.angle) * subCenterDist;
          const subCy = subStart.y + Math.sin(subStart.angle) * subCenterDist;
          const subOppK = (subK + 3) % 6;
          const subAnchor = getHexVertex(subCx, subCy, subHexR, subOppK, 0, theta);

          subBranch = {
            startX: subStart.x,
            startY: subStart.y,
            endX: subAnchor.x,
            endY: subAnchor.y,
            cx: subCx,
            cy: subCy,
            r: subHexR,
            theta,
            hasInnerRing: rand() > 0.7,
            glowTip: rand() > 0.35,
          };
        }
      }

      branches.push({
        vertexIdx: k,
        startX: vertex.x,
        startY: vertex.y,
        endX: childAnchor.x,
        endY: childAnchor.y,
        cx: childCx,
        cy: childCy,
        r: childHexRadius,
        theta,
        hasInnerRing: rand() > 0.58,
        glowTip: rand() > 0.3,
        subBranch,
      });
    }

    return {
      id: cIdx,
      mode,
      nx: 0.08 + rand() * 0.84,
      ny: 0.08 + rand() * 0.84,
      vx: (rand() - 0.5) * 0.055,
      vy: (rand() - 0.5) * 0.055,
      orbitRadiusX: 0.05 + rand() * 0.14,
      orbitRadiusY: 0.05 + rand() * 0.14,
      orbitFreq: 0.22 + rand() * 0.35,
      arcAmpX: 0.04 + rand() * 0.09,
      arcAmpY: 0.04 + rand() * 0.09,
      arcFreq: 0.28 + rand() * 0.4,
      phase: rand() * Math.PI * 2,
      speedMult,
      minFactor,
      maxFactor,
      scaleFreq,
      rotBase: (rand() - 0.5) * 0.7,
      rotSpeed,
      hueOffset,
      hexNodes,
      branches,
    };
  });

  return {
    seedKey,
    baseHue,
    hueDriftRate,
    bokehItems,
    clusters,
  };
}

function traceHexagonPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rotation = 0,
  theta = -Math.PI / 6
): void {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const v = getHexVertex(cx, cy, r, i, rotation, theta);
    if (i === 0) ctx.moveTo(v.x, v.y);
    else ctx.lineTo(v.x, v.y);
  }
  ctx.closePath();
}

function drawHexNodeFlare(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  hue: number,
  sat: number,
  alpha: number,
  lineScale = 1
): void {
  const safeRadius = Math.max(0.75, radius * lineScale);
  const outerR = Math.max(2.4, safeRadius * 4.2);
  const grad = ctx.createRadialGradient(x, y, 0.25, x, y, outerR);
  grad.addColorStop(0, `hsla(${hexWrapHue(hue - 10).toFixed(1)}, 100%, 96%, ${Math.min(1, alpha * 0.95).toFixed(3)})`);
  grad.addColorStop(0.25, `hsla(${hue.toFixed(1)}, ${sat.toFixed(0)}%, 68%, ${(alpha * 0.65).toFixed(3)})`);
  grad.addColorStop(0.65, `hsla(${hexWrapHue(hue + 14).toFixed(1)}, ${sat.toFixed(0)}%, 52%, ${(alpha * 0.18).toFixed(3)})`);
  grad.addColorStop(1, `hsla(${hue.toFixed(1)}, ${sat.toFixed(0)}%, 50%, 0)`);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, outerR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `hsla(${hexWrapHue(hue - 15).toFixed(1)}, 100%, 98%, ${Math.min(1, alpha).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(1.15, safeRadius * 0.75), 0, Math.PI * 2);
  ctx.fill();
}

function buildSnowflakeCache(seedKey: number): SnowflakeCache {
  const rand = createHexSeededRandom(seedKey);
  const symmetryPool = [8, 12, 8, 10, 12, 6, 16];
  const symmetry = symmetryPool[Math.floor(rand() * symmetryPool.length)];
  const scaleMult = 0.88 + rand() * 0.24;
  const innerRatio = 0.39 + rand() * 0.08;
  const gradAxisAngle = -Math.PI / 2 + (rand() - 0.5) * 0.55;
  const rotSpeed = 0.025 + rand() * 0.055;
  const hueBaseOffset = (rand() - 0.5) * 60;
  const poleSpread = 95 + rand() * 85;
  const hueDriftRate = 5 + rand() * 10;

  const spires: SnowflakeSpire[] = [
    {
      relAngleFrac: 0,
      len: 0.88 + rand() * 0.14,
      shoulderOffset: 0.1 + rand() * 0.06,
      shoulderLen: 0.48 + rand() * 0.16,
      anchorSpread: 0.22 + rand() * 0.1,
      chordCount: 5 + Math.floor(rand() * 2),
      freqPos: rand() * 0.22,
      tipSize: 2.1 + rand() * 0.8,
      isPrimary: true,
    },
    {
      relAngleFrac: 0.5,
      len: 0.58 + rand() * 0.18,
      shoulderOffset: 0.08 + rand() * 0.05,
      shoulderLen: 0.34 + rand() * 0.14,
      anchorSpread: 0.16 + rand() * 0.08,
      chordCount: 3 + Math.floor(rand() * 2),
      freqPos: 0.28 + rand() * 0.28,
      tipSize: 1.55 + rand() * 0.65,
      isPrimary: false,
    },
  ];

  // Add optional subtle tertiary spikes inside sector for 6- or 8-fold snowflakes
  if (symmetry <= 8 && rand() > 0.25) {
    const pos = 0.24 + rand() * 0.05;
    const subLen = 0.42 + rand() * 0.14;
    const subSpread = 0.11 + rand() * 0.05;
    spires.push({
      relAngleFrac: pos,
      len: subLen,
      shoulderOffset: 0,
      shoulderLen: 0,
      anchorSpread: subSpread,
      chordCount: 3,
      freqPos: 0.55 + rand() * 0.3,
      tipSize: 1.3 + rand() * 0.45,
      isPrimary: false,
    });
    spires.push({
      relAngleFrac: 1 - pos,
      len: subLen,
      shoulderOffset: 0,
      shoulderLen: 0,
      anchorSpread: subSpread,
      chordCount: 3,
      freqPos: 0.55 + rand() * 0.3,
      tipSize: 1.3 + rand() * 0.45,
      isPrimary: false,
    });
  }

  const nodeCount = 24 + Math.floor(rand() * 14);
  const halfSectorNodes: SnowflakePlexusNode[] = Array.from({ length: nodeCount }, (_, idx) => {
    const relAngleFrac = (idx / nodeCount) * 0.5 + (rand() - 0.5) * 0.024;
    const clampedFrac = Math.max(0.012, Math.min(0.49, relAngleFrac));
    const tierRoll = rand();
    const tier: 0 | 1 | 2 = tierRoll < 0.44 ? 0 : tierRoll < 0.82 ? 1 : 2;
    const baseLen =
      tier === 0
        ? 0.09 + rand() * 0.19
        : tier === 1
        ? 0.26 + rand() * 0.24
        : 0.44 + rand() * 0.28;
    const chordCount = tier === 0 ? 2 : tier === 1 ? 3 : 3;
    const spread = tier === 0 ? 0.1 : tier === 1 ? 0.16 : 0.2;
    const anchorOffsets = Array.from({ length: chordCount }, (__, c) => {
      const u = c / (chordCount - 1) - 0.5;
      return u * spread + (rand() - 0.5) * 0.05;
    });
    const crossOffset = 1 + Math.floor(rand() * 4);
    const crossLinkIdx = (idx + crossOffset) % nodeCount;

    return {
      relAngleFrac: clampedFrac,
      baseLen,
      anchorOffsets,
      dotSize: tier === 0 ? 0.75 + rand() * 0.55 : tier === 1 ? 0.95 + rand() * 0.7 : 1.15 + rand() * 0.85,
      freqPos: rand(),
      alphaScale: tier === 0 ? 0.5 + rand() * 0.35 : tier === 1 ? 0.58 + rand() * 0.35 : 0.65 + rand() * 0.35,
      tier,
      phaseOffset: rand() * Math.PI * 2,
      crossLinkIdx,
    };
  });

  return {
    seedKey,
    symmetry,
    scaleMult,
    innerRatio,
    gradAxisAngle,
    rotSpeed,
    hueBaseOffset,
    poleSpread,
    hueDriftRate,
    spires,
    halfSectorNodes,
  };
}

function buildCyberstormCache(seedKey: number): CyberstormCache {
  const rand = createHexSeededRandom(seedKey);
  const variants: CyberstormVariant[] = ['dots', 'dots-silk', 'neon-mesh', 'bokeh-dunes'];
  const variant = variants[Math.floor(rand() * variants.length)];
  const colorMode = Math.floor(rand() * 4) as 0 | 1 | 2 | 3;

  const waveCount = 4 + Math.floor(rand() * 2);
  const waveModes: CyberstormWaveMode[] = Array.from({ length: waveCount }, (_, i) => {
    const scale = 1 + i * 0.55;
    const angle = rand() * Math.PI * 2;
    const freq = (0.65 + rand() * 0.9) * scale * 0.72;
    return {
      kx: Math.cos(angle) * freq,
      kz: Math.sin(angle) * freq,
      speed: (0.45 + rand() * 0.95) * (rand() > 0.5 ? 1 : -1),
      amp: (i === 0 ? 0.42 : i === 1 ? 0.3 : 0.18 - i * 0.025) * (0.8 + rand() * 0.45),
      phaseOffset: rand() * Math.PI * 2,
      ridgeMix: rand() * 0.65,
    };
  });

  return {
    seedKey,
    rows: variant === 'bokeh-dunes' ? 32 + Math.floor(rand() * 8) : 38 + Math.floor(rand() * 10),
    cols: variant === 'bokeh-dunes' ? 52 + Math.floor(rand() * 14) : 64 + Math.floor(rand() * 18),
    variant,
    colorMode,
    horizonFrac: 0.17 + rand() * 0.15,
    cameraRoll: (rand() - 0.5) * 0.24,
    camHeightFactor: 0.85 + rand() * 0.35,
    fovFactor: 1.05 + rand() * 0.32,
    zNear: 1.05,
    zFar: 7.4 + rand() * 2.2,
    gridWidthFactor: 2.35 + rand() * 0.5,
    flowSpeed: (0.38 + rand() * 0.52) * (rand() > 0.28 ? 1 : -1),
    lateralDrift: (rand() - 0.5) * 0.45,
    ridgePower: 1.0 + rand() * 0.65,
    hueBaseOffset: (rand() - 0.5) * 70,
    hueSpreadFlank: 105 + rand() * 75,
    hueSpreadPeak: 185 + rand() * 85,
    hueDriftRate: 4 + rand() * 9,
    dotScale: variant === 'bokeh-dunes' ? 1.18 + rand() * 0.3 : 0.88 + rand() * 0.3,
    waveModes,
  };
}

function traceNeuralFlowStrand(
  startX: number,
  startY: number,
  initAngle: number,
  segCount: number,
  stepLen: number,
  voids: NeuralVoid[],
  globalSwirl: number,
  meanderSeed: number,
  meanderAmp: number,
  curvBias: number
): { ptsX: Float32Array; ptsY: Float32Array } {
  const ptsX = new Float32Array(segCount);
  const ptsY = new Float32Array(segCount);
  let x = startX;
  let y = startY;
  let angle = initAngle;
  ptsX[0] = x;
  ptsY[0] = y;

  for (let i = 1; i < segCount; i++) {
    const t = i / (segCount - 1);
    let vx = Math.cos(angle);
    let vy = Math.sin(angle);

    // Smooth vortex deflection around dark negative-space voids
    for (let v = 0; v < voids.length; v++) {
      const vd = voids[v];
      const dx = x - vd.nx;
      const dy = y - vd.ny;
      const distSq = dx * dx + dy * dy + 0.004;
      const dist = Math.sqrt(distSq);
      const influence = Math.exp(-distSq / (vd.radius * vd.radius * 2.15)) * vd.strength;
      if (influence > 0.005) {
        const rx = dx / dist;
        const ry = dy / dist;
        // Tangential swirl + soft radial push so bundles curve dramatically around dark apertures
        const tx = -ry * vd.swirl;
        const ty = rx * vd.swirl;
        const radialPush = dist < vd.radius * 1.18 ? (1.18 - dist / vd.radius) * 1.65 : 0.14;
        vx += (tx * 1.15 + rx * radialPush) * influence;
        vy += (ty * 1.15 + ry * radialPush) * influence;
      }
    }

    // Gentle organic global swirl + wave meandering
    const swirlTerm = globalSwirl * (0.28 + t * 0.52);
    const waveTurn =
      Math.sin(t * Math.PI * 2.4 + meanderSeed) * meanderAmp +
      Math.cos(t * Math.PI * 4.1 - meanderSeed * 0.7) * (meanderAmp * 0.42);
    angle = Math.atan2(vy, vx) + curvBias + swirlTerm * stepLen * 2.6 + waveTurn * stepLen * 3.8;

    x += Math.cos(angle) * stepLen;
    y += Math.sin(angle) * stepLen;
    ptsX[i] = x;
    ptsY[i] = y;
  }

  return { ptsX, ptsY };
}

function populateNeuralHubGeneration(
  cache: NeuralGrowthCache,
  hubIdx: number,
  genSeed: number,
  initialFullMix: boolean
): void {
  const rand = createHexSeededRandom(genSeed);
  const hub = cache.hubs[hubIdx];
  const { voids, globalSwirl, growthSpeedMult, strands } = cache;

  // Remove existing strands belonging to this hub while remapping parentIdx & pulse indices for all other hubs
  if (strands.length > 0) {
    const oldLen = strands.length;
    const oldToNew = new Int32Array(oldLen);
    oldToNew.fill(-1);
    const kept: NeuralStrand[] = [];
    for (let i = 0; i < oldLen; i++) {
      if (strands[i].hubIdx !== hubIdx) {
        oldToNew[i] = kept.length;
        kept.push(strands[i]);
      }
    }
    for (let i = 0; i < kept.length; i++) {
      const pOld = kept[i].parentIdx;
      if (pOld >= 0) {
        kept[i].parentIdx = pOld < oldLen ? oldToNew[pOld] : -1;
      }
    }
    strands.length = 0;
    for (let i = 0; i < kept.length; i++) {
      strands.push(kept[i]);
    }
    if (cache.pulses.length > 0) {
      const nextPulses: NeuralPulse[] = [];
      for (let i = 0; i < cache.pulses.length; i++) {
        const p = cache.pulses[i];
        const mapped = p.strandIdx >= 0 && p.strandIdx < oldLen ? oldToNew[p.strandIdx] : -1;
        if (mapped >= 0) {
          p.strandIdx = mapped;
          nextPulses.push(p);
        }
      }
      cache.pulses = nextPulses;
    }
  }

  const bundleCount =
    cache.topology === 'spiral-bloom'
      ? 5 + Math.floor(rand() * 3)
      : 3 + Math.floor(rand() * 3);
  const baseFanAngle = rand() * Math.PI * 2;
  const baseIdxStart = strands.length;

  const makeBeads = (segCount: number, depthTier: 0 | 1 | 2) => {
    const beadCount = Math.max(2, Math.floor(segCount * (depthTier === 0 ? 0.52 : depthTier === 1 ? 0.42 : 0.34)));
    const beadTs = new Float32Array(beadCount);
    const beadSizes = new Float32Array(beadCount);
    const beadAlphas = new Float32Array(beadCount);
    for (let b = 0; b < beadCount; b++) {
      beadTs[b] = 0.08 + ((b + rand() * 0.72) / beadCount) * 0.86;
      beadSizes[b] =
        depthTier === 0
          ? 0.9 + rand() * 1.45
          : depthTier === 1
          ? 1.35 + rand() * 2.1
          : 2.3 + rand() * 3.8;
      beadAlphas[b] = depthTier === 0 ? 0.68 + rand() * 0.32 : depthTier === 1 ? 0.52 + rand() * 0.36 : 0.28 + rand() * 0.28;
    }
    return { beadTs, beadSizes, beadAlphas };
  };

  for (let b = 0; b < bundleCount; b++) {
    const bundleCenterAngle =
      cache.topology === 'spiral-bloom'
        ? baseFanAngle + (b / bundleCount) * Math.PI * 2 + (rand() - 0.5) * 0.35
        : baseFanAngle + (b / bundleCount) * Math.PI * 2 + (rand() - 0.5) * 0.75;
    const bundleCurv = (rand() - 0.5) * 0.095;
    const bundleDepthRoll = rand();
    const bundleDepthTier: 0 | 1 | 2 =
      bundleDepthRoll < 0.48 ? 0 : bundleDepthRoll < 0.8 ? 1 : 2;
    const fibersInBundle =
      cache.topology === 'double-cortex'
        ? 4 + Math.floor(rand() * 3)
        : 3 + Math.floor(rand() * 4);

    for (let f = 0; f < fibersInBundle; f++) {
      const spread = (f - (fibersInBundle - 1) * 0.5) * (0.055 + rand() * 0.045);
      const initAngle = bundleCenterAngle + spread;
      const segCount = 17 + Math.floor(rand() * 8);
      const stepLen = (0.02 + rand() * 0.015) * cache.scaleMult;
      const { ptsX, ptsY } = traceNeuralFlowStrand(
        hub.baseNx,
        hub.baseNy,
        initAngle,
        segCount,
        stepLen,
        voids,
        globalSwirl * (rand() > 0.18 ? 1 : -0.7),
        rand() * Math.PI * 2,
        0.55 + rand() * 0.85,
        bundleCurv + (rand() - 0.5) * 0.022
      );

      const depthTier: 0 | 1 | 2 =
        rand() < 0.2 ? ((bundleDepthTier + 1) % 3 as 0 | 1 | 2) : bundleDepthTier;
      const hueRoll = rand();
      const hueBand: 0 | 1 | 2 =
        hueRoll < 0.62 ? 0 : hueRoll < 0.86 ? 1 : 2;
      const growSpeed = (0.14 + Math.pow(rand(), 1.35) * 0.44) * growthSpeedMult;
      const { beadTs, beadSizes, beadAlphas } = makeBeads(segCount, depthTier);

      const pIdx = strands.length;
      const initProgress = initialFullMix
        ? Math.min(1, 0.22 + rand() * 0.78)
        : 0.0;
      strands.push({
        hubIdx,
        parentIdx: -1,
        spawnAt: 0,
        depth: 0,
        ptsX,
        ptsY,
        segCount,
        growthProgress: initProgress,
        growSpeed,
        fadeAlpha: 1,
        depthTier,
        hueBand,
        widthScale: depthTier === 0 ? 0.95 + rand() * 0.65 : depthTier === 1 ? 0.85 + rand() * 0.55 : 0.7 + rand() * 0.45,
        freqPos: rand(),
        phaseOffset: rand() * Math.PI * 2,
        beadTs,
        beadSizes,
        beadAlphas,
        isActive: true,
        flashBoost: 0,
      });

      // Spawn 1-2 secondary child dendrites branching smoothly off the primary axon
      const childCount = f % 2 === 0 ? 1 + (rand() > 0.58 ? 1 : 0) : rand() > 0.6 ? 1 : 0;
      for (let c = 0; c < childCount; c++) {
        const spawnAt = 0.24 + rand() * 0.5;
        const forkSeg = Math.min(segCount - 2, Math.max(2, Math.floor(spawnAt * (segCount - 1))));
        const fx = ptsX[forkSeg];
        const fy = ptsY[forkSeg];
        const parentDir = Math.atan2(
          ptsY[Math.min(segCount - 1, forkSeg + 1)] - ptsY[forkSeg - 1],
          ptsX[Math.min(segCount - 1, forkSeg + 1)] - ptsX[forkSeg - 1]
        );
        const branchSign = rand() > 0.5 ? 1 : -1;
        const branchAngle = parentDir + branchSign * (0.28 + rand() * 0.58);
        const cSegCount = 10 + Math.floor(rand() * 6);
        const cStepLen = (0.014 + rand() * 0.011) * cache.scaleMult;
        const cGeom = traceNeuralFlowStrand(
          fx,
          fy,
          branchAngle,
          cSegCount,
          cStepLen,
          voids,
          globalSwirl * 0.78,
          rand() * Math.PI * 2,
          0.65 + rand() * 0.9,
          (rand() - 0.5) * 0.08
        );
        const cBeads = makeBeads(cSegCount, depthTier);
        const cIdx = strands.length;
        const cInitProgress =
          initialFullMix && initProgress > spawnAt
            ? Math.min(1, (initProgress - spawnAt) * 1.45)
            : 0;
        strands.push({
          hubIdx,
          parentIdx: pIdx,
          spawnAt,
          depth: 1,
          ptsX: cGeom.ptsX,
          ptsY: cGeom.ptsY,
          segCount: cSegCount,
          growthProgress: cInitProgress,
          growSpeed: (0.22 + rand() * 0.48) * growthSpeedMult,
          fadeAlpha: 1,
          depthTier,
          hueBand: rand() < 0.35 ? 2 : hueBand,
          widthScale: 0.62 + rand() * 0.35,
          freqPos: rand(),
          phaseOffset: rand() * Math.PI * 2,
          beadTs: cBeads.beadTs,
          beadSizes: cBeads.beadSizes,
          beadAlphas: cBeads.beadAlphas,
          isActive: initialFullMix && initProgress >= spawnAt,
          flashBoost: 0,
        });

        // Delicate tertiary micro-twig for true biological dendrite richness
        if (rand() > 0.52) {
          const tSpawn = 0.32 + rand() * 0.42;
          const tSeg = Math.min(cSegCount - 2, Math.max(2, Math.floor(tSpawn * (cSegCount - 1))));
          const tx = cGeom.ptsX[tSeg];
          const ty = cGeom.ptsY[tSeg];
          const tParentDir = Math.atan2(
            cGeom.ptsY[Math.min(cSegCount - 1, tSeg + 1)] - cGeom.ptsY[tSeg - 1],
            cGeom.ptsX[Math.min(cSegCount - 1, tSeg + 1)] - cGeom.ptsX[tSeg - 1]
          );
          const tAngle = tParentDir + -branchSign * (0.3 + rand() * 0.62);
          const tSegCount = 7 + Math.floor(rand() * 4);
          const tGeom = traceNeuralFlowStrand(
            tx,
            ty,
            tAngle,
            tSegCount,
            (0.011 + rand() * 0.008) * cache.scaleMult,
            voids,
            globalSwirl * 0.6,
            rand() * Math.PI * 2,
            0.5 + rand() * 0.7,
            (rand() - 0.5) * 0.1
          );
          const tBeads = makeBeads(tSegCount, 1);
          strands.push({
            hubIdx,
            parentIdx: cIdx,
            spawnAt: tSpawn,
            depth: 2,
            ptsX: tGeom.ptsX,
            ptsY: tGeom.ptsY,
            segCount: tSegCount,
            growthProgress: initialFullMix && cInitProgress > tSpawn ? Math.min(1, (cInitProgress - tSpawn) * 1.6) : 0,
            growSpeed: (0.3 + rand() * 0.55) * growthSpeedMult,
            fadeAlpha: 1,
            depthTier: rand() < 0.65 ? 0 : 1,
            hueBand: rand() < 0.55 ? 2 : 0,
            widthScale: 0.42 + rand() * 0.24,
            freqPos: rand(),
            phaseOffset: rand() * Math.PI * 2,
            beadTs: tBeads.beadTs,
            beadSizes: tBeads.beadSizes,
            beadAlphas: tBeads.beadAlphas,
            isActive: initialFullMix && cInitProgress >= tSpawn,
            flashBoost: 0,
          });
        }
      }
    }
  }

  // Re-validate pulses against new strand count to prevent stale index references
  if (cache.pulses.length > 0) {
    cache.pulses = cache.pulses.filter((p) => p.strandIdx >= 0 && p.strandIdx < strands.length);
  }
  // Immediately launch a couple of lively pulses along the fresh hub's primary axons
  const maxFresh = Math.min(strands.length, baseIdxStart + 4);
  for (let i = baseIdxStart; i < maxFresh; i++) {
    if (cache.pulses.length < 48 && strands[i].parentIdx === -1) {
      cache.pulses.push({
        strandIdx: i,
        t: rand() * 0.25,
        speed: 0.36 + rand() * 0.42,
        dir: 1,
        hueBand: strands[i].hueBand,
        size: 1.5 + rand() * 1.4,
        alpha: 0.85 + rand() * 0.15,
        splitDone: false,
      });
    }
  }
}

function buildNeuralGrowthCache(seedKey: number): NeuralGrowthCache {
  const rand = createHexSeededRandom(seedKey);
  const topologies: NeuralTopology[] = [
    'ganglia-vortex',
    'ganglia-vortex',
    'double-cortex',
    'spiral-bloom',
    'aurora-web',
  ];
  const topology = topologies[Math.floor(rand() * topologies.length)];
  const globalSwirl = (rand() > 0.5 ? 1 : -1) * (0.65 + rand() * 0.75);
  const scaleMult = 0.88 + rand() * 0.28;
  const growthSpeedMult = 0.72 + rand() * 0.68;

  const voids: NeuralVoid[] = [];
  if (topology === 'ganglia-vortex') {
    voids.push({
      nx: 0.04 + (rand() - 0.5) * 0.18,
      ny: 0.06 + (rand() - 0.5) * 0.16,
      radius: 0.18 + rand() * 0.07,
      swirl: globalSwirl,
      strength: 1.55 + rand() * 0.5,
    });
    if (rand() > 0.35) {
      voids.push({
        nx: (rand() > 0.5 ? 1 : -1) * (0.34 + rand() * 0.12),
        ny: -0.26 + (rand() - 0.5) * 0.16,
        radius: 0.14 + rand() * 0.05,
        swirl: -globalSwirl * 0.85,
        strength: 1.15 + rand() * 0.4,
      });
    }
  } else if (topology === 'double-cortex') {
    voids.push({
      nx: 0,
      ny: 0,
      radius: 0.16 + rand() * 0.06,
      swirl: globalSwirl * 1.15,
      strength: 1.65,
    });
  } else if (topology === 'spiral-bloom') {
    voids.push({
      nx: 0,
      ny: 0,
      radius: 0.1 + rand() * 0.04,
      swirl: globalSwirl * 1.35,
      strength: 1.1,
    });
  } else {
    for (let v = 0; v < 2; v++) {
      voids.push({
        nx: (v === 0 ? -0.22 : 0.24) + (rand() - 0.5) * 0.14,
        ny: (rand() - 0.5) * 0.34,
        radius: 0.14 + rand() * 0.06,
        swirl: v === 0 ? globalSwirl : -globalSwirl,
        strength: 1.25 + rand() * 0.4,
      });
    }
  }

  const hubs: NeuralHub[] = [];
  if (topology === 'ganglia-vortex') {
    const hubCount = 4 + Math.floor(rand() * 2);
    const baseAngle = rand() * Math.PI * 2;
    for (let h = 0; h < hubCount; h++) {
      const a = baseAngle + (h / hubCount) * Math.PI * 2 + (rand() - 0.5) * 0.42;
      const dist = 0.28 + rand() * 0.19;
      hubs.push({
        baseNx: Math.cos(a) * dist * 1.22,
        baseNy: Math.sin(a) * dist * 0.92,
        nx: Math.cos(a) * dist * 1.22,
        ny: Math.sin(a) * dist * 0.92,
        driftPhaseX: rand() * Math.PI * 2,
        driftPhaseY: rand() * Math.PI * 2,
        driftSpeed: 0.16 + rand() * 0.22,
        driftAmp: 0.018 + rand() * 0.02,
        coreSize: 0.88 + rand() * 0.48,
        hueBand: (h % 3 === 0 ? 0 : h % 3 === 1 ? 0 : 1) as 0 | 1 | 2,
        cycleAge: rand() * 14,
        growDuration: 5.5 + rand() * 5.0,
        fireDuration: 4.0 + rand() * 5.0,
        dissolveDuration: 2.2 + rand() * 1.8,
        generation: 1 + h * 17,
        pulseCharge: rand() * 0.4,
        state: 'growing',
      });
    }
  } else if (topology === 'double-cortex') {
    const offsets = [
      [-0.36, -0.06],
      [0.36, 0.06],
      [-0.14, 0.3],
      [0.14, -0.3],
    ];
    for (let h = 0; h < offsets.length; h++) {
      hubs.push({
        baseNx: offsets[h][0] + (rand() - 0.5) * 0.09,
        baseNy: offsets[h][1] + (rand() - 0.5) * 0.09,
        nx: offsets[h][0],
        ny: offsets[h][1],
        driftPhaseX: rand() * Math.PI * 2,
        driftPhaseY: rand() * Math.PI * 2,
        driftSpeed: 0.18 + rand() * 0.2,
        driftAmp: 0.02 + rand() * 0.016,
        coreSize: h < 2 ? 1.15 + rand() * 0.32 : 0.72 + rand() * 0.28,
        hueBand: h < 2 ? 0 : (h % 2 === 0 ? 1 : 2),
        cycleAge: rand() * 14,
        growDuration: 5.2 + rand() * 4.5,
        fireDuration: 4.5 + rand() * 4.5,
        dissolveDuration: 2.2 + rand() * 1.6,
        generation: 1 + h * 23,
        pulseCharge: rand() * 0.5,
        state: 'growing',
      });
    }
  } else if (topology === 'spiral-bloom') {
    hubs.push({
      baseNx: (rand() - 0.5) * 0.06,
      baseNy: (rand() - 0.5) * 0.06,
      nx: 0,
      ny: 0,
      driftPhaseX: rand() * Math.PI * 2,
      driftPhaseY: rand() * Math.PI * 2,
      driftSpeed: 0.14,
      driftAmp: 0.012,
      coreSize: 1.32,
      hueBand: 0,
      cycleAge: 2.2,
      growDuration: 6.5 + rand() * 4.5,
      fireDuration: 5.0 + rand() * 5.0,
      dissolveDuration: 2.6 + rand() * 1.5,
      generation: 1,
      pulseCharge: 0.3,
      state: 'growing',
    });
    for (let h = 0; h < 3; h++) {
      const a = (h / 3) * Math.PI * 2 + rand() * 0.7;
      hubs.push({
        baseNx: Math.cos(a) * (0.34 + rand() * 0.1),
        baseNy: Math.sin(a) * (0.28 + rand() * 0.08),
        nx: Math.cos(a) * 0.34,
        ny: Math.sin(a) * 0.28,
        driftPhaseX: rand() * Math.PI * 2,
        driftPhaseY: rand() * Math.PI * 2,
        driftSpeed: 0.2 + rand() * 0.15,
        driftAmp: 0.022,
        coreSize: 0.78 + rand() * 0.28,
        hueBand: (h % 2 === 0 ? 1 : 2) as 0 | 1 | 2,
        cycleAge: rand() * 12,
        growDuration: 4.8 + rand() * 4.5,
        fireDuration: 3.8 + rand() * 4.0,
        dissolveDuration: 2.0 + rand() * 1.4,
        generation: 1 + (h + 1) * 19,
        pulseCharge: 0.2,
        state: 'growing',
      });
    }
  } else {
    const hubCount = 5;
    for (let h = 0; h < hubCount; h++) {
      const angle = (h / hubCount) * Math.PI * 2 + rand() * 0.8;
      const rad = 0.2 + rand() * 0.28;
      hubs.push({
        baseNx: Math.cos(angle) * rad * 1.28,
        baseNy: Math.sin(angle) * rad * 0.88,
        nx: Math.cos(angle) * rad * 1.28,
        ny: Math.sin(angle) * rad * 0.88,
        driftPhaseX: rand() * Math.PI * 2,
        driftPhaseY: rand() * Math.PI * 2,
        driftSpeed: 0.15 + rand() * 0.24,
        driftAmp: 0.024 + rand() * 0.022,
        coreSize: 0.75 + rand() * 0.5,
        hueBand: (h % 3) as 0 | 1 | 2,
        cycleAge: rand() * 14,
        growDuration: 4.5 + rand() * 5.2,
        fireDuration: 4.0 + rand() * 4.2,
        dissolveDuration: 2.0 + rand() * 1.6,
        generation: 1 + h * 31,
        pulseCharge: rand() * 0.4,
        state: 'growing',
      });
    }
  }

  const bokehOrbs: NeuralBokehOrb[] = Array.from({ length: 42 }, (_, i) => {
    const layer: 0 | 1 = i < 24 ? 0 : 1;
    const edgeBias = layer === 1 ? 0.3 + rand() * 0.35 : rand() * 0.62;
    const a = rand() * Math.PI * 2;
    return {
      nx: Math.cos(a) * edgeBias * 1.15,
      ny: Math.sin(a) * edgeBias * 0.92,
      vx: (rand() - 0.5) * (layer === 0 ? 0.012 : 0.024),
      vy: (rand() - 0.5) * (layer === 0 ? 0.01 : 0.02),
      radius: layer === 0 ? 0.026 + rand() * 0.055 : 0.014 + rand() * 0.036,
      alpha: layer === 0 ? 0.06 + rand() * 0.1 : 0.09 + rand() * 0.16,
      layer,
      hueBand: (i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 2) as 0 | 1 | 2,
      twinklePhase: rand() * Math.PI * 2,
      twinkleSpeed: 0.55 + rand() * 1.35,
    };
  });

  const cache: NeuralGrowthCache = {
    seedKey,
    topology,
    hueBaseOffset: (rand() - 0.5) * 62,
    hueSpreadMid: 28 + rand() * 42,
    hueSpreadAccent: 145 + rand() * 75,
    hueDriftRate: 3.5 + rand() * 7.5,
    scaleMult,
    growthSpeedMult,
    globalSwirl,
    voids,
    hubs,
    strands: [],
    pulses: [],
    bridges: [],
    ripples: [],
    bokehOrbs,
    simTime: 0,
    bridgeCooldown: 0.8 + rand() * 1.4,
    pulseSpawnTimer: 0,
    rippleCooldown: 0.6,
    initialized: false,
  };

  for (let h = 0; h < hubs.length; h++) {
    populateNeuralHubGeneration(cache, h, seedKey + h * 113.7 + 7.1, true);
  }
  cache.initialized = true;
  return cache;
}

function buildSingularityCache(seedKey: number): SingularityCache {
  const rand = createHexSeededRandom(seedKey);
  const variants: SingularityVariant[] = [
    'vortex-ribbon',
    'vortex-ribbon',
    'dual-helix',
    'hyper-funnel',
    'folded-veil',
  ];
  const variant = variants[Math.floor(rand() * variants.length)];
  const colorMode = Math.floor(rand() * 4) as 0 | 1 | 2 | 3;
  const swirlDir: 1 | -1 = rand() > 0.45 ? 1 : -1;

  const baseHeroTilt = -Math.PI * 0.25 + (rand() - 0.5) * 0.58; // Dramatic diagonal swoop like reference
  const ribbonCount =
    variant === 'dual-helix'
      ? 2 + Math.floor(rand() * 2)
      : variant === 'folded-veil'
      ? 3 + Math.floor(rand() * 2)
      : 2 + Math.floor(rand() * 2);

  const ribbons: SingularityRibbon[] = Array.from({ length: ribbonCount }, (_, i) => {
    const isHero = i === 0;
    const tilt = isHero
      ? baseHeroTilt
      : variant === 'dual-helix'
      ? baseHeroTilt + (i / ribbonCount) * Math.PI
      : baseHeroTilt + (i * Math.PI) / ribbonCount + (rand() - 0.5) * 0.48;
    return {
      tiltAngle: tilt,
      widthNear: isHero ? 0.22 + rand() * 0.12 : 0.28 + rand() * 0.18,
      widthThroat: isHero ? 0.016 + rand() * 0.016 : 0.028 + rand() * 0.028,
      twistTurns: (isHero ? 1.15 : 0.85 + rand() * 0.9) * (i % 2 === 0 ? 1 : -0.85) * swirlDir,
      depthCurve: 0.45 + rand() * 0.45,
      phaseOffset: rand() * Math.PI * 2,
      flowMult: isHero ? 1.0 : 0.65 + rand() * 0.55,
      crossBands: isHero ? 11 : 8 + Math.floor(rand() * 3),
      hueBand: (isHero ? 0 : i % 3 === 1 ? 1 : 2) as 0 | 1 | 2,
      alphaScale: isHero ? 1.0 : 0.52 + rand() * 0.28,
      isHero,
      archOffset: isHero ? 0.0 : (rand() - 0.5) * 0.28,
    };
  });

  const photons: SingularityPhoton[] = Array.from({ length: 112 }, (_, i) => {
    const angle = rand() * Math.PI * 2;
    const rad = 0.14 + Math.pow(rand(), 0.72) * 1.45;
    return {
      x: Math.cos(angle) * rad,
      y: Math.sin(angle) * rad,
      z: 0.15 + rand() * 5.85,
      speed: 0.8 + rand() * 0.85,
      swirlBias: swirlDir * (0.08 + rand() * 0.24),
      hueBand: (i % 3) as 0 | 1 | 2,
      alpha: 0.42 + rand() * 0.56,
      size: 0.8 + rand() * 1.45,
    };
  });

  const tendrilCount = 6 + Math.floor(rand() * 4);
  const tendrils: SingularityTendril[] = Array.from({ length: tendrilCount }, (_, i) => ({
    angle: (i / tendrilCount) * Math.PI * 2 + (rand() - 0.5) * 0.42,
    length: 0.08 + rand() * 0.14,
    curve: swirlDir * (0.45 + rand() * 0.85) * (rand() > 0.25 ? 1 : -0.6),
    width: 1.0 + rand() * 1.8,
    phase: rand() * Math.PI * 2,
    speed: 0.6 + rand() * 0.9,
  }));

  const funnelLongs = variant === 'hyper-funnel' ? 36 : 28 + Math.floor(rand() * 8);
  const funnelRings = variant === 'folded-veil' ? 24 : 26 + Math.floor(rand() * 6);
  const initialTier = Math.min(4, Math.max(0, Math.floor(rand() * 5))) as 0 | 1 | 2 | 3 | 4;
  const speedTierTable = [0.24, 0.54, 0.96, 1.58, 2.55];

  return {
    seedKey,
    variant,
    colorMode,
    hueBaseOffset: (rand() - 0.5) * 48,
    hueSpreadMid: 42 + rand() * 38,
    hueSpreadRim: 105 + rand() * 62,
    hueDriftRate: 4.5 + rand() * 8.5,
    flowSpeed: 0.48 + rand() * 0.24,
    twistStrength: 1.15 + rand() * 0.95,
    swirlDir,
    funnelRings,
    funnelLongs,
    funnelWarpHarmonic: 2 + Math.floor(rand() * 3),
    funnelTiltX: 0.88 + rand() * 0.2,
    funnelTiltY: 0.8 + rand() * 0.2,
    cameraSwayAmp: 0.045 + rand() * 0.055,
    scaleMult: 0.92 + rand() * 0.22,
    throatRadiusFrac: 0.025 + rand() * 0.025,
    coreOffsetX: (rand() - 0.5) * 0.08,
    coreOffsetY: (rand() - 0.5) * 0.08,
    ribbons,
    photons,
    tendrils,
    simTime: 0,
    travelTime: 0,
    speedTier: initialTier,
    currentSpeedMult: speedTierTable[initialTier],
    tierTimer: 0,
    tierHoldSec: 3.4 + rand() * 3.0,
    tierRngState: Math.floor(seedKey * 131 + 17),
    ringX: new Float32Array(funnelLongs + 1),
    ringY: new Float32Array(funnelLongs + 1),
    ribbonPtsX: new Float32Array(44),
    ribbonPtsY: new Float32Array(44),
  };
}

function respawnMagicSmokeWisp(
  wisp: MagicSmokeWisp,
  cache: MagicSmokeCache,
  rand: () => number
): void {
  const angle = rand() * Math.PI * 2;
  const rFrac = cache.eyeRadiusFrac + (rand() * 0.92 + 0.04) * cache.ringWidthFrac;
  const x = Math.cos(angle) * rFrac;
  const y = Math.sin(angle) * rFrac;
  wisp.x = x;
  wisp.y = y;
  wisp.prevX = x;
  wisp.prevY = y;
  wisp.age = 0;
  wisp.maxAge = 1.8 + rand() * 3.2;
  wisp.speedMult = 0.65 + rand() * 0.78;
  wisp.width = 0.75 + rand() * 1.45;
  wisp.alpha = 0.14 + rand() * 0.22;
  wisp.phase = rand() * Math.PI * 2;
  wisp.ringTarget = rFrac;
}

function sampleMagicSmokeVelocity(
  x: number,
  y: number,
  t: number,
  cache: MagicSmokeCache,
  audioTurbBoost: number
): [number, number] {
  const rSq = x * x + y * y + 0.0004;
  const r = Math.sqrt(rSq);
  const rx = x / r;
  const ry = y / r;

  // Tangential swirl around the dark mystical center eye
  const dir = cache.swirlDir;
  const tx = -ry * dir;
  const ty = rx * dir;
  const targetMid = cache.eyeRadiusFrac + cache.ringWidthFrac * 0.48;
  const bandFalloff = Math.exp(-Math.pow((r - targetMid) / (cache.ringWidthFrac * 0.95), 2));
  const swirlMag = (0.34 + bandFalloff * 0.48) * cache.speedMult;

  // Soft radial restoring force so wisps curl richly around the eye without collapsing or vanishing
  const radialRestore =
    r < cache.eyeRadiusFrac * 1.02
      ? (cache.eyeRadiusFrac * 1.02 - r) * 1.9
      : r > cache.eyeRadiusFrac + cache.ringWidthFrac * 1.25
      ? (cache.eyeRadiusFrac + cache.ringWidthFrac * 1.25 - r) * 1.45
      : (targetMid - r) * 0.18;

  let vx = tx * swirlMag + rx * radialRestore;
  let vy = ty * swirlMag + ry * radialRestore;

  // Analytic divergence-free trigonometric curl-noise turbulence for smooth fluid braiding
  const cs = cache.curlScale;
  const turb = cache.turbulence * (0.85 + audioTurbBoost * 0.75);
  const p1 = x * cs + t * 0.55;
  const p2 = y * cs - t * 0.48;
  const curlX =
    Math.cos(p2 * 1.4 + Math.sin(p1 * 1.15 + t * 0.3)) * 0.55 +
    Math.cos(y * cs * 2.5 - x * cs * 1.8 + t * 0.85) * 0.3;
  const curlY =
    -Math.sin(p1 * 1.4 + Math.cos(p2 * 1.15 - t * 0.32)) * 0.55 +
    Math.sin(x * cs * 2.4 + y * cs * 1.7 - t * 0.78) * 0.3;
  vx += curlX * turb * 0.42;
  vy += curlY * turb * 0.42;

  // Orbiting Kelvin-Helmholtz fiddlehead eddies along the inner rim (creates iconic curled smoke hooks!)
  for (let i = 0; i < cache.eddies.length; i++) {
    const ed = cache.eddies[i];
    const ea = ed.orbitAngle + t * ed.orbitSpeed * dir;
    const ex = Math.cos(ea) * ed.orbitRadius;
    const ey = Math.sin(ea) * ed.orbitRadius;
    const dx = x - ex;
    const dy = y - ey;
    const dSq = dx * dx + dy * dy + 0.0025;
    const influence = Math.exp(-dSq / (ed.radius * ed.radius)) * ed.strength;
    if (influence > 0.004) {
      const d = Math.sqrt(dSq);
      vx += (-dy / d) * ed.sign * influence * (0.75 + audioTurbBoost * 0.55);
      vy += (dx / d) * ed.sign * influence * (0.75 + audioTurbBoost * 0.55);
    }
  }

  return [vx, vy];
}

function buildMagicSmokeCache(seedKey: number): MagicSmokeCache {
  const rand = createHexSeededRandom(seedKey);
  const variants: MagicSmokeVariant[] = [
    'arcane-ring',
    'arcane-ring',
    'twin-vortex',
    'nebula-crown',
    'ether-veil',
  ];
  const variant = variants[Math.floor(rand() * variants.length)];
  const colorMode = Math.floor(rand() * 4) as 0 | 1 | 2 | 3;
  const swirlDir: 1 | -1 = rand() > 0.45 ? 1 : -1;

  const eyeRadiusFrac =
    variant === 'ether-veil'
      ? 0.14 + rand() * 0.05
      : variant === 'nebula-crown'
      ? 0.24 + rand() * 0.06
      : 0.18 + rand() * 0.06;
  const ringWidthFrac =
    variant === 'ether-veil'
      ? 0.28 + rand() * 0.08
      : variant === 'nebula-crown'
      ? 0.34 + rand() * 0.1
      : 0.26 + rand() * 0.08;

  const eddyCount = variant === 'twin-vortex' ? 8 : 6 + Math.floor(rand() * 3);
  const eddies: MagicSmokeEddy[] = Array.from({ length: eddyCount }, (_, i) => ({
    orbitRadius: eyeRadiusFrac + (i % 2 === 0 ? 0.035 : 0.14) + rand() * 0.09,
    orbitAngle: (i / eddyCount) * Math.PI * 2 + (rand() - 0.5) * 0.35,
    orbitSpeed: (0.28 + rand() * 0.34) * (i % 2 === 0 ? 1 : 0.72),
    strength: (0.34 + rand() * 0.28) * (variant === 'twin-vortex' ? 1.25 : 1),
    radius: 0.085 + rand() * 0.065,
    sign: (i % 2 === 0 ? swirlDir : -swirlDir) as 1 | -1,
  }));

  const wispCount = 300;
  const cache: MagicSmokeCache = {
    seedKey,
    variant,
    colorMode,
    hueBaseOffset: (rand() - 0.5) * 34,
    hueDriftRate: 2.2 + rand() * 5.8,
    swirlDir,
    speedMult: 0.72 + rand() * 0.65,
    turbulence: 0.42 + rand() * 0.38,
    curlScale: 5.4 + rand() * 3.8,
    eyeRadiusFrac,
    ringWidthFrac,
    dissolveRate: 0.034 + rand() * 0.026,
    scaleMult: 0.92 + rand() * 0.22,
    eddies,
    wisps: [],
    sparkles: Array.from({ length: 145 }, (_, i) => ({
      angle: rand() * Math.PI * 2,
      radius: eyeRadiusFrac * 0.68 + Math.pow(rand(), 0.85) * (ringWidthFrac * 1.48),
      angSpeed: (0.12 + rand() * 0.36) * swirlDir * (rand() > 0.15 ? 1 : -0.45),
      radDrift: (rand() - 0.5) * 0.015,
      size: 0.65 + rand() * 1.65,
      alpha: 0.32 + rand() * 0.66,
      twinklePhase: rand() * Math.PI * 2,
      twinkleSpeed: 1.4 + rand() * 3.6,
      colorGroup: (i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 2) as 0 | 1 | 2,
      isStar: rand() > 0.84,
    })),
    simTime: 0,
    bufferW: 0,
    bufferH: 0,
    warmedUp: false,
    lastHueA: 146,
    lastHueB: 268,
  };

  for (let i = 0; i < wispCount; i++) {
    const cgRoll = rand();
    const colorGroup: 0 | 1 | 2 = cgRoll < 0.46 ? 0 : cgRoll < 0.9 ? 1 : 2;
    const wisp: MagicSmokeWisp = {
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      age: 0,
      maxAge: 2,
      speedMult: 1,
      width: 1,
      colorGroup,
      alpha: 0.2,
      phase: 0,
      ringTarget: eyeRadiusFrac + ringWidthFrac * 0.5,
    };
    respawnMagicSmokeWisp(wisp, cache, rand);
    // Stagger initial ages so wisps continuously recycle smoothly with no pulse gap
    wisp.age = rand() * wisp.maxAge;
    cache.wisps.push(wisp);
  }

  return cache;
}

export function createVisualizerSimState(width: number, height: number): VisualizerSimState {
  const isDesktop = width >= 1024;
  return {
    freqData: new Uint8Array(256),
    timeData: new Uint8Array(256),
    peakCaps: new Float32Array(72),
    stars: Array.from({ length: 160 }, (_, i) => ({
      x: (Math.random() - 0.5) * 2,
      y: (Math.random() - 0.5) * 2,
      z: Math.random(),
      colorIdx: i % 4,
    })),
    sparks: Array.from({ length: 96 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 2,
      vy: -Math.random() * 2.5 - 0.5,
      life: Math.random() * 80,
      maxLife: 60 + Math.random() * 70,
      size: 1.5 + Math.random() * 3,
      colorIdx: i % 4,
    })),
    meteors: Array.from({ length: 16 }, (_, i) => ({
      x: Math.random() * width * 1.4,
      y: -Math.random() * height * 0.6,
      vx: -6 - Math.random() * 6,
      vy: 4 + Math.random() * 5,
      len: 50 + Math.random() * 110,
      colorIdx: i % 4,
    })),
    neuralNodes: Array.from({ length: 48 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0018,
      vy: (Math.random() - 0.5) * 0.0018,
      colorIdx: i % 4,
    })),
    smoothBass: 0,
    smoothMid: 0,
    smoothHigh: 0,
    prevBass: 0,
    phase: 0,
    songHue: Math.random() * 360,
    frameCounter: 0,
    anchorX: isDesktop ? width * 0.34 : width * 0.5,
    anchorY: isDesktop ? height * 0.47 : height * 0.49,
  };
}

export function cloneOrbFxState(src: OrbFxState): OrbFxState {
  return {
    ...src,
    waveClones: src.waveClones.map((c) => ({
      ...c,
      radii: new Float32Array(c.radii),
      unitX: c.unitX ? new Float32Array(c.unitX) : undefined,
      unitY: c.unitY ? new Float32Array(c.unitY) : undefined,
    })),
    particles: src.particles.map((p) => ({ ...p })),
  };
}

export function cloneStudioFrameState(src: StudioFrameState): StudioFrameState {
  return {
    ...src,
    fxState: cloneOrbFxState(src.fxState),
  };
}

export function cloneOrbSnapshots(snaps: LiveOrbSnapshot[]): LiveOrbSnapshot[] {
  return snaps.map((s) => ({
    ...s,
    fxState: cloneOrbFxState(s.fxState),
  }));
}

export function fillIdleSpectrum(
  freqData: Uint8Array,
  timeData: Uint8Array,
  nowSec: number,
  dyn: number,
  seed: number,
  prefersReducedMotion: boolean
): void {
  const amp = prefersReducedMotion ? 26 : 38;
  for (let i = 0; i < freqData.length; i++) {
    freqData[i] = Math.max(
      10,
      Math.floor(Math.sin(nowSec * 1.5 * dyn + i * 0.14 + seed) * amp + amp + 14)
    );
    timeData[i] = Math.floor(
      128 + Math.sin(nowSec * 2.1 * dyn + i * 0.12) * (prefersReducedMotion ? 12 : 20)
    );
  }
}

export function stepAndRenderVisualizerFrame(params: RenderVisualizerFrameParams): void {
  const {
    ctx,
    sim,
    width,
    height,
    nowSec,
    dtSec,
    isPlaying: playing,
    vizMode: primaryMode,
    paletteIndex: pIdx,
    visualDna: dna,
    isZenMode: zen,
    isRecordArmed: armedNow,
    isRecording: recordingNow,
    studioActive: inStudio,
    layeredBg: layeredNow,
    prefersReducedMotion,
    studioFrame,
    frameMotion = 'static',
    frameRotationTarget = 'none',
    isEditingStudioFrame = false,
    mediaSource,
    mediaWidth,
    mediaHeight,
    mediaTransition = null,
    coverCaptionTitle = null,
    coverCaptionArtist = null,
    backdropSource = null,
    backdropWidth = 0,
    backdropHeight = 0,
    backdropTransition = null,
    backdropOverlay = 'visualizer',
    skipFallbackCenterOrb = false,
    showStudioOverlay = false,
    orbSnapshots,
    orbViewportWidth,
    orbViewportHeight,
    resolveOrbImage,
    advanceOrbPhysics = false,
  } = params;

  if (!sim.transScratch) {
    sim.transScratch = {};
  }

  const stepScale = Math.max(0.4, Math.min(3, dtSec * 60));
  sim.frameCounter += Math.max(1, Math.round(stepScale));

  const palette = PALETTES[pIdx]?.colors ?? PALETTES[0].colors;
  const hueShift = dna.hueShift;
  const dyn = dna.dynamics;
  const baseDen = dna.density;
  const glow = dna.glow;
  const dir = dna.direction;
  const seed = dna.seed;

  const stepSpeed = playing
    ? (prefersReducedMotion ? 0.01 : 0.018) * dyn
    : (prefersReducedMotion ? 0.0045 : 0.007) * dyn;
  sim.phase += stepSpeed * stepScale * dir;

  const isDesktop = width >= 1024;
  const targetX = armedNow || zen || !isDesktop ? width * 0.5 : width * 0.34;
  const targetY = armedNow || zen || !isDesktop ? height * 0.49 : height * 0.47;
  const anchorLerp = 1 - Math.pow(1 - 0.08, stepScale);
  sim.anchorX += (targetX - sim.anchorX) * anchorLerp;
  sim.anchorY += (targetY - sim.anchorY) * anchorLerp;

  const { freqData, timeData, peakCaps, stars, sparks, meteors, neuralNodes } = sim;

  let bassSum = 0;
  let midSum = 0;
  let highSum = 0;
  for (let i = 0; i < 12; i++) bassSum += freqData[i];
  for (let i = 12; i < 64; i++) midSum += freqData[i];
  for (let i = 64; i < 160; i++) highSum += freqData[i];

  const rawBass = bassSum / (12 * 255);
  const rawMid = midSum / (52 * 255);
  const rawHigh = highSum / (96 * 255);

  sim.prevBass = sim.smoothBass;
  const bassLerp = 1 - Math.pow(1 - 0.24, stepScale);
  const otherLerp = 1 - Math.pow(1 - 0.18, stepScale);
  sim.smoothBass += (rawBass - sim.smoothBass) * bassLerp;
  sim.smoothMid += (rawMid - sim.smoothMid) * otherLerp;
  sim.smoothHigh += (rawHigh - sim.smoothHigh) * otherLerp;

  const smoothBass = sim.smoothBass;
  const smoothMid = sim.smoothMid;
  const smoothHigh = sim.smoothHigh;
  const prevBass = sim.prevBass;
  const phase = sim.phase;
  const anchorX = sim.anchorX;
  const anchorY = sim.anchorY;
  const beatImpulse = Math.max(0, smoothBass - prevBass) * 5;

  const minDim = Math.min(width, height);
  const coverRadius = zen
    ? isDesktop
      ? 125
      : 95
    : isDesktop
    ? 165
    : Math.min(130, minDim * 0.28);

  ctx.fillStyle = '#0a0a0c';
  ctx.fillRect(0, 0, width, height);

  const hasCustomBackdrop = Boolean(
    (backdropSource && backdropWidth > 0 && backdropHeight > 0) ||
      (backdropTransition?.prevSource &&
        backdropTransition.prevWidth > 0 &&
        backdropTransition.prevHeight > 0)
  );
  const effectiveOverlay: BackdropOverlayMode =
    hasCustomBackdrop || backdropOverlay === 'clean'
      ? backdropOverlay
      : 'visualizer';

  if (hasCustomBackdrop) {
    ctx.save();
    ctx.globalAlpha = effectiveOverlay === 'visualizer' ? 0.72 + smoothBass * 0.14 : 1;
    ctx.translate(width * 0.5, height * 0.5);
    drawMediaCoverWithTransition(
      ctx,
      backdropSource,
      backdropWidth,
      backdropHeight,
      width * 0.5,
      height * 0.5,
      backdropTransition,
      sim.transScratch,
      prefersReducedMotion
    );
    ctx.restore();

    if (effectiveOverlay === 'visualizer') {
      // Measured contrast scrim so 28 reactive visualizers and floating orbs remain sharp over any footage
      ctx.fillStyle = 'rgba(10, 10, 12, 0.34)';
      ctx.fillRect(0, 0, width, height);
    }
  }

  const seedAngle = seededUnit(seed, 1) * Math.PI * 2;
  const seedFoldCount = Math.max(
    6,
    Math.floor((6 + seededUnit(seed, 4) * 10) * (0.8 + baseDen * 0.2))
  );
  const seedHarmonic = 1 + Math.floor(seededUnit(seed, 5) * 4);

  if (effectiveOverlay === 'visualizer') {
    // Ambient background wash
    const bgGrad = ctx.createRadialGradient(
      anchorX,
      anchorY,
      coverRadius * 0.2,
      anchorX,
      anchorY,
      minDim * 0.95
    );
    bgGrad.addColorStop(0, hsla(palette[0], hueShift, (0.14 + smoothBass * 0.16) * glow));
    bgGrad.addColorStop(0.5, hsla(palette[2], hueShift, 0.06 * glow));
    bgGrad.addColorStop(1, 'rgba(10, 10, 12, 0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);
  }

  const drawThemeLayer = (
    mode: number,
    layerAlpha: number,
    densityScale: number,
    colorOffset: number,
    hueOffset: number
  ) => {
    const den = baseDen * densityScale;
    const colorAt = (idx: number, alpha: number, sat = 0, light = 0) =>
      hsla(palette[(idx + colorOffset) % palette.length], hueShift + hueOffset, alpha, sat, light);

    ctx.save();
    ctx.globalAlpha = layerAlpha;

    if (mode === 0) {
      const baseR = coverRadius * 0.95 + smoothBass * 125 * dyn;
      const lobes = 3 + (seedFoldCount % 3);
      for (let l = 0; l < lobes; l++) {
        const a = seedAngle + (l / lobes) * Math.PI * 2 + phase * (0.45 + l * 0.1);
        const dist = (28 + smoothMid * 68) * den;
        const ox = anchorX + Math.cos(a) * dist;
        const oy = anchorY + Math.sin(a) * dist;
        const g = ctx.createRadialGradient(ox, oy, baseR * 0.1, ox, oy, baseR * 1.6);
        g.addColorStop(0, colorAt(l, 0.48 * glow));
        g.addColorStop(0.45, colorAt(l + 1, 0.2 * glow));
        g.addColorStop(1, 'rgba(10, 10, 12, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ox, oy, baseR * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let r = 0; r < 4; r++) {
        const ringR = coverRadius * (0.95 + r * 0.28) + freqData[r * 8] * 0.26 * dyn;
        ctx.strokeStyle = colorAt(r, 0.22 + smoothBass * 0.38);
        ctx.lineWidth = 1.5 * glow;
        ctx.beginPath();
        ctx.arc(anchorX, anchorY, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (mode === 1) {
      const layers = 3 + (seedHarmonic % 2);
      for (let layer = 0; layer < layers; layer++) {
        ctx.strokeStyle = colorAt(layer, (0.8 - layer * 0.16) * glow);
        ctx.lineWidth = (2.8 - layer * 0.4) * glow;
        ctx.beginPath();
        const points = 96;
        for (let i = 0; i <= points; i++) {
          const norm = i / points;
          const x = norm * width;
          const bin = Math.floor(norm * 128);
          const amp = (freqData[bin] / 255) * (height * 0.24 * dyn) * (1 - layer * 0.15);
          const wave =
            Math.sin(
              i * (0.09 + seedHarmonic * 0.03) +
                phase * (1.1 + layer * 0.3) +
                seedAngle +
                colorOffset
            ) * amp;
          const y = anchorY + wave;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (mode === 2) {
      const count = Math.max(18, Math.floor(52 * den));
      for (let i = 0; i < count; i++) {
        const sOff = seededUnit(seed, i + 10);
        const angle = (i / count) * Math.PI * 2 + phase * (0.3 + sOff * 0.2) + seedAngle;
        const binVal = freqData[(i * 2) % 128] / 255;
        const dist = coverRadius * 0.8 + binVal * minDim * 0.34 * dyn + smoothBass * 45;
        const x = anchorX + Math.cos(angle) * dist;
        const y = anchorY + Math.sin(angle) * dist;
        ctx.fillStyle = colorAt(i, 0.5 + binVal * 0.5);
        ctx.beginPath();
        ctx.arc(x, y, (2.2 + binVal * 6) * glow, 0, Math.PI * 2);
        ctx.fill();
        if (i % 3 === 0) {
          ctx.strokeStyle = colorAt(i, 0.14 + binVal * 0.2);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(anchorX, anchorY);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      }
    } else if (mode === 3) {
      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.rotate(phase * 0.25 + seedAngle + colorOffset * 0.4);
      const folds = Math.max(6, Math.floor(seedFoldCount * densityScale));
      const stepAngle = (Math.PI * 2) / folds;
      for (let s = 0; s < folds; s++) {
        ctx.save();
        ctx.rotate(s * stepAngle);
        for (let b = 0; b < 12; b++) {
          const val = freqData[b * 4] / 255;
          const dist = coverRadius * 0.55 + b * (minDim * 0.024) + val * 34 * dyn;
          const len = (14 + val * 44) * den;
          ctx.strokeStyle = colorAt(b, 0.35 + val * 0.58);
          ctx.lineWidth = 2 * glow;
          ctx.beginPath();
          ctx.moveTo(dist, -len * 0.32);
          ctx.lineTo(dist + len * 0.55, 0);
          ctx.lineTo(dist, len * 0.32);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    } else if (mode === 4) {
      const energies = [smoothBass, smoothMid, smoothHigh, (smoothBass + smoothHigh) * 0.5];
      for (let i = 0; i < 4; i++) {
        const orbitAngle = phase * (0.28 + i * 0.11) + i * 1.57 + seedAngle + colorOffset;
        const bx = anchorX + Math.cos(orbitAngle) * (width * 0.25);
        const by = anchorY + Math.sin(orbitAngle * 1.15) * (height * 0.24);
        const br = minDim * (0.35 + energies[i] * 0.38 * dyn) * den;
        const grad = ctx.createRadialGradient(bx, by, 10, bx, by, br);
        grad.addColorStop(0, colorAt(i, (0.44 + energies[i] * 0.28) * glow));
        grad.addColorStop(1, 'rgba(10, 10, 12, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mode === 5) {
      const bars = Math.max(24, Math.floor(60 * densityScale));
      const barAreaW = Math.min(width * 0.88, 1200);
      const startX = (width - barAreaW) / 2;
      const step = barAreaW / bars;
      const barW = Math.max(3, step * 0.62);
      const baselineY = height * 0.74;
      for (let i = 0; i < bars; i++) {
        const val = freqData[(i * 2) % 128] / 255;
        const barH = Math.max(4, val * height * 0.42 * dyn);
        if (colorOffset === 0) {
          peakCaps[i] =
            barH > peakCaps[i] ? barH : Math.max(4, peakCaps[i] - 1.6 * stepScale);
        }
        const x = startX + i * step;
        const grad = ctx.createLinearGradient(x, baselineY - barH, x, baselineY);
        grad.addColorStop(0, colorAt(Math.floor((i / bars) * 4), 0.92));
        grad.addColorStop(1, colorAt(Math.floor((i / bars) * 4), 0.2));
        ctx.fillStyle = grad;
        ctx.fillRect(x, baselineY - barH, barW, barH);
        ctx.fillStyle = colorAt(Math.floor((i / bars) * 4), 0.16);
        ctx.fillRect(x, baselineY + 3, barW, barH * 0.25);
        if (colorOffset === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.fillRect(x, baselineY - peakCaps[i] - 3, barW, 2);
        }
      }
    } else if (mode === 6) {
      const bars = Math.max(28, Math.floor(60 * den));
      const innerR = coverRadius * 1.04 + smoothBass * 22;
      for (let i = 0; i < bars; i++) {
        const angle = (i / bars) * Math.PI * 2 - Math.PI / 2 + phase * 0.2;
        const val = freqData[(i * 2) % 128] / 255;
        const len = 10 + val * (minDim * 0.22 * dyn);
        ctx.strokeStyle = colorAt(i, 0.55 + val * 0.45);
        ctx.lineWidth = 3 * glow;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(anchorX + Math.cos(angle) * innerR, anchorY + Math.sin(angle) * innerR);
        ctx.lineTo(
          anchorX + Math.cos(angle) * (innerR + len),
          anchorY + Math.sin(angle) * (innerR + len)
        );
        ctx.stroke();
      }
    } else if (mode === 7) {
      const sliceW = width / timeData.length;
      for (let tr = 0; tr < 3; tr++) {
        ctx.strokeStyle = colorAt(tr, tr === 0 ? 0.92 : 0.45);
        ctx.lineWidth = (tr === 0 ? 2.6 : 1.4) * glow;
        ctx.beginPath();
        const shift = tr * 16 + colorOffset * 8;
        for (let i = 0; i < timeData.length; i++) {
          const v = (timeData[(i + shift) % timeData.length] - 128) / 128;
          const x = i * sliceW;
          const y = anchorY + v * height * (0.28 - tr * 0.06) * dyn;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (mode === 8) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const layers = Math.max(3, Math.floor(5 * densityScale));
      const pts = 96;
      const maxSpecBin = Math.min(56, Math.max(1, freqData.length - 2));
      const ringXs = new Float32Array(pts);
      const ringYs = new Float32Array(pts);
      for (let l = 0; l < layers; l++) {
        const r = coverRadius * (1.06 + l * 0.14) + smoothBass * (18 + l * 10) * dyn;
        const grad = ctx.createRadialGradient(anchorX, anchorY, r * 0.85, anchorX, anchorY, r * 1.18);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.5, colorAt(l, (0.34 - l * 0.05) * glow, 20, 10));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(anchorX, anchorY, r * 1.18, 0, Math.PI * 2);
        ctx.fill();

        const binShift = -phase * 0.14 * dir + l * 0.52;
        for (let i = 0; i < pts; i++) {
          const a = (i / pts) * Math.PI * 2;
          // Mirror spectrum smoothly via cosine so a=0 and a=2π match in value and slope with no wrap seam
          const specU = 0.5 - 0.5 * Math.cos(a + binShift);
          const fIdx = specU * maxSpecBin;
          const b0 = Math.floor(fIdx);
          const b1 = Math.min(maxSpecBin, b0 + 1);
          const frac = fIdx - b0;
          const rawInterp = freqData[b0] * (1 - frac) + freqData[b1] * frac;
          const prevBin = Math.max(0, b0 - 1);
          const nextBin = Math.min(maxSpecBin, b1 + 1);
          const bin =
            (freqData[prevBin] * 0.22 + rawInterp * 0.56 + freqData[nextBin] * 0.22) / 255;
          const wobble = Math.sin(a * (3 + l) + phase * (1.6 + l * 0.25)) * (6 + bin * 26 * dyn);
          const rr = coverRadius * (1.05 + l * 0.11) + wobble + smoothBass * 18;
          ringXs[i] = anchorX + Math.cos(a) * rr;
          ringYs[i] = anchorY + Math.sin(a) * rr;
        }

        ctx.strokeStyle = colorAt(l, (0.72 - l * 0.12) * glow, 25, 12);
        ctx.lineWidth = (3.0 - l * 0.45) * glow;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        const startMidX = (ringXs[pts - 1] + ringXs[0]) * 0.5;
        const startMidY = (ringYs[pts - 1] + ringYs[0]) * 0.5;
        ctx.moveTo(startMidX, startMidY);
        for (let i = 0; i < pts; i++) {
          const next = (i + 1) % pts;
          const midX = (ringXs[i] + ringXs[next]) * 0.5;
          const midY = (ringYs[i] + ringYs[next]) * 0.5;
          ctx.quadraticCurveTo(ringXs[i], ringYs[i], midX, midY);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
    } else if (mode === 9) {
      const orbitCount = Math.max(2, Math.floor(4 * den));
      for (let o = 0; o < orbitCount; o++) {
        const tilt = seedAngle + (o / orbitCount) * Math.PI + phase * 0.12;
        const rx = coverRadius * (1.28 + o * 0.24) + smoothBass * 32 * dyn;
        const ry = rx * (0.34 + 0.14 * Math.sin(phase * 0.5 + o));

        ctx.save();
        ctx.translate(anchorX, anchorY);
        ctx.rotate(tilt);

        ctx.strokeStyle = colorAt(o, (0.52 + smoothMid * 0.35) * glow, 15, 8);
        ctx.lineWidth = (2.2 + smoothBass * 2.5) * glow;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        const satCount = 2 + (o % 2);
        for (let s = 0; s < satCount; s++) {
          const theta = phase * (1.4 + o * 0.35) + (s * Math.PI * 2) / satCount;
          const sx = Math.cos(theta) * rx;
          const sy = Math.sin(theta) * ry;
          const satR = (4 + smoothHigh * 7) * glow;
          const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, satR * 3.5);
          sg.addColorStop(0, colorAt(o + s, 0.95, 25, 22));
          sg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, satR * 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (mode === 10) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const activeSparks = Math.min(sparks.length, Math.max(24, Math.floor(80 * den)));
      for (let i = 0; i < activeSparks; i++) {
        const sp = sparks[i];
        if (colorOffset === 0 || i % 2 === 0) {
          const speedBoost = (1 + smoothBass * 3.4 * dyn + beatImpulse * 2) * stepScale;
          sp.x += sp.vx * speedBoost;
          sp.y += sp.vy * speedBoost;
          sp.vx += Math.sin(phase * 2 + i) * 0.06 * stepScale;
          sp.life += stepScale;

          if (sp.life > sp.maxLife || sp.y < -20 || sp.x < -20 || sp.x > width + 20) {
            const angle = Math.random() * Math.PI * 2;
            const spawnR = coverRadius * (0.7 + Math.random() * 0.6);
            sp.x = anchorX + Math.cos(angle) * spawnR;
            sp.y = anchorY + Math.sin(angle) * spawnR;
            sp.vx = Math.cos(angle) * (0.8 + Math.random() * 2.5);
            sp.vy = Math.sin(angle) * (0.8 + Math.random() * 2.5) - 1.2;
            sp.life = 0;
            sp.maxLife = 45 + Math.random() * 65;
          }
        }

        const alpha = Math.sin(Math.min(1, sp.life / sp.maxLife) * Math.PI);
        const r = sp.size * (1 + smoothHigh * 1.4) * glow;
        ctx.strokeStyle = colorAt(sp.colorIdx, alpha * 0.85, 25, 16);
        ctx.lineWidth = r * 0.75;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x - sp.vx * 3.5, sp.y - sp.vy * 3.5);
        ctx.stroke();

        ctx.fillStyle = `rgba(255,255,255,${(alpha * 0.8).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (mode === 11) {
      const speed =
        (0.004 + smoothBass * 0.022) * dyn * (prefersReducedMotion ? 0.25 : 1) * stepScale;
      const count = Math.min(stars.length, Math.max(40, Math.floor(135 * den)));
      for (let i = 0; i < count; i++) {
        const st = stars[i];
        st.z -= speed;
        if (st.z <= 0.02) {
          st.x = (Math.random() - 0.5) * 2;
          st.y = (Math.random() - 0.5) * 2;
          st.z = 1;
        }
        const px = anchorX + (st.x / st.z) * (width * 0.45);
        const py = anchorY + (st.y / st.z) * (height * 0.45);
        const prevZ = Math.min(1, st.z + speed * 2.2);
        const ox = anchorX + (st.x / prevZ) * (width * 0.45);
        const oy = anchorY + (st.y / prevZ) * (height * 0.45);
        const brightness = 1 - st.z;
        ctx.strokeStyle = colorAt(st.colorIdx, brightness * 0.9, 10, 25);
        ctx.lineWidth = Math.max(1, brightness * 2.8 * glow);
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
    } else if (mode === 12) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const arms = 3 + (seedHarmonic % 2);
      const ptsPerArm = Math.max(16, Math.floor(38 * den));
      for (let a = 0; a < arms; a++) {
        const baseA = (a / arms) * Math.PI * 2 + phase * 0.25 + seedAngle;
        for (let i = 1; i < ptsPerArm; i++) {
          const t = i / ptsPerArm;
          const bin = freqData[(i * 3) % 128] / 255;
          const r = coverRadius * 0.65 + t * minDim * 0.48 + bin * 24 * dyn;
          const theta = baseA + t * 3.8 * dir;
          const x = anchorX + Math.cos(theta) * r;
          const y = anchorY + Math.sin(theta) * r * 0.72;
          const size = (3 + (1 - t) * 14 + bin * 14) * glow;
          const g = ctx.createRadialGradient(x, y, 0, x, y, size);
          g.addColorStop(0, colorAt(a + i, (0.3 - t * 0.2) * glow, 20, 10));
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    } else if (mode === 13) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const ribbons = Math.max(2, Math.floor(4 * densityScale));
      for (let r = 0; r < ribbons; r++) {
        const pts = 40;
        const yBase = height * (0.22 + r * 0.14);
        for (let i = 0; i < pts; i++) {
          const norm = i / pts;
          const x = norm * width;
          const bin = freqData[(i * 2 + r * 8) % 128] / 255;
          const waveY =
            yBase + Math.sin(norm * 5 + phase * (0.8 + r * 0.2) + seedAngle) * (45 + smoothMid * 60);
          const curtainH = (110 + bin * 180 * dyn) * glow;
          const grad = ctx.createLinearGradient(x, waveY - curtainH * 0.4, x, waveY + curtainH);
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(0.35, colorAt(r, 0.14 + bin * 0.18, 25, 8));
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(x, waveY - curtainH * 0.4, width / pts + 2, curtainH * 1.4);
        }
      }
      ctx.restore();
    } else if (mode === 14) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const rays = Math.max(24, Math.floor(58 * den));
      for (let i = 0; i < rays; i++) {
        const angle = (i / rays) * Math.PI * 2 + phase * 0.15;
        const bin = freqData[(i * 2) % 128] / 255;
        const innerR = coverRadius * 0.92;
        const outerR = coverRadius * 1.2 + bin * minDim * 0.34 * dyn + smoothBass * 45;
        const grad = ctx.createLinearGradient(
          anchorX + Math.cos(angle) * innerR,
          anchorY + Math.sin(angle) * innerR,
          anchorX + Math.cos(angle) * outerR,
          anchorY + Math.sin(angle) * outerR
        );
        grad.addColorStop(0, colorAt(i, 0.7 * glow, 25, 18));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = (3 + bin * 5) * glow;
        ctx.beginPath();
        ctx.moveTo(anchorX + Math.cos(angle) * innerR, anchorY + Math.sin(angle) * innerR);
        ctx.lineTo(anchorX + Math.cos(angle) * outerR, anchorY + Math.sin(angle) * outerR);
        ctx.stroke();
      }
      ctx.restore();
    } else if (mode === 15) {
      const horizonY = height * 0.56;
      const sunR = minDim * (0.2 + smoothBass * 0.08);
      const sunGrad = ctx.createLinearGradient(anchorX, horizonY - sunR, anchorX, horizonY);
      sunGrad.addColorStop(0, colorAt(0, 0.85, 25, 15));
      sunGrad.addColorStop(1, colorAt(1, 0.25, 25, 5));
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(anchorX, horizonY - sunR * 0.2, sunR, Math.PI, 0);
      ctx.fill();

      ctx.strokeStyle = colorAt(1, (0.35 + smoothBass * 0.4) * glow, 20, 10);
      ctx.lineWidth = 1.4 * glow;
      const cols = 14;
      for (let i = -cols; i <= cols; i++) {
        ctx.beginPath();
        ctx.moveTo(anchorX + i * 24, horizonY);
        ctx.lineTo(anchorX + i * 150, height);
        ctx.stroke();
      }
      const rows = 10;
      const scroll = (phase * 1.4) % 1;
      for (let r = 0; r < rows; r++) {
        const t = Math.pow((r + ((scroll + 1) % 1)) / rows, 2);
        const y = horizonY + t * (height - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    } else if (mode === 16) {
      const strands = Math.max(6, Math.floor(14 * den));
      for (let s = 0; s < strands; s++) {
        const baseA = (s / strands) * Math.PI * 2 + seedAngle;
        const bin = freqData[(s * 6) % 128] / 255;
        ctx.strokeStyle = colorAt(s, (0.35 + bin * 0.5) * glow, 25, 12);
        ctx.lineWidth = 2 * glow;
        ctx.beginPath();
        const segs = 20;
        for (let j = 0; j <= segs; j++) {
          const t = j / segs;
          const r = coverRadius * 0.85 + t * minDim * 0.38;
          const wiggle = Math.sin(t * 6 - phase * 2 + s) * (18 + bin * 35 * dyn);
          const a = baseA + wiggle * 0.008;
          const px = anchorX + Math.cos(a) * r;
          const py = anchorY + Math.sin(a) * r;
          if (j === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    } else if (mode === 17) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const arcs = Math.max(4, Math.floor(7 * den));
      for (let a = 0; a < arcs; a++) {
        const a1 = seedAngle + (a / arcs) * Math.PI * 2 + phase * 0.8;
        const a2 = a1 + (Math.PI * 2) / arcs;
        const r1 = coverRadius * 1.05 + smoothBass * 28;
        const r2 = coverRadius * 1.25 + smoothHigh * 60 * dyn;
        ctx.strokeStyle = colorAt(a, (0.6 + smoothHigh * 0.4) * glow, 25, 22);
        ctx.lineWidth = (1.6 + smoothBass * 2.2) * glow;
        ctx.beginPath();
        const steps = 14;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const ang = a1 + (a2 - a1) * t;
          const jitter =
            s === 0 || s === steps
              ? 0
              : Math.sin(nowSec * 28 + s * 9 + a * 5) * (14 + smoothHigh * 42 * dyn);
          const rr = r1 + (r2 - r1) * Math.sin(t * Math.PI) + jitter;
          const px = anchorX + Math.cos(ang) * rr;
          const py = anchorY + Math.sin(ang) * rr;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    } else if (mode === 18) {
      const rings = 3;
      for (let r = 0; r < rings; r++) {
        const sides = 5 + r * 2;
        const radius = coverRadius * (1.15 + r * 0.34) + smoothBass * 40 * dyn;
        const rot = phase * (0.4 + r * 0.2) * (r % 2 === 0 ? 1 : -1) + seedAngle;
        ctx.strokeStyle = colorAt(r, (0.45 + smoothMid * 0.45) * glow, 15, 10);
        ctx.lineWidth = 2 * glow;
        ctx.beginPath();
        for (let v = 0; v <= sides; v++) {
          const ang = rot + (v / sides) * Math.PI * 2;
          const px = anchorX + Math.cos(ang) * radius;
          const py = anchorY + Math.sin(ang) * radius * (0.85 + 0.15 * Math.cos(phase + r));
          if (v === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    } else if (mode === 19) {
      const rippleCount = Math.max(4, Math.floor(8 * den));
      for (let i = 0; i < rippleCount; i++) {
        const progress = (((phase * 0.35 * dir + i / rippleCount) % 1) + 1) % 1;
        const r = coverRadius * 0.8 + progress * minDim * 0.55;
        const alpha = (1 - progress) * (0.45 + smoothBass * 0.45) * glow;
        ctx.strokeStyle = colorAt(i, alpha, 15, 12);
        ctx.lineWidth = (1.5 + (1 - progress) * 4 * smoothBass * dyn) * glow;
        ctx.beginPath();
        ctx.arc(anchorX, anchorY, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (mode === 20) {
      const count = Math.max(40, Math.floor(96 * den));
      for (let i = 0; i < count; i++) {
        const t = i / count;
        const bin = freqData[i % 128] / 255;
        const ang = t * Math.PI * 10 + phase * (0.9 + t * 0.4) + seedAngle;
        const r = coverRadius * 0.9 + t * minDim * 0.46 + bin * 28 * dyn;
        const px = anchorX + Math.cos(ang) * r;
        const py = anchorY + Math.sin(ang) * r;
        ctx.fillStyle = colorAt(i, (0.3 + (1 - t) * 0.6) * glow, 20, 14);
        ctx.beginPath();
        ctx.arc(px, py, (1.8 + bin * 5) * glow, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mode === 21) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beams = Math.max(5, Math.floor(10 * den));
      for (let b = 0; b < beams; b++) {
        const bin = freqData[(b * 8) % 128] / 255;
        const sweep = Math.sin(phase * (1.1 + b * 0.15) + seedAngle + b) * 0.7;
        const originX = width * ((b + 0.5) / beams);
        const originY = b % 2 === 0 ? 0 : height;
        const targetX2 = originX + Math.sin(sweep) * width * 0.45;
        const targetY2 = b % 2 === 0 ? height : 0;

        const grad = ctx.createLinearGradient(originX, originY, targetX2, targetY2);
        grad.addColorStop(0, colorAt(b, (0.45 + bin * 0.45) * glow, 25, 16));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = (3 + bin * 10 * dyn) * glow;
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(targetX2, targetY2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (mode === 22) {
      const count = Math.min(neuralNodes.length, Math.max(20, Math.floor(42 * den)));
      const speed = (1 + smoothBass * 2.5) * dyn * stepScale;
      for (let i = 0; i < count; i++) {
        const n = neuralNodes[i];
        n.x = (n.x + n.vx * speed + 1) % 1;
        n.y = (n.y + n.vy * speed + 1) % 1;
      }
      const maxDist = minDim * 0.19;
      for (let i = 0; i < count; i++) {
        const ax = neuralNodes[i].x * width;
        const ay = neuralNodes[i].y * height;
        const bin = freqData[(i * 2) % 128] / 255;
        for (let j = i + 1; j < count; j++) {
          const bx = neuralNodes[j].x * width;
          const by = neuralNodes[j].y * height;
          const d = Math.hypot(ax - bx, ay - by);
          if (d < maxDist) {
            const alpha = (1 - d / maxDist) * (0.32 + smoothMid * 0.45) * glow;
            ctx.strokeStyle = colorAt(i, alpha, 15, 10);
            ctx.lineWidth = 1.2 * glow;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
        ctx.fillStyle = colorAt(neuralNodes[i].colorIdx, 0.75 + bin * 0.25, 20, 18);
        ctx.beginPath();
        ctx.arc(ax, ay, (2.2 + bin * 4) * glow, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mode === 23) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const ribbons = 3;
      for (let r = 0; r < ribbons; r++) {
        ctx.strokeStyle = colorAt(r, 0.65 * glow, 25, 16);
        ctx.lineWidth = 2.4 * glow;
        ctx.beginPath();
        const steps = 130;
        for (let i = 0; i <= steps; i++) {
          const t = (i / steps) * Math.PI * 2;
          const rx = coverRadius * (1.28 + r * 0.16) + smoothBass * 36 * dyn;
          const ry = coverRadius * (1.28 + r * 0.16) + smoothMid * 36 * dyn;
          const px = anchorX + Math.sin(t * (2 + r) + phase + seedAngle) * rx;
          const py = anchorY + Math.cos(t * (3 + r) - phase * 0.8) * ry;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    } else if (mode === 24) {
      const count = Math.min(meteors.length, Math.max(6, Math.floor(14 * den)));
      const speedMult = (0.7 + smoothBass * 1.9) * dyn * stepScale;
      for (let i = 0; i < count; i++) {
        const m = meteors[i];
        m.x += m.vx * speedMult;
        m.y += m.vy * speedMult;
        if (m.y > height + 100 || m.x < -150) {
          m.x = Math.random() * width * 1.3 + width * 0.1;
          m.y = -40 - Math.random() * 140;
        }
        const tx = m.x - m.vx * (m.len / 8);
        const ty = m.y - m.vy * (m.len / 8);
        const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
        grad.addColorStop(0, colorAt(m.colorIdx, 0.95, 20, 26));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = (2 + smoothHigh * 3) * glow;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
    } else if (mode === 25) {
      const rings = Math.max(6, Math.floor(12 * den));
      const sides = 6 + (seedFoldCount % 4);
      for (let r = 0; r < rings; r++) {
        const depth = (((phase * 0.45 * dir + r / rings) % 1) + 1) % 1;
        const radius =
          coverRadius * 0.6 + Math.pow(depth, 1.5) * minDim * 0.72 + smoothBass * 28;
        const rot = phase * 0.4 + depth * 1.4 + seedAngle;
        const alpha = Math.sin(depth * Math.PI) * 0.65 * glow;
        ctx.strokeStyle = colorAt(r, alpha, 20, 12);
        ctx.lineWidth = (1.2 + depth * 2.4) * glow;
        ctx.beginPath();
        for (let v = 0; v <= sides; v++) {
          const ang = rot + (v / sides) * Math.PI * 2;
          const px = anchorX + Math.cos(ang) * radius;
          const py = anchorY + Math.sin(ang) * radius;
          if (v === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    } else if (mode === 26) {
      const loops = Math.max(5, Math.floor(10 * den));
      for (let l = 1; l <= loops; l++) {
        const scale = (l / loops) * minDim * 0.45 + coverRadius * 0.65 + smoothBass * 32 * dyn;
        ctx.strokeStyle = colorAt(l, (0.28 + smoothMid * 0.35) * glow, 18, 12);
        ctx.lineWidth = 1.6 * glow;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          for (let t = 0; t <= 42; t++) {
            const a = (t / 42) * Math.PI;
            const r = scale * Math.pow(Math.sin(a), 1.4);
            const px = anchorX + side * Math.sin(a) * r;
            const py = anchorY - Math.cos(a) * r * 0.85;
            if (t === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }
    } else if (mode === 27) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const rays = Math.max(18, Math.floor(38 * den));
      for (let i = 0; i < rays; i++) {
        const ang = (i / rays) * Math.PI * 2 + phase * 0.12 + seedAngle;
        const bin = freqData[(i * 3) % 128] / 255;
        const len = coverRadius * 1.1 + (0.2 + bin) * minDim * 0.42 * dyn + beatImpulse * 90;
        const grad = ctx.createLinearGradient(
          anchorX,
          anchorY,
          anchorX + Math.cos(ang) * len,
          anchorY + Math.sin(ang) * len
        );
        grad.addColorStop(0, colorAt(i, 0.85 * glow, 25, 24));
        grad.addColorStop(0.5, colorAt(i + 1, 0.32 * glow, 20, 10));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = (1.5 + bin * 4) * glow;
        ctx.beginPath();
        ctx.moveTo(anchorX, anchorY);
        ctx.lineTo(anchorX + Math.cos(ang) * len, anchorY + Math.sin(ang) * len);
        ctx.stroke();
      }
      ctx.restore();
    } else if (mode === 28) {
      // 29. Flowing Spectrum (Canvas 2D scaled multi-layer silk/smoke waves with random DNA)
      const scale = Math.min(0.45, 720 / Math.max(1, width, height));
      const sw = Math.max(1, Math.floor(width * scale));
      const sh = Math.max(1, Math.floor(height * scale));
      if (!sim.spectrumCanvas && typeof document !== 'undefined') {
        sim.spectrumCanvas = document.createElement('canvas');
      }
      const specCanvas = sim.spectrumCanvas;
      const sCtx = specCanvas?.getContext('2d');
      if (specCanvas && sCtx) {
        if (specCanvas.width !== sw || specCanvas.height !== sh) {
          specCanvas.width = sw;
          specCanvas.height = sh;
        }
        sCtx.save();
        sCtx.setTransform(1, 0, 0, 1, 0, 0);
        sCtx.filter = 'none';
        sCtx.globalCompositeOperation = 'source-over';
        sCtx.globalAlpha = 1;
        sCtx.clearRect(0, 0, sw, sh);

        const s = seed + colorOffset * 13.7;
        const time = s * 10 + phase * 0.42;
        const vibrancy = Math.max(0.4, glow);

        const [pHue0, pSat0] = hexToHsl(palette[0]);
        const [, pSat1] = hexToHsl(palette[1]);
        const isMono = pSat0 < 8 && pSat1 < 8;
        const paletteShift = pIdx === 0 || isMono ? 0 : pHue0 - 270;
        const totalHueShift = hueShift + hueOffset + paletteShift;

        const sat = isMono ? 4 : Math.min(95, Math.max(25, 42 + vibrancy * 28));
        const lightShift = (vibrancy - 1) * -6;

        // Random blur character per DNA seed: from crisp silk waves (0) to smoky mist (1)
        const iterationSmoke = (((Math.sin(s * 91.7) * 43758.5453) % 1) + 1) % 1;
        const baseLayerCount = 6 + Math.floor(iterationSmoke * 4); // 6..9 layers
        const layerCount = Math.max(4, Math.min(11, Math.round(baseLayerCount * (0.65 + den * 0.35))));

        const mixCount = dna.mixLayers?.length ?? 0;
        if (colorOffset === 0) {
          const bgAlpha = hasCustomBackdrop ? 0.32 : mixCount > 0 ? 0.56 : 1;
          const bgGrad = sCtx.createLinearGradient(0, 0, sw, sh);
          const baseHue1 = (((24 + s * 31 + time * 14 + totalHueShift) % 360) + 360) % 360;
          const baseHue2 = (((202 + s * 19 + time * 11 + totalHueShift) % 360) + 360) % 360;
          bgGrad.addColorStop(
            0,
            `hsla(${baseHue2.toFixed(1)}, ${Math.min(80, sat * 0.85).toFixed(0)}%, ${Math.max(8, 22 + lightShift * 0.5).toFixed(0)}%, ${bgAlpha})`
          );
          bgGrad.addColorStop(
            0.55,
            `hsla(${((baseHue1 + baseHue2) * 0.5 % 360).toFixed(1)}, ${Math.min(72, sat * 0.72).toFixed(0)}%, ${Math.max(6, 15 + lightShift * 0.4).toFixed(0)}%, ${bgAlpha})`
          );
          bgGrad.addColorStop(
            1,
            `hsla(${baseHue1.toFixed(1)}, ${Math.min(78, sat * 0.8).toFixed(0)}%, ${Math.max(8, 18 + lightShift * 0.5).toFixed(0)}%, ${bgAlpha})`
          );
          sCtx.fillStyle = bgGrad;
          sCtx.fillRect(0, 0, sw, sh);
        }

        const freqNorm = 480 / Math.max(160, sw);
        const blurScale = Math.max(0.45, sw / 540);
        const xStep = Math.max(4, Math.floor(sw / 46));
        const audioAmpBoost = 1 + smoothBass * 0.45 * dyn;

        for (let i = 0; i < layerCount; i++) {
          const randA = (((Math.sin((s + 1) * (i + 3) * 19.31) * 12345.67) % 1) + 1) % 1;
          const randB = (((Math.cos((s + 5) * (i + 7) * 41.17) * 98765.43) % 1) + 1) % 1;
          const layerBlurMix = Math.min(1, Math.max(0, iterationSmoke * (0.45 + randA * 0.9)));

          const lPhase = s * 0.37 + i * 1.15;
          const freqX = (0.002 + randA * 0.0022) * freqNorm;
          const freqY = (0.0015 + randB * 0.0018) * freqNorm;
          const amp = (0.12 + randA * 0.12) * audioAmpBoost;
          const baseY = -0.06 + (i / Math.max(1, layerCount - 1)) * 0.9;
          const heightScale = 0.24 + (0.16 + iterationSmoke * 0.36) + randB * 0.16;
          const alphaScale = 1 - layerBlurMix * 0.38;
          const blurPx = layerBlurMix * 28 * blurScale;
          const layerHueOffset = (s * 47 + i * 52) % 360;

          const lHue1 = (((layerHueOffset + time * (12 + i * 1.5) + totalHueShift) % 360) + 360) % 360;
          const lHue2 = (((lHue1 + 48 + randB * 55) % 360) + 360) % 360;
          const lAlpha = Math.min(0.85, (0.28 + randA * 0.24 + smoothMid * 0.12) * alphaScale * Math.min(1.25, vibrancy));

          const bandH = sh * heightScale;
          const pad = Math.ceil(blurPx * 1.8) + 16;

          sCtx.save();
          sCtx.globalCompositeOperation = i % 2 === 0 ? 'source-over' : 'overlay';
          if ('filter' in sCtx) {
            sCtx.filter = blurPx > 0.6 ? `blur(${blurPx.toFixed(1)}px)` : 'none';
          }

          const yGradTop = sh * baseY - sh * amp * 0.9;
          const yGradBot = sh * baseY + bandH + sh * amp * 0.9;
          const layerGrad = sCtx.createLinearGradient(0, yGradTop, 0, yGradBot);
          layerGrad.addColorStop(0, `hsla(${lHue1.toFixed(1)}, ${sat.toFixed(0)}%, ${Math.min(82, 58 + lightShift).toFixed(0)}%, 0)`);
          layerGrad.addColorStop(0.24, `hsla(${lHue1.toFixed(1)}, ${sat.toFixed(0)}%, ${Math.min(78, 52 + lightShift).toFixed(0)}%, ${lAlpha.toFixed(3)})`);
          layerGrad.addColorStop(0.68, `hsla(${lHue2.toFixed(1)}, ${Math.min(98, sat + 6).toFixed(0)}%, ${Math.max(22, 44 + lightShift).toFixed(0)}%, ${(lAlpha * 0.88).toFixed(3)})`);
          layerGrad.addColorStop(1, `hsla(${lHue2.toFixed(1)}, ${sat.toFixed(0)}%, ${Math.max(16, 32 + lightShift).toFixed(0)}%, 0)`);

          sCtx.fillStyle = layerGrad;
          sCtx.beginPath();

          for (let x = -pad; x <= sw + pad + xStep; x += xStep) {
            const clampedX = Math.max(0, Math.min(sw - 1, x));
            const bin = freqData[Math.min(127, Math.floor((clampedX / sw) * 96))] / 255;
            const yTop =
              sh * baseY +
              (Math.sin(x * freqX * 6.28 + time * (0.9 + i * 0.08) + lPhase) * 0.58 +
                Math.cos(x * freqX * 10.4 - time * 0.55 + lPhase * 1.3) * 0.28 +
                Math.sin(x * freqY * 14.2 + time * 0.38 + s * 0.3) * 0.14) *
                sh *
                amp +
              (bin - 0.3) * sh * 0.045 * dyn;
            if (x === -pad) sCtx.moveTo(x, yTop);
            else sCtx.lineTo(x, yTop);
          }

          for (let x = sw + pad + xStep; x >= -pad; x -= xStep) {
            const clampedX = Math.max(0, Math.min(sw - 1, x));
            const bin = freqData[Math.min(127, Math.floor((clampedX / sw) * 96))] / 255;
            const yBottom =
              sh * baseY +
              bandH +
              (Math.cos(x * freqX * 5.1 - time * (0.72 + i * 0.06) + lPhase * 1.6) * 0.55 +
                Math.sin(x * freqY * 11.8 + time * 0.48 + lPhase) * 0.3 +
                Math.cos(x * freqX * 16.5 + time * 0.3) * 0.15) *
                sh *
                amp *
                0.85 +
              bin * sh * 0.03 * dyn;
            sCtx.lineTo(x, yBottom);
          }

          sCtx.closePath();
          sCtx.fill();
          sCtx.restore();
        }

        sCtx.restore();
        ctx.drawImage(specCanvas, 0, 0, width, height);
      }
    } else if (mode === 29) {
      // 30. Magic Hexagon (Molecular Hexagonal Lattice with seeded scale regimes, bokeh & exact 6-vertex spokes)
      const s = seed + colorOffset * 17.3;
      if (!sim.hexLatticeCaches) {
        sim.hexLatticeCaches = {};
      }
      let cache = sim.hexLatticeCaches[colorOffset];
      if (!cache || cache.seedKey !== s) {
        cache = buildHexLatticeCache(s);
        sim.hexLatticeCaches[colorOffset] = cache;
      }

      const elapsed = s * 1.37 + phase * 0.85;
      const vibrancy = Math.max(0.35, glow);
      const motionScale = 1;
      const maxDim = Math.max(width, height);
      const dprApprox = Math.max(1, Math.min(1.5, minDim / 720));

      const [pHue0, pSat0] = hexToHsl(palette[0]);
      const [, pSat1] = hexToHsl(palette[1]);
      const isMono = pSat0 < 8 && pSat1 < 8;
      const paletteShift = pIdx === 0 || isMono ? 0 : pHue0 - 196;
      const totalHueShift = hueShift + hueOffset + paletteShift;

      const sat = isMono ? 4 : Math.min(100, Math.max(35, 58 + vibrancy * 32));
      const activeBaseHue = hexWrapHue(
        cache.baseHue + elapsed * cache.hueDriftRate * (0.4 + vibrancy * 0.6) + totalHueShift
      );
      const accentHue = hexWrapHue(activeBaseHue - 24);
      const deepHue = hexWrapHue(activeBaseHue + 12);

      // 1. Deep radial glow background (skipped on secondary mix layers so underlying layers stay visible)
      const mixCount = dna.mixLayers?.length ?? 0;
      if (colorOffset === 0) {
        const bgAlpha = hasCustomBackdrop ? 0.32 : mixCount > 0 ? 0.56 : 1;
        const bgGrad = ctx.createRadialGradient(
          width * (0.82 + Math.sin(elapsed * 0.25) * 0.08),
          height * (0.58 + Math.cos(elapsed * 0.22) * 0.08),
          minDim * 0.04,
          width * 0.45,
          height * 0.5,
          maxDim * 1.15
        );
        const l0 = Math.min(62, Math.max(24, 44 + (vibrancy - 1) * 5 + smoothBass * 6));
        const l1 = Math.min(40, Math.max(12, 22 + (vibrancy - 1) * 3));
        bgGrad.addColorStop(
          0,
          `hsla(${accentHue.toFixed(1)}, ${Math.min(100, sat * 1.05).toFixed(0)}%, ${l0.toFixed(1)}%, ${bgAlpha})`
        );
        bgGrad.addColorStop(
          0.35,
          `hsla(${activeBaseHue.toFixed(1)}, ${Math.min(95, sat * 0.92).toFixed(0)}%, ${l1.toFixed(1)}%, ${bgAlpha})`
        );
        bgGrad.addColorStop(
          0.75,
          `hsla(${deepHue.toFixed(1)}, ${Math.min(90, sat * 0.8).toFixed(0)}%, 9%, ${bgAlpha})`
        );
        bgGrad.addColorStop(
          1,
          `hsla(${hexWrapHue(deepHue + 8).toFixed(1)}, ${Math.min(85, sat * 0.72).toFixed(0)}%, 5%, ${bgAlpha})`
        );
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Bokeh circles & rings distributed across full width and height
      const bokehCount = Math.max(
        6,
        Math.min(cache.bokehItems.length, Math.round(cache.bokehItems.length * Math.min(1, 0.45 + den * 0.55)))
      );
      for (let i = 0; i < bokehCount; i++) {
        const b = cache.bokehItems[i];
        const tLocal = elapsed * (0.55 + (i % 4) * 0.18) * (0.5 + motionScale * 0.5);
        const bx = ((((b.nx + b.vx * tLocal + 0.12) % 1.24) + 1.24) % 1.24) - 0.12;
        const by =
          ((((b.ny + b.vy * tLocal + Math.sin(tLocal * 0.7 + b.phase) * 0.04 + 0.12) % 1.24) +
            1.24) %
            1.24) -
          0.12;

        const scaleWave =
          1 + Math.sin(elapsed * b.scaleFreq * (0.5 + motionScale * 0.5) + b.phase) * b.scaleAmp;
        const r = Math.max(4, minDim * b.radiusFactor * scaleWave);
        const bHue = hexWrapHue(activeBaseHue + b.hueOffset + Math.sin(elapsed * 0.3 + b.phase) * 18);
        const alpha =
          b.alphaBase *
          (0.75 + 0.25 * Math.cos(elapsed * 0.8 + b.phase)) *
          Math.min(1.4, 0.6 + vibrancy * 0.5);

        const px = bx * width;
        const py = by * height;

        if (b.isRing) {
          ctx.strokeStyle = `hsla(${bHue.toFixed(1)}, ${sat.toFixed(0)}%, 68%, ${(alpha * 1.25).toFixed(3)})`;
          ctx.lineWidth = Math.max(1, dprApprox * 1.2);
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const discGrad = ctx.createRadialGradient(px, py, r * 0.1, px, py, r);
          discGrad.addColorStop(0, `hsla(${bHue.toFixed(1)}, ${sat.toFixed(0)}%, 62%, ${(alpha * 1.15).toFixed(3)})`);
          discGrad.addColorStop(0.7, `hsla(${bHue.toFixed(1)}, ${sat.toFixed(0)}%, 46%, ${(alpha * 0.55).toFixed(3)})`);
          discGrad.addColorStop(1, `hsla(${bHue.toFixed(1)}, ${sat.toFixed(0)}%, 35%, 0)`);
          ctx.fillStyle = discGrad;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Flying, scaling, color-shifting hexagonal molecular structures
      ctx.globalCompositeOperation = 'lighter';
      const activeClusterCount = Math.max(
        1,
        Math.min(cache.clusters.length, Math.round(cache.clusters.length * Math.min(1, 0.55 + den * 0.45)))
      );
      const audioScaleBoost = 1 + smoothBass * 0.1;

      for (let c = 0; c < activeClusterCount; c++) {
        const cl = cache.clusters[c];
        const localTime = elapsed * cl.speedMult * (0.45 + motionScale * 0.65);

        let tx = cl.nx;
        let ty = cl.ny;

        if (cl.mode === 'linear') {
          tx = cl.nx + cl.vx * localTime * 2.2;
          ty =
            cl.ny +
            cl.vy * localTime * 2.2 +
            Math.sin(localTime * 0.6 + cl.phase) * 0.04 * motionScale;
        } else if (cl.mode === 'orbital') {
          const ang = localTime * cl.orbitFreq + cl.phase;
          tx =
            cl.nx +
            Math.cos(ang) * cl.orbitRadiusX * motionScale +
            cl.vx * localTime * 0.7;
          ty =
            cl.ny +
            Math.sin(ang) * cl.orbitRadiusY * motionScale +
            cl.vy * localTime * 0.7;
        } else {
          const prog = localTime * cl.arcFreq + cl.phase;
          tx =
            cl.nx +
            cl.vx * localTime * 1.8 +
            Math.cos(prog * 0.7) * cl.arcAmpX * motionScale;
          ty =
            cl.ny +
            cl.vy * localTime * 1.4 +
            Math.sin(prog) * cl.arcAmpY * motionScale;
        }

        const wrappedX = ((((tx + 0.16) % 1.32) + 1.32) % 1.32) - 0.16;
        const wrappedY = ((((ty + 0.16) % 1.32) + 1.32) % 1.32) - 0.16;

        const cx = wrappedX * width;
        const cy = wrappedY * height;

        const cycleWave = 0.5 + 0.5 * Math.sin(localTime * cl.scaleFreq + cl.phase);
        const easedWave = cycleWave * cycleWave * (3 - 2 * cycleWave);
        const spanRatio = cl.minFactor + (cl.maxFactor - cl.minFactor) * easedWave;
        const targetSpanPx =
          spanRatio *
          maxDim *
          Math.max(0.3, Math.min(1.5, 0.65 + motionScale * 0.35)) *
          audioScaleBoost;
        const finalScale = Math.max(0.025, targetSpanPx / (cl.hexNodes[0].r * 2));

        const inverseLineScale = Math.min(32, Math.max(1, 0.85 / finalScale));
        const rotation = cl.rotBase + localTime * cl.rotSpeed * motionScale;

        const structHue = hexWrapHue(
          activeBaseHue +
            cl.hueOffset +
            Math.sin(elapsed * 0.35 + cl.phase) * 32 +
            Math.cos(localTime * 0.25) * 18
        );
        const secondaryHue = hexWrapHue(structHue + 28);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rotation);
        ctx.scale(finalScale, finalScale);

        const strokeGrad = ctx.createLinearGradient(-70, -70, 70, 70);
        strokeGrad.addColorStop(0, `hsla(${structHue.toFixed(1)}, ${sat.toFixed(0)}%, 66%, 0.88)`);
        strokeGrad.addColorStop(
          0.5,
          `hsla(${hexWrapHue(structHue - 12).toFixed(1)}, ${isMono ? 4 : 100}%, 74%, 0.95)`
        );
        strokeGrad.addColorStop(1, `hsla(${secondaryHue.toFixed(1)}, ${sat.toFixed(0)}%, 60%, 0.78)`);

        for (let h = 0; h < cl.hexNodes.length; h++) {
          const hn = cl.hexNodes[h];
          traceHexagonPath(ctx, hn.ox, hn.oy, hn.r, 0, hn.theta);
          ctx.strokeStyle = strokeGrad;
          ctx.lineWidth = hn.lineWidth * inverseLineScale;
          ctx.stroke();

          if (hn.hasInnerRing) {
            traceHexagonPath(ctx, hn.ox, hn.oy, hn.r * hn.innerRingRatio, 0, hn.theta);
            ctx.strokeStyle = `hsla(${structHue.toFixed(1)}, ${sat.toFixed(0)}%, 68%, 0.45)`;
            ctx.lineWidth = Math.max(0.6, hn.lineWidth * 0.55) * inverseLineScale;
            ctx.stroke();
          }

          const innerGrad = ctx.createRadialGradient(hn.ox, hn.oy, 1, hn.ox, hn.oy, hn.r * 1.15);
          innerGrad.addColorStop(0, `hsla(${structHue.toFixed(1)}, ${sat.toFixed(0)}%, 65%, 0.14)`);
          innerGrad.addColorStop(1, `hsla(${structHue.toFixed(1)}, ${sat.toFixed(0)}%, 50%, 0)`);
          ctx.fillStyle = innerGrad;
          ctx.fill();

          const pulseAlpha = Math.min(
            1,
            (0.72 + 0.28 * Math.sin(elapsed * 2.4 + cl.phase + h)) * (1 + smoothBass * 0.22)
          );
          const v1 = getHexVertex(hn.ox, hn.oy, hn.r, hn.glowVertexIdx, 0, hn.theta);
          drawHexNodeFlare(ctx, v1.x, v1.y, 4.2, structHue, sat, pulseAlpha, inverseLineScale);

          if (hn.hasSecondaryFlare) {
            const v2 = getHexVertex(hn.ox, hn.oy, hn.r, hn.secondaryVertexIdx, 0, hn.theta);
            drawHexNodeFlare(
              ctx,
              v2.x,
              v2.y,
              2.6,
              secondaryHue,
              sat,
              pulseAlpha * 0.85,
              inverseLineScale
            );
          }
        }

        for (let b = 0; b < cl.branches.length; b++) {
          const br = cl.branches[b];

          ctx.strokeStyle = `hsla(${structHue.toFixed(1)}, ${sat.toFixed(0)}%, 66%, 0.74)`;
          ctx.lineWidth = 1.45 * inverseLineScale;
          ctx.beginPath();
          ctx.moveTo(br.startX, br.startY);
          ctx.lineTo(br.endX, br.endY);
          ctx.stroke();

          traceHexagonPath(ctx, br.cx, br.cy, br.r, 0, br.theta);
          ctx.strokeStyle = strokeGrad;
          ctx.lineWidth = 1.45 * inverseLineScale;
          ctx.stroke();

          if (br.hasInnerRing) {
            traceHexagonPath(ctx, br.cx, br.cy, br.r * 0.62, 0, br.theta);
            ctx.strokeStyle = `hsla(${secondaryHue.toFixed(1)}, ${sat.toFixed(0)}%, 68%, 0.42)`;
            ctx.lineWidth = 1.0 * inverseLineScale;
            ctx.stroke();
          }

          if (br.glowTip) {
            drawHexNodeFlare(ctx, br.endX, br.endY, 2.4, structHue, sat, 0.82, inverseLineScale);
          }

          if (br.subBranch) {
            const sb = br.subBranch;
            ctx.strokeStyle = `hsla(${secondaryHue.toFixed(1)}, ${sat.toFixed(0)}%, 66%, 0.68)`;
            ctx.lineWidth = 1.25 * inverseLineScale;
            ctx.beginPath();
            ctx.moveTo(sb.startX, sb.startY);
            ctx.lineTo(sb.endX, sb.endY);
            ctx.stroke();

            traceHexagonPath(ctx, sb.cx, sb.cy, sb.r, 0, sb.theta);
            ctx.strokeStyle = strokeGrad;
            ctx.lineWidth = 1.25 * inverseLineScale;
            ctx.stroke();

            if (sb.hasInnerRing) {
              traceHexagonPath(ctx, sb.cx, sb.cy, sb.r * 0.6, 0, sb.theta);
              ctx.strokeStyle = `hsla(${structHue.toFixed(1)}, ${sat.toFixed(0)}%, 70%, 0.4)`;
              ctx.lineWidth = 0.9 * inverseLineScale;
              ctx.stroke();
            }

            if (sb.glowTip) {
              drawHexNodeFlare(ctx, sb.endX, sb.endY, 2.0, secondaryHue, sat, 0.75, inverseLineScale);
            }
          }
        }

        ctx.restore();
      }
    } else if (mode === 30) {
      // 31. Snowflake (Symmetric Crystalline Plexus Starburst with Eclipse Core & Seeded Polar Harmonies)
      const s = seed + colorOffset * 23.7;
      if (!sim.snowflakeCaches) {
        sim.snowflakeCaches = {};
      }
      let cache = sim.snowflakeCaches[colorOffset];
      if (!cache || cache.seedKey !== s) {
        cache = buildSnowflakeCache(s);
        sim.snowflakeCaches[colorOffset] = cache;
      }

      const elapsed = phase * 0.85 + s * 0.13;
      const vibrancy = Math.max(0.4, glow);
      const maxDim = Math.max(width, height);
      const mixCount = dna.mixLayers?.length ?? 0;

      const [pHue0, pSat0] = hexToHsl(palette[0]);
      const [pHue1, pSat1] = hexToHsl(palette[1]);
      const isMono = pSat0 < 8 && pSat1 < 8;
      const baseTopHue =
        pIdx === 0 && !isMono
          ? 192 + cache.hueBaseOffset
          : pHue0 + cache.hueBaseOffset * 0.55;
      const totalShift = hueShift + hueOffset + elapsed * cache.hueDriftRate * 0.35;
      const topHue = hexWrapHue(baseTopHue + totalShift);
      const botHue = hexWrapHue(
        pIdx === 0 && !isMono
          ? baseTopHue + cache.poleSpread + totalShift
          : pHue1 + cache.poleSpread * 0.45 + totalShift
      );
      // Mid bridge hue smoothly interpolates around the shorter/richer indigo side
      const hueDiff = (((botHue - topHue) % 360) + 540) % 360 - 180;
      const midHue = hexWrapHue(topHue + hueDiff * 0.52);

      const sat = isMono ? 6 : Math.min(100, Math.max(58, 76 + vibrancy * 18));
      const topColor = (a: number, l = 60) =>
        `hsla(${topHue.toFixed(1)}, ${sat.toFixed(0)}%, ${l}%, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;
      const midColor = (a: number, l = 48) =>
        `hsla(${midHue.toFixed(1)}, ${Math.max(sat - 6, isMono ? 4 : 46).toFixed(0)}%, ${l}%, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;
      const botColor = (a: number, l = 58) =>
        `hsla(${botHue.toFixed(1)}, ${sat.toFixed(0)}%, ${l}%, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;

      const fitRadius = minDim * (zen ? 0.45 : 0.44) * Math.min(1.06, Math.max(0.82, cache.scaleMult));
      const innerR = Math.max(
        coverRadius * 0.88,
        fitRadius * cache.innerRatio
      ) * (1 + smoothBass * 0.06 * dyn);
      const outerSpan = Math.max(innerR * 0.72, fitRadius - innerR * 0.78);
      const gradSpan = innerR + outerSpan * 1.15;

      // 1. Deep atmospheric polar backdrop (skipped on secondary mix layers)
      if (colorOffset === 0 && !hasCustomBackdrop) {
        const bgAlpha = mixCount > 0 ? 0.55 : 1;
        const bgTopX = anchorX + Math.cos(cache.gradAxisAngle) * innerR * 1.15;
        const bgTopY = anchorY + Math.sin(cache.gradAxisAngle) * innerR * 1.15;
        const bgGrad = ctx.createRadialGradient(
          bgTopX,
          bgTopY,
          minDim * 0.05,
          anchorX,
          anchorY,
          maxDim * 0.92
        );
        bgGrad.addColorStop(0, topColor(0.24 * bgAlpha * vibrancy, 28));
        bgGrad.addColorStop(0.45, midColor(0.14 * bgAlpha, 14));
        bgGrad.addColorStop(1, `rgba(2, 4, 10, ${bgAlpha})`);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Backlit polar corona blooms peeking behind the inner eclipse rim
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const axCos = Math.cos(cache.gradAxisAngle);
      const axSin = Math.sin(cache.gradAxisAngle);
      const topBloomX = anchorX + axCos * innerR * 0.98;
      const topBloomY = anchorY + axSin * innerR * 0.98;
      const topBloomR = innerR * (0.95 + smoothBass * 0.25 * dyn);
      const topBloom = ctx.createRadialGradient(topBloomX, topBloomY, 2, topBloomX, topBloomY, topBloomR);
      topBloom.addColorStop(0, topColor((0.52 + smoothBass * 0.24) * vibrancy, 64));
      topBloom.addColorStop(0.4, topColor(0.18 * vibrancy, 52));
      topBloom.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topBloom;
      ctx.beginPath();
      ctx.arc(topBloomX, topBloomY, topBloomR, 0, Math.PI * 2);
      ctx.fill();

      const botBloomX = anchorX - axCos * innerR * 0.98;
      const botBloomY = anchorY - axSin * innerR * 0.98;
      const botBloomR = innerR * (0.9 + smoothMid * 0.26 * dyn);
      const botBloom = ctx.createRadialGradient(botBloomX, botBloomY, 2, botBloomX, botBloomY, botBloomR);
      botBloom.addColorStop(0, botColor((0.48 + smoothMid * 0.24) * vibrancy, 62));
      botBloom.addColorStop(0.4, botColor(0.16 * vibrancy, 50));
      botBloom.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = botBloom;
      ctx.beginPath();
      ctx.arc(botBloomX, botBloomY, botBloomR, 0, Math.PI * 2);
      ctx.fill();

      // 3. Polar linear gradient shared across every crystal strut, web chord & vertex bead
      const crystalGrad = ctx.createLinearGradient(
        anchorX + axCos * gradSpan,
        anchorY + axSin * gradSpan,
        anchorX - axCos * gradSpan,
        anchorY - axSin * gradSpan
      );
      crystalGrad.addColorStop(0, topColor(Math.min(1, 0.95 * vibrancy), 64));
      crystalGrad.addColorStop(0.28, topColor(Math.min(1, 0.85 * vibrancy), 56));
      crystalGrad.addColorStop(0.5, midColor(Math.min(1, 0.72 * vibrancy), 48));
      crystalGrad.addColorStop(0.74, botColor(Math.min(1, 0.86 * vibrancy), 56));
      crystalGrad.addColorStop(1, botColor(Math.min(1, 0.96 * vibrancy), 64));

      const softWebGrad = ctx.createLinearGradient(
        anchorX + axCos * gradSpan,
        anchorY + axSin * gradSpan,
        anchorX - axCos * gradSpan,
        anchorY - axSin * gradSpan
      );
      softWebGrad.addColorStop(0, topColor(0.32 * vibrancy, 62));
      softWebGrad.addColorStop(0.5, midColor(0.22 * vibrancy, 50));
      softWebGrad.addColorStop(1, botColor(0.34 * vibrancy, 60));

      const maxFreqBin = Math.min(48, Math.max(1, freqData.length - 2));
      const sampleSnowBin = (norm: number): number => {
        // Periodic cosine-mirrored sampling ensures zero discontinuity across the full circle
        const u = 0.5 - 0.5 * Math.cos(norm * Math.PI * 2 + elapsed * 0.22 * dir);
        const fIdx = u * maxFreqBin;
        const b0 = Math.floor(fIdx);
        const b1 = Math.min(maxFreqBin, b0 + 1);
        const frac = fIdx - b0;
        const prevB = Math.max(0, b0 - 1);
        const nextB = Math.min(maxFreqBin, b1 + 1);
        const interp = freqData[b0] * (1 - frac) + freqData[b1] * frac;
        return (freqData[prevB] * 0.2 + interp * 0.6 + freqData[nextB] * 0.2) / 255;
      };

      const sectorStep = (Math.PI * 2) / cache.symmetry;
      const baseRot =
        cache.gradAxisAngle +
        (prefersReducedMotion ? 0 : elapsed * cache.rotSpeed * dir * (0.65 + dyn * 0.35));
      const activeNodeCount = Math.max(
        10,
        Math.min(cache.halfSectorNodes.length, Math.round(cache.halfSectorNodes.length * Math.min(1, 0.58 + den * 0.42)))
      );

      // Compute mirrored crystal plexus points into reusable typed arrays per sector
      const ptsX = new Float32Array(activeNodeCount);
      const ptsY = new Float32Array(activeNodeCount);
      const dotXs: number[] = [];
      const dotYs: number[] = [];
      const dotRs: number[] = [];
      const flareXs: number[] = [];
      const flareYs: number[] = [];
      const flareRs: number[] = [];
      const flareIsTop: boolean[] = [];

      // Batched wireframe path pass for sharp high-FPS rendering
      ctx.strokeStyle = softWebGrad;
      ctx.lineWidth = Math.max(0.55, 0.72 * Math.min(1.4, vibrancy));
      ctx.beginPath();

      for (let sec = 0; sec < cache.symmetry; sec++) {
        const secBase = baseRot + sec * sectorStep;
        for (const side of [-1, 1] as const) {
          for (let n = 0; n < activeNodeCount; n++) {
            const node = cache.halfSectorNodes[n];
            const ang = secBase + side * node.relAngleFrac * sectorStep;
            const binVal = sampleSnowBin(node.freqPos + (sec % 2) * 0.14);
            const breath =
              Math.sin(elapsed * (1.2 + node.tier * 0.35) + node.phaseOffset) * 0.055;
            const lenFactor = Math.max(
              0.06,
              node.baseLen * (1 + breath + binVal * 0.42 * dyn + smoothBass * 0.18 * dyn)
            );
            const rTip = innerR + lenFactor * outerSpan;
            const tx = anchorX + Math.cos(ang) * rTip;
            const ty = anchorY + Math.sin(ang) * rTip;
            ptsX[n] = tx;
            ptsY[n] = ty;

            // Fine anchor struts from inner ring up to the plexus vertex
            for (let a = 0; a < node.anchorOffsets.length; a++) {
              const ancAng = ang + side * node.anchorOffsets[a] * sectorStep;
              ctx.moveTo(anchorX + Math.cos(ancAng) * innerR * 0.99, anchorY + Math.sin(ancAng) * innerR * 0.99);
              ctx.lineTo(tx, ty);
            }

            if (n < activeNodeCount - 1) {
              dotXs.push(tx);
              dotYs.push(ty);
              dotRs.push(node.dotSize * (0.8 + binVal * 0.45));
            }
          }

          // Cross-linked crystalline web chords connecting nearby plexus nodes
          for (let n = 0; n < activeNodeCount; n++) {
            const targetIdx = cache.halfSectorNodes[n].crossLinkIdx % activeNodeCount;
            if (targetIdx !== n) {
              ctx.moveTo(ptsX[n], ptsY[n]);
              ctx.lineTo(ptsX[targetIdx], ptsY[targetIdx]);
            }
            if (n + 1 < activeNodeCount) {
              ctx.moveTo(ptsX[n], ptsY[n]);
              ctx.lineTo(ptsX[n + 1], ptsY[n + 1]);
            }
          }
        }
      }
      ctx.stroke();

      // 4. Primary & secondary converging crystal spires (sharp geometric needles)
      ctx.strokeStyle = crystalGrad;
      ctx.lineWidth = Math.max(0.75, 0.95 * Math.min(1.45, vibrancy));
      ctx.beginPath();
      for (let sec = 0; sec < cache.symmetry; sec++) {
        const secBase = baseRot + sec * sectorStep;
        for (let spIdx = 0; spIdx < cache.spires.length; spIdx++) {
          const spire = cache.spires[spIdx];
          const ang = secBase + spire.relAngleFrac * sectorStep;
          const binVal = sampleSnowBin(spire.freqPos + sec * 0.08);
          const spikeLen =
            spire.len * (1 + binVal * 0.34 * dyn + smoothBass * (spire.isPrimary ? 0.24 : 0.16) * dyn);
          const rTip = innerR + spikeLen * outerSpan;
          const tx = anchorX + Math.cos(ang) * rTip;
          const ty = anchorY + Math.sin(ang) * rTip;

          // Converging wireframe triangle struts from the inner ring rim to the crystal peak
          for (let c = 0; c < spire.chordCount; c++) {
            const u = spire.chordCount === 1 ? 0 : c / (spire.chordCount - 1) - 0.5;
            const ancAng = ang + u * spire.anchorSpread * sectorStep;
            ctx.moveTo(anchorX + Math.cos(ancAng) * innerR * 0.985, anchorY + Math.sin(ancAng) * innerR * 0.985);
            ctx.lineTo(tx, ty);
          }

          // Shoulder mini-facets flanking primary/secondary spires
          if (spire.shoulderLen > 0) {
            const shR = innerR + spire.shoulderLen * (1 + binVal * 0.26 * dyn + smoothHigh * 0.14 * dyn) * outerSpan;
            for (const sgn of [-1, 1] as const) {
              const shAng = ang + sgn * spire.shoulderOffset * sectorStep;
              const sx = anchorX + Math.cos(shAng) * shR;
              const sy = anchorY + Math.sin(shAng) * shR;
              ctx.moveTo(tx, ty);
              ctx.lineTo(sx, sy);
              ctx.moveTo(
                anchorX + Math.cos(ang + sgn * spire.anchorSpread * 0.5 * sectorStep) * innerR,
                anchorY + Math.sin(ang + sgn * spire.anchorSpread * 0.5 * sectorStep) * innerR
              );
              ctx.lineTo(sx, sy);
              dotXs.push(sx);
              dotYs.push(sy);
              dotRs.push(spire.tipSize * 0.65);
            }
          }

          flareXs.push(tx);
          flareYs.push(ty);
          flareRs.push(spire.tipSize * (1 + smoothBass * 0.22 * dyn));
          const dotProj = Math.cos(ang) * axCos + Math.sin(ang) * axSin;
          flareIsTop.push(dotProj >= 0);
        }
      }
      ctx.stroke();

      // 5. Shimmering vertex dots along the plexus halo
      ctx.fillStyle = crystalGrad;
      ctx.beginPath();
      for (let i = 0; i < dotXs.length; i++) {
        const dx = dotXs[i];
        const dy = dotYs[i];
        const dr = dotRs[i];
        ctx.moveTo(dx + dr, dy);
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      }
      ctx.fill();

      // 6. Luminous glowing beads on crystal spire tips
      for (let i = 0; i < flareXs.length; i++) {
        const fx = flareXs[i];
        const fy = flareYs[i];
        const fr = flareRs[i];
        const tipHue = flareIsTop[i] ? topHue : botHue;
        drawHexNodeFlare(ctx, fx, fy, fr * 0.9, tipHue, sat, Math.min(1, 0.86 * vibrancy), 1);
      }

      // 7. Inner luminous eclipse rim hugging the core circle
      ctx.strokeStyle = crystalGrad;
      ctx.lineWidth = Math.max(1.0, 1.45 * Math.min(1.3, vibrancy));
      ctx.beginPath();
      ctx.arc(anchorX, anchorY, innerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 8. Dark eclipse inner core sphere (subtle gradient sheen so it feels velvety, not flat)
      if (colorOffset === 0 && !hasCustomBackdrop && mixCount === 0) {
        const coreGrad = ctx.createRadialGradient(
          anchorX + axCos * innerR * 0.35,
          anchorY + axSin * innerR * 0.35,
          innerR * 0.08,
          anchorX,
          anchorY,
          innerR * 1.02
        );
        coreGrad.addColorStop(0, topColor(0.18, 22));
        coreGrad.addColorStop(0.55, 'rgba(6, 12, 22, 0.96)');
        coreGrad.addColorStop(1, 'rgba(2, 4, 10, 0.99)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(anchorX, anchorY, Math.max(4, innerR - 0.8), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mode === 31) {
      // 32. Cyberstorm (3D Volumetric Dotted Wave Terrain with Directional Rim Lighting, Bokeh Depth & Seeded Structure)
      const s = seed + colorOffset * 31.1;
      if (!sim.cyberstormCaches) {
        sim.cyberstormCaches = {};
      }
      let cache = sim.cyberstormCaches[colorOffset];
      if (!cache || cache.seedKey !== s) {
        cache = buildCyberstormCache(s);
        sim.cyberstormCaches[colorOffset] = cache;
      }

      const elapsed = phase * 0.92 + s * 0.09;
      const vibrancy = Math.max(0.4, glow);
      const maxDim = Math.max(width, height);
      const mixCount = dna.mixLayers?.length ?? 0;

      const [pHue0, pSat0] = hexToHsl(palette[0]);
      const [pHue1, pSat1] = hexToHsl(palette[1]);
      const [pHue2] = hexToHsl(palette[2] ?? palette[0]);
      const isMono = pSat0 < 8 && pSat1 < 8;

      const totalShift = hueShift + hueOffset + elapsed * cache.hueDriftRate * 0.32;
      // Default Neon Purple / cosmic seed evokes electric cyan valleys, magenta flanks & molten gold sunlit crests
      const hueCool = hexWrapHue(
        (pIdx === 0 && !isMono ? 202 + cache.hueBaseOffset * 0.55 : pHue0 + cache.hueBaseOffset * 0.5) +
          totalShift
      );
      const hueFlank = hexWrapHue(
        (pIdx === 0 && !isMono
          ? hueCool + cache.hueSpreadFlank
          : pHue1 + cache.hueBaseOffset * 0.35 + totalShift)
      );
      const huePeak = hexWrapHue(
        (pIdx === 0 && !isMono
          ? hueCool + cache.hueSpreadPeak
          : pHue2 + 52 + totalShift)
      );
      const midDiff = (((hueFlank - hueCool) % 360) + 540) % 360 - 180;
      const hueMid = hexWrapHue(hueCool + midDiff * 0.52);
      const sat = isMono ? 6 : Math.min(100, Math.max(58, 78 + vibrancy * 16));
      const baseHues = [hueCool, hueMid, hueFlank, huePeak];

      // Precompute 12 HSLA fill strings (4 color bands × 3 luminance tiers) for zero inner-loop allocations
      const bucketStyles: string[] = new Array(12);
      const lums = [42, 60, 82];
      for (let b = 0; b < 4; b++) {
        for (let l = 0; l < 3; l++) {
          const bSat = l === 2 && !isMono ? Math.min(100, sat + 10) : sat;
          bucketStyles[b * 3 + l] = `hsla(${baseHues[b].toFixed(1)}, ${bSat.toFixed(0)}%, ${lums[l]}%, 1)`;
        }
      }

      // 1. Atmospheric sunset/aurora horizon sky wash behind distant ridges
      const isOpaqueBase = colorOffset === 0 && !hasCustomBackdrop && mixCount === 0;
      if (colorOffset === 0 && !hasCustomBackdrop) {
        const bgAlpha = mixCount > 0 ? 0.52 : 1;
        const skyGrad = ctx.createLinearGradient(0, 0, width * 0.9, height * 0.72);
        skyGrad.addColorStop(0, `hsla(${hueFlank.toFixed(1)}, ${Math.max(sat - 10, isMono ? 4 : 38).toFixed(0)}%, 22%, ${bgAlpha})`);
        skyGrad.addColorStop(0.38, `hsla(${hueMid.toFixed(1)}, ${Math.max(sat - 14, isMono ? 4 : 30).toFixed(0)}%, 11%, ${bgAlpha})`);
        skyGrad.addColorStop(0.7, `hsla(${hueCool.toFixed(1)}, ${Math.max(sat - 16, isMono ? 4 : 26).toFixed(0)}%, 8%, ${bgAlpha})`);
        skyGrad.addColorStop(1, `rgba(4, 3, 12, ${bgAlpha})`);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, height);

        // Warm backlit horizon bloom like out-of-focus sunlit wave crests
        const horizonGlow = ctx.createRadialGradient(
          width * 0.72,
          height * cache.horizonFrac,
          minDim * 0.04,
          width * 0.62,
          height * (cache.horizonFrac + 0.06),
          maxDim * 0.68
        );
        horizonGlow.addColorStop(0, `hsla(${huePeak.toFixed(1)}, ${sat.toFixed(0)}%, 56%, ${(0.22 * vibrancy * bgAlpha).toFixed(3)})`);
        horizonGlow.addColorStop(0.42, `hsla(${hueFlank.toFixed(1)}, ${sat.toFixed(0)}%, 38%, ${(0.14 * vibrancy * bgAlpha).toFixed(3)})`);
        horizonGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = horizonGlow;
        ctx.fillRect(0, 0, width, height);
      }

      const rows = Math.max(20, Math.min(54, Math.round(cache.rows * Math.min(1.15, 0.72 + den * 0.34))));
      const cols = Math.max(36, Math.min(86, Math.round(cache.cols * Math.min(1.15, 0.72 + den * 0.34))));
      const fov = minDim * cache.fovFactor;
      const horizonY = height * cache.horizonFrac;
      const camHeight = cache.camHeightFactor * 1.42;
      const ampScale = (0.62 + smoothBass * 0.42 * dyn + smoothMid * 0.24 * dyn) * (0.78 + dyn * 0.25);

      const flowZ = elapsed * cache.flowSpeed * dir * (prefersReducedMotion ? 0.35 : 1);
      const flowX = elapsed * cache.lateralDrift * (prefersReducedMotion ? 0.35 : 1);
      const maxFreqBin = Math.min(48, Math.max(1, freqData.length - 2));

      const sampleStormBin = (uNorm: number): number => {
        const u = 0.5 - 0.5 * Math.cos(uNorm * Math.PI * 2 + elapsed * 0.18 * dir);
        const fIdx = u * maxFreqBin;
        const b0 = Math.floor(fIdx);
        const b1 = Math.min(maxFreqBin, b0 + 1);
        const frac = fIdx - b0;
        const prevB = Math.max(0, b0 - 1);
        const nextB = Math.min(maxFreqBin, b1 + 1);
        const interp = freqData[b0] * (1 - frac) + freqData[b1] * frac;
        return (freqData[prevB] * 0.2 + interp * 0.6 + freqData[nextB] * 0.2) / 255;
      };

      const evalTerrainH = (wx: number, wz: number, uNorm: number, audioAmp: number): number => {
        let sum = 0;
        for (let m = 0; m < cache.waveModes.length; m++) {
          const w = cache.waveModes[m];
          const arg =
            (wx + flowX) * w.kx +
            (wz + flowZ) * w.kz +
            elapsed * w.speed * 0.55 +
            w.phaseOffset;
          const sVal = Math.sin(arg);
          const ridgeVal = 1 - Math.abs(sVal);
          const shaped = sVal * (1 - w.ridgeMix) + (ridgeVal * 2 - 1) * w.ridgeMix;
          sum += shaped * w.amp;
        }
        // Subtle shaped rolling hills + music-driven ripple crest
        const norm = 0.5 + 0.5 * Math.tanh(sum * 1.15);
        const shapedHill = Math.pow(Math.max(0, norm), cache.ridgePower);
        const audioLift = audioAmp * (0.35 + 0.65 * Math.sin(uNorm * Math.PI)) * 0.42 * dyn;
        return (shapedHill - 0.25) * 1.55 * ampScale + audioLift;
      };

      // Precompute lateral audio ripple profile once per frame
      const colAudio = new Float32Array(cols);
      for (let c = 0; c < cols; c++) {
        colAudio[c] = sampleStormBin(c / Math.max(1, cols - 1));
      }

      const rowX = new Float32Array(cols);
      const rowY = new Float32Array(cols);
      const rowH = new Float32Array(cols);
      const prevRowX = new Float32Array(cols);
      const prevRowY = new Float32Array(cols);
      let hasPrevRow = false;

      // Per-bucket reusable coordinate arrays (12 buckets)
      const bucketXs: number[][] = Array.from({ length: 12 }, () => []);
      const bucketYs: number[][] = Array.from({ length: 12 }, () => []);
      const bucketRs: number[][] = Array.from({ length: 12 }, () => []);

      ctx.save();
      if (Math.abs(cache.cameraRoll) > 0.005) {
        ctx.translate(width * 0.5, height * 0.5);
        ctx.rotate(cache.cameraRoll);
        ctx.translate(-width * 0.5, -height * 0.5);
      }

      // Draw back-to-front rows for genuine volumetric occlusion & depth of field
      for (let r = 0; r < rows; r++) {
        const depthT = r / Math.max(1, rows - 1); // 0 = far horizon, 1 = close foreground
        const zWorld = cache.zFar * Math.pow(cache.zNear / cache.zFar, depthT);
        const invZ = fov / zWorld;
        const rowSpanW = cache.gridWidthFactor * zWorld * (width / Math.max(1, minDim) * 0.78 + 0.35);

        // Compute screen coordinates & heights across the row
        for (let c = 0; c < cols; c++) {
          const uNorm = c / Math.max(1, cols - 1);
          const wx = (uNorm - 0.5) * rowSpanW;
          const hVal = evalTerrainH(wx, zWorld, uNorm, colAudio[c]);
          rowH[c] = hVal;
          rowX[c] = width * 0.5 + wx * invZ;
          rowY[c] = horizonY + (camHeight - hVal) * invZ;
        }

        // Far horizon fade & foreground bokeh sizing
        const horizonFade = Math.min(1, depthT / 0.22);
        const nearBokeh = depthT > 0.76 ? (depthT - 0.76) / 0.24 : 0;
        const rowAlpha =
          (colorOffset === 0 ? 0.96 : 0.72) *
          (0.26 + 0.74 * horizonFade) *
          (1 - nearBokeh * 0.32) *
          Math.min(1.15, vibrancy);

        // 2. Volumetric dark velvet occlusion skirt (hides background hills behind foreground crests!)
        if (colorOffset === 0 && !hasCustomBackdrop) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = isOpaqueBase ? 0.92 : 0.55;
          const skirtTopY = horizonY + (camHeight - 1.35) * invZ;
          const skirtGrad = ctx.createLinearGradient(0, skirtTopY, 0, height * 1.15);
          const ridgeTintAlpha = (0.45 * (1 - depthT * 0.55)).toFixed(3);
          skirtGrad.addColorStop(0, `hsla(${hueMid.toFixed(1)}, ${isMono ? 4 : 42}%, 10%, ${ridgeTintAlpha})`);
          skirtGrad.addColorStop(0.26, isOpaqueBase ? 'rgba(6, 4, 16, 0.95)' : 'rgba(6, 4, 16, 0.52)');
          skirtGrad.addColorStop(1, isOpaqueBase ? 'rgba(3, 2, 10, 0.98)' : 'rgba(3, 2, 10, 0.65)');
          ctx.fillStyle = skirtGrad;
          ctx.beginPath();
          ctx.moveTo(rowX[0] - 80, height * 1.35);
          for (let c = 0; c < cols; c++) {
            ctx.lineTo(rowX[c], rowY[c]);
          }
          ctx.lineTo(rowX[cols - 1] + 80, height * 1.35);
          ctx.closePath();
          ctx.fill();
        }

        // 3. Soft glowing crest ribbon for depth-of-field haze on far/near rows or 'dots-silk' / 'bokeh-dunes'
        const drawSilkRibbon =
          cache.variant === 'dots-silk' ||
          cache.variant === 'bokeh-dunes' ||
          depthT < 0.24 ||
          depthT > 0.84;
        if (drawSilkRibbon) {
          ctx.globalCompositeOperation = 'lighter';
          const ribbonAlpha =
            (depthT < 0.24
              ? (1 - depthT / 0.24) * 0.26 + 0.08
              : depthT > 0.84
              ? nearBokeh * 0.16 + 0.05
              : 0.1) * vibrancy;
          ctx.globalAlpha = Math.max(0.03, Math.min(0.45, ribbonAlpha));
          const ribGrad = ctx.createLinearGradient(0, 0, width, 0);
          ribGrad.addColorStop(0, bucketStyles[6]); // flank
          ribGrad.addColorStop(0.42, bucketStyles[1]); // cool mid
          ribGrad.addColorStop(0.76, bucketStyles[9]); // peak gold
          ribGrad.addColorStop(1, bucketStyles[7]);
          ctx.strokeStyle = ribGrad;
          ctx.lineWidth = Math.max(0.9, (depthT < 0.24 ? 2.4 : nearBokeh * 4.5 + 1.3) * (minDim / 720));
          ctx.beginPath();
          ctx.moveTo(rowX[0], rowY[0]);
          for (let c = 1; c < cols; c++) {
            ctx.lineTo(rowX[c], rowY[c]);
          }
          ctx.stroke();
        }

        // Optional crisp cross-wire mesh on 'neon-mesh' variant
        if (cache.variant === 'neon-mesh' && hasPrevRow && depthT > 0.18 && depthT < 0.88) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.14 * horizonFade * vibrancy;
          ctx.strokeStyle = bucketStyles[3];
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          for (let c = 0; c < cols; c += 2) {
            ctx.moveTo(prevRowX[c], prevRowY[c]);
            ctx.lineTo(rowX[c], rowY[c]);
          }
          ctx.stroke();
        }

        // 4. Bucket luminous dots by directional slope rim lighting & elevation
        for (let b = 0; b < 12; b++) {
          bucketXs[b].length = 0;
          bucketYs[b].length = 0;
          bucketRs[b].length = 0;
        }

        const baseDotR =
          (0.62 + Math.pow(depthT, 1.45) * 2.15 + nearBokeh * 1.95) *
          cache.dotScale *
          (minDim / 720);

        for (let c = 0; c < cols; c++) {
          const sx = rowX[c];
          const sy = rowY[c];
          if (sx < -24 || sx > width + 24 || sy < -24 || sy > height + 24) continue;

          const hPrev = c > 0 ? rowH[c - 1] : rowH[c];
          const hNext = c < cols - 1 ? rowH[c + 1] : rowH[c];
          const slopeX = hNext - hPrev; // >0 rising rightward (left-facing rim), <0 falling rightward (sunlit crest rim)
          const hNorm = Math.max(0, Math.min(1, (rowH[c] + 0.35) / 1.45));
          const uNorm = c / Math.max(1, cols - 1);

          let band = 0;
          if (cache.colorMode === 0) {
            // Iconic directional slope rim lighting: cool valleys, magenta flanks, golden sunlit crests
            const sunRim = Math.max(0, Math.min(1, -slopeX * 3.8 + hNorm * 0.55));
            const leftFlank = Math.max(0, Math.min(1, slopeX * 3.8 + hNorm * 0.25));
            if (sunRim > 0.62 && hNorm > 0.38) band = 3;
            else if (leftFlank > 0.44) band = 2;
            else if (hNorm > 0.42 || uNorm > 0.62) band = 1;
            else band = 0;
          } else if (cache.colorMode === 1) {
            // Elevation heat-map peaks
            band = hNorm > 0.72 ? 3 : hNorm > 0.48 ? 2 : hNorm > 0.26 ? 1 : 0;
          } else if (cache.colorMode === 2) {
            // Traveling chromatic wave ribbons
            const waveBand = (uNorm * 1.4 + depthT * 0.9 + hNorm * 0.5 + elapsed * 0.04) % 1;
            band = Math.min(3, Math.floor(waveBand * 4));
          } else {
            // Dual-pole diagonal gradient
            const diag = Math.max(0, Math.min(1, uNorm * 0.72 + (1 - depthT) * 0.28 + hNorm * 0.2));
            band = diag > 0.76 ? 3 : diag > 0.52 ? 2 : diag > 0.28 ? 1 : 0;
          }

          const crestBoost = Math.max(0, Math.min(1, hNorm * 0.9 + Math.abs(slopeX) * 1.4 + smoothHigh * 0.35 * dyn));
          const lumTier = crestBoost > 0.76 ? 2 : crestBoost > 0.4 ? 1 : 0;
          const bIdx = band * 3 + lumTier;
          const dotR = Math.max(
            0.55,
            baseDotR * (0.72 + hNorm * 0.48 + (lumTier === 2 ? 0.2 : 0) + colAudio[c] * 0.22 * dyn)
          );
          bucketXs[bIdx].push(sx);
          bucketYs[bIdx].push(sy);
          bucketRs[bIdx].push(dotR);
        }

        // Flush row dot buckets in additive 'lighter' glow mode
        ctx.globalCompositeOperation = 'lighter';
        for (let b = 0; b < 12; b++) {
          const xs = bucketXs[b];
          if (xs.length === 0) continue;
          const lumTier = b % 3;
          ctx.globalAlpha = Math.max(
            0.08,
            Math.min(1, rowAlpha * (lumTier === 2 ? 1.0 : lumTier === 1 ? 0.78 : 0.48))
          );
          ctx.fillStyle = bucketStyles[b];
          ctx.beginPath();
          const ys = bucketYs[b];
          const rs = bucketRs[b];
          for (let i = 0; i < xs.length; i++) {
            const x = xs[i];
            const y = ys[i];
            const rad = rs[i];
            ctx.moveTo(x + rad, y);
            ctx.arc(x, y, rad, 0, Math.PI * 2);
          }
          ctx.fill();
        }

        prevRowX.set(rowX);
        prevRowY.set(rowY);
        hasPrevRow = true;
      }

      ctx.restore();
    } else if (mode === 32) {
      // 33. Neural Network (Living Growing Branching Axons, Synaptic Action Potentials, Insight Bridges & DOF Bokeh)
      const s = seed + colorOffset * 37.9;
      if (!sim.neuralGrowthCaches) {
        sim.neuralGrowthCaches = {};
      }
      let cache = sim.neuralGrowthCaches[colorOffset];
      if (!cache || cache.seedKey !== s) {
        cache = buildNeuralGrowthCache(s);
        sim.neuralGrowthCaches[colorOffset] = cache;
      }

      const safeDt = Math.min(0.05, Math.max(0.001, dtSec)) * (prefersReducedMotion ? 0.35 : 1);
      const audioSpeedBoost = 1 + smoothBass * 1.65 * dyn + smoothMid * 0.85 * dyn + Math.min(1.5, beatImpulse) * 0.9 * dyn;
      cache.simTime += safeDt * stepScale;
      const elapsed = cache.simTime + s * 0.05;
      const vibrancy = Math.max(0.4, glow);
      const maxDim = Math.max(width, height);
      const mixCount = dna.mixLayers?.length ?? 0;
      const unitScale = Math.min(width * 0.96, height * 1.04) * (1 + smoothBass * 0.032 * dyn);

      // Periodic cosine-mirrored 3-tap smoothed FFT sampler for seamless shimmer
      const sampleFftSmooth = (u: number): number => {
        const wrapped = ((u % 1) + 1) % 1;
        const mirrored = 0.5 - 0.5 * Math.cos(wrapped * Math.PI * 2);
        const center = Math.min(180, Math.max(1, Math.round(mirrored * 179)));
        return (freqData[center - 1] * 0.25 + freqData[center] * 0.5 + freqData[center + 1] * 0.25) / 255;
      };

      const [pHue0, pSat0] = hexToHsl(palette[0]);
      const [pHue1, pSat1] = hexToHsl(palette[1]);
      const [pHue2] = hexToHsl(palette[2] ?? palette[0]);
      const isMono = pSat0 < 8 && pSat1 < 8;

      const hueDrift = hueShift + hueOffset + elapsed * cache.hueDriftRate * 0.28;
      // Default Neon Purple / cosmic palette leans into luminous electric azure-white like deep-space synapses
      const hueCore = hexWrapHue(
        (pIdx === 0 && !isMono ? 202 + cache.hueBaseOffset * 0.45 : pHue0 + cache.hueBaseOffset * 0.45) + hueDrift
      );
      const hueMid = hexWrapHue(
        (pIdx === 0 && !isMono
          ? hueCore + cache.hueSpreadMid
          : pHue1 + cache.hueBaseOffset * 0.35 + hueDrift)
      );
      const hueAccent = hexWrapHue(
        (pIdx === 0 && !isMono
          ? hueCore - 22 + cache.hueSpreadAccent * 0.38
          : pHue2 + 38 + hueDrift)
      );
      const bandHues = [hueCore, hueMid, hueAccent];
      const satBase = isMono ? 6 : Math.min(100, Math.max(58, 78 + vibrancy * 16));

      // 1. Deep sapphire / palette-matched atmospheric backdrop + dark negative-space vortex wells
      if (colorOffset === 0 && !hasCustomBackdrop) {
        const bgAlpha = mixCount > 0 ? 0.56 : 1;
        const bgGrad = ctx.createRadialGradient(
          anchorX,
          anchorY,
          minDim * 0.05,
          anchorX,
          anchorY,
          maxDim * 0.85
        );
        bgGrad.addColorStop(0, `hsla(${hueMid.toFixed(1)}, ${Math.max(isMono ? 4 : 38, satBase - 18).toFixed(0)}%, 14%, ${bgAlpha})`);
        bgGrad.addColorStop(0.55, `hsla(${hueCore.toFixed(1)}, ${Math.max(isMono ? 4 : 42, satBase - 12).toFixed(0)}%, 8%, ${bgAlpha})`);
        bgGrad.addColorStop(1, `rgba(2, 6, 18, ${bgAlpha})`);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        // Dark negative-space apertures framing the curved axon ribbons
        for (let v = 0; v < cache.voids.length; v++) {
          const vd = cache.voids[v];
          const vx = width * 0.5 + vd.nx * unitScale;
          const vy = height * 0.5 + vd.ny * unitScale;
          const vr = vd.radius * unitScale * 1.45;
          const vGrad = ctx.createRadialGradient(vx, vy, vr * 0.06, vx, vy, vr);
          vGrad.addColorStop(0, `rgba(1, 4, 14, ${(0.88 * bgAlpha).toFixed(3)})`);
          vGrad.addColorStop(0.55, `rgba(2, 6, 20, ${(0.42 * bgAlpha).toFixed(3)})`);
          vGrad.addColorStop(1, 'rgba(2, 6, 20, 0)');
          ctx.fillStyle = vGrad;
          ctx.beginPath();
          ctx.arc(vx, vy, vr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Update living hub lifecycles, drift, and growing/branching/dissolving axon generations
      const { hubs, strands } = cache;
      for (let h = 0; h < hubs.length; h++) {
        const hub = hubs[h];
        hub.nx = hub.baseNx + Math.sin(elapsed * hub.driftSpeed + hub.driftPhaseX) * hub.driftAmp;
        hub.ny = hub.baseNy + Math.cos(elapsed * hub.driftSpeed * 0.87 + hub.driftPhaseY) * hub.driftAmp;
        hub.pulseCharge = Math.max(0, hub.pulseCharge - safeDt * 1.85);
        hub.cycleAge += safeDt * (hub.state === 'growing' ? 0.72 + audioSpeedBoost * 0.34 : 1);

        if (hub.cycleAge < hub.growDuration) {
          hub.state = 'growing';
        } else if (hub.cycleAge < hub.growDuration + hub.fireDuration) {
          hub.state = 'firing';
        } else if (hub.cycleAge < hub.growDuration + hub.fireDuration + hub.dissolveDuration) {
          hub.state = 'dissolving';
        } else {
          // Mutate and sprout a brand new generation of curving dendrites!
          hub.generation += 1;
          hub.cycleAge = 0;
          hub.state = 'growing';
          hub.pulseCharge = 0.85;
          populateNeuralHubGeneration(
            cache,
            h,
            s + h * 113.7 + hub.generation * 47.3,
            false
          );
        }
      }

      const growDt = safeDt * audioSpeedBoost * (0.72 + Math.min(0.65, dyn * 0.38));
      for (let i = 0; i < strands.length; i++) {
        const st = strands[i];
        const hub = hubs[st.hubIdx];
        st.flashBoost = Math.max(0, st.flashBoost - safeDt * 2.6);

        if (!st.isActive && st.parentIdx >= 0 && st.parentIdx < strands.length) {
          const parent = strands[st.parentIdx];
          if (parent.isActive && parent.growthProgress >= st.spawnAt) {
            st.isActive = true;
            st.flashBoost = 0.9; // Crisp spark burst the moment a new dendrite branches off!
          }
        }

        if (st.isActive) {
          if (hub.state === 'dissolving') {
            const dProg = (hub.cycleAge - hub.growDuration - hub.fireDuration) / hub.dissolveDuration;
            st.fadeAlpha = Math.max(0, 1 - Math.pow(Math.min(1, dProg), 1.35));
          } else {
            st.fadeAlpha = Math.min(1, st.fadeAlpha + safeDt * 3.2);
            if (st.growthProgress < 1) {
              st.growthProgress = Math.min(1, st.growthProgress + st.growSpeed * growDt);
            }
          }
        }
      }

      // 3. Update traveling action-potential impulses (and split at dendrite forks!)
      cache.pulseSpawnTimer -= safeDt * (1 + smoothBass * 1.6 * dyn + smoothMid * 0.9 * dyn);
      const maxPulses = Math.min(54, Math.max(14, Math.round(30 * den)));
      if (cache.pulseSpawnTimer <= 0 && cache.pulses.length < maxPulses && strands.length > 0) {
        cache.pulseSpawnTimer = 0.085 + (1 - Math.min(1, smoothMid + smoothHigh * 0.5)) * 0.14;
        const pick = Math.floor(((Math.sin(elapsed * 91.7 + cache.pulses.length * 13.3) * 0.5 + 0.5) % 1) * strands.length);
        const st = strands[Math.min(strands.length - 1, pick)];
        if (st && st.isActive && st.growthProgress > 0.22 && st.fadeAlpha > 0.35) {
          const isEcho = st.parentIdx === -1 && st.growthProgress > 0.92 && Math.sin(elapsed * 37.1 + pick) > 0.72;
          cache.pulses.push({
            strandIdx: pick,
            t: isEcho ? st.growthProgress : 0.02,
            speed: 0.34 + (pick % 7) * 0.075 + smoothHigh * 0.3 * dyn,
            dir: isEcho ? -1 : 1,
            hueBand: st.hueBand,
            size: (st.depth === 0 ? 1.8 : 1.25) + (pick % 3) * 0.35,
            alpha: 0.85 + Math.min(0.15, smoothHigh * 0.2),
            splitDone: false,
          });
        }
      }

      for (let i = cache.pulses.length - 1; i >= 0; i--) {
        const p = cache.pulses[i];
        const st = strands[p.strandIdx];
        if (!st || !st.isActive || st.fadeAlpha < 0.08) {
          cache.pulses.splice(i, 1);
          continue;
        }
        p.t += p.speed * p.dir * safeDt * (1 + smoothMid * 0.55 * dyn);
        if (!p.splitDone && p.dir === 1 && p.t > 0.42 && p.t < 0.65 && st.depth === 0) {
          p.splitDone = true;
          st.flashBoost = Math.min(1, st.flashBoost + 0.45);
        }
        if (p.t > st.growthProgress + 0.02 || p.t < -0.02) {
          if (p.dir === -1 && p.t < 0.05) {
            hubs[st.hubIdx].pulseCharge = Math.min(1.2, hubs[st.hubIdx].pulseCharge + 0.4);
          }
          cache.pulses.splice(i, 1);
        }
      }

      // 4. Cross-hub synaptic insight bridge arcs (triggered on beats and rhythmic thoughts)
      cache.bridgeCooldown -= safeDt * (1 + smoothBass * 1.15 * dyn);
      if ((cache.bridgeCooldown <= 0 || beatImpulse > 0.62) && hubs.length >= 2 && cache.bridges.length < 5) {
        cache.bridgeCooldown = (1.1 + Math.max(0, 1 - smoothBass) * 1.4) / Math.max(0.5, dyn);
        const hA = Math.floor(Math.abs(Math.sin(elapsed * 19.3 + cache.bridges.length * 4.1)) * hubs.length) % hubs.length;
        let hB = (hA + 1 + (Math.floor(elapsed * 7.3) % (hubs.length - 1))) % hubs.length;
        if (hB === hA) hB = (hA + 1) % hubs.length;
        cache.bridges.push({
          hubA: hA,
          hubB: hB,
          life: 0,
          maxLife: 0.9 + Math.abs(Math.cos(elapsed * 5.7)) * 1.1,
          arcBend: (Math.sin(elapsed * 11.9 + hA) >= 0 ? 1 : -1) * (0.08 + Math.abs(Math.cos(elapsed * 3.1)) * 0.14),
          hueBand: beatImpulse > 0.5 ? 2 : 0,
          intensity: 0.68 + Math.min(0.32, beatImpulse * 0.45),
          travelT: 0,
        });
        hubs[hA].pulseCharge = Math.min(1.2, hubs[hA].pulseCharge + 0.65);
      }

      for (let i = cache.bridges.length - 1; i >= 0; i--) {
        const br = cache.bridges[i];
        br.life += safeDt;
        br.travelT = Math.min(1, br.life / (br.maxLife * 0.58));
        if (br.life >= br.maxLife) {
          hubs[br.hubB].pulseCharge = Math.min(1.2, hubs[br.hubB].pulseCharge + 0.5);
          cache.bridges.splice(i, 1);
        }
      }

      // 5. Cortical ripple thought waves on strong bass hits
      cache.rippleCooldown -= safeDt;
      if (cache.rippleCooldown <= 0 && (beatImpulse > 0.42 || smoothBass > 0.55) && cache.ripples.length < 4 && hubs.length > 0) {
        cache.rippleCooldown = 0.62;
        const rh = hubs[Math.floor(Math.abs(Math.sin(elapsed * 13.7)) * hubs.length) % hubs.length];
        cache.ripples.push({
          nx: rh.nx,
          ny: rh.ny,
          radius: 0.02,
          maxRadius: 0.24 + smoothBass * 0.18 * dyn,
          alpha: 0.34 + smoothBass * 0.26,
          hueBand: rh.hueBand,
        });
      }
      for (let i = cache.ripples.length - 1; i >= 0; i--) {
        const rp = cache.ripples[i];
        rp.radius += safeDt * (0.2 + smoothBass * 0.18);
        if (rp.radius >= rp.maxRadius) cache.ripples.splice(i, 1);
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      const cx = width * 0.5;
      const cy = height * 0.5;
      const breatheX = Math.sin(elapsed * 0.25) * 0.008;
      const breatheY = Math.cos(elapsed * 0.21) * 0.008;
      const rotAng = Math.sin(elapsed * 0.11 * dir) * 0.045;
      const cosR = Math.cos(rotAng);
      const sinR = Math.sin(rotAng);

      const toScreenX = (nx: number, ny: number): number => {
        const rx = (nx + breatheX) * cosR - (ny + breatheY) * sinR;
        return cx + rx * unitScale;
      };
      const toScreenY = (nx: number, ny: number): number => {
        const ry = (nx + breatheX) * sinR + (ny + breatheY) * cosR;
        return cy + ry * unitScale;
      };

      // 6. Far out-of-focus background bokeh layer
      const bokehCount = Math.min(cache.bokehOrbs.length, Math.max(18, Math.round(cache.bokehOrbs.length * (0.72 + den * 0.28))));
      for (let i = 0; i < bokehCount; i++) {
        const orb = cache.bokehOrbs[i];
        if (orb.layer !== 0) continue;
        orb.nx += orb.vx * safeDt;
        orb.ny += orb.vy * safeDt;
        if (orb.nx > 0.72) orb.nx = -0.72;
        if (orb.nx < -0.72) orb.nx = 0.72;
        if (orb.ny > 0.62) orb.ny = -0.62;
        if (orb.ny < -0.62) orb.ny = 0.62;

        const ox = toScreenX(orb.nx, orb.ny);
        const oy = toScreenY(orb.nx, orb.ny);
        const or = Math.max(6, orb.radius * unitScale);
        const twinkle = 0.65 + 0.35 * Math.sin(elapsed * orb.twinkleSpeed + orb.twinklePhase);
        const oh = bandHues[orb.hueBand];
        const oAlpha = Math.min(0.32, orb.alpha * twinkle * vibrancy * layerAlpha * (0.85 + smoothBass * 0.35));
        const g = ctx.createRadialGradient(ox, oy, or * 0.1, ox, oy, or);
        g.addColorStop(0, `hsla(${oh.toFixed(1)}, ${satBase.toFixed(0)}%, 76%, ${oAlpha.toFixed(3)})`);
        g.addColorStop(0.55, `hsla(${oh.toFixed(1)}, ${satBase.toFixed(0)}%, 58%, ${(oAlpha * 0.42).toFixed(3)})`);
        g.addColorStop(1, `hsla(${oh.toFixed(1)}, ${satBase.toFixed(0)}%, 46%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ox, oy, or, 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Expanding cortical ripple rings
      for (let i = 0; i < cache.ripples.length; i++) {
        const rp = cache.ripples[i];
        const t = rp.radius / rp.maxRadius;
        const rAlpha = rp.alpha * (1 - t) * (1 - t) * layerAlpha * Math.min(1, vibrancy);
        if (rAlpha < 0.01) continue;
        const rx = toScreenX(rp.nx, rp.ny);
        const ry = toScreenY(rp.nx, rp.ny);
        const rr = rp.radius * unitScale;
        ctx.strokeStyle = `hsla(${bandHues[rp.hueBand].toFixed(1)}, ${satBase.toFixed(0)}%, 78%, ${rAlpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.8, (1.9 - t * 1.1) * (width >= 1200 ? 1.25 : 1));
        ctx.beginPath();
        ctx.arc(rx, ry, rr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 8. Draw curved branching axon bundles (batched per hueBand × depthTier for silky speed!)
      const lineScale = Math.max(0.75, Math.min(1.65, minDim / 760));
      const strokeBuckets: string[] = new Array(9);
      const sharpBeadXs: number[][] = [[], [], []];
      const sharpBeadYs: number[][] = [[], [], []];
      const sharpBeadRs: number[][] = [[], [], []];
      const haloBeadXs: number[][] = [[], [], []];
      const haloBeadYs: number[][] = [[], [], []];
      const haloBeadRs: number[][] = [[], [], []];
      const growthTipsX: number[] = [];
      const growthTipsY: number[] = [];
      const growthTipsH: number[] = [];
      const growthTipsA: number[] = [];

      for (let hb = 0; hb < 3; hb++) {
        for (let dt = 0; dt < 3; dt++) {
          const lum = dt === 0 ? 78 : dt === 1 ? 64 : 52;
          const alpha = (dt === 0 ? 0.62 : dt === 1 ? 0.42 : 0.24) * Math.min(1.25, vibrancy);
          strokeBuckets[hb * 3 + dt] = `hsla(${bandHues[hb].toFixed(1)}, ${satBase.toFixed(0)}%, ${lum}%, ${Math.min(0.95, alpha).toFixed(3)})`;
        }
      }

      // Group strands into 9 glow/core stroke buckets so we draw hundreds of glowing axons in just 9+9 strokes!
      for (let hb = 0; hb < 3; hb++) {
        for (let dt = 0; dt < 3; dt++) {
          const bIdx = hb * 3 + dt;
          ctx.strokeStyle = strokeBuckets[bIdx];
          ctx.lineWidth = (dt === 0 ? 1.45 : dt === 1 ? 2.1 : 3.2) * lineScale;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          let any = false;

          for (let i = 0; i < strands.length; i++) {
            const st = strands[i];
            if (!st.isActive || st.fadeAlpha < 0.03 || st.hueBand !== hb || st.depthTier !== dt) continue;
            const prog = st.growthProgress;
            if (prog < 0.02) continue;

            const fft = sampleFftSmooth(st.freqPos + elapsed * 0.04);
            const shimmerAmp = (0.0022 + fft * 0.0068 * dyn) * (st.depth === 0 ? 1 : 0.75);
            const exactMax = prog * (st.segCount - 1);
            const wholeMax = Math.floor(exactMax);
            const frac = exactMax - wholeMax;

            const sx0 = toScreenX(st.ptsX[0], st.ptsY[0]);
            const sy0 = toScreenY(st.ptsX[0], st.ptsY[0]);
            ctx.moveTo(sx0, sy0);

            let tipX = sx0;
            let tipY = sy0;
            for (let k = 1; k <= wholeMax; k++) {
              const kt = k / (st.segCount - 1);
              const wave = Math.sin(elapsed * 2.4 + st.phaseOffset + kt * 5.2) * shimmerAmp * kt;
              const px = toScreenX(st.ptsX[k] + wave, st.ptsY[k] - wave * 0.65);
              const py = toScreenY(st.ptsX[k] + wave, st.ptsY[k] - wave * 0.65);
              ctx.lineTo(px, py);
              tipX = px;
              tipY = py;
            }
            if (wholeMax < st.segCount - 1 && frac > 0.01) {
              const kt = (wholeMax + frac) / (st.segCount - 1);
              const wave = Math.sin(elapsed * 2.4 + st.phaseOffset + kt * 5.2) * shimmerAmp * kt;
              const nx = st.ptsX[wholeMax] + (st.ptsX[wholeMax + 1] - st.ptsX[wholeMax]) * frac + wave;
              const ny = st.ptsY[wholeMax] + (st.ptsY[wholeMax + 1] - st.ptsY[wholeMax]) * frac - wave * 0.65;
              tipX = toScreenX(nx, ny);
              tipY = toScreenY(nx, ny);
              ctx.lineTo(tipX, tipY);
            }
            any = true;

            // Collect glowing growth-cone head on every actively elongating tip!
            if (prog < 0.995 && st.fadeAlpha > 0.2) {
              growthTipsX.push(tipX);
              growthTipsY.push(tipY);
              growthTipsH.push(bandHues[st.hueBand]);
              growthTipsA.push(st.fadeAlpha * (0.72 + st.flashBoost * 0.28));
            }

            // Collect luminous beads sparkling along the grown section of each strand
            for (let b = 0; b < st.beadTs.length; b++) {
              const bt = st.beadTs[b];
              if (bt > prog) break;
              const be = bt * (st.segCount - 1);
              const bi = Math.min(st.segCount - 2, Math.floor(be));
              const bf = be - bi;
              const wave = Math.sin(elapsed * 2.4 + st.phaseOffset + bt * 5.2) * shimmerAmp * bt;
              const bnx = st.ptsX[bi] + (st.ptsX[bi + 1] - st.ptsX[bi]) * bf + wave;
              const bny = st.ptsY[bi] + (st.ptsY[bi + 1] - st.ptsY[bi]) * bf - wave * 0.65;
              const bx = toScreenX(bnx, bny);
              const by = toScreenY(bnx, bny);
              const sparkle = 0.72 + 0.28 * Math.sin(elapsed * 3.1 + st.phaseOffset + b * 1.9);
              const r = st.beadSizes[b] * lineScale * (0.85 + fft * 0.45 * dyn) * (0.8 + sparkle * 0.28);

              if (dt === 0) {
                sharpBeadXs[hb].push(bx);
                sharpBeadYs[hb].push(by);
                sharpBeadRs[hb].push(r);
              } else {
                haloBeadXs[hb].push(bx);
                haloBeadYs[hb].push(by);
                haloBeadRs[hb].push(r * (dt === 2 ? 1.55 : 1.15));
              }
            }
          }

          if (any) ctx.stroke();
        }
      }

      // 9. Luminous beaded pearls along filaments (soft bokeh outer discs + razor-sharp white pinpoint cores)
      for (let hb = 0; hb < 3; hb++) {
        const hx = haloBeadXs[hb];
        if (hx.length > 0) {
          ctx.fillStyle = `hsla(${bandHues[hb].toFixed(1)}, ${satBase.toFixed(0)}%, 72%, ${(0.28 * Math.min(1.2, vibrancy)).toFixed(3)})`;
          ctx.beginPath();
          for (let i = 0; i < hx.length; i++) {
            const r = haloBeadRs[hb][i] * 1.65;
            ctx.moveTo(hx[i] + r, haloBeadYs[hb][i]);
            ctx.arc(hx[i], haloBeadYs[hb][i], r, 0, Math.PI * 2);
          }
          ctx.fill();

          ctx.fillStyle = `hsla(${bandHues[hb].toFixed(1)}, ${Math.max(12, satBase - 25).toFixed(0)}%, 88%, ${(0.52 * Math.min(1.2, vibrancy)).toFixed(3)})`;
          ctx.beginPath();
          for (let i = 0; i < hx.length; i++) {
            const r = haloBeadRs[hb][i] * 0.7;
            ctx.moveTo(hx[i] + r, haloBeadYs[hb][i]);
            ctx.arc(hx[i], haloBeadYs[hb][i], r, 0, Math.PI * 2);
          }
          ctx.fill();
        }

        const sx = sharpBeadXs[hb];
        if (sx.length > 0) {
          ctx.fillStyle = `hsla(${bandHues[hb].toFixed(1)}, ${satBase.toFixed(0)}%, 78%, ${(0.4 * Math.min(1.2, vibrancy)).toFixed(3)})`;
          ctx.beginPath();
          for (let i = 0; i < sx.length; i++) {
            const r = sharpBeadRs[hb][i] * 1.95;
            ctx.moveTo(sx[i] + r, sharpBeadYs[hb][i]);
            ctx.arc(sx[i], sharpBeadYs[hb][i], r, 0, Math.PI * 2);
          }
          ctx.fill();

          ctx.fillStyle = `hsla(${hexWrapHue(bandHues[hb] - 8).toFixed(1)}, ${isMono ? 4 : 45}%, 97%, 0.94)`;
          ctx.beginPath();
          for (let i = 0; i < sx.length; i++) {
            const r = Math.max(0.75, sharpBeadRs[hb][i] * 0.65);
            ctx.moveTo(sx[i] + r, sharpBeadYs[hb][i]);
            ctx.arc(sx[i], sharpBeadYs[hb][i], r, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      }

      // 10. Bright growing axon tips (growth cones leading live expansion!)
      for (let i = 0; i < growthTipsX.length; i++) {
        drawHexNodeFlare(
          ctx,
          growthTipsX[i],
          growthTipsY[i],
          1.45,
          growthTipsH[i],
          satBase,
          growthTipsA[i] * Math.min(1, vibrancy),
          lineScale
        );
      }

      // 11. Traveling action-potential comet impulses racing along curved axons
      for (let i = 0; i < cache.pulses.length; i++) {
        const p = cache.pulses[i];
        const st = strands[p.strandIdx];
        if (!st || !st.isActive) continue;
        const clampedT = Math.max(0, Math.min(st.growthProgress, p.t));
        const exact = clampedT * (st.segCount - 1);
        const idx = Math.min(st.segCount - 2, Math.floor(exact));
        const f = exact - idx;
        const wave = Math.sin(elapsed * 2.4 + st.phaseOffset + clampedT * 5.2) * (0.0022 + smoothMid * 0.0045 * dyn) * clampedT;
        const pnx = st.ptsX[idx] + (st.ptsX[idx + 1] - st.ptsX[idx]) * f + wave;
        const pny = st.ptsY[idx] + (st.ptsY[idx + 1] - st.ptsY[idx]) * f - wave * 0.65;
        const px = toScreenX(pnx, pny);
        const py = toScreenY(pnx, pny);

        // Short trailing comet arc behind impulse
        const tailT = Math.max(0, Math.min(st.growthProgress, clampedT - p.dir * 0.095));
        const tExact = tailT * (st.segCount - 1);
        const tIdx = Math.min(st.segCount - 2, Math.floor(tExact));
        const tf = tExact - tIdx;
        const tx = toScreenX(
          st.ptsX[tIdx] + (st.ptsX[tIdx + 1] - st.ptsX[tIdx]) * tf,
          st.ptsY[tIdx] + (st.ptsY[tIdx + 1] - st.ptsY[tIdx]) * tf
        );
        const ty = toScreenY(
          st.ptsX[tIdx] + (st.ptsX[tIdx + 1] - st.ptsX[tIdx]) * tf,
          st.ptsY[tIdx] + (st.ptsY[tIdx + 1] - st.ptsY[tIdx]) * tf
        );

        ctx.strokeStyle = `hsla(${bandHues[p.hueBand].toFixed(1)}, 100%, 92%, ${(p.alpha * st.fadeAlpha * 0.85).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, p.size * 1.15 * lineScale);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();

        drawHexNodeFlare(
          ctx,
          px,
          py,
          p.size * 1.1,
          bandHues[p.hueBand],
          satBase,
          p.alpha * st.fadeAlpha * Math.min(1, vibrancy * 1.1),
          lineScale
        );
      }

      // 12. Electric cross-hub synaptic insight bridge arcs
      for (let i = 0; i < cache.bridges.length; i++) {
        const br = cache.bridges[i];
        const a = hubs[br.hubA];
        const b = hubs[br.hubB];
        const ax = toScreenX(a.nx, a.ny);
        const ay = toScreenY(a.nx, a.ny);
        const bx = toScreenX(b.nx, b.ny);
        const by = toScreenY(b.nx, b.ny);
        const mx = (ax + bx) * 0.5;
        const my = (ay + by) * 0.5;
        const dx = bx - ax;
        const dy = by - ay;
        const len = Math.max(1, Math.hypot(dx, dy));
        const ctrlX = mx - (dy / len) * br.arcBend * unitScale;
        const ctrlY = my + (dx / len) * br.arcBend * unitScale;
        const lifeNorm = br.life / br.maxLife;
        const env = Math.sin(lifeNorm * Math.PI);
        const bh = bandHues[br.hueBand];

        ctx.strokeStyle = `hsla(${bh.toFixed(1)}, ${satBase.toFixed(0)}%, 76%, ${(env * br.intensity * 0.62 * vibrancy).toFixed(3)})`;
        ctx.lineWidth = (1.3 + env * 1.6) * lineScale;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(ctrlX, ctrlY, bx, by);
        ctx.stroke();

        // Racing insight spark traveling across the bridge
        const u = br.travelT;
        const inv = 1 - u;
        const sx = inv * inv * ax + 2 * inv * u * ctrlX + u * u * bx;
        const sy = inv * inv * ay + 2 * inv * u * ctrlY + u * u * by;
        drawHexNodeFlare(ctx, sx, sy, 2.15, bh, satBase, env * br.intensity, lineScale);
      }

      // 13. Luminous white-hot synaptic ganglia hub cores
      for (let h = 0; h < hubs.length; h++) {
        const hub = hubs[h];
        const hx = toScreenX(hub.nx, hub.ny);
        const hy = toScreenY(hub.nx, hub.ny);
        const pulseScale = 1 + smoothBass * 0.28 * dyn + hub.pulseCharge * 0.42;
        const haloR = (0.088 + hub.coreSize * 0.048) * unitScale * pulseScale;
        const hh = bandHues[hub.hueBand];

        const hg = ctx.createRadialGradient(hx, hy, 1, hx, hy, haloR);
        hg.addColorStop(0, `hsla(${hexWrapHue(hh - 12).toFixed(1)}, ${isMono ? 4 : 50}%, 98%, ${Math.min(0.95, (0.72 + hub.pulseCharge * 0.28) * vibrancy).toFixed(3)})`);
        hg.addColorStop(0.18, `hsla(${hh.toFixed(1)}, ${satBase.toFixed(0)}%, 76%, ${(0.52 * vibrancy).toFixed(3)})`);
        hg.addColorStop(0.5, `hsla(${hexWrapHue(hh + 12).toFixed(1)}, ${satBase.toFixed(0)}%, 56%, ${(0.18 * vibrancy).toFixed(3)})`);
        hg.addColorStop(1, `hsla(${hh.toFixed(1)}, ${satBase.toFixed(0)}%, 50%, 0)`);
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(hx, hy, haloR, 0, Math.PI * 2);
        ctx.fill();

        drawHexNodeFlare(ctx, hx, hy, 2.8 * hub.coreSize * pulseScale, hh, satBase, 0.92, lineScale);
      }

      // 14. Soft foreground out-of-focus bokeh pearls (shallow cinema DOF around edges!)
      for (let i = 0; i < bokehCount; i++) {
        const orb = cache.bokehOrbs[i];
        if (orb.layer !== 1) continue;
        orb.nx += orb.vx * safeDt;
        orb.ny += orb.vy * safeDt;
        if (orb.nx > 0.72) orb.nx = -0.72;
        if (orb.nx < -0.72) orb.nx = 0.72;
        if (orb.ny > 0.62) orb.ny = -0.62;
        if (orb.ny < -0.62) orb.ny = 0.62;

        const ox = toScreenX(orb.nx, orb.ny);
        const oy = toScreenY(orb.nx, orb.ny);
        const or = Math.max(5, orb.radius * unitScale);
        const twinkle = 0.72 + 0.28 * Math.sin(elapsed * orb.twinkleSpeed + orb.twinklePhase);
        const oh = bandHues[orb.hueBand];
        const oAlpha = Math.min(0.42, orb.alpha * twinkle * vibrancy * layerAlpha);
        const g = ctx.createRadialGradient(ox, oy, or * 0.12, ox, oy, or);
        g.addColorStop(0, `hsla(${hexWrapHue(oh - 8).toFixed(1)}, ${isMono ? 4 : 45}%, 92%, ${(oAlpha * 0.85).toFixed(3)})`);
        g.addColorStop(0.55, `hsla(${oh.toFixed(1)}, ${satBase.toFixed(0)}%, 68%, ${(oAlpha * 0.55).toFixed(3)})`);
        g.addColorStop(0.86, `hsla(${oh.toFixed(1)}, ${satBase.toFixed(0)}%, 62%, ${(oAlpha * 0.22).toFixed(3)})`);
        g.addColorStop(1, `hsla(${oh.toFixed(1)}, ${satBase.toFixed(0)}%, 50%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ox, oy, or, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    } else if (mode === 33) {
      // 34. Singularity (Endless Curved Spacetime Funnel, Woven Flowing Ribbons, Gravitational Lensing & Event Horizon Core)
      const s = seed + colorOffset * 43.7;
      if (!sim.singularityCaches) {
        sim.singularityCaches = {};
      }
      let cache = sim.singularityCaches[colorOffset];
      if (!cache || cache.seedKey !== s) {
        cache = buildSingularityCache(s);
        sim.singularityCaches[colorOffset] = cache;
      }

      const safeDt = Math.min(0.05, Math.max(0.001, dtSec)) * (prefersReducedMotion ? 0.35 : 1);

      // 5 random velocity tiers from calm deep-space drift to blazing hyperspace warp
      const speedTierTable = [0.24, 0.54, 0.96, 1.58, 2.55];
      cache.tierTimer += safeDt;
      if (cache.tierTimer >= cache.tierHoldSec) {
        cache.tierTimer = 0;
        // Deterministic-seeded xorshift step for varied non-repeating random gear shifts
        let x = (cache.tierRngState >>> 0) || 1;
        x ^= x << 13;
        x ^= x >>> 17;
        x ^= x << 5;
        cache.tierRngState = x >>> 0;
        const r1 = (cache.tierRngState % 1000) / 1000;
        const r2 = ((cache.tierRngState >>> 10) % 1000) / 1000;
        let nextTier = Math.floor(r1 * 5) as 0 | 1 | 2 | 3 | 4;
        if (nextTier === cache.speedTier) {
          nextTier = ((cache.speedTier + 1 + Math.floor(r2 * 4)) % 5) as 0 | 1 | 2 | 3 | 4;
        }
        cache.speedTier = nextTier;
        cache.tierHoldSec = 3.2 + r2 * 3.4;
      }

      const targetSpeed = speedTierTable[cache.speedTier];
      const speedRamp = 1 - Math.exp(-safeDt * 1.15);
      cache.currentSpeedMult += (targetSpeed - cache.currentSpeedMult) * speedRamp;
      const speedNorm = Math.max(0, Math.min(1, (cache.currentSpeedMult - 0.24) / (2.55 - 0.24)));

      const audioBoost = 1 + smoothBass * 0.72 * dyn + smoothMid * 0.32 * dyn + Math.min(0.9, beatImpulse) * 0.35 * dyn;
      cache.simTime += safeDt * stepScale;
      cache.travelTime += safeDt * stepScale * cache.currentSpeedMult * audioBoost;
      const tFlow = cache.travelTime * cache.flowSpeed * dir;
      const elapsed = cache.simTime + s * 0.06;
      const vibrancy = Math.max(0.4, glow);
      const maxDim = Math.max(width, height);
      const mixCount = dna.mixLayers?.length ?? 0;
      const baseScale = Math.max(width, height) * (0.56 + speedNorm * 0.08) * cache.scaleMult;
      const lineScale = Math.max(0.7, Math.min(1.55, minDim / 780));

      // Periodic cosine-mirrored 3-tap smoothed FFT sampler for seamless spacetime ripples
      const sampleFftSmooth = (u: number): number => {
        const wrapped = ((u % 1) + 1) % 1;
        const mirrored = 0.5 - 0.5 * Math.cos(wrapped * Math.PI * 2);
        const center = Math.min(180, Math.max(1, Math.round(mirrored * 179)));
        return (freqData[center - 1] * 0.25 + freqData[center] * 0.5 + freqData[center + 1] * 0.25) / 255;
      };

      const [pHue0, pSat0] = hexToHsl(palette[0]);
      const [pHue1, pSat1] = hexToHsl(palette[1]);
      const [pHue2] = hexToHsl(palette[2] ?? palette[0]);
      const isMono = pSat0 < 8 && pSat1 < 8;
      const hueDrift = hueShift + hueOffset + elapsed * cache.hueDriftRate * 0.25;

      // Iconic magenta-violet-cobalt-crimson default palette (inspired by vivid sci-fi curved wire mesh)
      let hueA: number;
      let hueB: number;
      let hueC: number;
      if (isMono) {
        hueA = 220;
        hueB = 200;
        hueC = 240;
      } else if (pIdx === 0) {
        if (cache.colorMode === 0) {
          hueA = hexWrapHue(292 + cache.hueBaseOffset * 0.5 + hueDrift); // Electric magenta
          hueB = hexWrapHue(232 + cache.hueBaseOffset * 0.4 + hueDrift); // Deep vivid cobalt blue
          hueC = hexWrapHue(338 + cache.hueBaseOffset * 0.35 + hueDrift); // Hot crimson-violet
        } else if (cache.colorMode === 1) {
          hueA = hexWrapHue(192 + cache.hueBaseOffset * 0.5 + hueDrift); // Hyper cyan
          hueB = hexWrapHue(258 + cache.hueBaseOffset * 0.4 + hueDrift); // Indigo-violet
          hueC = hexWrapHue(312 + cache.hueBaseOffset * 0.35 + hueDrift); // Neon fuchsia
        } else if (cache.colorMode === 2) {
          hueA = hexWrapHue(28 + cache.hueBaseOffset * 0.5 + hueDrift);  // Solar amber
          hueB = hexWrapHue(340 + cache.hueBaseOffset * 0.4 + hueDrift); // Crimson plasma
          hueC = hexWrapHue(228 + cache.hueBaseOffset * 0.35 + hueDrift); // Deep space blue
        } else {
          hueA = hexWrapHue(pHue0 + cache.hueBaseOffset + hueDrift);
          hueB = hexWrapHue(hueA - cache.hueSpreadMid);
          hueC = hexWrapHue(hueA + cache.hueSpreadRim * 0.55);
        }
      } else {
        hueA = hexWrapHue(pHue0 + cache.hueBaseOffset * 0.45 + hueDrift);
        hueB = hexWrapHue(pHue1 + cache.hueBaseOffset * 0.35 + hueDrift);
        hueC = hexWrapHue(pHue2 + 36 + hueDrift);
      }
      const bandHues = [hueA, hueB, hueC];
      const satBase = isMono ? 6 : Math.min(100, Math.max(66, 84 + vibrancy * 12));

      // Dynamic banking singularity core (gentle curved flight feel!)
      const coreX =
        width * 0.5 +
        (cache.coreOffsetX + Math.sin(elapsed * 0.42) * cache.cameraSwayAmp * 0.45) * minDim;
      const coreY =
        height * 0.5 +
        (cache.coreOffsetY + Math.cos(elapsed * 0.36) * cache.cameraSwayAmp * 0.45) * minDim;

      // 1. Deep cosmic void + swirling volumetric nebula glow pockets inside the spacetime well
      if (colorOffset === 0 && !hasCustomBackdrop) {
        const bgAlpha = mixCount > 0 ? 0.58 : 1;
        ctx.fillStyle = `rgba(3, 1, 10, ${bgAlpha})`;
        ctx.fillRect(0, 0, width, height);

        const nebPads = [
          { dx: -0.22, dy: -0.08, r: 0.62, h: hueA, a: 0.34 },
          { dx: 0.24, dy: -0.14, r: 0.64, h: hueB, a: 0.36 },
          { dx: 0.04, dy: 0.22, r: 0.58, h: hueC, a: 0.24 },
        ];
        for (let i = 0; i < nebPads.length; i++) {
          const np = nebPads[i];
          const nx = coreX + (np.dx + Math.sin(elapsed * 0.32 + i * 2.1) * 0.07) * minDim;
          const ny = coreY + (np.dy + Math.cos(elapsed * 0.28 + i * 1.7) * 0.06) * minDim;
          const nr = np.r * maxDim;
          const ng = ctx.createRadialGradient(nx, ny, nr * 0.04, nx, ny, nr);
          ng.addColorStop(0, `hsla(${np.h.toFixed(1)}, ${satBase.toFixed(0)}%, 38%, ${(np.a * bgAlpha * vibrancy).toFixed(3)})`);
          ng.addColorStop(0.5, `hsla(${np.h.toFixed(1)}, ${satBase.toFixed(0)}%, 18%, ${(np.a * 0.45 * bgAlpha).toFixed(3)})`);
          ng.addColorStop(1, 'rgba(3, 1, 10, 0)');
          ctx.fillStyle = ng;
          ctx.beginPath();
          ctx.arc(nx, ny, nr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Helper: project a point inside the curved hyperbolic spacetime funnel
      // uNorm in [0, 1]: 0 = singularity throat, 1 = rushing right past camera lens
      const rings = cache.funnelRings;
      const longs = cache.funnelLongs;
      const swirlSign = cache.swirlDir;
      const warpHarm = cache.funnelWarpHarmonic;
      const projectFunnel = (
        uNorm: number,
        theta: number,
        extraTwist = 0,
        radiusScale = 1
      ): [number, number] => {
        const clampedU = Math.max(0.001, Math.min(1.2, uNorm));
        // Relativistic acceleration curve: tight pinched throat near 0, flaring dramatically wide near camera
        const rBase =
          (cache.throatRadiusFrac + Math.pow(clampedU, 1.88) * 1.48) *
          baseScale *
          radiusScale *
          (1 + smoothBass * 0.08 * dyn);
        const audioWave =
          sampleFftSmooth(theta / (Math.PI * 2) + clampedU * 0.35 + tFlow * 0.12) * 0.13 * dyn * clampedU;
        const lobe =
          Math.sin(theta * warpHarm + clampedU * 5.2 * swirlSign - elapsed * 0.9) * (0.09 + smoothMid * 0.06 * dyn) +
          Math.cos(theta * (warpHarm + 1) - clampedU * 3.8 * swirlSign + elapsed * 0.65) * 0.045;
        const r = rBase * (1 + lobe * (0.35 + clampedU * 0.65) + audioWave);

        // Strong frame-dragging spiral twist increases sharply approaching the singularity!
        const twist =
          swirlSign * (cache.twistStrength / (0.24 + clampedU * 0.92)) +
          extraTwist +
          elapsed * 0.14 * swirlSign;
        const a = theta + twist;

        // Curved 3D tunnel bend so the throat sways gracefully into depth
        const bendEnv = Math.pow(1 - Math.min(1, clampedU), 1.45);
        const ox = Math.sin(clampedU * Math.PI * 1.1 + elapsed * 0.52) * cache.cameraSwayAmp * maxDim * (0.35 + bendEnv * 0.65);
        const oy = Math.cos(clampedU * Math.PI * 0.9 + elapsed * 0.44) * cache.cameraSwayAmp * maxDim * (0.35 + bendEnv * 0.65);

        return [
          coreX + ox + Math.cos(a) * r * cache.funnelTiltX,
          coreY + oy + Math.sin(a) * r * cache.funnelTiltY,
        ];
      };

      // 2. Curved Spacetime Funnel — True 1/z Perspective Latitude Rings (rushing straight past the viewer!)
      const ringScroll = ((tFlow % 1) + 1) % 1;
      for (let rIdx = 0; rIdx < rings; rIdx++) {
        const linearU = ((rIdx + ringScroll) / rings) % 1;
        // True optical perspective projection: distant rings pack tightly near horizon, then whip exponentially past camera!
        const zDepth = 0.28 + (1 - linearU) * 6.2;
        const persp = 1.65 / zDepth;
        const uNorm = Math.min(1.18, Math.max(0.015, (persp - 0.24) * 0.22));
        const env = Math.sin(Math.min(1, linearU) * Math.PI);
        const speedGlow = 0.85 + speedNorm * 0.38;
        const alpha = (0.12 + env * 0.46) * speedGlow * Math.min(1.25, vibrancy) * layerAlpha;
        if (alpha < 0.02) continue;

        const hue =
          cache.colorMode === 3
            ? hexWrapHue(hueA + linearU * 110 + rIdx * 5)
            : rIdx % 3 === 0
            ? hueA
            : rIdx % 3 === 1
            ? hueB
            : hueC;
        const lum = Math.round(56 + (1 - linearU) * 24 + linearU * 10 * speedNorm);
        ctx.strokeStyle = `hsla(${hue.toFixed(1)}, ${satBase.toFixed(0)}%, ${lum}%, ${Math.min(0.92, alpha).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.65, (0.6 + Math.pow(linearU, 1.8) * (2.2 + speedNorm * 1.1)) * lineScale);
        ctx.beginPath();
        for (let k = 0; k <= longs; k++) {
          const theta = (k / longs) * Math.PI * 2;
          const [px, py] = projectFunnel(uNorm, theta);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // 3. Silky Cross-Weave Geodesic Funnel Meridians (creates the iconic diagonal mesh moiré!)
      const longStepCount = 16;
      const effLongs = Math.max(16, Math.round(longs * (0.68 + den * 0.32)));
      for (let pass = 0; pass < 2; pass++) {
        // Two counter-twisted geodesic mesh layers produce luminous woven diamonds curving into the center
        const counterSign = pass === 0 ? 1 : -0.72;
        const passAlpha = (pass === 0 ? 0.34 : 0.22) * Math.min(1.2, vibrancy) * layerAlpha;
        const baseLw = (pass === 0 ? 0.92 : 0.72) * lineScale;
        const rScale = pass === 0 ? 1.0 : 1.06;
        for (let l = 0; l < effLongs; l++) {
          const theta0 = (l / effLongs) * Math.PI * 2;
          const hBand = pass === 0 ? l % 3 : (l + 1) % 3;
          const hue = bandHues[hBand];
          const isHot = l % 5 === 0;
          ctx.strokeStyle = `hsla(${hue.toFixed(1)}, ${(isHot && !isMono ? Math.min(100, satBase) : satBase).toFixed(0)}%, ${(isHot ? 84 : 62).toFixed(0)}%, ${Math.min(0.82, passAlpha * (isHot ? 1.45 : 1)).toFixed(3)})`;
          ctx.lineWidth = isHot ? baseLw * 1.35 : baseLw;
          ctx.beginPath();
          for (let sIdx = 0; sIdx <= longStepCount; sIdx++) {
            const st = sIdx / longStepCount;
            const uNorm = 0.02 + Math.pow(st, 1.35) * 1.06;
            const spiralExtra = counterSign * st * (1.25 + cache.twistStrength * 0.45) * swirlSign;
            const [px, py] = projectFunnel(uNorm, theta0, spiralExtra, rScale);
            if (sIdx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }

      // 4. HERO Flowing Translucent Woven Spacetime Ribbons (sweeping from foreground corner straight across the singularity!)
      const ribbonSegs = 40;
      const ribbonUThreads = 11;
      for (let rb = 0; rb < cache.ribbons.length; rb++) {
        const rib = cache.ribbons[rb];
        const rTilt = rib.tiltAngle + Math.sin(elapsed * 0.16 + rib.phaseOffset) * 0.12 * dir;
        const cosT = Math.cos(rTilt);
        const sinT = Math.sin(rTilt);
        const rFlow = tFlow * rib.flowMult;
        const rbHue = bandHues[rib.hueBand];
        const rbAltHue = bandHues[(rib.hueBand + 1) % 3];

        // 4a. Longitudinal glowing silk mesh threads along the ribbon (edges blaze incandescent white!)
        for (let uLine = 0; uLine < ribbonUThreads; uLine++) {
          const vNorm = (uLine / (ribbonUThreads - 1)) * 2 - 1; // -1 .. +1 across width
          const isEdge = uLine === 0 || uLine === ribbonUThreads - 1;
          const isMid = uLine === Math.floor(ribbonUThreads / 2);
          const edgeAlpha = (isEdge ? 0.94 : isMid ? 0.56 : 0.32) * rib.alphaScale * Math.min(1.25, vibrancy) * layerAlpha;
          ctx.strokeStyle = isEdge
            ? `hsla(${hexWrapHue(rbHue - 10).toFixed(1)}, ${isMono ? 4 : 42}%, 95%, ${Math.min(0.98, edgeAlpha).toFixed(3)})`
            : `hsla(${(uLine % 2 === 0 ? rbHue : rbAltHue).toFixed(1)}, ${satBase.toFixed(0)}%, ${(isMid ? 80 : 66).toFixed(0)}%, ${Math.min(0.85, edgeAlpha).toFixed(3)})`;
          ctx.lineWidth = (isEdge ? 1.9 : isMid ? 1.15 : 0.72) * lineScale;
          ctx.beginPath();

          for (let k = 0; k <= ribbonSegs; k++) {
            const p = (k / ribbonSegs) * 2 - 1; // -1 (bottom-left edge) -> 0 (pinched singularity!) -> +1 (top-right edge)
            const absP = Math.abs(p);
            // Ribbon twists dramatically as it plunges through the event horizon!
            const twist =
              p * Math.PI * rib.twistTurns +
              Math.sin(p * Math.PI * 1.6 - rFlow * 2.1 + rib.phaseOffset) * 0.42;
            const localWidth =
              (rib.widthThroat + (rib.widthNear - rib.widthThroat) * Math.pow(absP, 1.32)) *
              maxDim *
              (1 + smoothBass * 0.14 * dyn);

            // Graceful S-curve sweeping directly through the glowing nexus core
            const along = p * maxDim * 0.86;
            const perpWave =
              (Math.sin(p * Math.PI * 1.25 + rib.phaseOffset + elapsed * 0.45) * 0.14 +
                rib.archOffset * (1 - absP * 0.5)) *
              maxDim *
              Math.pow(absP, 0.72);
            const ribbonCross = vNorm * localWidth * Math.cos(twist);
            const depthLift = vNorm * localWidth * Math.sin(twist) * 0.36;
            const audioRip = sampleFftSmooth(absP + rb * 0.25 + rFlow * 0.15) * 0.032 * maxDim * dyn * vNorm * absP;

            const lx = along + depthLift * 0.28;
            const ly = perpWave + ribbonCross + depthLift * rib.depthCurve + audioRip;
            const sx = coreX + lx * cosT - ly * sinT;
            const sy = coreY + lx * sinT + ly * cosT;
            if (k === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }

        // 4b. Flowing transverse cross-weave rungs streaming from the singularity outward past the viewer (unified forward flight!)
        const rungCount = rib.crossBands * 2;
        const rungScroll = ((rFlow * 1.35) % 1 + 1) % 1;
        for (let rg = 0; rg < rungCount; rg++) {
          const halfSide = rg < rib.crossBands ? -1 : 1;
          const idxInHalf = rg % rib.crossBands;
          // Progress travels smoothly from 0 (singularity throat ahead) -> 1 (whipping past viewer edges)
          const progress = (idxInHalf + rungScroll) / rib.crossBands;
          const p = halfSide * Math.pow(progress, 1.35);
          const absP = Math.abs(p);
          const env = Math.sin(Math.min(1, progress) * Math.PI);
          const alpha = (0.18 + env * 0.62) * rib.alphaScale * Math.min(1.25, vibrancy) * layerAlpha;
          if (alpha < 0.03) continue;

          const twist =
            p * Math.PI * rib.twistTurns +
            Math.sin(p * Math.PI * 1.6 - rFlow * 2.1 + rib.phaseOffset) * 0.42;
          const localWidth =
            (rib.widthThroat + (rib.widthNear - rib.widthThroat) * Math.pow(absP, 1.32)) *
            maxDim *
            (1 + smoothBass * 0.14 * dyn);
          const along = p * maxDim * 0.86;
          const perpWave =
            (Math.sin(p * Math.PI * 1.25 + rib.phaseOffset + elapsed * 0.45) * 0.14 +
              rib.archOffset * (1 - absP * 0.5)) *
            maxDim *
            Math.pow(absP, 0.72);
          const audioRipBase = sampleFftSmooth(absP + rb * 0.25 + rFlow * 0.15) * 0.032 * maxDim * dyn * absP;

          ctx.strokeStyle = `hsla(${hexWrapHue(rbHue + (1 - progress) * 28).toFixed(1)}, ${isMono ? 6 : 78}%, ${Math.round(64 + (1 - progress) * 32)}%, ${Math.min(0.95, alpha).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.75, (0.85 + progress * 1.15) * lineScale);
          ctx.beginPath();
          for (let j = 0; j <= 8; j++) {
            const vNorm = (j / 8) * 2 - 1;
            const ribbonCross = vNorm * localWidth * Math.cos(twist);
            const depthLift = vNorm * localWidth * Math.sin(twist) * 0.36;
            const lx = along + depthLift * 0.28;
            const ly = perpWave + ribbonCross + depthLift * rib.depthCurve + audioRipBase * vNorm;
            const sx = coreX + lx * cosT - ly * sinT;
            const sy = coreY + lx * sinT + ly * cosT;
            if (j === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }
      }

      // 5. True 3D Forward Hyperspace Starfield & Tunnel Warp Streaks (rushing OUT from vanishing point past the camera!)
      const pCount = Math.min(cache.photons.length, Math.max(48, Math.round(cache.photons.length * (0.72 + den * 0.28))));
      const fov = maxDim * (0.52 + speedNorm * 0.14);
      const starBaseVel = cache.currentSpeedMult * (0.95 + smoothBass * 0.85 * dyn);
      const streakTailDt = 0.055 + speedNorm * 0.19; // Calm dots at slow tier -> long warp streaks at fast tier!
      const dirSign = dir >= 0 ? 1 : -1;

      for (let i = 0; i < pCount; i++) {
        const ph = cache.photons[i];
        ph.z -= ph.speed * starBaseVel * safeDt * stepScale * 2.1 * dirSign;

        if (ph.z <= 0.12) {
          ph.z = 5.8 + ((i * 0.37 + elapsed * 0.13) % 1.4);
          continue;
        }
        if (ph.z > 7.4) {
          ph.z = 0.2 + ((i * 0.19) % 0.6);
          continue;
        }

        const tailZ = ph.z + ph.speed * starBaseVel * streakTailDt * dirSign;
        const clampedTailZ = Math.max(0.14, tailZ);
        const swirl = ph.swirlBias * (1 / (ph.z + 0.6)) * 0.35;
        const swirlTail = ph.swirlBias * (1 / (clampedTailZ + 0.6)) * 0.35;
        const cs = Math.cos(swirl);
        const ss = Math.sin(swirl);
        const ct = Math.cos(swirlTail);
        const st = Math.sin(swirlTail);

        const hx = coreX + ((ph.x * cs - ph.y * ss) / ph.z) * fov;
        const hy = coreY + ((ph.x * ss + ph.y * cs) / ph.z) * fov;
        const tx = coreX + ((ph.x * ct - ph.y * st) / clampedTailZ) * fov;
        const ty = coreY + ((ph.x * st + ph.y * ct) / clampedTailZ) * fov;

        if (hx < -80 || hx > width + 80 || hy < -80 || hy > height + 80) {
          ph.z = 5.6 + ((i * 0.41 + elapsed * 0.2) % 1.5);
          continue;
        }

        const depthFade = Math.max(0, Math.min(1, 1 - ph.z / 6.2));
        const pAlpha = ph.alpha * Math.pow(depthFade, 0.85) * (0.68 + speedNorm * 0.42) * Math.min(1, vibrancy) * layerAlpha;
        if (pAlpha < 0.04) continue;

        const hue = bandHues[ph.hueBand];
        const lw = Math.max(0.75, ph.size * (0.45 + depthFade * 1.15) * lineScale);
        if (speedNorm < 0.18 && Math.hypot(hx - tx, hy - ty) < 2.2) {
          ctx.fillStyle = `hsla(${hue.toFixed(1)}, ${isMono ? 4 : 45}%, 94%, ${pAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(hx, hy, lw * 0.85, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = `hsla(${hue.toFixed(1)}, ${isMono ? 4 : 52}%, ${Math.round(80 + depthFade * 18)}%, ${pAlpha.toFixed(3)})`;
          ctx.lineWidth = lw;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(hx, hy);
          ctx.stroke();
        }
      }

      // 6. Gravitational lensing Einstein halo arcs wrapping tightly around the event horizon
      const lensBaseR = Math.max(18, cache.throatRadiusFrac * baseScale * 2.15 + smoothBass * 22 * dyn);
      for (let i = 0; i < 3; i++) {
        const lr = lensBaseR * (1 + i * 0.62);
        const startA = elapsed * (0.42 - i * 0.11) * swirlSign + i * 2.1;
        ctx.strokeStyle = `hsla(${hexWrapHue(bandHues[i] - 12).toFixed(1)}, ${isMono ? 4 : 58}%, ${88 - i * 8}%, ${((0.52 - i * 0.14) * Math.min(1.2, vibrancy) * layerAlpha).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.9, (2.2 - i * 0.5) * lineScale);
        ctx.beginPath();
        ctx.ellipse(coreX, coreY, lr * 1.35, lr * 0.68, startA * 0.25, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 7. Blazing white-hot Singularity Nexus Core + swept curved accretion plasma tendrils
      const corePulse = 1 + smoothBass * 0.34 * dyn + Math.min(0.45, beatImpulse * 0.3);
      const coreHaloR = Math.max(48, minDim * 0.22 * corePulse);
      const cg = ctx.createRadialGradient(coreX, coreY, 1.5, coreX, coreY, coreHaloR);
      cg.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, 0.98 * layerAlpha).toFixed(3)})`);
      cg.addColorStop(0.14, `hsla(${hexWrapHue(hueA - 18).toFixed(1)}, ${isMono ? 4 : 65}%, 92%, ${(0.88 * Math.min(1.2, vibrancy) * layerAlpha).toFixed(3)})`);
      cg.addColorStop(0.36, `hsla(${hueA.toFixed(1)}, ${satBase.toFixed(0)}%, 68%, ${(0.44 * vibrancy * layerAlpha).toFixed(3)})`);
      cg.addColorStop(0.68, `hsla(${hueB.toFixed(1)}, ${satBase.toFixed(0)}%, 52%, ${(0.16 * vibrancy * layerAlpha).toFixed(3)})`);
      cg.addColorStop(1, 'rgba(10, 6, 20, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(coreX, coreY, coreHaloR, 0, Math.PI * 2);
      ctx.fill();

      // Swept curved white accretion wings / plasma filaments whipping out of the singularity!
      for (let i = 0; i < cache.tendrils.length; i++) {
        const td = cache.tendrils[i];
        const a0 = td.angle + elapsed * 0.22 * swirlSign;
        const len = td.length * maxDim * (0.78 + smoothBass * 0.35 * dyn + 0.16 * Math.sin(elapsed * td.speed + td.phase));
        const ex = coreX + Math.cos(a0) * len;
        const ey = coreY + Math.sin(a0) * len;
        const midA = a0 + td.curve * 0.45;
        const cx1 = coreX + Math.cos(midA) * len * 0.56;
        const cy1 = coreY + Math.sin(midA) * len * 0.56;

        ctx.strokeStyle = `hsla(${hexWrapHue(hueA - 14 + (i % 2) * 32).toFixed(1)}, ${isMono ? 4 : 42}%, 96%, ${(0.62 * Math.min(1.2, vibrancy) * layerAlpha).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.0, td.width * lineScale * corePulse);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(coreX, coreY);
        ctx.quadraticCurveTo(cx1, cy1, ex, ey);
        ctx.stroke();
      }

      // Crisp horizontal relativistic lens flare streak slicing cleanly through the bright center
      const flareW = minDim * (0.28 + smoothBass * 0.18 * dyn);
      const fg = ctx.createLinearGradient(coreX - flareW, coreY, coreX + flareW, coreY);
      fg.addColorStop(0, 'rgba(255, 255, 255, 0)');
      fg.addColorStop(0.38, `hsla(${hexWrapHue(hueA - 10).toFixed(1)}, ${isMono ? 4 : 48}%, 94%, ${(0.55 * layerAlpha).toFixed(3)})`);
      fg.addColorStop(0.5, `rgba(255, 255, 255, ${(0.95 * layerAlpha).toFixed(3)})`);
      fg.addColorStop(0.62, `hsla(${hexWrapHue(hueB + 10).toFixed(1)}, ${isMono ? 4 : 48}%, 94%, ${(0.55 * layerAlpha).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(coreX, coreY, flareW, Math.max(2.5, 4.5 * lineScale * corePulse), Math.sin(elapsed * 0.3) * 0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    } else if (mode === 34) {
      // 35. Magic Smoke (Curl-Noise Braided Smoke Persistence Buffer, Color-Mixing Tendrils & Enchanted Stardust)
      const s = seed + colorOffset * 53.3;
      if (!sim.magicSmokeCaches) {
        sim.magicSmokeCaches = {};
      }
      let cache = sim.magicSmokeCaches[colorOffset];
      if (!cache || cache.seedKey !== s) {
        cache = buildMagicSmokeCache(s);
        sim.magicSmokeCaches[colorOffset] = cache;
      }

      const safeDt = Math.min(0.05, Math.max(0.001, dtSec)) * (prefersReducedMotion ? 0.35 : 1);
      const audioFlowBoost = 1 + smoothBass * 0.72 * dyn + smoothMid * 0.48 * dyn + Math.min(0.8, beatImpulse) * 0.35 * dyn;
      cache.simTime += safeDt * stepScale * audioFlowBoost;
      const elapsed = cache.simTime + s * 0.04;
      const vibrancy = Math.max(0.4, glow);
      const maxDim = Math.max(width, height);
      const mixCount = dna.mixLayers?.length ?? 0;
      const lineScale = Math.max(0.75, Math.min(1.6, minDim / 760));

      const [pHue0, pSat0] = hexToHsl(palette[0]);
      const [pHue1, pSat1] = hexToHsl(palette[1]);
      const isMono = pSat0 < 8 && pSat1 < 8;
      const hueDrift = hueShift + hueOffset + elapsed * cache.hueDriftRate * 0.25;

      // Iconic Emerald Jade + Mystic Royal Violet default pair (matching the enchanted smoke ring!)
      let hueA: number;
      let hueB: number;
      if (isMono) {
        hueA = 210;
        hueB = 225;
      } else if (pIdx === 0) {
        if (cache.colorMode === 0) {
          hueA = hexWrapHue(146 + cache.hueBaseOffset * 0.6 + hueDrift); // Emerald jade green
          hueB = hexWrapHue(268 + cache.hueBaseOffset * 0.5 + hueDrift); // Mystic violet-purple
        } else if (cache.colorMode === 1) {
          hueA = hexWrapHue(190 + cache.hueBaseOffset * 0.6 + hueDrift); // Sapphire cyan
          hueB = hexWrapHue(332 + cache.hueBaseOffset * 0.5 + hueDrift); // Crimson rose
        } else if (cache.colorMode === 2) {
          hueA = hexWrapHue(38 + cache.hueBaseOffset * 0.5 + hueDrift);  // Molten gold
          hueB = hexWrapHue(252 + cache.hueBaseOffset * 0.5 + hueDrift); // Deep arcane indigo
        } else {
          hueA = hexWrapHue(pHue0 + cache.hueBaseOffset + hueDrift);
          hueB = hexWrapHue(hueA + 115 + cache.hueBaseOffset * 0.5);
        }
      } else {
        hueA = hexWrapHue(pHue0 + cache.hueBaseOffset * 0.5 + hueDrift);
        hueB = hexWrapHue(pHue1 + cache.hueBaseOffset * 0.4 + hueDrift + (Math.abs(pHue1 - pHue0) < 28 ? 95 : 0));
      }
      // Midpoint bridge hue so overlapping emerald + violet smoke melts into pearly white-mint/lavender!
      const hueDiff = (((hueB - hueA) % 360) + 540) % 360 - 180;
      const hueMix = hexWrapHue(hueA + hueDiff * 0.5);
      const satBase = isMono ? 6 : Math.min(100, Math.max(60, 78 + vibrancy * 14));
      cache.lastHueA = hueA;
      cache.lastHueB = hueB;

      // Lazy offscreen silky persistence canvas (velvety upscaling + blazing 60fps speed even in 1080p!)
      const targetBufScale = Math.min(1, 560 / Math.max(320, maxDim));
      const desiredW = Math.max(256, Math.round(width * targetBufScale));
      const desiredH = Math.max(256, Math.round(height * targetBufScale));
      if (!cache.smokeCanvas) {
        cache.smokeCanvas = document.createElement('canvas');
        cache.smokeCtx = cache.smokeCanvas.getContext('2d');
      }
      const smokeCanvas = cache.smokeCanvas;
      const smokeCtx = cache.smokeCtx;
      if (smokeCanvas.width !== desiredW || smokeCanvas.height !== desiredH) {
        smokeCanvas.width = desiredW;
        smokeCanvas.height = desiredH;
        cache.bufferW = desiredW;
        cache.bufferH = desiredH;
        cache.warmedUp = false;
      }

      const unitR = Math.min(desiredW, desiredH) * 0.94 * cache.scaleMult;
      const bufCx = desiredW * 0.5;
      const bufCy = desiredH * 0.5;

      const stepSmokeAdvection = (stepDt: number, tVal: number, doFade: boolean) => {
        if (!smokeCtx) return;
        const rngStep = (seedN: number): number => {
          const v = Math.sin(seedN * 127.1 + tVal * 311.7) * 43758.5453;
          return v - Math.floor(v);
        };

        if (doFade) {
          // Gentle dissolution so layered trails linger, curl, and mix into white-hot luminous mist
          const fadeAlpha = Math.min(0.12, Math.max(0.018, cache.dissolveRate * (stepDt / 0.016) * (0.9 + (1 - Math.min(1, smoothBass)) * 0.25)));
          smokeCtx.globalCompositeOperation = 'destination-out';
          smokeCtx.fillStyle = `rgba(0, 0, 0, ${fadeAlpha.toFixed(4)})`;
          smokeCtx.fillRect(0, 0, desiredW, desiredH);
        }

        smokeCtx.globalCompositeOperation = 'lighter';
        smokeCtx.lineCap = 'round';
        smokeCtx.lineJoin = 'round';

        const audioTurb = smoothMid * 0.65 * dyn + smoothBass * 0.4 * dyn;
        const wispCount = Math.min(cache.wisps.length, Math.max(150, Math.round(cache.wisps.length * (0.68 + den * 0.32))));

        // Prebuild 3 crisp core styles + 3 wide misty glow styles (zero per-wisp string allocations!)
        const coreStyles = [
          `hsla(${hueA.toFixed(1)}, ${satBase.toFixed(0)}%, 68%, 1)`,
          `hsla(${hueB.toFixed(1)}, ${satBase.toFixed(0)}%, 68%, 1)`,
          `hsla(${hueMix.toFixed(1)}, ${isMono ? 4 : Math.max(28, satBase - 34).toFixed(0)}%, 88%, 1)`,
        ];
        const glowStyles = [
          `hsla(${hueA.toFixed(1)}, ${satBase.toFixed(0)}%, 54%, 1)`,
          `hsla(${hueB.toFixed(1)}, ${satBase.toFixed(0)}%, 54%, 1)`,
          `hsla(${hueMix.toFixed(1)}, ${isMono ? 4 : 42}%, 78%, 1)`,
        ];

        // Batch wisps by colorGroup for blazing Canvas 2D throughput
        const segPrevX: number[][] = [[], [], []];
        const segPrevY: number[][] = [[], [], []];
        const segCurrX: number[][] = [[], [], []];
        const segCurrY: number[][] = [[], [], []];

        for (let i = 0; i < wispCount; i++) {
          const w = cache.wisps[i];
          w.age += stepDt;
          if (w.age >= w.maxAge) {
            let k = i + 1;
            respawnMagicSmokeWisp(w, cache, () => rngStep(k++));
            continue;
          }
          w.prevX = w.x;
          w.prevY = w.y;
          const [vx, vy] = sampleMagicSmokeVelocity(w.x, w.y, tVal, cache, audioTurb);
          const advance = stepDt * w.speedMult * (0.44 + smoothBass * 0.16 * dyn);
          w.x += vx * advance;
          w.y += vy * advance;

          const env = Math.sin((w.age / w.maxAge) * Math.PI);
          if (env < 0.06) continue;
          const cg = w.colorGroup;
          segPrevX[cg].push(bufCx + w.prevX * unitR);
          segPrevY[cg].push(bufCy + w.prevY * unitR);
          segCurrX[cg].push(bufCx + w.x * unitR);
          segCurrY[cg].push(bufCy + w.y * unitR);
        }

        const scaleW = Math.max(0.7, unitR / 460);
        for (let cg = 0; cg < 3; cg++) {
          const pxs = segPrevX[cg];
          if (pxs.length === 0) continue;
          const pys = segPrevY[cg];
          const cxs = segCurrX[cg];
          const cys = segCurrY[cg];

          // Pass 1: Soft wide translucent smoke haze (creates velvety volumetric blending!)
          smokeCtx.strokeStyle = glowStyles[cg];
          smokeCtx.globalAlpha = (cg === 2 ? 0.055 : 0.068) * Math.min(1.25, vibrancy);
          smokeCtx.lineWidth = (cg === 2 ? 5.2 : 6.4) * scaleW;
          smokeCtx.beginPath();
          for (let i = 0; i < pxs.length; i++) {
            smokeCtx.moveTo(pxs[i], pys[i]);
            smokeCtx.lineTo(cxs[i], cys[i]);
          }
          smokeCtx.stroke();

          // Pass 2: Fine silky luminous smoke filament thread (creates razor-crisp braided curls!)
          smokeCtx.strokeStyle = coreStyles[cg];
          smokeCtx.globalAlpha = (cg === 2 ? 0.24 : 0.19) * Math.min(1.25, vibrancy);
          smokeCtx.lineWidth = (cg === 2 ? 1.35 : 1.55) * scaleW;
          smokeCtx.beginPath();
          for (let i = 0; i < pxs.length; i++) {
            smokeCtx.moveTo(pxs[i], pys[i]);
            smokeCtx.lineTo(cxs[i], cys[i]);
          }
          smokeCtx.stroke();
        }
        smokeCtx.globalAlpha = 1;
      };

      // Pre-warm silently on first frame so the user immediately sees a breathtaking full swirling vortex!
      if (!cache.warmedUp && smokeCtx) {
        smokeCtx.clearRect(0, 0, desiredW, desiredH);
        const warmSteps = 26;
        for (let w = 0; w < warmSteps; w++) {
          stepSmokeAdvection(0.032, elapsed - (warmSteps - w) * 0.032, w > 6);
        }
        cache.warmedUp = true;
      }

      // Live advection update
      stepSmokeAdvection(safeDt * stepScale, elapsed, true);

      // 1. Deep velvet void backdrop (skipped for mix layers & custom photo/video backgrounds)
      if (colorOffset === 0 && !hasCustomBackdrop) {
        const bgAlpha = mixCount > 0 ? 0.56 : 1;
        ctx.fillStyle = `rgba(2, 2, 5, ${bgAlpha})`;
        ctx.fillRect(0, 0, width, height);

        // Ultra-subtle ambient inner-ring glow halo matching smoke colors
        const eyeR = cache.eyeRadiusFrac * minDim * cache.scaleMult * 0.94;
        const outerGlowR = (cache.eyeRadiusFrac + cache.ringWidthFrac * 1.45) * minDim * cache.scaleMult * 0.96;
        const amb = ctx.createRadialGradient(width * 0.5, height * 0.5, eyeR * 0.5, width * 0.5, height * 0.5, outerGlowR);
        amb.addColorStop(0, `rgba(0, 0, 0, 0)`);
        amb.addColorStop(0.36, `hsla(${hueA.toFixed(1)}, ${satBase.toFixed(0)}%, 22%, ${(0.14 * bgAlpha * vibrancy).toFixed(3)})`);
        amb.addColorStop(0.62, `hsla(${hueB.toFixed(1)}, ${satBase.toFixed(0)}%, 20%, ${(0.12 * bgAlpha * vibrancy).toFixed(3)})`);
        amb.addColorStop(1, `rgba(2, 2, 5, 0)`);
        ctx.fillStyle = amb;
        ctx.beginPath();
        ctx.arc(width * 0.5, height * 0.5, outerGlowR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Composite velvety offscreen magic smoke buffer in additive 'lighter' light
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, 0.96 * layerAlpha * (0.92 + smoothBass * 0.14 * dyn));
      const zoomPulse = 1 + smoothBass * 0.032 * dyn;
      const drawW = width * zoomPulse;
      const drawH = height * zoomPulse;
      ctx.drawImage(
        smokeCanvas,
        (width - drawW) * 0.5,
        (height - drawH) * 0.5,
        drawW,
        drawH
      );

      // Second subtle rotated echo layer intensifies braided translucent silk-smoke richness!
      ctx.globalAlpha = Math.min(0.55, 0.34 * layerAlpha * vibrancy);
      ctx.translate(width * 0.5, height * 0.5);
      ctx.rotate(Math.sin(elapsed * 0.18) * 0.08 * cache.swirlDir + 0.16 * cache.swirlDir);
      ctx.scale(1.03, 1.03);
      ctx.drawImage(smokeCanvas, -width * 0.5, -height * 0.5, width, height);
      ctx.restore();

      // 3. Soft dark velvet abyss eye (preserves dramatic circular center void just like reference!)
      if (colorOffset === 0 && !hasCustomBackdrop) {
        const eyeR = cache.eyeRadiusFrac * minDim * cache.scaleMult * 0.78 * (1 + smoothBass * 0.04 * dyn);
        const eyeMask = ctx.createRadialGradient(width * 0.5, height * 0.5, eyeR * 0.18, width * 0.5, height * 0.5, eyeR * 1.15);
        eyeMask.addColorStop(0, 'rgba(1, 1, 4, 0.86)');
        eyeMask.addColorStop(0.55, 'rgba(1, 1, 4, 0.42)');
        eyeMask.addColorStop(1, 'rgba(1, 1, 4, 0)');
        ctx.fillStyle = eyeMask;
        ctx.beginPath();
        ctx.arc(width * 0.5, height * 0.5, eyeR * 1.15, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Crisp twinkling enchanted stardust sparkles & micro-flares inside the swirling mist!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sparkleCount = Math.min(cache.sparkles.length, Math.max(54, Math.round(cache.sparkles.length * (0.68 + den * 0.32))));
      const spUnitR = Math.min(width, height) * 0.94 * cache.scaleMult * (1 + smoothBass * 0.03 * dyn);
      const spCx = width * 0.5;
      const spCy = height * 0.5;
      const spHues = [hueA, hueB, hueMix];
      const sparkBoost = 1 + smoothHigh * 0.85 * dyn + Math.min(0.8, beatImpulse * 0.55);

      for (let i = 0; i < sparkleCount; i++) {
        const sp = cache.sparkles[i];
        sp.angle += sp.angSpeed * safeDt * stepScale * (0.75 + cache.speedMult * 0.45);
        const wobbleR = sp.radius + Math.sin(elapsed * 0.9 + sp.twinklePhase) * 0.018;
        const sx = spCx + Math.cos(sp.angle) * wobbleR * spUnitR;
        const sy = spCy + Math.sin(sp.angle) * wobbleR * spUnitR;
        const tw = Math.pow(0.5 + 0.5 * Math.sin(elapsed * sp.twinkleSpeed + sp.twinklePhase), 1.8);
        const sAlpha = Math.min(1, sp.alpha * (0.28 + tw * 0.72) * sparkBoost * layerAlpha * Math.min(1.15, vibrancy));
        if (sAlpha < 0.05) continue;

        const r = Math.max(0.65, sp.size * lineScale * (0.65 + tw * 0.65));
        const sh = spHues[sp.colorGroup];
        if (sp.isStar && tw > 0.42) {
          drawHexNodeFlare(ctx, sx, sy, r * 0.95, sh, satBase, sAlpha, lineScale * 0.85);
        } else {
          ctx.fillStyle = `hsla(${hexWrapHue(sh).toFixed(1)}, ${isMono ? 4 : 38}%, 94%, ${sAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    ctx.restore();
  };

  if (effectiveOverlay === 'visualizer') {
    // Render secondary mixed layers behind primary layer for rich multi-theme compositions
    const mixLayers = dna.mixLayers ?? [];
    if (mixLayers.length > 0) {
      drawThemeLayer(mixLayers[0], 0.44, 0.62, 1, 35);
    }
    if (mixLayers.length > 1) {
      drawThemeLayer(mixLayers[1], 0.28, 0.52, 2, -45);
    }

    // Render primary visualizer theme on top
    drawThemeLayer(primaryMode, 1.0, 1.0, 0, 0);
  }

  // Shared audio metrics for reactive studio frame & recording overlays
  const rawEnergyNorm = Math.max(
    0,
    Math.min(1, (smoothBass * 0.52 + smoothMid * 0.33 + smoothHigh * 0.15 - 0.11) / 0.48)
  );
  const intenseBoost = Math.pow(rawEnergyNorm, 1.7);
  const beatKick = Math.max(0, smoothBass - prevBass) * 2.8;
  const melodyIntensity = playing
    ? Math.min(1, rawEnergyNorm * 0.58 + intenseBoost * 0.34 + beatKick * 0.5)
    : 0.12;
  sim.songHue =
    (sim.songHue + (playing ? 0.3 + rawEnergyNorm * 0.55 + intenseBoost * 0.45 : 0.1) * stepScale) %
    360;
  const songHue = sim.songHue;

  const drawFramedMediaWithContour = (
    frame: StudioFrameState,
    source: CanvasImageSource | null,
    srcW: number,
    srcH: number,
    showOverlay: boolean,
    opacityMult = 1,
    rotTarget: FrameRotationTarget = 'none'
  ) => {
    const { rx, ry } = getStudioShapeRadii(
      frame.shape,
      frame.baseSize,
      frame.scaleX,
      frame.scaleY
    );
    const audioScale = 1 + smoothBass * (0.04 + intenseBoost * 0.055);
    const drawRx = rx * audioScale;
    const drawRy = ry * audioScale;
    const innerRot =
      rotTarget === 'frame-only'
        ? -frame.rotation
        : rotTarget === 'media-only'
        ? frame.mediaRotation ?? 0
        : 0;

    const isSoftFade = frame.fxMode === 'soft_fade';

    ctx.save();
    ctx.globalAlpha = opacityMult;
    ctx.translate(frame.cx, frame.cy);
    ctx.rotate(frame.rotation);

    if (isSoftFade && typeof document !== 'undefined') {
      const m = ctx.getTransform();
      const tScale = Math.max(
        1,
        Math.min(3, Math.min(Math.hypot(m.a, m.b) || 1, Math.hypot(m.c, m.d) || 1))
      );
      const pad = 4;
      const bufLogicalW = Math.ceil((drawRx + pad) * 2);
      const bufLogicalH = Math.ceil((drawRy + pad) * 2);
      const bufPxW = Math.max(16, Math.ceil(bufLogicalW * tScale));
      const bufPxH = Math.max(16, Math.ceil(bufLogicalH * tScale));

      if (!sim.softFrameCanvas) {
        sim.softFrameCanvas = document.createElement('canvas');
      }
      if (!sim.softMaskCanvas) {
        sim.softMaskCanvas = document.createElement('canvas');
      }
      const softCanvas = sim.softFrameCanvas;
      const maskCanvas = sim.softMaskCanvas;
      if (softCanvas.width !== bufPxW || softCanvas.height !== bufPxH) {
        softCanvas.width = bufPxW;
        softCanvas.height = bufPxH;
      }
      if (maskCanvas.width !== bufPxW || maskCanvas.height !== bufPxH) {
        maskCanvas.width = bufPxW;
        maskCanvas.height = bufPxH;
      }

      const softCtx = softCanvas.getContext('2d');
      const maskCtx = maskCanvas.getContext('2d');
      if (softCtx && maskCtx) {
        // 1. Draw media unclipped into offscreen frame canvas
        softCtx.setTransform(1, 0, 0, 1, 0, 0);
        softCtx.clearRect(0, 0, bufPxW, bufPxH);
        softCtx.save();
        softCtx.globalCompositeOperation = 'source-over';
        softCtx.translate(bufPxW * 0.5, bufPxH * 0.5);
        softCtx.scale(tScale, tScale);
        const hasFrameOrTransMedia = Boolean(
          (source && srcW > 0 && srcH > 0) ||
            (mediaTransition?.prevSource &&
              mediaTransition.prevWidth > 0 &&
              mediaTransition.prevHeight > 0)
        );
        if (hasFrameOrTransMedia) {
          if (Math.abs(innerRot) > 0.0001) {
            softCtx.rotate(innerRot);
            const diagR = Math.hypot(drawRx, drawRy);
            drawMediaCoverWithTransition(
              softCtx,
              source,
              srcW,
              srcH,
              diagR,
              diagR,
              mediaTransition,
              sim.transScratch,
              prefersReducedMotion
            );
          } else {
            drawMediaCoverWithTransition(
              softCtx,
              source,
              srcW,
              srcH,
              drawRx,
              drawRy,
              mediaTransition,
              sim.transScratch,
              prefersReducedMotion
            );
          }
        } else {
          const fallbackGrad = softCtx.createRadialGradient(
            0,
            0,
            8,
            0,
            0,
            Math.max(drawRx, drawRy)
          );
          fallbackGrad.addColorStop(0, hsla(palette[0], hueShift, 0.85));
          fallbackGrad.addColorStop(1, '#09090f');
          softCtx.fillStyle = fallbackGrad;
          softCtx.fillRect(-drawRx, -drawRy, drawRx * 2, drawRy * 2);
        }
        softCtx.restore();

        // 2. Build smooth feathered alpha mask matching the active frame shape
        maskCtx.setTransform(1, 0, 0, 1, 0, 0);
        maskCtx.clearRect(0, 0, bufPxW, bufPxH);
        maskCtx.save();
        maskCtx.globalCompositeOperation = 'source-over';
        maskCtx.translate(bufPxW * 0.5, bufPxH * 0.5);
        maskCtx.scale(tScale, tScale);
        if (frame.shape === 'circle') {
          const safeRx = Math.max(2, drawRx);
          maskCtx.save();
          maskCtx.scale(1, Math.max(0.1, drawRy) / safeRx);
          const radGrad = maskCtx.createRadialGradient(0, 0, safeRx * 0.42, 0, 0, safeRx);
          radGrad.addColorStop(0, 'rgba(0,0,0,1)');
          radGrad.addColorStop(0.32, 'rgba(0,0,0,0.94)');
          radGrad.addColorStop(0.62, 'rgba(0,0,0,0.56)');
          radGrad.addColorStop(0.84, 'rgba(0,0,0,0.18)');
          radGrad.addColorStop(1, 'rgba(0,0,0,0)');
          maskCtx.fillStyle = radGrad;
          maskCtx.beginPath();
          maskCtx.arc(0, 0, safeRx, 0, Math.PI * 2);
          maskCtx.fill();
          maskCtx.restore();
        } else {
          const steps = 20;
          maskCtx.fillStyle = '#000000';
          for (let sIdx = 0; sIdx < steps; sIdx++) {
            const t = sIdx / (steps - 1);
            const scale = 1.0 - t * 0.48;
            maskCtx.globalAlpha = 0.024 + t * 0.14;
            traceStudioFramePath(maskCtx, frame.shape, drawRx * scale, drawRy * scale);
            maskCtx.fill();
          }
          maskCtx.globalAlpha = 1;
          traceStudioFramePath(maskCtx, frame.shape, drawRx * 0.5, drawRy * 0.5);
          maskCtx.fill();
        }
        maskCtx.restore();

        // 3. Apply feathered alpha mask cleanly via destination-in
        softCtx.save();
        softCtx.setTransform(1, 0, 0, 1, 0, 0);
        softCtx.globalCompositeOperation = 'destination-in';
        softCtx.drawImage(maskCanvas, 0, 0);
        softCtx.restore();

        ctx.drawImage(
          softCanvas,
          -bufLogicalW * 0.5,
          -bufLogicalH * 0.5,
          bufLogicalW,
          bufLogicalH
        );
      }
    } else {
      traceStudioFramePath(ctx, frame.shape, drawRx, drawRy);
      ctx.save();
      ctx.clip();

      const hasFrameOrTransMedia = Boolean(
        (source && srcW > 0 && srcH > 0) ||
          (mediaTransition?.prevSource &&
            mediaTransition.prevWidth > 0 &&
            mediaTransition.prevHeight > 0)
      );
      if (hasFrameOrTransMedia) {
        if (Math.abs(innerRot) > 0.0001) {
          ctx.rotate(innerRot);
          const diagR = Math.hypot(drawRx, drawRy);
          drawMediaCoverWithTransition(
            ctx,
            source,
            srcW,
            srcH,
            diagR,
            diagR,
            mediaTransition,
            sim.transScratch,
            prefersReducedMotion
          );
        } else {
          drawMediaCoverWithTransition(
            ctx,
            source,
            srcW,
            srcH,
            drawRx,
            drawRy,
            mediaTransition,
            sim.transScratch,
            prefersReducedMotion
          );
        }
      } else {
        const fallbackGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, Math.max(drawRx, drawRy));
        fallbackGrad.addColorStop(0, hsla(palette[0], hueShift, 0.85));
        fallbackGrad.addColorStop(1, '#09090f');
        ctx.fillStyle = fallbackGrad;
        ctx.fillRect(-drawRx, -drawRy, drawRx * 2, drawRy * 2);
      }

      // Subtle studio edge vignette inside geometric clip
      const innerShade = ctx.createRadialGradient(
        0,
        0,
        Math.min(drawRx, drawRy) * 0.45,
        0,
        0,
        Math.max(drawRx, drawRy)
      );
      innerShade.addColorStop(0, 'rgba(0,0,0,0)');
      innerShade.addColorStop(1, 'rgba(5,5,10,0.28)');
      ctx.fillStyle = innerShade;
      ctx.fillRect(-drawRx, -drawRy, drawRx * 2, drawRy * 2);
      ctx.restore();
    }

    if (showOverlay) {
      drawStudioEditOverlay(ctx, drawRx, drawRy);
    }
    ctx.restore();

    if (!isSoftFade) {
      // Reactive neon contour synced on exact same HTML5 canvas
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      renderOrbFxFrame({
        ctx,
        fxState: frame.fxState,
        fxMode: frame.fxMode,
        shape: frame.shape,
        orbIndex: 0,
        isActive: true,
        cx: frame.cx,
        cy: frame.cy,
        vx: frame.vx,
        vy: frame.vy,
        radius: drawRx,
        radiusY: drawRy,
        rotRad: frame.rotation,
        phase: frame.phase,
        deform: 0,
        impactAngleRad: 0,
        songHue,
        melodyIntensity,
        energyNorm: rawEnergyNorm,
        intenseBoost,
        beatKick,
        smoothBass,
        smoothHigh,
        freqBuf: freqData,
        playing,
        layeredBg: layeredNow,
        frameCounter: sim.frameCounter,
        opacityMult,
        stepScale,
      });
      ctx.restore();
    }

    if (coverCaptionTitle && coverCaptionTitle.trim()) {
      const titleRaw = coverCaptionTitle.trim();
      const artistRaw = coverCaptionArtist?.trim() || '';
      const frameSpanY =
        rotTarget === 'frame-only' || rotTarget === 'both'
          ? Math.max(drawRx, drawRy) * 1.04
          : drawRy;
      const gap = Math.max(12, Math.min(22, Math.min(drawRx, drawRy) * 0.16));
      const titleFontSize = Math.round(Math.max(12, Math.min(20, Math.min(width, height) * 0.028)));
      const artistFontSize = Math.round(Math.max(10, titleFontSize * 0.78));
      const maxTextW = Math.max(120, Math.min(width - 44, Math.max(220, drawRx * 2.55)));

      const trimToWidth = (text: string, font: string, maxW: number): string => {
        ctx.font = font;
        if (ctx.measureText(text).width <= maxW) return text;
        let end = text.length;
        while (end > 1 && ctx.measureText(`${text.slice(0, end)}…`).width > maxW) {
          end -= 1;
        }
        return `${text.slice(0, Math.max(1, end))}…`;
      };

      const titleFont = `700 ${titleFontSize}px Inter, system-ui, -apple-system, sans-serif`;
      const artistFont = `500 ${artistFontSize}px Inter, system-ui, -apple-system, sans-serif`;
      const titleText = trimToWidth(titleRaw, titleFont, maxTextW);
      const artistText = artistRaw ? trimToWidth(artistRaw, artistFont, maxTextW) : '';

      ctx.save();
      ctx.globalAlpha = opacityMult;
      ctx.font = titleFont;
      const titleW = ctx.measureText(titleText).width;
      let artistW = 0;
      if (artistText) {
        ctx.font = artistFont;
        artistW = ctx.measureText(artistText).width;
      }

      const padX = Math.round(titleFontSize * 0.9);
      const padY = Math.round(titleFontSize * 0.45);
      const lineGap = artistText ? Math.round(titleFontSize * 0.25) : 0;
      const boxW = Math.min(width - 20, Math.max(titleW, artistW) + padX * 2);
      const boxH = padY * 2 + titleFontSize + (artistText ? lineGap + artistFontSize : 0);
      const boxCenterX = Math.max(boxW * 0.5 + 10, Math.min(width - boxW * 0.5 - 10, frame.cx));
      let boxTopY = frame.cy + frameSpanY + gap;
      if (boxTopY + boxH > height - 14) {
        const aboveY = frame.cy - frameSpanY - gap - boxH;
        boxTopY = aboveY >= 14 ? aboveY : Math.max(14, height - boxH - 14);
      }
      const boxLeftX = boxCenterX - boxW * 0.5;
      const cornerR = Math.min(16, boxH * 0.36);

      ctx.beginPath();
      ctx.moveTo(boxLeftX + cornerR, boxTopY);
      ctx.lineTo(boxLeftX + boxW - cornerR, boxTopY);
      ctx.quadraticCurveTo(boxLeftX + boxW, boxTopY, boxLeftX + boxW, boxTopY + cornerR);
      ctx.lineTo(boxLeftX + boxW, boxTopY + boxH - cornerR);
      ctx.quadraticCurveTo(boxLeftX + boxW, boxTopY + boxH, boxLeftX + boxW - cornerR, boxTopY + boxH);
      ctx.lineTo(boxLeftX + cornerR, boxTopY + boxH);
      ctx.quadraticCurveTo(boxLeftX, boxTopY + boxH, boxLeftX, boxTopY + boxH - cornerR);
      ctx.lineTo(boxLeftX, boxTopY + cornerR);
      ctx.quadraticCurveTo(boxLeftX, boxTopY, boxLeftX + cornerR, boxTopY);
      ctx.closePath();

      ctx.fillStyle = 'rgba(8, 9, 16, 0.64)';
      ctx.fill();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = hsla(palette[0], hueShift, 0.42, 12, 16);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.97)';
      ctx.font = titleFont;
      ctx.fillText(titleText, boxCenterX, boxTopY + padY);

      if (artistText) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.84)';
        ctx.font = artistFont;
        ctx.fillText(artistText, boxCenterX, boxTopY + padY + titleFontSize + lineGap);
      }
      ctx.restore();
    }
  };

  const advanceFrameDrift = (frame: StudioFrameState) => {
    const driftSpeed =
      (0.45 + smoothBass * 0.85) * (prefersReducedMotion ? 0.4 : 1) * stepScale;
    frame.vx += Math.sin(frame.phase * 0.65) * 0.008 * stepScale;
    frame.vy += Math.cos(frame.phase * 0.78) * 0.008 * stepScale;
    const vMag = Math.hypot(frame.vx, frame.vy) || 0.01;
    const targetV = 0.52 + intenseBoost * 0.38;
    const nextV = vMag + (targetV - vMag) * (1 - Math.pow(0.96, stepScale));
    frame.vx = (frame.vx / vMag) * nextV;
    frame.vy = (frame.vy / vMag) * nextV;

    frame.cx += frame.vx * driftSpeed;
    frame.cy += frame.vy * driftSpeed;

    const { rx, ry } = getStudioShapeRadii(
      frame.shape,
      frame.baseSize,
      frame.scaleX,
      frame.scaleY
    );
    const marginX = Math.min(width * 0.36, rx + 22);
    const minY = Math.min(height * 0.42, 74 + ry);
    const maxY = Math.max(minY + 10, height - 92 - ry);

    if (frame.cx < marginX) {
      frame.cx = marginX;
      frame.vx = Math.abs(frame.vx);
    } else if (frame.cx > width - marginX) {
      frame.cx = width - marginX;
      frame.vx = -Math.abs(frame.vx);
    }
    if (frame.cy < minY) {
      frame.cy = minY;
      frame.vy = Math.abs(frame.vy);
    } else if (frame.cy > maxY) {
      frame.cy = maxY;
      frame.vy = -Math.abs(frame.vy);
    }
  };

  if (inStudio) {
    const activeFrame = studioFrame ?? createInitialStudioFrame(width, height);
    activeFrame.phase += ((playing ? 0.014 : 0.006) + smoothBass * 0.025) * stepScale;

    if (!isEditingStudioFrame) {
      const rotDelta = (0.0065 + smoothMid * 0.01) * stepScale;
      if (frameRotationTarget === 'frame-only' || frameRotationTarget === 'both') {
        activeFrame.rotation += rotDelta;
      } else if (frameRotationTarget === 'media-only') {
        activeFrame.mediaRotation = (activeFrame.mediaRotation ?? 0) + rotDelta;
      }

      if (frameMotion === 'floating') {
        advanceFrameDrift(activeFrame);
      }
    }

    drawFramedMediaWithContour(
      activeFrame,
      mediaSource,
      mediaWidth,
      mediaHeight,
      showStudioOverlay && !recordingNow,
      1,
      frameRotationTarget
    );
  } else if (effectiveOverlay === 'orb-only' || recordingNow || armedNow) {
    if (orbSnapshots && orbSnapshots.length > 0) {
      if (recordingNow) {
        const vw = Math.max(1, orbViewportWidth || width);
        const vh = Math.max(1, orbViewportHeight || height);
        const uniformScale = armedNow ? Math.min(width / vw, height / vh) : 1;

        for (let i = 0; i < orbSnapshots.length; i++) {
          const snap = orbSnapshots[i];

          if (advanceOrbPhysics) {
            snap.phase += (0.015 + smoothBass * 0.025) * stepScale;
            snap.rotRad += 0.006 * stepScale * (i % 2 === 0 ? 1 : -1);
            const speedBoost = (0.7 + smoothBass * 0.9) * stepScale;
            snap.cx += snap.vx * speedBoost;
            snap.cy += snap.vy * speedBoost;
            const pad = snap.radius + 16;
            if (snap.cx < pad) {
              snap.cx = pad;
              snap.vx = Math.abs(snap.vx);
            } else if (snap.cx > vw - pad) {
              snap.cx = vw - pad;
              snap.vx = -Math.abs(snap.vx);
            }
            if (snap.cy < pad) {
              snap.cy = pad;
              snap.vy = Math.abs(snap.vy);
            } else if (snap.cy > vh - pad) {
              snap.cy = vh - pad;
              snap.vy = -Math.abs(snap.vy);
            }
          }

          const resolved = resolveOrbImage ? resolveOrbImage(snap.coverSrc) : null;
          const orbImg = resolved?.img ?? null;
          const ok = Boolean(resolved?.ok && orbImg);
          const scx = armedNow ? width * 0.5 + (snap.cx - vw * 0.5) * uniformScale : snap.cx;
          const scy = armedNow ? height * 0.5 + (snap.cy - vh * 0.5) * uniformScale : snap.cy;
          const sr = snap.radius * (armedNow ? Math.max(uniformScale, 0.52) : 1);

          ctx.save();
          ctx.globalAlpha = snap.opacity;
          ctx.translate(scx, scy);
          ctx.rotate(snap.rotRad);
          traceStudioFramePath(ctx, snap.shape, sr, sr);
          ctx.save();
          ctx.clip();
          if (ok && orbImg) {
            drawMediaCover(ctx, orbImg, orbImg.naturalWidth, orbImg.naturalHeight, sr, sr);
          }
          ctx.restore();
          ctx.restore();

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          renderOrbFxFrame({
            ctx,
            fxState: snap.fxState,
            fxMode: snap.fxMode,
            shape: snap.shape,
            orbIndex: i,
            isActive: snap.isActive,
            cx: scx,
            cy: scy,
            vx: snap.vx * uniformScale,
            vy: snap.vy * uniformScale,
            radius: sr,
            rotRad: snap.rotRad,
            phase: snap.phase,
            deform: snap.deform,
            impactAngleRad: snap.impactAngleRad,
            songHue,
            melodyIntensity,
            energyNorm: rawEnergyNorm,
            intenseBoost,
            beatKick,
            smoothBass,
            smoothHigh,
            freqBuf: freqData,
            playing,
            layeredBg: layeredNow,
            frameCounter: sim.frameCounter,
            opacityMult: snap.opacity,
            stepScale,
          });
          ctx.restore();
        }
      }
    } else if (effectiveOverlay === 'orb-only' || !skipFallbackCenterOrb) {
      // Floating track orb (for 'orb-only' over clean video/photo) or centered cover orb for standard recording
      const recFrame = studioFrame ?? createInitialStudioFrame(width, height);
      recFrame.phase += (0.015 + smoothBass * 0.025) * stepScale;
      if (effectiveOverlay === 'orb-only' || frameMotion === 'floating') {
        advanceFrameDrift(recFrame);
      } else {
        recFrame.cx = anchorX;
        recFrame.cy = anchorY;
      }
      const rotDelta = (0.0065 + smoothMid * 0.01) * stepScale;
      if (frameRotationTarget === 'frame-only' || frameRotationTarget === 'both') {
        recFrame.rotation += rotDelta;
      } else if (frameRotationTarget === 'media-only') {
        recFrame.mediaRotation = (recFrame.mediaRotation ?? 0) + rotDelta;
      }

      const orbCoverResolved = resolveOrbImage ? resolveOrbImage(DEFAULT_COVER_IMAGE) : null;
      const drawSource = mediaSource ?? (orbCoverResolved?.ok ? orbCoverResolved.img : null);
      const drawW = mediaSource
        ? mediaWidth
        : orbCoverResolved?.ok
        ? orbCoverResolved.img.naturalWidth
        : 0;
      const drawH = mediaSource
        ? mediaHeight
        : orbCoverResolved?.ok
        ? orbCoverResolved.img.naturalHeight
        : 0;

      drawFramedMediaWithContour(
        recFrame,
        drawSource,
        drawW,
        drawH,
        false,
        1,
        frameRotationTarget
      );
    }
  }
}
