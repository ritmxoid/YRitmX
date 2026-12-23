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

type MandalaArchetype =
  | 'sacred-facets'
  | 'cosmic-lotus'
  | 'aurora-lotus'
  | 'neon-polygram'
  | 'celestial-web'
  | 'rose-torus'
  | 'chromatic-wheel';

type MandalaLayerKind =
  | 'seed-web'
  | 'faceted-wedges'
  | 'lotus-petals'
  | 'star-polygon'
  | 'chord-web'
  | 'torus-loops'
  | 'chromatic-frames'
  | 'chromatic-wedges'
  | 'ray-burst';

interface MandalaLayer {
  kind: MandalaLayerKind;
  symmetry: number;
  innerR: number;
  outerR: number;
  rotSpeed: number;
  rotDir: 1 | -1;
  phaseOffset: number;
  swayAmp: number;
  swaySpeed: number;
  bloomAmp: number;
  breathSpeed: number;
  breathPhase: number;
  hueShiftLocal: number;
  hueSpread: number;
  strokeWidth: number;
  fillAlpha: number;
  petalShape: 0 | 1 | 2 | 3; // 0: lotus, 1: pointed flame, 2: wide rounded, 3: crystal spear
  stepSkip: number;
  subRings: number;
  hasFlares: boolean;
  hasOutline: boolean;
  useChromatic: boolean;
  useGoldAccent: boolean;
  additive: boolean;
}

interface MandalaStar {
  angle: number;
  radius: number;
  angSpeed: number;
  size: number;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
  hueOffset: number;
  isCross: boolean;
  isOutside: boolean;
}

type MandalaRimKind = 'golden-halo' | 'beaded-pearl' | 'truss-wheel' | 'halo-nodes' | 'none';

interface MandalaCache {
  seedKey: number;
  archetype: MandalaArchetype;
  baseSym: number;
  globalScale: number;
  globalRotSpeed: number;
  globalRotDir: 1 | -1;
  breathSpeed: number;
  breathAmp: number;
  hueBase: number;
  hueDriftRate: number;
  huePaletteMode: 0 | 1 | 2; // 0: archetype signature, 1: vivid rainbow/spectrum, 2: randomized triad
  triadSpreadA: number;
  triadSpreadB: number;
  splitBgAngle: number;
  rimKind: MandalaRimKind;
  secondaryRimKind: MandalaRimKind;
  rimRadius: number;
  rimRotSpeed: number;
  rimRotDir: 1 | -1;
  coreStyle: 0 | 1 | 2; // 0: blazing sun jewel, 1: lotus rosette, 2: sacred prism star
  coreRadius: number;
  layers: MandalaLayer[];
  stars: MandalaStar[];
  simTime: number;
  orbitPlanets: Array<{
    angle: number;
    radius: number;
    size: number;
    hueOffset: number;
    angSpeed: number;
  }>;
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
  mandalaCaches?: Record<number, MandalaCache>;
  geomZenCaches?: Record<number, GeometricZenCache>;
  laserFireCaches?: Record<number, LaserFireCache>;
  cosmicWindCaches?: Record<number, CosmicWindCache>;
  photonDanceCaches?: Record<number, PhotonDanceCache>;
  electroSpiralCaches?: Record<number, ElectroSpiralCache>;
  radiantRingsCaches?: Record<number, RadiantRingsCache>;
}

type ElectroSpiralArchetype =
  | 'eq-vortex'
  | 'cyber-corridor'
  | 'arc-turbine'
  | 'event-horizon'
  | 'plasma-funnel'
  | 'glass-helix'
  | 'fractal-bloom';

interface SpiralArcSeg {
  ring: number;
  startAngle: number;
  span: number;
  speed: number;
  width: number;
  colorSlot: number;
  phase: number;
}

interface SpiralWarpStreak {
  angle: number;
  zOffset: number;
  len: number;
  speed: number;
  colorSlot: number;
  phase: number;
}

interface ElectroSpiralCache {
  seedKey: number;
  playlist: ElectroSpiralArchetype[];
  morphPeriodSec: number;
  morphTransFrac: number;
  paletteMood: 0 | 1 | 2 | 3;
  hueBaseOffset: number;
  hueDriftRate: number;
  scaleMult: number;
  spinDir: 1 | -1;
  travelDir: 1 | -1;
  flipPeriodSec: number;
  evertPeriodSec: number;
  speedIterations: number[];
  speedPeriodSec: number;
  sides: number;
  armCount: number;
  densityMult: number;
  arcs: SpiralArcSeg[];
  streaks: SpiralWarpStreak[];
  ribbonSeeds: number[];
  flarePeriodSec: number;
  flareIntensity: number;
  armWidthSeeds: number[];
  splashDrops: Array<{
    angle: number;
    z0: number;
    size: number;
    speed: number;
    colorSlot: number;
    stretch: number;
    phase: number;
  }>;
  simTime: number;
  warpDist: number;
  spinAngle: number;
  smoothedWave: Float32Array;
  smoothedFreq: Float32Array;
  prevEnergy: number;
  surgePulse: number;
}

type RadiantRingsArchetype =
  | 'tilted-orbit'
  | 'violet-nova'
  | 'cyber-hud'
  | 'circuit-tunnel'
  | 'data-vortex'
  | 'curved-portal'
  | 'mirror-rings';

interface RadiantRingArc {
  ring: number;
  startAngle: number;
  span: number;
  speed: number;
  width: number;
  colorSlot: number;
  phase: number;
  hasBead: boolean;
}

interface RadiantRingDash {
  angle: number;
  zOffset: number;
  len: number;
  speed: number;
  width: number;
  colorSlot: number;
  phase: number;
}

interface RadiantRingsCache {
  seedKey: number;
  playlist: RadiantRingsArchetype[];
  morphPeriodSec: number;
  morphTransFrac: number;
  paletteMood: 0 | 1 | 2 | 3;
  hueBaseOffset: number;
  hueDriftRate: number;
  scaleMult: number;
  tiltAngle: number;
  ovalAspect: number;
  spinDir: 1 | -1;
  travelDir: 1 | -1;
  flipPeriodSec: number;
  evertPeriodSec: number;
  speedIterations: number[];
  speedPeriodSec: number;
  densityMult: number;
  arcs: RadiantRingArc[];
  dashes: RadiantRingDash[];
  circuitSeeds: number[];
  simTime: number;
  warpDist: number;
  spinAngle: number;
  smoothedWave: Float32Array;
  smoothedFreq: Float32Array;
  prevEnergy: number;
  ringPulse: number;
}

type PhotonDanceArchetype =
  | 'prism-stream'
  | 'glass-tubes'
  | 'fiber-burst'
  | 'bokeh-strings'
  | 'silk-aurora'
  | 'photon-nexus'
  | 'solar-bridge';

interface PhotonOrbItem {
  u: number;
  v: number;
  radius: number;
  speed: number;
  phase: number;
  depth: number;
  colorSlot: number;
}

interface PhotonRayItem {
  angle: number;
  lenMult: number;
  curveAmp: number;
  width: number;
  phase: number;
  colorSlot: number;
  speed: number;
}

interface PhotonDanceCache {
  seedKey: number;
  playlist: PhotonDanceArchetype[];
  morphPeriodSec: number;
  morphTransFrac: number;
  paletteMood: 0 | 1 | 2 | 3;
  hueBaseOffset: number;
  hueDriftRate: number;
  centerX: number;
  centerY: number;
  scaleMult: number;
  tiltAngle: number;
  flowSpeed: number;
  flowDir: 1 | -1;
  densityMult: number;
  flickerRate: number;
  orbs: PhotonOrbItem[];
  rays: PhotonRayItem[];
  ribbonSeeds: number[];
  simTime: number;
  smoothedWave: Float32Array;
  smoothedFreq: Float32Array;
  prevEnergy: number;
  photonPulse: number;
}

type CosmicWindArchetype =
  | 'tri-lattice'
  | 'dotted-silk'
  | 'glass-ribbons'
  | 'harmonic-threads'
  | 'bokeh-stream'
  | 'starlight-chords'
  | 'pulse-rains';

interface CosmicWindRainStem {
  u: number;
  heightMult: number;
  phase: number;
  speed: number;
  size: number;
  flickerSeed: number;
}

interface CosmicWindStar {
  x: number;
  y: number;
  size: number;
  phase: number;
  speed: number;
  colorSlot: number;
  points: number;
}

interface CosmicWindBokehDash {
  lane: number;
  u0: number;
  len: number;
  speed: number;
  width: number;
  depth: number;
  colorSlot: number;
  phase: number;
}

interface CosmicWindCache {
  seedKey: number;
  playlist: CosmicWindArchetype[];
  morphPeriodSec: number;
  morphTransFrac: number;
  paletteMood: 0 | 1 | 2 | 3;
  hueBaseOffset: number;
  hueDriftRate: number;
  centerY: number;
  scaleMult: number;
  tiltAngle: number;
  windSpeed: number;
  windDir: 1 | -1;
  waveFreq: number;
  densityMult: number;
  flickerRate: number;
  showGrid: boolean;
  ribbonSeeds: number[];
  rainStems: CosmicWindRainStem[];
  stars: CosmicWindStar[];
  bokehDashes: CosmicWindBokehDash[];
  simTime: number;
  smoothedWave: Float32Array;
  smoothedFreq: Float32Array;
  prevEnergy: number;
  sparkPulse: number;
}

type LaserFireArchetype =
  | 'mirror-peaks'
  | 'curtain-hills'
  | 'aurora-mountains'
  | 'glass-pipes'
  | 'prism-city'
  | 'led-matrix'
  | 'laser-grid';

interface LaserFireCache {
  seedKey: number;
  playlist: LaserFireArchetype[];
  morphPeriodSec: number;
  morphTransFrac: number;
  paletteMood: 0 | 1 | 2 | 3; // 0: cyber horizon, 1: aurora fire, 2: prism spectrum, 3: molten laser
  hueBaseOffset: number;
  hueDriftRate: number;
  horizonY: number;
  scaleMult: number;
  waveSpeed: number;
  waveDir: 1 | -1;
  mirrorSym: boolean;
  reflectionStrength: number;
  densityMult: number;
  pipeSeeds: number[];
  splineSeeds: number[];
  simTime: number;
  smoothedBins: Float32Array;
}

type GeomZenArchetype =
  | 'bauhaus-kinetic'
  | 'patchwork-quilt'
  | 'crystal-lattice'
  | 'pastel-mosaic'
  | 'relief-hexwall'
  | 'origami-wave'
  | 'voronoi-shards';

interface GeomZenRibbon {
  xFrac: number;
  yFrac: number;
  wFrac: number;
  hFrac: number;
  angle: number;
  angSpeed: number;
  driftSpeed: number;
  driftPhase: number;
  curveAmp: number;
  kind: 0 | 1 | 2 | 3; // 0: curved arc band, 1: bold disc/donut, 2: diagonal beam, 3: crisp hairline
  colorSlot: number;
  alpha: number;
}

interface GeomZenTileMeta {
  seedA: number;
  seedB: number;
  variant: 0 | 1 | 2 | 3;
  flipSpeed: number;
  hueJitter: number;
  jitterX: number;
  jitterY: number;
  jitterPhase: number;
}

interface GeometricZenCache {
  seedKey: number;
  playlist: GeomZenArchetype[];
  morphPeriodSec: number;
  morphTransFrac: number;
  scaleMult: number;
  flowAngleBase: number;
  flowSwingAmp: number;
  flowSwingSpeed: number;
  waveSpeed: number;
  waveFreq: number;
  colorMood: 0 | 1 | 2 | 3; // 0: midcentury bauhaus, 1: sunset crystal, 2: zen pastel, 3: prism rainbow
  hueBaseOffset: number;
  hueDriftRate: number;
  gridCols: number;
  gridRows: number;
  epiX: number;
  epiY: number;
  ribbons: GeomZenRibbon[];
  tileMeta: GeomZenTileMeta[];
  simTime: number;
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

function buildMandalaCache(seedKey: number): MandalaCache {
  const rand = createHexSeededRandom(seedKey * 19.37 + 711.91);
  const archetypes: MandalaArchetype[] = [
    'sacred-facets',
    'cosmic-lotus',
    'aurora-lotus',
    'neon-polygram',
    'celestial-web',
    'rose-torus',
    'chromatic-wheel',
  ];
  const archetype = archetypes[Math.floor(rand() * archetypes.length)];

  const symPool =
    archetype === 'chromatic-wheel'
      ? [8, 12, 16]
      : archetype === 'sacred-facets' || archetype === 'celestial-web'
        ? [6, 12, 18]
        : archetype === 'rose-torus'
          ? [6, 8, 10, 12]
          : [8, 10, 12, 16];
  const baseSym = symPool[Math.floor(rand() * symPool.length)];
  const globalRotDir: 1 | -1 = rand() > 0.5 ? 1 : -1;
  const globalScale = 0.84 + rand() * 0.22;

  const layers: MandalaLayer[] = [];
  const pushLayer = (partial: Partial<MandalaLayer> & Pick<MandalaLayer, 'kind' | 'symmetry' | 'innerR' | 'outerR'>) => {
    const dir: 1 | -1 = rand() > 0.5 ? 1 : -1;
    layers.push({
      rotSpeed: 0.035 + rand() * 0.11,
      rotDir: dir,
      phaseOffset: rand() > 0.5 ? Math.PI / partial.symmetry : 0,
      swayAmp: rand() > 0.62 ? 0.04 + rand() * 0.08 : 0,
      swaySpeed: 0.25 + rand() * 0.45,
      bloomAmp: 0.035 + rand() * 0.085,
      breathSpeed: 0.42 + rand() * 0.72,
      breathPhase: rand() * Math.PI * 2,
      hueShiftLocal: (rand() - 0.5) * 70,
      hueSpread: 18 + rand() * 75,
      strokeWidth: 0.85 + rand() * 1.15,
      fillAlpha: 0.26 + rand() * 0.36,
      petalShape: (Math.floor(rand() * 4) as 0 | 1 | 2 | 3),
      stepSkip: Math.max(2, Math.floor(partial.symmetry * (0.28 + rand() * 0.2))),
      subRings: 1,
      hasFlares: rand() > 0.42,
      hasOutline: rand() > 0.35,
      useChromatic: false,
      useGoldAccent: false,
      additive: true,
      ...partial,
    });
  };

  let rimKind: MandalaRimKind = 'none';
  let secondaryRimKind: MandalaRimKind = 'none';
  let coreStyle: 0 | 1 | 2 = (Math.floor(rand() * 3) as 0 | 1 | 2);

  if (archetype === 'sacred-facets') {
    coreStyle = rand() > 0.4 ? 2 : 0;
    pushLayer({
      kind: 'seed-web',
      symmetry: baseSym,
      innerR: 0.06,
      outerR: 0.96,
      rotSpeed: 0.018 + rand() * 0.028,
      rotDir: globalRotDir,
      strokeWidth: 0.85 + rand() * 0.4,
      fillAlpha: 0.08,
      subRings: 2 + Math.floor(rand() * 2),
      hasFlares: true,
    });
    const ringCount = 3 + Math.floor(rand() * 2);
    for (let i = 0; i < ringCount; i++) {
      const r0 = 0.14 + (i / ringCount) * 0.58;
      const r1 = r0 + 0.18 + rand() * 0.12;
      pushLayer({
        kind: 'faceted-wedges',
        symmetry: i % 2 === 0 ? baseSym : Math.max(6, Math.round(baseSym * (rand() > 0.5 ? 2 : 1))),
        innerR: r0,
        outerR: Math.min(0.92, r1),
        rotSpeed: 0.028 + i * 0.014 + rand() * 0.02,
        rotDir: i % 2 === 0 ? 1 : -1,
        hueSpread: 180 + rand() * 140,
        fillAlpha: 0.34 + rand() * 0.28,
        useChromatic: true,
        hasOutline: true,
        hasFlares: i >= ringCount - 2 || rand() > 0.4,
      });
    }
    pushLayer({
      kind: 'star-polygon',
      symmetry: baseSym,
      innerR: 0.28,
      outerR: 0.88,
      rotSpeed: 0.032 + rand() * 0.04,
      rotDir: (globalRotDir * -1) as 1 | -1,
      stepSkip: Math.max(2, Math.floor(baseSym / 2) - 1),
      subRings: 2,
      strokeWidth: 0.9,
      hasFlares: true,
    });
    rimKind = rand() > 0.65 ? 'halo-nodes' : 'none';
  } else if (archetype === 'cosmic-lotus') {
    coreStyle = 1;
    pushLayer({
      kind: 'ray-burst',
      symmetry: baseSym * 2,
      innerR: 0.08,
      outerR: 0.92,
      rotSpeed: 0.025 + rand() * 0.03,
      rotDir: globalRotDir,
      fillAlpha: 0.22,
      useGoldAccent: true,
      hasFlares: false,
    });
    const petalRings = 4 + Math.floor(rand() * 2);
    for (let i = petalRings - 1; i >= 0; i--) {
      const t = i / (petalRings - 1);
      const rIn = 0.07 + t * 0.38;
      const rOut = 0.26 + t * 0.59;
      pushLayer({
        kind: 'lotus-petals',
        symmetry: i >= petalRings - 2 ? baseSym : Math.max(8, baseSym),
        innerR: rIn,
        outerR: rOut,
        rotSpeed: (0.03 + (1 - t) * 0.045) * (0.75 + rand() * 0.5),
        rotDir: i % 2 === 0 ? 1 : -1,
        petalShape: (i === 0 ? 1 : i % 2 === 0 ? 0 : 2) as 0 | 1 | 2,
        hueShiftLocal: (i - 1.5) * (58 + rand() * 25),
        fillAlpha: 0.52 + rand() * 0.26,
        bloomAmp: 0.045 + t * 0.055,
        useGoldAccent: true,
        hasOutline: true,
        additive: i < 2,
      });
    }
    rimKind = 'golden-halo';
    secondaryRimKind = rand() > 0.55 ? 'beaded-pearl' : 'none';
  } else if (archetype === 'aurora-lotus') {
    coreStyle = 1;
    pushLayer({
      kind: 'lotus-petals',
      symmetry: baseSym,
      innerR: 0.42,
      outerR: 0.87,
      rotSpeed: 0.024 + rand() * 0.022,
      rotDir: globalRotDir,
      petalShape: 2,
      hueShiftLocal: -25,
      fillAlpha: 0.44,
      bloomAmp: 0.045,
      hasOutline: true,
      additive: false,
    });
    const petalRings = 3 + Math.floor(rand() * 2);
    for (let i = petalRings - 1; i >= 0; i--) {
      const t = i / Math.max(1, petalRings - 1);
      pushLayer({
        kind: 'lotus-petals',
        symmetry: i % 2 === 0 ? baseSym * 2 : baseSym,
        innerR: 0.06 + t * 0.28,
        outerR: 0.28 + t * 0.44,
        rotSpeed: 0.032 + (1 - t) * 0.032,
        rotDir: i % 2 === 0 ? -1 : 1,
        petalShape: (i === 0 ? 0 : 1) as 0 | 1,
        hueShiftLocal: i === 0 ? 32 : -18 - i * 24,
        fillAlpha: 0.55 + rand() * 0.22,
        bloomAmp: 0.055 + t * 0.04,
        hasOutline: true,
        additive: i === 0,
      });
    }
    rimKind = 'beaded-pearl';
    secondaryRimKind = rand() > 0.6 ? 'golden-halo' : 'none';
  } else if (archetype === 'neon-polygram') {
    coreStyle = 2;
    pushLayer({
      kind: 'ray-burst',
      symmetry: baseSym * 2,
      innerR: 0.04,
      outerR: 0.96,
      rotSpeed: 0.03 + rand() * 0.04,
      rotDir: (globalRotDir * -1) as 1 | -1,
      fillAlpha: 0.14,
      hasFlares: false,
    });
    const polyRings = 4 + Math.floor(rand() * 2);
    for (let i = 0; i < polyRings; i++) {
      const rOut = 0.28 + (i / (polyRings - 1)) * 0.64;
      pushLayer({
        kind: 'star-polygon',
        symmetry: i % 2 === 0 ? baseSym : baseSym,
        innerR: rOut * 0.42,
        outerR: rOut,
        rotSpeed: (0.04 + rand() * 0.08) * (1.2 - i * 0.12),
        rotDir: i % 2 === 0 ? 1 : -1,
        stepSkip: Math.max(2, Math.min(Math.floor(baseSym / 2), 2 + (i % Math.max(2, Math.floor(baseSym / 2) - 1)))),
        subRings: 2 + (i % 2),
        strokeWidth: 1.05 + (i === polyRings - 1 ? 0.45 : 0),
        hueShiftLocal: i === 0 ? 40 : i * 72,
        hasFlares: true,
      });
    }
    pushLayer({
      kind: 'chord-web',
      symmetry: baseSym,
      innerR: 0.18,
      outerR: 0.88,
      rotSpeed: 0.025 + rand() * 0.035,
      rotDir: globalRotDir,
      stepSkip: Math.max(2, Math.floor(baseSym * 0.35)),
      strokeWidth: 0.85,
      hasFlares: true,
    });
    rimKind = rand() > 0.5 ? 'halo-nodes' : 'none';
  } else if (archetype === 'celestial-web') {
    coreStyle = 0;
    pushLayer({
      kind: 'ray-burst',
      symmetry: baseSym * 2,
      innerR: 0.05,
      outerR: 0.96,
      rotSpeed: 0.02 + rand() * 0.025,
      rotDir: globalRotDir,
      fillAlpha: 0.16,
      useGoldAccent: true,
    });
    pushLayer({
      kind: 'chord-web',
      symmetry: baseSym,
      innerR: 0.12,
      outerR: 0.92,
      rotSpeed: 0.028 + rand() * 0.025,
      rotDir: globalRotDir,
      stepSkip: Math.max(2, Math.floor(baseSym * 0.42)),
      subRings: 2,
      strokeWidth: 1.0,
      useGoldAccent: true,
      hasFlares: true,
    });
    pushLayer({
      kind: 'star-polygon',
      symmetry: baseSym,
      innerR: 0.22,
      outerR: 0.62,
      rotSpeed: 0.045 + rand() * 0.035,
      rotDir: (globalRotDir * -1) as 1 | -1,
      stepSkip: Math.max(2, Math.floor(baseSym / 2) - 1),
      subRings: 2,
      strokeWidth: 1.15,
      useGoldAccent: true,
      hasFlares: true,
    });
    pushLayer({
      kind: 'seed-web',
      symmetry: baseSym,
      innerR: 0.24,
      outerR: 0.86,
      rotSpeed: 0.022,
      rotDir: globalRotDir,
      strokeWidth: 0.78,
      subRings: 2,
      useGoldAccent: true,
      hasFlares: false,
    });
    rimKind = 'halo-nodes';
    secondaryRimKind = rand() > 0.55 ? 'golden-halo' : 'none';
  } else if (archetype === 'rose-torus') {
    coreStyle = 2;
    const torusRings = 4 + Math.floor(rand() * 2);
    for (let i = torusRings - 1; i >= 0; i--) {
      const t = i / Math.max(1, torusRings - 1);
      pushLayer({
        kind: 'torus-loops',
        symmetry: baseSym + (i % 2 === 0 ? 0 : rand() > 0.5 ? 2 : 0),
        innerR: 0.04 + t * 0.12,
        outerR: 0.24 + t * 0.68,
        rotSpeed: (0.04 + (1 - t) * 0.06) * (0.7 + rand() * 0.55),
        rotDir: i % 2 === 0 ? 1 : -1,
        hueShiftLocal: t * 145 - 35,
        strokeWidth: 1.15 + t * 0.55,
        fillAlpha: 0.16 + (1 - t) * 0.16,
        bloomAmp: 0.04 + t * 0.04,
        hasFlares: i <= 2 || rand() > 0.45,
      });
    }
    rimKind = rand() > 0.6 ? 'golden-halo' : 'none';
  } else {
    // 'chromatic-wheel' — stained-glass rainbow geometric wheel with crisp white truss ring
    coreStyle = 1;
    pushLayer({
      kind: 'chromatic-wedges',
      symmetry: baseSym,
      innerR: 0.04,
      outerR: 0.84,
      rotSpeed: 0.032 + rand() * 0.03,
      rotDir: globalRotDir,
      fillAlpha: 0.72,
      useChromatic: true,
      hasOutline: true,
      additive: false,
    });
    const frameCount = 4 + Math.floor(rand() * 2);
    for (let i = frameCount - 1; i >= 0; i--) {
      const t = i / Math.max(1, frameCount - 1);
      pushLayer({
        kind: 'chromatic-frames',
        symmetry: i % 2 === 0 ? Math.max(4, Math.round(baseSym / 2)) : baseSym,
        innerR: 0.1 + t * 0.46,
        outerR: 0.22 + t * 0.58,
        rotSpeed: 0.038 + (1 - t) * 0.045,
        rotDir: i % 2 === 0 ? 1 : -1,
        fillAlpha: 0.66,
        useChromatic: true,
        hasOutline: true,
        additive: false,
      });
    }
    rimKind = 'truss-wheel';
  }

  // Occasional surprise cross-archetype accent so every seed feels uniquely hand-crafted!
  if (rand() > 0.58 && archetype !== 'rose-torus') {
    pushLayer({
      kind: 'torus-loops',
      symmetry: Math.max(6, Math.round(baseSym * 0.5) * 2),
      innerR: 0.12,
      outerR: 0.52 + rand() * 0.25,
      rotSpeed: 0.038 + rand() * 0.04,
      rotDir: (globalRotDir * -1) as 1 | -1,
      strokeWidth: 0.85,
      fillAlpha: 0.08,
      hasFlares: false,
    });
  }
  if (rand() > 0.62 && archetype !== 'cosmic-lotus' && archetype !== 'aurora-lotus') {
    pushLayer({
      kind: 'lotus-petals',
      symmetry: baseSym,
      innerR: 0.08,
      outerR: 0.34 + rand() * 0.18,
      rotSpeed: 0.048 + rand() * 0.04,
      rotDir: globalRotDir,
      petalShape: (Math.floor(rand() * 3) as 0 | 1 | 2),
      fillAlpha: 0.32,
      bloomAmp: 0.075,
      hasOutline: true,
      additive: true,
    });
  }

  const huePaletteMode: 0 | 1 | 2 =
    archetype === 'chromatic-wheel'
      ? 1
      : rand() < 0.66
        ? 0
        : rand() < 0.84
          ? 1
          : 2;

  const starCount = 135;
  const stars: MandalaStar[] = Array.from({ length: starCount }, (_, i) => {
    const isOutside = i % 3 === 0;
    return {
      angle: rand() * Math.PI * 2,
      radius: isOutside ? 0.84 + rand() * 0.44 : 0.12 + Math.pow(rand(), 0.78) * 0.78,
      angSpeed: (0.02 + rand() * 0.09) * (rand() > 0.3 ? globalRotDir : -globalRotDir),
      size: isOutside ? 0.9 + rand() * 1.9 : 0.65 + rand() * 1.4,
      alpha: 0.28 + rand() * 0.68,
      twinklePhase: rand() * Math.PI * 2,
      twinkleSpeed: 1.2 + rand() * 3.4,
      hueOffset: (rand() - 0.5) * 180,
      isCross: isOutside ? rand() > 0.52 : rand() > 0.84,
      isOutside,
    };
  });

  const orbitPlanets = Array.from({ length: 4 + Math.floor(rand() * 3) }, (_, i) => ({
    angle: (i / 5) * Math.PI * 2 + rand() * 0.7,
    radius: 0.98 + rand() * 0.24,
    size: 0.018 + rand() * 0.024,
    hueOffset: rand() * 360,
    angSpeed: (0.012 + rand() * 0.022) * (rand() > 0.5 ? 1 : -1),
  }));

  return {
    seedKey,
    archetype,
    baseSym,
    globalScale,
    globalRotSpeed: 0.012 + rand() * 0.028,
    globalRotDir,
    breathSpeed: 0.38 + rand() * 0.45,
    breathAmp: 0.022 + rand() * 0.032,
    hueBase: rand() * 360,
    hueDriftRate: 1.8 + rand() * 5.2,
    huePaletteMode,
    triadSpreadA: 72 + rand() * 95,
    triadSpreadB: 165 + rand() * 115,
    splitBgAngle: rand() * Math.PI * 2,
    rimKind,
    secondaryRimKind,
    rimRadius: 0.87 + rand() * 0.04,
    rimRotSpeed: 0.018 + rand() * 0.026,
    rimRotDir: (globalRotDir * -1) as 1 | -1,
    coreStyle,
    coreRadius: 0.09 + rand() * 0.055,
    layers,
    stars,
    simTime: 0,
    orbitPlanets,
  };
}

function buildGeometricZenCache(seedKey: number): GeometricZenCache {
  const rand = createHexSeededRandom(seedKey * 29.73 + 917.41);
  const allArch: GeomZenArchetype[] = [
    'bauhaus-kinetic',
    'patchwork-quilt',
    'crystal-lattice',
    'pastel-mosaic',
    'relief-hexwall',
    'origami-wave',
    'voronoi-shards',
  ];
  // Fisher-Yates shuffle, then pick mostly 1 form for the whole track (65%), sometimes 2-3 (23%), rarely all 7 (12%)
  const shuffled = allArch.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }
  const seqRoll = rand();
  const pickCount = seqRoll < 0.65 ? 1 : seqRoll < 0.88 ? (rand() > 0.5 ? 2 : 3) : shuffled.length;
  const playlist = shuffled.slice(0, pickCount);

  const gridCols = 14 + Math.floor(rand() * 7);
  const gridRows = 9 + Math.floor(rand() * 5);
  const maxMeta = Math.max(480, (gridCols + 4) * (gridRows + 4));
  const tileMeta: GeomZenTileMeta[] = Array.from({ length: maxMeta }, () => ({
    seedA: rand(),
    seedB: rand(),
    variant: Math.floor(rand() * 4) as 0 | 1 | 2 | 3,
    flipSpeed: 0.16 + rand() * 0.42,
    hueJitter: (rand() - 0.5) * 44,
    jitterX: (rand() - 0.5) * 0.68,
    jitterY: (rand() - 0.5) * 0.68,
    jitterPhase: rand() * Math.PI * 2,
  }));

  const ribbonCount = 26 + Math.floor(rand() * 14);
  const ribbons: GeomZenRibbon[] = Array.from({ length: ribbonCount }, (_, i) => {
    const kindRoll = rand();
    const kind: 0 | 1 | 2 | 3 =
      i < 4 ? 3 : kindRoll < 0.36 ? 0 : kindRoll < 0.62 ? 1 : kindRoll < 0.88 ? 2 : 3;
    return {
      xFrac: 0.08 + rand() * 0.84,
      yFrac: 0.08 + rand() * 0.84,
      wFrac: kind === 3 ? 0.9 + rand() * 0.4 : kind === 1 ? 0.08 + rand() * 0.24 : 0.22 + rand() * 0.44,
      hFrac: kind === 0 ? 0.05 + rand() * 0.14 : kind === 2 ? 0.03 + rand() * 0.1 : 0.02,
      angle: rand() * Math.PI * 2,
      angSpeed: (0.04 + rand() * 0.12) * (rand() > 0.5 ? 1 : -1),
      driftSpeed: 0.14 + rand() * 0.32,
      driftPhase: rand() * Math.PI * 2,
      curveAmp: 0.16 + rand() * 0.38,
      kind,
      colorSlot: Math.floor(rand() * 6),
      alpha: kind === 3 ? 0.45 + rand() * 0.35 : 0.62 + rand() * 0.32,
    };
  });

  const moodRoll = rand();
  const colorMood: 0 | 1 | 2 | 3 =
    moodRoll < 0.28 ? 0 : moodRoll < 0.52 ? 1 : moodRoll < 0.72 ? 2 : 3;

  return {
    seedKey,
    playlist,
    morphPeriodSec: 13 + rand() * 9,
    morphTransFrac: 0.32 + rand() * 0.14,
    scaleMult: 0.88 + rand() * 0.28,
    flowAngleBase: rand() * Math.PI * 2,
    flowSwingAmp: 0.65 + rand() * 1.4,
    flowSwingSpeed: 0.08 + rand() * 0.14,
    waveSpeed: 0.42 + rand() * 0.52,
    waveFreq: 1.9 + rand() * 2.4,
    colorMood,
    hueBaseOffset: (rand() - 0.5) * 320,
    hueDriftRate: 3.0 + rand() * 7.5,
    gridCols,
    gridRows,
    epiX: 0.28 + rand() * 0.44,
    epiY: 0.28 + rand() * 0.44,
    ribbons,
    tileMeta,
    simTime: 0,
  };
}

function buildLaserFireCache(seedKey: number): LaserFireCache {
  const rand = createHexSeededRandom(seedKey * 37.91 + 1143.27);
  const allArch: LaserFireArchetype[] = [
    'mirror-peaks',
    'curtain-hills',
    'aurora-mountains',
    'glass-pipes',
    'prism-city',
    'led-matrix',
    'laser-grid',
  ];
  const shuffled = allArch.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }
  // Mostly keep one rich evolving form for the whole track (65%), sometimes 2-3 (23%), rarely full 7-form cycle (12%)
  const seqRoll = rand();
  const pickCount = seqRoll < 0.65 ? 1 : seqRoll < 0.88 ? (rand() > 0.5 ? 2 : 3) : shuffled.length;
  const playlist = shuffled.slice(0, pickCount);

  return {
    seedKey,
    playlist,
    morphPeriodSec: 16 + rand() * 10,
    morphTransFrac: 0.28 + rand() * 0.14,
    paletteMood: Math.floor(rand() * 4) as 0 | 1 | 2 | 3,
    hueBaseOffset: (rand() - 0.5) * 300,
    hueDriftRate: 2.8 + rand() * 6.5,
    horizonY: 0.58 + rand() * 0.12,
    scaleMult: 0.88 + rand() * 0.28,
    waveSpeed: 0.55 + rand() * 0.65,
    waveDir: rand() > 0.5 ? 1 : -1,
    mirrorSym: rand() > 0.42,
    reflectionStrength: 0.42 + rand() * 0.34,
    densityMult: 0.82 + rand() * 0.36,
    pipeSeeds: Array.from({ length: 64 }, () => rand()),
    splineSeeds: Array.from({ length: 24 }, () => rand()),
    simTime: 0,
    smoothedBins: new Float32Array(128),
  };
}

function buildCosmicWindCache(seedKey: number): CosmicWindCache {
  const rand = createHexSeededRandom(seedKey * 43.17 + 1927.63);
  const allArch: CosmicWindArchetype[] = [
    'tri-lattice',
    'dotted-silk',
    'glass-ribbons',
    'harmonic-threads',
    'bokeh-stream',
    'starlight-chords',
    'pulse-rains',
  ];
  const shuffled = allArch.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }
  // Same weighted selection as Laser Fire: 65% single evolving form, 23% 2-3 forms, 12% full 7-form cycle
  const seqRoll = rand();
  const pickCount = seqRoll < 0.65 ? 1 : seqRoll < 0.88 ? (rand() > 0.5 ? 2 : 3) : shuffled.length;
  const playlist = shuffled.slice(0, pickCount);

  const rainStems: CosmicWindRainStem[] = Array.from({ length: 90 }, () => ({
    u: 0.02 + rand() * 0.96,
    heightMult: 0.35 + Math.pow(rand(), 1.15) * 1.45,
    phase: rand() * Math.PI * 2,
    speed: 0.7 + rand() * 1.5,
    size: 1.5 + Math.pow(rand(), 1.8) * 3.4,
    flickerSeed: rand() * 100,
  }));

  const stars: CosmicWindStar[] = Array.from({ length: 96 }, () => ({
    x: rand(),
    y: 0.14 + rand() * 0.76,
    size: 1.0 + Math.pow(rand(), 2.2) * 5.2,
    phase: rand() * Math.PI * 2,
    speed: 1.2 + rand() * 3.4,
    colorSlot: Math.floor(rand() * 4),
    points: rand() > 0.42 ? 4 : 5,
  }));

  const bokehDashes: CosmicWindBokehDash[] = Array.from({ length: 112 }, () => ({
    lane: (rand() - 0.5) * 2,
    u0: rand(),
    len: 0.025 + rand() * 0.095,
    speed: 0.04 + rand() * 0.14,
    width: 1.8 + Math.pow(rand(), 1.6) * 9.5,
    depth: 0.25 + rand() * 0.75,
    colorSlot: Math.floor(rand() * 4),
    phase: rand() * Math.PI * 2,
  }));

  return {
    seedKey,
    playlist,
    morphPeriodSec: 16 + rand() * 10,
    morphTransFrac: 0.28 + rand() * 0.14,
    paletteMood: Math.floor(rand() * 4) as 0 | 1 | 2 | 3,
    hueBaseOffset: (rand() - 0.5) * 300,
    hueDriftRate: 3.2 + rand() * 7.2,
    centerY: 0.49 + rand() * 0.11,
    scaleMult: 0.86 + rand() * 0.34,
    tiltAngle: (rand() - 0.5) * 0.22,
    windSpeed: 0.58 + rand() * 0.68,
    windDir: rand() > 0.5 ? 1 : -1,
    waveFreq: 1.7 + rand() * 1.5,
    densityMult: 0.84 + rand() * 0.34,
    flickerRate: 1.1 + rand() * 1.15,
    showGrid: rand() > 0.22,
    ribbonSeeds: Array.from({ length: 48 }, () => rand()),
    rainStems,
    stars,
    bokehDashes,
    simTime: 0,
    smoothedWave: new Float32Array(128),
    smoothedFreq: new Float32Array(96),
    prevEnergy: 0,
    sparkPulse: 0,
  };
}

function buildPhotonDanceCache(seedKey: number): PhotonDanceCache {
  const rand = createHexSeededRandom(seedKey * 51.23 + 2817.41);
  const allArch: PhotonDanceArchetype[] = [
    'prism-stream',
    'glass-tubes',
    'fiber-burst',
    'bokeh-strings',
    'silk-aurora',
    'photon-nexus',
    'solar-bridge',
  ];
  const shuffled = allArch.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }
  // Weighted selection: 65% single evolving form for whole track, 23% 2-3 forms, 12% full 7-form cycle
  const seqRoll = rand();
  const pickCount = seqRoll < 0.65 ? 1 : seqRoll < 0.88 ? (rand() > 0.5 ? 2 : 3) : shuffled.length;
  const playlist = shuffled.slice(0, pickCount);

  const orbs: PhotonOrbItem[] = Array.from({ length: 120 }, () => ({
    u: rand(),
    v: rand(),
    radius: 2.0 + Math.pow(rand(), 1.9) * 18.0,
    speed: 0.03 + rand() * 0.11,
    phase: rand() * Math.PI * 2,
    depth: 0.22 + rand() * 0.78,
    colorSlot: Math.floor(rand() * 5),
  }));

  const rays: PhotonRayItem[] = Array.from({ length: 84 }, (_, i) => ({
    angle: (i / 84) * Math.PI * 2 + (rand() - 0.5) * 0.16,
    lenMult: 0.55 + rand() * 0.95,
    curveAmp: (rand() - 0.5) * 0.85,
    width: 0.9 + Math.pow(rand(), 1.7) * 3.8,
    phase: rand() * Math.PI * 2,
    colorSlot: Math.floor(rand() * 5),
    speed: 0.45 + rand() * 1.15,
  }));

  return {
    seedKey,
    playlist,
    morphPeriodSec: 16 + rand() * 10,
    morphTransFrac: 0.28 + rand() * 0.14,
    paletteMood: Math.floor(rand() * 4) as 0 | 1 | 2 | 3,
    hueBaseOffset: (rand() - 0.5) * 300,
    hueDriftRate: 3.5 + rand() * 7.5,
    centerX: 0.42 + rand() * 0.18,
    centerY: 0.46 + rand() * 0.12,
    scaleMult: 0.88 + rand() * 0.28,
    tiltAngle: (rand() - 0.5) * 0.28,
    flowSpeed: 0.58 + rand() * 0.68,
    flowDir: rand() > 0.5 ? 1 : -1,
    densityMult: 0.84 + rand() * 0.34,
    flickerRate: 1.05 + rand() * 1.1,
    orbs,
    rays,
    ribbonSeeds: Array.from({ length: 48 }, () => rand()),
    simTime: 0,
    smoothedWave: new Float32Array(128),
    smoothedFreq: new Float32Array(96),
    prevEnergy: 0,
    photonPulse: 0,
  };
}

function buildElectroSpiralCache(seedKey: number): ElectroSpiralCache {
  const rand = createHexSeededRandom(seedKey * 59.37 + 3491.19);
  const allArch: ElectroSpiralArchetype[] = [
    'eq-vortex',
    'cyber-corridor',
    'arc-turbine',
    'event-horizon',
    'plasma-funnel',
    'glass-helix',
    'fractal-bloom',
  ];
  const shuffled = allArch.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }
  // Weighted selection: 65% single evolving form for the whole track, 23% 2-3 forms, 12% full 7-form cycle
  const seqRoll = rand();
  const pickCount = seqRoll < 0.65 ? 1 : seqRoll < 0.88 ? (rand() > 0.5 ? 2 : 3) : shuffled.length;
  const playlist = shuffled.slice(0, pickCount);

  const arcs: SpiralArcSeg[] = Array.from({ length: 78 }, (_, i) => ({
    ring: i % 16,
    startAngle: rand() * Math.PI * 2,
    span: 0.25 + rand() * 1.45,
    speed: (0.4 + rand() * 1.4) * (rand() > 0.35 ? 1 : -1),
    width: 1.4 + Math.pow(rand(), 1.5) * 6.5,
    colorSlot: Math.floor(rand() * 4),
    phase: rand() * Math.PI * 2,
  }));

  const streaks: SpiralWarpStreak[] = Array.from({ length: 110 }, () => ({
    angle: rand() * Math.PI * 2,
    zOffset: rand(),
    len: 0.08 + rand() * 0.22,
    speed: 0.55 + rand() * 1.25,
    colorSlot: Math.floor(rand() * 4),
    phase: rand() * Math.PI * 2,
  }));

  // 5-iteration random warp speed steps (from slow hypnotic drift to blazing hyperdrive)
  const speedBase = [0.38, 0.72, 1.08, 1.56, 2.25];
  const speedIterations = Array.from({ length: 5 }, (_, i) => speedBase[i] * (0.85 + rand() * 0.32));
  for (let i = speedIterations.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = speedIterations[i];
    speedIterations[i] = speedIterations[j];
    speedIterations[j] = tmp;
  }

  return {
    seedKey,
    playlist,
    morphPeriodSec: 16 + rand() * 10,
    morphTransFrac: 0.28 + rand() * 0.14,
    paletteMood: Math.floor(rand() * 4) as 0 | 1 | 2 | 3,
    hueBaseOffset: (rand() - 0.5) * 320,
    hueDriftRate: 3.8 + rand() * 8.2,
    scaleMult: 0.9 + rand() * 0.24,
    spinDir: rand() > 0.5 ? 1 : -1,
    travelDir: rand() > 0.35 ? 1 : -1,
    flipPeriodSec: 11 + rand() * 10,
    evertPeriodSec: 14 + rand() * 12,
    speedIterations,
    speedPeriodSec: 6.5 + rand() * 4.5,
    sides: [6, 8, 10, 12][Math.floor(rand() * 4)],
    armCount: 5 + Math.floor(rand() * 6),
    densityMult: 0.84 + rand() * 0.34,
    arcs,
    streaks,
    ribbonSeeds: Array.from({ length: 48 }, () => rand()),
    flarePeriodSec: 9 + rand() * 8,
    flareIntensity: 0.72 + rand() * 0.68,
    armWidthSeeds: Array.from({ length: 48 }, () => 0.48 + rand() * 1.38),
    splashDrops: Array.from({ length: 92 }, () => ({
      angle: rand() * Math.PI * 2,
      z0: rand(),
      size: 1.6 + Math.pow(rand(), 1.6) * 8.5,
      speed: 0.42 + rand() * 1.15,
      colorSlot: Math.floor(rand() * 4),
      stretch: 1.6 + rand() * 4.8,
      phase: rand() * Math.PI * 2,
    })),
    simTime: 0,
    warpDist: 0,
    spinAngle: 0,
    smoothedWave: new Float32Array(128),
    smoothedFreq: new Float32Array(96),
    prevEnergy: 0,
    surgePulse: 0,
  };
}

function buildRadiantRingsCache(seedKey: number): RadiantRingsCache {
  const rand = createHexSeededRandom(seedKey * 67.13 + 4219.83);
  const allArch: RadiantRingsArchetype[] = [
    'tilted-orbit',
    'violet-nova',
    'cyber-hud',
    'circuit-tunnel',
    'data-vortex',
    'curved-portal',
    'mirror-rings',
  ];
  const shuffled = allArch.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }
  // Weighted selection: 65% single evolving form for whole track, 23% 2-3 forms, 12% full 7-form cycle
  const seqRoll = rand();
  const pickCount = seqRoll < 0.65 ? 1 : seqRoll < 0.88 ? (rand() > 0.5 ? 2 : 3) : shuffled.length;
  const playlist = shuffled.slice(0, pickCount);

  const arcs: RadiantRingArc[] = Array.from({ length: 84 }, (_, i) => ({
    ring: i % 14,
    startAngle: rand() * Math.PI * 2,
    span: 0.3 + rand() * 1.85,
    speed: (0.35 + rand() * 1.35) * (rand() > 0.38 ? 1 : -1),
    width: 1.2 + Math.pow(rand(), 1.45) * 6.8,
    colorSlot: Math.floor(rand() * 4),
    phase: rand() * Math.PI * 2,
    hasBead: rand() > 0.42,
  }));

  const dashes: RadiantRingDash[] = Array.from({ length: 120 }, () => ({
    angle: rand() * Math.PI * 2,
    zOffset: rand(),
    len: 0.04 + rand() * 0.16,
    speed: 0.45 + rand() * 1.35,
    width: 0.9 + Math.pow(rand(), 1.6) * 3.8,
    colorSlot: Math.floor(rand() * 4),
    phase: rand() * Math.PI * 2,
  }));

  const speedBase = [0.36, 0.7, 1.05, 1.52, 2.18];
  const speedIterations = Array.from({ length: 5 }, (_, i) => speedBase[i] * (0.85 + rand() * 0.32));
  for (let i = speedIterations.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = speedIterations[i];
    speedIterations[i] = speedIterations[j];
    speedIterations[j] = tmp;
  }

  return {
    seedKey,
    playlist,
    morphPeriodSec: 16 + rand() * 10,
    morphTransFrac: 0.28 + rand() * 0.14,
    paletteMood: Math.floor(rand() * 4) as 0 | 1 | 2 | 3,
    hueBaseOffset: (rand() - 0.5) * 300,
    hueDriftRate: 3.4 + rand() * 7.6,
    scaleMult: 0.9 + rand() * 0.24,
    tiltAngle: -0.58 + (rand() - 0.5) * 0.65,
    ovalAspect: 0.56 + rand() * 0.28,
    spinDir: rand() > 0.5 ? 1 : -1,
    travelDir: rand() > 0.38 ? 1 : -1,
    flipPeriodSec: 12 + rand() * 10,
    evertPeriodSec: 15 + rand() * 11,
    speedIterations,
    speedPeriodSec: 6.5 + rand() * 4.5,
    densityMult: 0.85 + rand() * 0.32,
    arcs,
    dashes,
    circuitSeeds: Array.from({ length: 96 }, () => rand()),
    simTime: 0,
    warpDist: 0,
    spinAngle: 0,
    smoothedWave: new Float32Array(128),
    smoothedFreq: new Float32Array(96),
    prevEnergy: 0,
    ringPulse: 0,
  };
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
    } else if (mode === 35) {
      // 36. Mandala (Mystical Sacred Geometry, Cosmic Lotus, Aurora Rim, Neon Polygram, Celestial Web, Rose Torus & Chromatic Wheel)
      const s = seed + colorOffset * 61.7;
      if (!sim.mandalaCaches) {
        sim.mandalaCaches = {};
      }
      let cache = sim.mandalaCaches[colorOffset];
      if (!cache || cache.seedKey !== s) {
        cache = buildMandalaCache(s);
        sim.mandalaCaches[colorOffset] = cache;
      }

      const safeDt = Math.min(0.05, Math.max(0.001, dtSec)) * (prefersReducedMotion ? 0.3 : 1);
      const audioSpinBoost = 1 + smoothBass * 0.32 * dyn + smoothMid * 0.24 * dyn + Math.min(0.7, beatImpulse) * 0.22 * dyn;
      cache.simTime += safeDt * stepScale * audioSpinBoost;
      const elapsed = cache.simTime + s * 0.025;
      const vibrancy = Math.max(0.4, glow);
      const lineScale = Math.max(0.72, Math.min(1.65, minDim / 780));
      const maxDim = Math.max(width, height);

      const [pHue0, pSat0] = hexToHsl(palette[0]);
      const [pHue1, pSat1] = hexToHsl(palette[1]);
      const [pHue2] = hexToHsl(palette[2]);
      const [pHue3] = hexToHsl(palette[3]);
      const isMono = pSat0 < 8 && pSat1 < 8;
      const hueDrift = hueShift + hueOffset + elapsed * cache.hueDriftRate;

      // Archetype-tuned signature hues (overridden harmoniously when a custom palette is picked)
      let hueA = 315;
      let hueB = 190;
      let hueC = 44;
      let hueD = 265;
      if (isMono) {
        hueA = 212;
        hueB = 220;
        hueC = 46;
        hueD = 205;
      } else if (pIdx === 0) {
        if (cache.huePaletteMode === 2) {
          hueA = hexWrapHue(cache.hueBase + hueDrift);
          hueB = hexWrapHue(hueA + cache.triadSpreadA);
          hueC = hexWrapHue(hueA + cache.triadSpreadB);
          hueD = hexWrapHue(hueA + 42);
        } else if (cache.archetype === 'sacred-facets') {
          hueA = hexWrapHue(268 + hueDrift); // deep violet
          hueB = hexWrapHue(172 + hueDrift); // jade teal
          hueC = hexWrapHue(46 + hueDrift);  // warm luminous amber
          hueD = hexWrapHue(340 + hueDrift); // pastel rose
        } else if (cache.archetype === 'cosmic-lotus') {
          hueA = hexWrapHue(320 + hueDrift); // magenta lotus
          hueB = hexWrapHue(188 + hueDrift); // sapphire teal
          hueC = hexWrapHue(42 + hueDrift);  // divine gold
          hueD = hexWrapHue(262 + hueDrift); // royal amethyst
        } else if (cache.archetype === 'aurora-lotus') {
          hueA = hexWrapHue(28 + hueDrift);  // sunset amber
          hueB = hexWrapHue(176 + hueDrift); // aurora turquoise
          hueC = hexWrapHue(48 + hueDrift);  // golden pearl
          hueD = hexWrapHue(292 + hueDrift); // twilight plum
        } else if (cache.archetype === 'neon-polygram') {
          hueA = hexWrapHue(212 + hueDrift); // electric laser blue
          hueB = hexWrapHue(268 + hueDrift); // neon violet
          hueC = hexWrapHue(40 + hueDrift);  // incandescent gold
          hueD = hexWrapHue(186 + hueDrift); // cyan laser
        } else if (cache.archetype === 'celestial-web') {
          hueA = hexWrapHue(42 + hueDrift);  // radiant celestial gold
          hueB = hexWrapHue(208 + hueDrift); // ice silver-blue
          hueC = hexWrapHue(48 + hueDrift);  // solar core gold
          hueD = hexWrapHue(34 + hueDrift);  // warm bronze gold
        } else if (cache.archetype === 'rose-torus') {
          hueA = hexWrapHue(314 + hueDrift); // vivid magenta rose
          hueB = hexWrapHue(194 + hueDrift); // luminous cyan
          hueC = hexWrapHue(244 + hueDrift); // electric indigo
          hueD = hexWrapHue(276 + hueDrift); // violet glow
        } else {
          hueA = hexWrapHue(0 + hueDrift);
          hueB = hexWrapHue(120 + hueDrift);
          hueC = hexWrapHue(60 + hueDrift);
          hueD = hexWrapHue(240 + hueDrift);
        }
      } else {
        hueA = hexWrapHue(pHue0 + hueDrift);
        hueB = hexWrapHue(pHue1 + hueDrift);
        hueC = hexWrapHue(pHue2 + hueDrift);
        hueD = hexWrapHue(pHue3 + hueDrift);
      }
      const hueList = [hueA, hueB, hueC, hueD];
      const satBase = isMono ? 6 : Math.min(100, Math.max(58, 78 + vibrancy * 15));

      const sampleMandalaFreq = (symPhase01: number): number => {
        // Periodic cosine-mirrored 3-tap smoothed sampling so 0°/360° seam is always invisible
        const wrapped = ((symPhase01 % 1) + 1) % 1;
        const mirrored = wrapped <= 0.5 ? wrapped * 2 : (1 - wrapped) * 2;
        const maxBin = Math.min(72, freqData.length - 1);
        const fIdx = mirrored * maxBin;
        const i0 = Math.max(0, Math.min(maxBin, Math.floor(fIdx)));
        const iPrev = Math.max(0, i0 - 1);
        const iNext = Math.min(maxBin, i0 + 1);
        return (freqData[iPrev] * 0.25 + freqData[i0] * 0.5 + freqData[iNext] * 0.25) / 255;
      };

      const cx = width * 0.5;
      const cy = height * 0.5;
      const breath = 1 + Math.sin(elapsed * cache.breathSpeed) * cache.breathAmp + smoothBass * 0.048 * dyn + Math.min(0.06, beatImpulse * 0.04) * dyn;
      const unitR = minDim * 0.48 * cache.globalScale * breath;
      const globalRot = elapsed * cache.globalRotSpeed * cache.globalRotDir;

      // 1. Bespoke atmospheric background (skipped in mix layers or custom photo/video mode)
      if (colorOffset === 0 && !hasCustomBackdrop) {
        if (cache.archetype === 'aurora-lotus' && !isMono) {
          // Warm sunset amber <-> cool turquoise aurora split backdrop
          const ang = cache.splitBgAngle + elapsed * 0.035;
          const dx = Math.cos(ang) * maxDim * 0.62;
          const dy = Math.sin(ang) * maxDim * 0.62;
          const splitGrad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
          splitGrad.addColorStop(0, `hsla(${hexWrapHue(hueA).toFixed(1)}, 74%, 22%, 1)`);
          splitGrad.addColorStop(0.42, `hsla(${hexWrapHue(hueD).toFixed(1)}, 52%, 11%, 1)`);
          splitGrad.addColorStop(1, `hsla(${hexWrapHue(hueB).toFixed(1)}, 72%, 20%, 1)`);
          ctx.fillStyle = splitGrad;
          ctx.fillRect(0, 0, width, height);
          const coreWash = ctx.createRadialGradient(cx, cy, unitR * 0.2, cx, cy, unitR * 1.45);
          coreWash.addColorStop(0, `hsla(${hexWrapHue(hueC).toFixed(1)}, 80%, 38%, 0.2)`);
          coreWash.addColorStop(0.62, 'rgba(6, 8, 18, 0.28)');
          coreWash.addColorStop(1, 'rgba(3, 5, 12, 0.72)');
          ctx.fillStyle = coreWash;
          ctx.fillRect(0, 0, width, height);
        } else if (cache.archetype === 'sacred-facets' && !isMono) {
          const voidGrad = ctx.createRadialGradient(cx, cy, unitR * 0.06, cx, cy, maxDim * 0.72);
          voidGrad.addColorStop(0, `hsla(${hexWrapHue(hueA).toFixed(1)}, 54%, 14%, 1)`);
          voidGrad.addColorStop(0.55, `hsla(${hexWrapHue(hueA - 12).toFixed(1)}, 48%, 7%, 1)`);
          voidGrad.addColorStop(1, '#04020b');
          ctx.fillStyle = voidGrad;
          ctx.fillRect(0, 0, width, height);
        } else if (cache.archetype === 'cosmic-lotus' && !isMono) {
          const nebGrad = ctx.createRadialGradient(cx, cy, unitR * 0.1, cx, cy, maxDim * 0.74);
          nebGrad.addColorStop(0, `hsla(${hexWrapHue(hueA).toFixed(1)}, 62%, 14%, 1)`);
          nebGrad.addColorStop(0.5, `hsla(${hexWrapHue(hueB + 20).toFixed(1)}, 55%, 8%, 1)`);
          nebGrad.addColorStop(1, '#020208');
          ctx.fillStyle = nebGrad;
          ctx.fillRect(0, 0, width, height);
        } else {
          const deepGrad = ctx.createRadialGradient(cx, cy, unitR * 0.05, cx, cy, maxDim * 0.72);
          deepGrad.addColorStop(0, isMono ? 'rgba(18, 22, 30, 1)' : `hsla(${hexWrapHue(hueA).toFixed(1)}, 48%, 8%, 1)`);
          deepGrad.addColorStop(1, '#010104');
          ctx.fillStyle = deepGrad;
          ctx.fillRect(0, 0, width, height);
        }

        // Cosmic corner planets & subtle nebula wisps for cosmic-lotus
        if (cache.archetype === 'cosmic-lotus' && !isMono) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < cache.orbitPlanets.length; i++) {
            const pl = cache.orbitPlanets[i];
            const pa = pl.angle + elapsed * pl.angSpeed;
            const px = cx + Math.cos(pa) * unitR * pl.radius * 1.15;
            const py = cy + Math.sin(pa) * unitR * pl.radius * 1.15;
            const pr = unitR * pl.size;
            const ph = hexWrapHue(hueA + pl.hueOffset);
            const pg = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, pr * 0.08, px, py, pr * 1.25);
            pg.addColorStop(0, `hsla(${ph.toFixed(1)}, 78%, 74%, ${(0.55 * layerAlpha).toFixed(3)})`);
            pg.addColorStop(0.6, `hsla(${hexWrapHue(ph + 24).toFixed(1)}, 72%, 34%, ${(0.28 * layerAlpha).toFixed(3)})`);
            pg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = pg;
            ctx.beginPath();
            ctx.arc(px, py, pr * 1.25, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Helper for 4-point twinkling star cross (aurora-lotus signature)
      const drawCrossStar = (sx: number, sy: number, r: number, hue: number, alpha: number) => {
        if (alpha < 0.04) return;
        ctx.save();
        ctx.translate(sx, sy);
        const h = hexWrapHue(hue);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.1);
        g.addColorStop(0, `hsla(${h.toFixed(1)}, ${isMono ? 4 : 30}%, 98%, ${alpha.toFixed(3)})`);
        g.addColorStop(0.28, `hsla(${h.toFixed(1)}, ${satBase}%, 72%, ${(alpha * 0.48).toFixed(3)})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
        ctx.fill();

        const len = r * 2.8;
        const w = Math.max(0.55, r * 0.24);
        ctx.fillStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 24}%, 96%, ${(alpha * 0.92).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.quadraticCurveTo(w * 0.4, -w * 0.4, len, 0);
        ctx.quadraticCurveTo(w * 0.4, w * 0.4, 0, len);
        ctx.quadraticCurveTo(-w * 0.4, w * 0.4, -len, 0);
        ctx.quadraticCurveTo(-w * 0.4, -w * 0.4, 0, -len);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      // Helper for sculpted lotus petal
      const drawLotusPetalPath = (rIn: number, rOut: number, halfSpan: number, shape: 0 | 1 | 2 | 3) => {
        const len = rOut - rIn;
        const sideW = rOut * Math.sin(halfSpan) * (shape === 2 ? 1.18 : shape === 3 ? 0.72 : shape === 1 ? 0.88 : 1.04);
        ctx.beginPath();
        ctx.moveTo(rIn, 0);
        if (shape === 0) {
          // Classic sacred lotus petal with pinched glowing tip
          ctx.bezierCurveTo(rIn + len * 0.3, -sideW * 1.15, rIn + len * 0.76, -sideW * 0.86, rOut, 0);
          ctx.bezierCurveTo(rIn + len * 0.76, sideW * 0.86, rIn + len * 0.3, sideW * 1.15, rIn, 0);
        } else if (shape === 1) {
          // Pointed mystical flame petal
          ctx.bezierCurveTo(rIn + len * 0.22, -sideW * 1.18, rIn + len * 0.65, -sideW * 0.42, rOut, 0);
          ctx.bezierCurveTo(rIn + len * 0.65, sideW * 0.42, rIn + len * 0.22, sideW * 1.18, rIn, 0);
        } else if (shape === 2) {
          // Rounded stained-glass outer scallop
          ctx.bezierCurveTo(rIn + len * 0.28, -sideW * 0.92, rIn + len * 0.88, -sideW * 1.24, rOut, 0);
          ctx.bezierCurveTo(rIn + len * 0.88, sideW * 1.24, rIn + len * 0.28, sideW * 0.92, rIn, 0);
        } else {
          // Faceted crystal spear
          ctx.lineTo(rIn + len * 0.42, -sideW * 0.82);
          ctx.lineTo(rOut, 0);
          ctx.lineTo(rIn + len * 0.42, sideW * 0.82);
        }
        ctx.closePath();
      };

      const maxFlaresPerLayer = Math.max(8, Math.round(18 + den * 16));
      const flareScale = (0.72 + smoothHigh * 0.55 * dyn + Math.min(0.85, beatImpulse * 0.52) * dyn) * lineScale;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(globalRot);

      // Subtle glowing aura behind the mandala center
      if (cache.archetype !== 'chromatic-wheel') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const auraG = ctx.createRadialGradient(0, 0, unitR * 0.02, 0, 0, unitR * 0.98);
        auraG.addColorStop(0, `hsla(${hexWrapHue(hueC).toFixed(1)}, ${satBase}%, 68%, ${(0.22 * layerAlpha * Math.min(1.2, vibrancy)).toFixed(3)})`);
        auraG.addColorStop(0.45, `hsla(${hexWrapHue(hueA).toFixed(1)}, ${satBase}%, 48%, ${(0.09 * layerAlpha).toFixed(3)})`);
        auraG.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = auraG;
        ctx.beginPath();
        ctx.arc(0, 0, unitR * 0.98, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. Render concentric living mandala layers
      for (let li = 0; li < cache.layers.length; li++) {
        const layer = cache.layers[li];
        const sway = layer.swayAmp > 0 ? Math.sin(elapsed * layer.swaySpeed + layer.breathPhase) * layer.swayAmp : 0;
        const rot = elapsed * layer.rotSpeed * layer.rotDir + layer.phaseOffset + sway;
        const pulse = 1 + Math.sin(elapsed * layer.breathSpeed + layer.breathPhase) * layer.bloomAmp + smoothBass * 0.045 * dyn;
        const rIn = unitR * layer.innerR * (0.97 + smoothMid * 0.03 * dyn);
        const rOut = unitR * layer.outerR * pulse;
        const sym = layer.symmetry;
        const stepAng = (Math.PI * 2) / sym;
        const lw = Math.max(0.55, layer.strokeWidth * lineScale);

        ctx.save();
        ctx.rotate(rot);
        ctx.globalCompositeOperation = layer.additive ? 'lighter' : 'source-over';

        if (layer.kind === 'seed-web') {
          const webHue = layer.useGoldAccent && !isMono ? hueC : hueB;
          const webAlpha = Math.min(0.85, (0.28 + smoothMid * 0.2 * dyn) * layerAlpha * Math.min(1.2, vibrancy));
          ctx.strokeStyle = `hsla(${hexWrapHue(webHue).toFixed(1)}, ${isMono ? 4 : layer.useGoldAccent ? 72 : 24}%, ${layer.useGoldAccent ? 76 : 92}%, ${webAlpha.toFixed(3)})`;
          ctx.lineWidth = lw * 0.8;

          // Interlocking Flower/Seed-of-Life circle rings
          const rings = Math.max(1, layer.subRings);
          for (let rg = 0; rg < rings; rg++) {
            const frac = (rg + 1) / rings;
            const ringR = rIn + (rOut - rIn) * frac * 0.56;
            const circR = ringR * 0.58;
            ctx.beginPath();
            ctx.arc(0, 0, ringR + circR * 0.72, 0, Math.PI * 2);
            ctx.stroke();

            for (let k = 0; k < sym; k++) {
              const a = k * stepAng;
              ctx.beginPath();
              ctx.arc(Math.cos(a) * ringR, Math.sin(a) * ringR, circR, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          // Fine crisp radial spokes connecting all symmetry vertices
          ctx.strokeStyle = `hsla(${hexWrapHue(webHue).toFixed(1)}, ${isMono ? 4 : 18}%, 94%, ${(webAlpha * 0.58).toFixed(3)})`;
          for (let k = 0; k < sym; k++) {
            const a = k * stepAng;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
            ctx.stroke();
          }

          if (layer.hasFlares) {
            const stride = Math.max(1, Math.ceil(sym / maxFlaresPerLayer));
            for (let k = 0; k < sym; k += stride) {
              const a = k * stepAng;
              const fR = rOut * 0.58;
              drawHexNodeFlare(ctx, Math.cos(a) * fR, Math.sin(a) * fR, 2.8 * flareScale, webHue, satBase, webAlpha * 0.9, lineScale * 0.8);
            }
          }
        } else if (layer.kind === 'faceted-wedges') {
          const halfSpan = stepAng * 0.44;
          const midR = (rIn + rOut) * 0.52;
          const stride = Math.max(1, Math.ceil(sym / maxFlaresPerLayer));
          for (let k = 0; k < sym; k++) {
            const a = k * stepAng;
            const binVal = sampleMandalaFreq(k / sym);
            const tipR = rOut * (0.94 + binVal * 0.14 * dyn);
            const h = layer.useChromatic && !isMono
              ? hexWrapHue(hueA + (k / sym) * layer.hueSpread + layer.hueShiftLocal)
              : hexWrapHue(hueList[k % 4] + layer.hueShiftLocal);
            const x0 = Math.cos(a) * rIn;
            const y0 = Math.sin(a) * rIn;
            const xL = Math.cos(a - halfSpan) * midR;
            const yL = Math.sin(a - halfSpan) * midR;
            const xR = Math.cos(a + halfSpan) * midR;
            const yR = Math.sin(a + halfSpan) * midR;
            const xT = Math.cos(a) * tipR;
            const yT = Math.sin(a) * tipR;

            const fa = Math.min(0.88, (layer.fillAlpha + binVal * 0.22 * dyn) * layerAlpha);
            // Left lit facet
            ctx.fillStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${isMono ? 76 : 64}%, ${fa.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(xL, yL);
            ctx.lineTo(xT, yT);
            ctx.closePath();
            ctx.fill();

            // Right shaded facet for jewel-cut 3D depth
            ctx.fillStyle = `hsla(${hexWrapHue(h + 18).toFixed(1)}, ${satBase}%, ${isMono ? 52 : 44}%, ${(fa * 0.85).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(xT, yT);
            ctx.lineTo(xR, yR);
            ctx.closePath();
            ctx.fill();

            if (layer.hasOutline) {
              ctx.strokeStyle = `hsla(${hexWrapHue(h).toFixed(1)}, ${isMono ? 4 : 26}%, 94%, ${(0.58 * layerAlpha).toFixed(3)})`;
              ctx.lineWidth = lw * 0.65;
              ctx.beginPath();
              ctx.moveTo(x0, y0);
              ctx.lineTo(xL, yL);
              ctx.lineTo(xT, yT);
              ctx.lineTo(xR, yR);
              ctx.closePath();
              ctx.stroke();
            }

            if (layer.hasFlares && k % stride === 0) {
              drawHexNodeFlare(ctx, xT, yT, (2.2 + binVal * 1.8) * flareScale, h, satBase, Math.min(1, 0.55 + binVal * 0.4) * layerAlpha, lineScale * 0.72);
            }
          }
        } else if (layer.kind === 'lotus-petals') {
          const halfSpan = stepAng * 0.52;
          for (let k = 0; k < sym; k++) {
            const a = k * stepAng;
            const binVal = sampleMandalaFreq(k / sym);
            const tipR = rOut * (0.94 + binVal * 0.16 * dyn);
            const h = layer.useGoldAccent && !isMono
              ? hexWrapHue(hueList[k % 3] + layer.hueShiftLocal + (k / sym) * 60)
              : hexWrapHue(hueList[li % 4] + layer.hueShiftLocal + (k % 2 === 0 ? 0 : 28));
            const hEdge = layer.useGoldAccent && !isMono ? hueC : hexWrapHue(h + 24);

            ctx.save();
            ctx.rotate(a);
            drawLotusPetalPath(rIn, tipR, halfSpan, layer.petalShape);

            const pg = ctx.createLinearGradient(rIn, 0, tipR, 0);
            const fa = Math.min(0.92, (layer.fillAlpha + binVal * 0.18 * dyn) * layerAlpha);
            pg.addColorStop(0, `hsla(${hexWrapHue(h - 22).toFixed(1)}, ${satBase}%, ${isMono ? 48 : 34}%, ${(fa * 0.72).toFixed(3)})`);
            pg.addColorStop(0.58, `hsla(${h.toFixed(1)}, ${satBase}%, ${isMono ? 72 : 56}%, ${fa.toFixed(3)})`);
            pg.addColorStop(1, `hsla(${hEdge.toFixed(1)}, ${isMono ? 8 : Math.min(100, satBase + 6)}%, ${isMono ? 94 : 84}%, ${(Math.min(1, fa * 1.15)).toFixed(3)})`);
            ctx.fillStyle = pg;
            ctx.fill();

            if (layer.hasOutline) {
              ctx.strokeStyle = `hsla(${hEdge.toFixed(1)}, ${isMono ? 6 : 62}%, ${isMono ? 94 : 86}%, ${(0.72 * layerAlpha).toFixed(3)})`;
              ctx.lineWidth = lw * 0.9;
              ctx.stroke();
            }

            // Delicate inner filigree rib vein
            ctx.strokeStyle = `hsla(${hEdge.toFixed(1)}, ${isMono ? 4 : 38}%, 94%, ${(0.42 * layerAlpha).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.45, lw * 0.45);
            ctx.beginPath();
            ctx.moveTo(rIn + (tipR - rIn) * 0.1, 0);
            ctx.lineTo(tipR * 0.94, 0);
            ctx.stroke();

            ctx.restore();
          }
        } else if (layer.kind === 'star-polygon') {
          const skip = Math.max(2, Math.min(sym - 2, layer.stepSkip));
          const subCount = Math.max(1, layer.subRings);
          const stride = Math.max(1, Math.ceil(sym / maxFlaresPerLayer));
          for (let sr = 0; sr < subCount; sr++) {
            const srScale = 1 - sr * 0.14;
            const srRot = sr * stepAng * 0.5;
            const h = layer.useGoldAccent && !isMono
              ? hexWrapHue(sr % 2 === 0 ? hueC : hueB)
              : hexWrapHue(hueList[(li + sr) % 4] + layer.hueShiftLocal);
            const alphaBase = Math.min(0.95, (0.48 + smoothMid * 0.28 * dyn) * layerAlpha * Math.min(1.25, vibrancy));

            // Glowing soft under-stroke for laser neon presence
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, 60%, ${(alphaBase * 0.34).toFixed(3)})`;
            ctx.lineWidth = lw * 3.1;
            ctx.beginPath();
            for (let k = 0; k < sym; k++) {
              const a1 = srRot + k * stepAng;
              const a2 = srRot + ((k + skip) % sym) * stepAng;
              const b1 = 1 + sampleMandalaFreq(k / sym) * 0.06 * dyn;
              const b2 = 1 + sampleMandalaFreq(((k + skip) % sym) / sym) * 0.06 * dyn;
              ctx.moveTo(Math.cos(a1) * rOut * srScale * b1, Math.sin(a1) * rOut * srScale * b1);
              ctx.lineTo(Math.cos(a2) * rOut * srScale * b2, Math.sin(a2) * rOut * srScale * b2);
            }
            ctx.stroke();

            // Razor-sharp incandescent core line
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 36}%, 92%, ${alphaBase.toFixed(3)})`;
            ctx.lineWidth = lw * 0.95;
            ctx.stroke();

            // Vertex star flares at polygon tips
            if (layer.hasFlares && sr === 0) {
              for (let k = 0; k < sym; k += stride) {
                const a1 = srRot + k * stepAng;
                const b1 = 1 + sampleMandalaFreq(k / sym) * 0.06 * dyn;
                const vx = Math.cos(a1) * rOut * srScale * b1;
                const vy = Math.sin(a1) * rOut * srScale * b1;
                drawHexNodeFlare(ctx, vx, vy, (3.4 + smoothHigh * 1.8 * dyn) * flareScale, h, satBase, Math.min(1, alphaBase * 1.1), lineScale * 0.9);
              }
            }
          }
        } else if (layer.kind === 'chord-web') {
          const hMain = layer.useGoldAccent && !isMono ? hueC : hueA;
          const hAlt = layer.useGoldAccent && !isMono ? hueB : hueD;
          const alphaBase = Math.min(0.9, (0.32 + smoothMid * 0.22 * dyn) * layerAlpha * Math.min(1.2, vibrancy));
          for (let k = 0; k < sym; k++) {
            const a1 = k * stepAng;
            const a2 = ((k + layer.stepSkip) % sym) * stepAng;
            const a3 = ((k + 1) % sym) * stepAng;
            ctx.strokeStyle = `hsla(${hexWrapHue(k % 2 === 0 ? hMain : hAlt).toFixed(1)}, ${layer.useGoldAccent ? 76 : satBase}%, ${k % 2 === 0 ? 78 : 88}%, ${alphaBase.toFixed(3)})`;
            ctx.lineWidth = lw * 0.78;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
            ctx.lineTo(Math.cos(a2) * rIn, Math.sin(a2) * rIn);
            ctx.lineTo(Math.cos(a3) * rOut, Math.sin(a3) * rOut);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(Math.cos(a1) * rOut * 0.72, Math.sin(a1) * rOut * 0.72);
            ctx.lineTo(Math.cos(a2) * rOut * 0.72, Math.sin(a2) * rOut * 0.72);
            ctx.stroke();
          }
          if (layer.hasFlares) {
            const stride = Math.max(1, Math.ceil(sym / maxFlaresPerLayer));
            for (let k = 0; k < sym; k += stride) {
              const a = k * stepAng;
              drawHexNodeFlare(ctx, Math.cos(a) * rOut * 0.72, Math.sin(a) * rOut * 0.72, 2.8 * flareScale, hMain, satBase, alphaBase * 1.1, lineScale * 0.85);
            }
          }
        } else if (layer.kind === 'torus-loops') {
          const loopDist = rOut * 0.5;
          const rx = rOut * 0.52;
          const ry = rOut * 0.28 * (0.9 + Math.sin(elapsed * 0.55 + layer.breathPhase) * 0.14);
          for (let k = 0; k < sym; k++) {
            const a = k * stepAng;
            const binVal = sampleMandalaFreq(k / sym);
            const h = hexWrapHue(hueList[k % 2 === 0 ? 0 : 1] + layer.hueShiftLocal + (k / sym) * 52);
            ctx.save();
            ctx.rotate(a);
            ctx.beginPath();
            ctx.ellipse(loopDist * (1 + binVal * 0.08 * dyn), 0, rx * (1 + binVal * 0.06 * dyn), ry, 0, 0, Math.PI * 2);

            if (layer.fillAlpha > 0.04) {
              const lg = ctx.createRadialGradient(loopDist * 1.1, 0, ry * 0.1, loopDist, 0, rx);
              lg.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, 68%, ${(layer.fillAlpha * 0.12 * layerAlpha).toFixed(3)})`);
              lg.addColorStop(0.76, `hsla(${hexWrapHue(h + 24).toFixed(1)}, ${satBase}%, 58%, ${(layer.fillAlpha * 0.48 * layerAlpha).toFixed(3)})`);
              lg.addColorStop(1, `hsla(${h.toFixed(1)}, ${satBase}%, 82%, ${(layer.fillAlpha * 0.15 * layerAlpha).toFixed(3)})`);
              ctx.fillStyle = lg;
              ctx.fill();
            }

            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, 66%, ${(0.34 * layerAlpha * Math.min(1.2, vibrancy)).toFixed(3)})`;
            ctx.lineWidth = lw * 3.0;
            ctx.stroke();

            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 32}%, 92%, ${(0.76 * layerAlpha).toFixed(3)})`;
            ctx.lineWidth = lw * 0.92;
            ctx.stroke();
            ctx.restore();
          }
          if (layer.hasFlares) {
            const stride = Math.max(1, Math.ceil(sym / Math.min(16, maxFlaresPerLayer)));
            for (let k = 0; k < sym; k += stride) {
              const a = k * stepAng;
              drawHexNodeFlare(ctx, Math.cos(a) * rOut, Math.sin(a) * rOut, 2.5 * flareScale, hueList[k % 2], satBase, 0.72 * layerAlpha, lineScale * 0.75);
            }
          }
        } else if (layer.kind === 'chromatic-wedges') {
          for (let k = 0; k < sym; k++) {
            const a0 = k * stepAng;
            const a1 = a0 + stepAng;
            const binVal = sampleMandalaFreq(k / sym);
            const h = isMono ? 215 : hexWrapHue(hueA + (k / sym) * 360);
            const outerRMod = rOut * (0.94 + binVal * 0.08 * dyn);
            ctx.fillStyle = `hsla(${h.toFixed(1)}, ${isMono ? 8 : 88}%, ${isMono ? 30 + (k % 3) * 18 : 54}%, ${(layer.fillAlpha * layerAlpha).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
            ctx.arc(0, 0, outerRMod, a0, a1);
            ctx.lineTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
            ctx.closePath();
            ctx.fill();

            if (layer.hasOutline) {
              ctx.strokeStyle = `rgba(6, 6, 12, ${(0.72 * layerAlpha).toFixed(3)})`;
              ctx.lineWidth = lw * 1.1;
              ctx.stroke();
            }
          }
        } else if (layer.kind === 'chromatic-frames') {
          const bandThick = Math.max(3 * lineScale, (rOut - rIn) * 0.14);
          const halfSide = rOut * Math.cos(Math.PI / sym);
          for (let k = 0; k < sym; k++) {
            const a0 = k * stepAng;
            const a1 = a0 + stepAng;
            const h = isMono ? 215 : hexWrapHue(hueA + (k / sym) * 360 + layer.hueShiftLocal);
            const ox0 = Math.cos(a0) * rOut;
            const oy0 = Math.sin(a0) * rOut;
            const ox1 = Math.cos(a1) * rOut;
            const oy1 = Math.sin(a1) * rOut;
            const inRad = Math.max(4, rOut - bandThick * (halfSide / Math.max(1, rOut) + 0.55));
            const ix0 = Math.cos(a0) * inRad;
            const iy0 = Math.sin(a0) * inRad;
            const ix1 = Math.cos(a1) * inRad;
            const iy1 = Math.sin(a1) * inRad;

            ctx.fillStyle = `hsla(${h.toFixed(1)}, ${isMono ? 8 : 90}%, ${isMono ? 52 + (k % 2) * 26 : 56}%, ${(layer.fillAlpha * layerAlpha).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ox0, oy0);
            ctx.lineTo(ox1, oy1);
            ctx.lineTo(ix1, iy1);
            ctx.lineTo(ix0, iy0);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = `rgba(4, 4, 10, ${(0.82 * layerAlpha).toFixed(3)})`;
            ctx.lineWidth = lw * 1.15;
            ctx.stroke();
          }
        } else if (layer.kind === 'ray-burst') {
          const rayHue = layer.useGoldAccent && !isMono ? hueC : hueB;
          for (let k = 0; k < sym; k++) {
            const a = k * stepAng;
            const binVal = sampleMandalaFreq(k / sym);
            const rayR = rOut * (0.82 + binVal * 0.24 * dyn);
            const rg = ctx.createLinearGradient(0, 0, Math.cos(a) * rayR, Math.sin(a) * rayR);
            const ra = Math.min(0.45, (layer.fillAlpha + binVal * 0.2 * dyn) * layerAlpha);
            rg.addColorStop(0, `hsla(${hexWrapHue(rayHue).toFixed(1)}, ${satBase}%, 88%, ${ra.toFixed(3)})`);
            rg.addColorStop(0.55, `hsla(${hexWrapHue(rayHue + 22).toFixed(1)}, ${satBase}%, 60%, ${(ra * 0.35).toFixed(3)})`);
            rg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.strokeStyle = rg;
            ctx.lineWidth = lw * (1.2 + (k % 2 === 0 ? 1.0 : 0));
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
            ctx.lineTo(Math.cos(a) * rayR, Math.sin(a) * rayR);
            ctx.stroke();
          }
        }

        ctx.restore();
      }

      // 3. Outer mystical frame rims (Golden Halo, Beaded Pearl Rim, White Truss Wheel, Halo Star Nodes)
      const renderRim = (kind: MandalaRimKind, rimScale: number, rotMult: number) => {
        if (kind === 'none') return;
        const rr = unitR * cache.rimRadius * rimScale;
        ctx.save();
        ctx.rotate(elapsed * cache.rimRotSpeed * cache.rimRotDir * rotMult);

        if (kind === 'golden-halo') {
          ctx.globalCompositeOperation = 'lighter';
          const gh = isMono ? 215 : hueC;
          // Ornate double golden halo rings
          ctx.strokeStyle = `hsla(${gh.toFixed(1)}, ${isMono ? 6 : 86}%, 62%, ${(0.34 * layerAlpha).toFixed(3)})`;
          ctx.lineWidth = 7.5 * lineScale;
          ctx.beginPath();
          ctx.arc(0, 0, rr, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = `hsla(${gh.toFixed(1)}, ${isMono ? 4 : 78}%, 88%, ${(0.88 * layerAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.6 * lineScale;
          ctx.beginPath();
          ctx.arc(0, 0, rr, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = `hsla(${hexWrapHue(gh - 10).toFixed(1)}, ${isMono ? 4 : 72}%, 82%, ${(0.64 * layerAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.1 * lineScale;
          ctx.beginPath();
          ctx.arc(0, 0, rr * 0.945, 0, Math.PI * 2);
          ctx.stroke();

          // Tiny delicate ticks between double rings
          const ticks = cache.baseSym * 3;
          ctx.lineWidth = 0.8 * lineScale;
          ctx.beginPath();
          for (let i = 0; i < ticks; i++) {
            const a = (i / ticks) * Math.PI * 2;
            ctx.moveTo(Math.cos(a) * rr * 0.948, Math.sin(a) * rr * 0.948);
            ctx.lineTo(Math.cos(a) * rr * 0.996, Math.sin(a) * rr * 0.996);
          }
          ctx.stroke();

          // Cardinal radiant halo flares
          const flareN = Math.max(8, Math.min(16, cache.baseSym));
          for (let i = 0; i < flareN; i++) {
            const a = (i / flareN) * Math.PI * 2;
            const binVal = sampleMandalaFreq(i / flareN);
            drawHexNodeFlare(ctx, Math.cos(a) * rr, Math.sin(a) * rr, (4.4 + binVal * 3.0 * dyn) * flareScale, gh, isMono ? 6 : 86, Math.min(1, 0.78 + binVal * 0.25) * layerAlpha, lineScale);
          }
        } else if (kind === 'beaded-pearl') {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = `rgba(248, 240, 232, ${(0.72 * layerAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.4 * lineScale;
          ctx.beginPath();
          ctx.arc(0, 0, rr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, rr * 0.938, 0, Math.PI * 2);
          ctx.stroke();

          const beadCount = Math.max(36, Math.min(72, cache.baseSym * 6));
          const midR = rr * 0.969;
          for (let i = 0; i < beadCount; i++) {
            const a = (i / beadCount) * Math.PI * 2;
            const binVal = sampleMandalaFreq(i / beadCount);
            const br = (i % 2 === 0 ? 2.6 : 1.7) * lineScale * (1 + binVal * 0.28 * dyn);
            const bx = Math.cos(a) * midR;
            const by = Math.sin(a) * midR;
            ctx.fillStyle = `hsla(${hexWrapHue(i % 2 === 0 ? hueC : 42).toFixed(1)}, ${isMono ? 4 : 38}%, 94%, ${(0.88 * layerAlpha).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(bx, by, br, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (kind === 'truss-wheel') {
          // Iconic crisp white architectural triangular truss ring
          ctx.globalCompositeOperation = 'source-over';
          const innerR = rr * 0.89;
          const segs = Math.max(12, Math.min(24, cache.baseSym));
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.92 * layerAlpha).toFixed(3)})`;
          ctx.lineWidth = 2.0 * lineScale;
          ctx.beginPath();
          ctx.arc(0, 0, rr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.lineWidth = 1.6 * lineScale;
          ctx.beginPath();
          ctx.arc(0, 0, innerR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.lineWidth = 1.55 * lineScale;
          ctx.beginPath();
          for (let i = 0; i < segs; i++) {
            const a0 = (i / segs) * Math.PI * 2;
            const aMid = ((i + 0.5) / segs) * Math.PI * 2;
            const a1 = ((i + 1) / segs) * Math.PI * 2;
            ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
            ctx.lineTo(Math.cos(aMid) * rr, Math.sin(aMid) * rr);
            ctx.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
            ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
            ctx.lineTo(Math.cos(a0) * rr, Math.sin(a0) * rr);
          }
          ctx.stroke();
        } else if (kind === 'halo-nodes') {
          ctx.globalCompositeOperation = 'lighter';
          const nodeN = Math.max(6, Math.min(12, cache.baseSym));
          const haloR = unitR * 0.115;
          const ringH = isMono ? 215 : hueB;
          const nodeH = isMono ? 215 : hueC;
          for (let i = 0; i < nodeN; i++) {
            const a = (i / nodeN) * Math.PI * 2;
            const nx = Math.cos(a) * rr * 0.96;
            const ny = Math.sin(a) * rr * 0.96;
            const binVal = sampleMandalaFreq(i / nodeN);

            ctx.strokeStyle = `hsla(${ringH.toFixed(1)}, ${isMono ? 6 : 64}%, 84%, ${(0.72 * layerAlpha).toFixed(3)})`;
            ctx.lineWidth = 1.45 * lineScale;
            ctx.beginPath();
            ctx.arc(nx, ny, haloR * (1 + binVal * 0.08 * dyn), 0, Math.PI * 2);
            ctx.stroke();

            // Delicate fan rays radiating inward from each ringed star node
            ctx.strokeStyle = `hsla(${nodeH.toFixed(1)}, ${isMono ? 6 : 80}%, 72%, ${(0.34 * layerAlpha).toFixed(3)})`;
            ctx.lineWidth = 0.72 * lineScale;
            ctx.beginPath();
            for (let r = -2; r <= 2; r++) {
              const ra = a + Math.PI + r * 0.28;
              ctx.moveTo(nx, ny);
              ctx.lineTo(nx + Math.cos(ra) * haloR * 1.45, ny + Math.sin(ra) * haloR * 1.45);
            }
            ctx.stroke();

            drawHexNodeFlare(ctx, nx, ny, (4.2 + binVal * 2.5 * dyn) * flareScale, nodeH, isMono ? 6 : 84, Math.min(1, 0.85 + binVal * 0.2) * layerAlpha, lineScale);
          }
        }
        ctx.restore();
      };

      renderRim(cache.rimKind, 1.0, 1.0);
      if (cache.secondaryRimKind !== 'none' && cache.secondaryRimKind !== cache.rimKind) {
        renderRim(cache.secondaryRimKind, 1.06, -0.7);
      }

      // 4. Incandescent central mystical core
      const coreR = unitR * cache.coreRadius * (1 + smoothBass * 0.14 * dyn + Math.min(0.16, beatImpulse * 0.1) * dyn);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const coreHue = isMono ? 215 : hueC;
      const cg = ctx.createRadialGradient(0, 0, coreR * 0.04, 0, 0, coreR * 2.1);
      cg.addColorStop(0, `hsla(${coreHue.toFixed(1)}, ${isMono ? 4 : 40}%, 98%, ${Math.min(1, 0.96 * layerAlpha).toFixed(3)})`);
      cg.addColorStop(0.28, `hsla(${coreHue.toFixed(1)}, ${satBase}%, 74%, ${(0.68 * layerAlpha).toFixed(3)})`);
      cg.addColorStop(0.65, `hsla(${hexWrapHue(hueA).toFixed(1)}, ${satBase}%, 52%, ${(0.22 * layerAlpha).toFixed(3)})`);
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, coreR * 2.1, 0, Math.PI * 2);
      ctx.fill();

      if (cache.coreStyle === 1) {
        const innerN = Math.max(8, cache.baseSym);
        for (let k = 0; k < innerN; k++) {
          ctx.save();
          ctx.rotate((k / innerN) * Math.PI * 2 - globalRot * 2.2);
          drawLotusPetalPath(coreR * 0.14, coreR * 1.1, Math.PI / innerN, 0);
          ctx.fillStyle = `hsla(${hexWrapHue(coreHue + k * (360 / innerN) * 0.18).toFixed(1)}, ${satBase}%, 78%, ${(0.58 * layerAlpha).toFixed(3)})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 250, 238, ${(0.72 * layerAlpha).toFixed(3)})`;
          ctx.lineWidth = 0.75 * lineScale;
          ctx.stroke();
          ctx.restore();
        }
      } else if (cache.coreStyle === 2) {
        drawCrossStar(0, 0, coreR * 0.72, coreHue, Math.min(1, 0.9 * layerAlpha));
      } else {
        drawHexNodeFlare(ctx, 0, 0, coreR * 0.56, coreHue, satBase, Math.min(1, 0.92 * layerAlpha), lineScale);
      }
      ctx.restore();

      ctx.restore(); // undo translate(cx, cy) & globalRot

      // 5. Drifting mystical stardust & twinkling 4-point aurora star crosses
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const starLimit = Math.min(cache.stars.length, Math.max(54, Math.round(cache.stars.length * (0.62 + den * 0.38))));
      const sparkBoost = 1 + smoothHigh * 0.75 * dyn + Math.min(0.85, beatImpulse * 0.5);
      for (let i = 0; i < starLimit; i++) {
        const st = cache.stars[i];
        st.angle += st.angSpeed * safeDt * stepScale;
        const sr = st.radius * unitR;
        const sx = cx + Math.cos(st.angle) * sr;
        const sy = cy + Math.sin(st.angle) * sr;
        const tw = Math.pow(0.5 + 0.5 * Math.sin(elapsed * st.twinkleSpeed + st.twinklePhase), 1.9);
        const sAlpha = Math.min(1, st.alpha * (0.26 + tw * 0.74) * sparkBoost * layerAlpha * Math.min(1.15, vibrancy));
        if (sAlpha < 0.05) continue;
        const sh = isMono ? 215 : hexWrapHue(hueC + st.hueOffset);
        const r = Math.max(0.65, st.size * lineScale * (0.7 + tw * 0.6));
        if (st.isCross && tw > 0.36) {
          drawCrossStar(sx, sy, r * 1.45, sh, sAlpha);
        } else {
          ctx.fillStyle = `hsla(${sh.toFixed(1)}, ${isMono ? 4 : 34}%, 94%, ${sAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    } else if (mode === 36) {
      // 37. Geometric Zen (Living Morphing Bauhaus Ribbons, Patchwork Quilt, Crystal Lattice, Pastel Mosaic, Relief Hexwall, Origami Wave & Voronoi Shards)
      const s = seed + colorOffset * 73.9;
      if (!sim.geomZenCaches) {
        sim.geomZenCaches = {};
      }
      let cache = sim.geomZenCaches[colorOffset];
      if (!cache || cache.seedKey !== s) {
        cache = buildGeometricZenCache(s);
        sim.geomZenCaches[colorOffset] = cache;
      }

      const safeDt = Math.min(0.05, Math.max(0.001, dtSec)) * (prefersReducedMotion ? 0.28 : 1);
      const audioTempo = 1 + smoothBass * 0.42 * dyn + smoothMid * 0.28 * dyn + Math.min(0.65, beatImpulse) * 0.24 * dyn;
      cache.simTime += safeDt * stepScale * audioTempo;
      const elapsed = cache.simTime + s * 0.017;
      const vibrancy = Math.max(0.42, glow);
      const lineScale = Math.max(0.75, Math.min(1.6, minDim / 780));

      const [pHue0, pSat0] = hexToHsl(palette[0]);
      const [pHue1, pSat1] = hexToHsl(palette[1]);
      const [pHue2] = hexToHsl(palette[2]);
      const [pHue3] = hexToHsl(palette[3]);
      const isMono = pSat0 < 8 && pSat1 < 8;
      const hueDrift = hueShift + hueOffset + elapsed * cache.hueDriftRate + cache.hueBaseOffset * 0.25;

      // Determine current & next morphing archetypes (single form holds whole track when playlist.length === 1)
      const pLen = cache.playlist.length;
      const rawPhase = elapsed / cache.morphPeriodSec;
      const idxA = pLen === 1 ? 0 : ((Math.floor(rawPhase) % pLen) + pLen) % pLen;
      const idxB = pLen === 1 ? 0 : (idxA + 1) % pLen;
      const localFrac = rawPhase - Math.floor(rawPhase);
      const transStart = 1 - cache.morphTransFrac;
      let morphT = 0;
      if (pLen > 1 && localFrac > transStart) {
        const u = Math.min(1, Math.max(0, (localFrac - transStart) / cache.morphTransFrac));
        morphT = u * u * (3 - 2 * u); // smoothstep dissolve
      }
      const archA = cache.playlist[idxA];
      const archB = cache.playlist[idxB];

      // Living shifting flow direction angle
      const flowAngle = cache.flowAngleBase + Math.sin(elapsed * cache.flowSwingSpeed) * cache.flowSwingAmp;
      const dirX = Math.cos(flowAngle);
      const dirY = Math.sin(flowAngle);
      const epiX = width * (cache.epiX + Math.sin(elapsed * 0.14 + s) * 0.16);
      const epiY = height * (cache.epiY + Math.cos(elapsed * 0.11 + s * 0.5) * 0.14);

      const moodPalettes: Array<Array<[number, number, number]>> = [
        // 0: Midcentury Bauhaus (teal, terracotta, ruby, ochre, cream, deep slate)
        [[184, 72, 42], [18, 86, 56], [344, 68, 48], [40, 88, 60], [38, 38, 88], [212, 52, 22]],
        // 1: Sunset Crystal (magenta, coral, amber gold, crimson, teal, plum)
        [[328, 82, 56], [10, 84, 62], [44, 92, 60], [350, 74, 46], [174, 68, 42], [282, 48, 28]],
        // 2: Zen Pastel (dusty plum, sage, slate blue, warm ochre, soft rose, charcoal)
        [[302, 34, 48], [164, 24, 52], [208, 30, 54], [36, 46, 54], [342, 42, 60], [215, 18, 24]],
        // 3: Prism Rainbow (vibrant faceted spectrum)
        [[345, 86, 56], [28, 92, 58], [52, 92, 56], [142, 74, 48], [194, 86, 52], [268, 78, 56]],
      ];

      const sampleZenColor = (t01: number, slot: number, alphaScale: number, lightMod = 0): string => {
        if (isMono) {
          const lum = Math.max(10, Math.min(96, 20 + ((t01 * 58 + slot * 14) % 72) + lightMod));
          return `hsla(212, 6%, ${lum.toFixed(1)}%, ${Math.max(0, Math.min(1, alphaScale)).toFixed(3)})`;
        }
        if (pIdx > 0) {
          const pHues = [pHue0, pHue1, pHue2, pHue3];
          const baseH = pHues[((slot % 4) + 4) % 4];
          const h = hexWrapHue(baseH + (t01 - 0.5) * 65 + hueDrift * 0.65);
          const lum = Math.max(14, Math.min(90, 48 + Math.sin(t01 * Math.PI * 2) * 14 + lightMod));
          const sat = Math.min(96, Math.max(38, 70 + vibrancy * 12));
          return `hsla(${h.toFixed(1)}, ${sat.toFixed(1)}%, ${lum.toFixed(1)}%, ${Math.max(0, Math.min(1, alphaScale)).toFixed(3)})`;
        }
        if (cache.colorMood === 3) {
          const h = hexWrapHue(t01 * 360 + slot * 28 + hueDrift);
          const lum = Math.max(12, Math.min(92, 50 + lightMod));
          const sat = Math.min(98, Math.max(62, 82 + vibrancy * 10));
          return `hsla(${h.toFixed(1)}, ${sat.toFixed(1)}%, ${lum.toFixed(1)}%, ${Math.max(0, Math.min(1, alphaScale)).toFixed(3)})`;
        }
        const pal = moodPalettes[cache.colorMood];
        const c = pal[((slot % pal.length) + pal.length) % pal.length];
        const h = hexWrapHue(c[0] + (t01 - 0.5) * 26 + hueDrift * 0.45);
        const sat = Math.min(96, Math.max(16, c[1] * (0.85 + Math.min(0.3, vibrancy * 0.2))));
        const lum = Math.max(10, Math.min(94, c[2] + lightMod));
        return `hsla(${h.toFixed(1)}, ${sat.toFixed(1)}%, ${lum.toFixed(1)}%, ${Math.max(0, Math.min(1, alphaScale)).toFixed(3)})`;
      };

      const isOverlay = colorOffset > 0 || hasCustomBackdrop;
      const densityFactor = 0.72 + den * 0.34;
      const baseCols = Math.max(10, Math.min(24, Math.round(cache.gridCols * densityFactor)));
      const baseRows = Math.max(6, Math.min(16, Math.round(cache.gridRows * densityFactor)));
      const cellW = width / baseCols;
      const cellH = height / baseRows;

      const renderZenArch = (arch: GeomZenArchetype, archAlpha: number) => {
        if (archAlpha <= 0.015) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, archAlpha * layerAlpha));

        if (!isOverlay) {
          if (arch === 'crystal-lattice' || arch === 'voronoi-shards') {
            ctx.fillStyle = arch === 'crystal-lattice' ? '#07050a' : '#05060b';
            ctx.fillRect(0, 0, width, height);
          } else if (arch === 'origami-wave') {
            const bgG = ctx.createLinearGradient(0, 0, width, height);
            bgG.addColorStop(0, sampleZenColor(0.08, 4, 1, -24));
            bgG.addColorStop(1, sampleZenColor(0.55, 5, 1, -18));
            ctx.fillStyle = bgG;
            ctx.fillRect(0, 0, width, height);
          } else {
            ctx.fillStyle = isMono ? '#11141b' : sampleZenColor(0.15, 5, 1, -16);
            ctx.fillRect(0, 0, width, height);
          }
        }

        if (arch === 'bauhaus-kinetic') {
          const maxDim = Math.max(width, height);
          const zoom = cache.scaleMult * (1 + smoothBass * 0.035 * dyn);
          for (let i = 0; i < cache.ribbons.length; i++) {
            const rb = cache.ribbons[i];
            const drift = Math.sin(elapsed * rb.driftSpeed + rb.driftPhase);
            const cxR = rb.xFrac * width + drift * dirX * width * 0.14;
            const cyR = rb.yFrac * height + Math.cos(elapsed * rb.driftSpeed * 0.8 + rb.driftPhase) * dirY * height * 0.14;
            const ang = rb.angle + elapsed * rb.angSpeed + Math.sin(elapsed * 0.25 + rb.driftPhase) * 0.2;
            const rw = rb.wFrac * maxDim * zoom;
            const rh = rb.hFrac * maxDim * zoom * (1 + smoothBass * 0.12 * dyn);

            ctx.save();
            ctx.translate(cxR, cyR);
            ctx.rotate(ang);

            if (rb.kind === 0) {
              // Sweeping curved Bauhaus ribbon band with rich gradient shading
              const g = ctx.createLinearGradient(-rw * 0.5, 0, rw * 0.5, 0);
              const tVal = (i * 0.13 + elapsed * 0.04) % 1;
              g.addColorStop(0, sampleZenColor(tVal, rb.colorSlot, rb.alpha * 0.85, -10));
              g.addColorStop(0.5, sampleZenColor((tVal + 0.18) % 1, rb.colorSlot + 1, rb.alpha, 10));
              g.addColorStop(1, sampleZenColor((tVal + 0.36) % 1, rb.colorSlot, rb.alpha * 0.72, -12));
              ctx.fillStyle = g;
              const bend = Math.sin(elapsed * 0.45 + rb.driftPhase) * rb.curveAmp * rh * 2.2;
              ctx.beginPath();
              ctx.moveTo(-rw * 0.5, -rh * 0.5);
              ctx.quadraticCurveTo(0, -rh * 0.5 + bend, rw * 0.5, -rh * 0.32);
              ctx.lineTo(rw * 0.5, rh * 0.32);
              ctx.quadraticCurveTo(0, rh * 0.5 + bend, -rw * 0.5, rh * 0.5);
              ctx.closePath();
              ctx.fill();
            } else if (rb.kind === 1) {
              // Bold Bauhaus circle / half-ring / focal core disc
              const rad = rw * 0.42;
              ctx.fillStyle = sampleZenColor((i * 0.19 + elapsed * 0.05) % 1, rb.colorSlot, rb.alpha, i % 3 === 0 ? -18 : 6);
              ctx.beginPath();
              if (i % 2 === 0) {
                ctx.arc(0, 0, rad, 0, Math.PI * 2);
              } else {
                const startA = elapsed * rb.angSpeed * 2.5;
                ctx.arc(0, 0, rad, startA, startA + Math.PI * 1.18);
                ctx.arc(0, 0, rad * 0.48, startA + Math.PI * 1.18, startA, true);
                ctx.closePath();
              }
              ctx.fill();
            } else if (rb.kind === 2) {
              // Architectural diagonal wedge beam
              ctx.fillStyle = sampleZenColor((i * 0.17 + elapsed * 0.03) % 1, rb.colorSlot, rb.alpha, 2);
              ctx.beginPath();
              ctx.moveTo(-rw * 0.55, -rh * 0.5);
              ctx.lineTo(rw * 0.55, -rh * 0.25);
              ctx.lineTo(rw * 0.5, rh * 0.5);
              ctx.lineTo(-rw * 0.52, rh * 0.3);
              ctx.closePath();
              ctx.fill();
            } else {
              // Crisp white architectural sightline
              ctx.strokeStyle = isMono ? 'rgba(240,244,250,0.68)' : `rgba(255, 252, 246, ${(0.58 + smoothHigh * 0.28 * dyn).toFixed(3)})`;
              ctx.lineWidth = Math.max(0.8, 1.45 * lineScale);
              ctx.beginPath();
              ctx.moveTo(-rw * 0.65, 0);
              ctx.lineTo(rw * 0.65, 0);
              ctx.stroke();
            }
            ctx.restore();
          }
        } else if (arch === 'patchwork-quilt') {
          const pad = 1;
          for (let r = 0; r < baseRows; r++) {
            for (let c = 0; c < baseCols; c++) {
              const meta = cache.tileMeta[(r * 31 + c) % cache.tileMeta.length];
              const px = c * cellW;
              const py = r * cellH;
              const wave = 0.5 + 0.5 * Math.sin(((c * dirX + r * dirY) * 0.52) - elapsed * cache.waveSpeed * 1.4 + meta.seedA * 2.4);
              const tVal = (wave * 0.72 + meta.seedB * 0.28 + elapsed * 0.03) % 1;
              const slot = Math.floor((meta.seedA * 6 + Math.floor(elapsed * meta.flipSpeed * 0.45)) % 6);
              const lMod = (wave - 0.5) * 20 + smoothMid * 8 * dyn;

              // Base square color
              ctx.fillStyle = sampleZenColor(tVal, slot, isOverlay ? 0.62 : 0.96, lMod);
              ctx.fillRect(px - 0.4, py - 0.4, cellW + 0.8, cellH + 0.8);

              // Geometric interior subdivision (quarter-circle, diagonal split, flowing wave fold, inner rectangle)
              const subMode = (meta.variant + Math.floor(elapsed * meta.flipSpeed * 0.25)) % 4;
              ctx.fillStyle = sampleZenColor((tVal + 0.34) % 1, slot + 2, isOverlay ? 0.58 : 0.92, -lMod * 0.6);
              ctx.beginPath();
              if (subMode === 0) {
                const rad = Math.min(cellW, cellH) * (0.72 + Math.sin(elapsed * 0.8 + meta.jitterPhase) * 0.16);
                ctx.moveTo(px, py);
                ctx.arc(px, py, rad, 0, Math.PI * 0.5);
                ctx.closePath();
              } else if (subMode === 1) {
                ctx.moveTo(px, py);
                ctx.lineTo(px + cellW + pad, py);
                ctx.lineTo(px, py + cellH + pad);
                ctx.closePath();
              } else if (subMode === 2) {
                const bend = Math.sin(elapsed * 0.7 + c * 0.6 + r * 0.4) * cellH * 0.36;
                ctx.moveTo(px, py + cellH * 0.5 + bend);
                ctx.quadraticCurveTo(px + cellW * 0.5, py + cellH * 0.5 - bend * 1.4, px + cellW, py + cellH * 0.5 + bend * 0.4);
                ctx.lineTo(px + cellW, py + cellH);
                ctx.lineTo(px, py + cellH);
                ctx.closePath();
              } else {
                const rw = cellW * (0.35 + wave * 0.42);
                const rh = cellH * (0.35 + (1 - wave) * 0.42);
                ctx.rect(px + (meta.seedB > 0.5 ? 0 : cellW - rw), py + (meta.seedA > 0.5 ? 0 : cellH - rh), rw, rh);
              }
              ctx.fill();
            }
          }
        } else if (arch === 'crystal-lattice') {
          const cols = baseCols + 2;
          const rows = baseRows + 2;
          const cw = width / (cols - 2);
          const ch = height / (rows - 2);

          // Glowing lit triangular clusters drifting smoothly across dark wireframe lattice
          for (let r = -1; r < rows - 1; r++) {
            const rowOff = (r & 1) ? cw * 0.5 : 0;
            for (let c = -1; c < cols - 1; c++) {
              const meta = cache.tileMeta[((r + 4) * 29 + c + 4) % cache.tileMeta.length];
              const x0 = c * cw + rowOff;
              const y0 = r * ch;
              const cxT = x0 + cw * 0.5;
              const cyT = y0 + ch * 0.5;
              const distNorm = Math.hypot((cxT - epiX) / width, (cyT - epiY) / height);
              const wave = Math.sin(((cxT * dirX + cyT * dirY) / minDim) * 5.2 - elapsed * cache.waveSpeed * 1.5);
              const energy = Math.max(0, Math.sin(wave * 1.4 + meta.seedA * 3.1) * 0.7 + (1 - Math.min(1, distNorm * 1.35)) * 0.55 + smoothBass * 0.25 * dyn);

              // Sub-triangles inside each quad cell
              const tris: Array<[number, number, number, number, number, number]> = [
                [x0, y0, x0 + cw, y0, x0 + cw * 0.5, y0 + ch],
                [x0, y0, x0 + cw * 0.5, y0 + ch, x0 - cw * 0.5, y0 + ch],
              ];
              for (let ti = 0; ti < 2; ti++) {
                const tr = tris[ti];
                const lit = energy * (ti === 0 ? 1 : 0.78) * (0.5 + 0.5 * Math.sin(elapsed * meta.flipSpeed * 1.6 + meta.seedB * 6.28));
                if (lit > 0.26) {
                  const tHue = (distNorm * 0.85 + ti * 0.14 + elapsed * 0.03 + meta.seedA * 0.15) % 1;
                  const fillA = Math.min(0.92, (lit - 0.18) * 1.05 * (isOverlay ? 0.65 : 1));
                  ctx.fillStyle = sampleZenColor(tHue, (c + r + ti) % 5, fillA, (lit - 0.5) * 32);
                  ctx.beginPath();
                  ctx.moveTo(tr[0], tr[1]);
                  ctx.lineTo(tr[2], tr[3]);
                  ctx.lineTo(tr[4], tr[5]);
                  ctx.closePath();
                  ctx.fill();
                }
              }
            }
          }

          // Fine crisp white wireframe grid + glowing vertex dots
          const wireA = Math.min(0.68, (0.28 + smoothHigh * 0.24 * dyn) * Math.min(1.2, vibrancy));
          ctx.strokeStyle = `rgba(255, 250, 248, ${wireA.toFixed(3)})`;
          ctx.lineWidth = Math.max(0.55, 0.75 * lineScale);
          ctx.beginPath();
          for (let r = -1; r < rows - 1; r++) {
            const rowOff = (r & 1) ? cw * 0.5 : 0;
            const y0 = r * ch;
            ctx.moveTo(-cw, y0);
            ctx.lineTo(width + cw, y0);
            for (let c = -1; c < cols; c++) {
              const x0 = c * cw + rowOff;
              ctx.moveTo(x0, y0);
              ctx.lineTo(x0 + cw * 0.5, y0 + ch);
              ctx.moveTo(x0, y0);
              ctx.lineTo(x0 - cw * 0.5, y0 + ch);
            }
          }
          ctx.stroke();

          ctx.fillStyle = `rgba(255, 252, 248, ${Math.min(0.95, wireA * 2.1 + Math.min(0.3, beatImpulse * 0.2)).toFixed(3)})`;
          const dotR = Math.max(1.0, 1.55 * lineScale * (1 + smoothHigh * 0.35 * dyn));
          for (let r = 0; r <= rows - 2; r++) {
            const rowOff = (r & 1) ? cw * 0.5 : 0;
            const y0 = r * ch;
            for (let c = -1; c <= cols - 2; c++) {
              const x0 = c * cw + rowOff;
              ctx.beginPath();
              ctx.arc(x0, y0, dotR, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else if (arch === 'pastel-mosaic') {
          const triW = cellW * 1.05;
          const triH = cellH * 1.05;
          const cols = Math.ceil(width / triW) + 2;
          const rows = Math.ceil(height / triH) + 2;
          for (let r = -1; r < rows; r++) {
            const rowOff = (r & 1) ? triW * 0.5 : 0;
            const y0 = r * triH;
            for (let c = -1; c < cols; c++) {
              const x0 = c * triW + rowOff;
              for (let ti = 0; ti < 2; ti++) {
                const meta = cache.tileMeta[((r + 3) * 37 + (c + 3) * 2 + ti) % cache.tileMeta.length];
                const wave = 0.5 + 0.5 * Math.sin(((c * dirX + r * dirY) * 0.42 + ti * 0.35) - elapsed * cache.waveSpeed * 0.9);
                const driftSlot = Math.floor((wave * 4.5 + meta.seedA * 3 + elapsed * 0.08) % 6);
                const tVal = (wave * 0.65 + meta.seedB * 0.35 + elapsed * 0.025) % 1;
                const lMod = (meta.seedB - 0.5) * 18 + Math.sin(elapsed * 0.6 + meta.jitterPhase) * 8;
                ctx.fillStyle = sampleZenColor(tVal, driftSlot, isOverlay ? 0.58 : 0.98, lMod);
                ctx.beginPath();
                if (ti === 0) {
                  ctx.moveTo(x0, y0 + triH);
                  ctx.lineTo(x0 + triW * 0.5, y0);
                  ctx.lineTo(x0 + triW, y0 + triH);
                } else {
                  ctx.moveTo(x0 + triW * 0.5, y0);
                  ctx.lineTo(x0 + triW * 1.5, y0);
                  ctx.lineTo(x0 + triW, y0 + triH);
                }
                ctx.closePath();
                ctx.fill();
              }
            }
          }
        } else if (arch === 'relief-hexwall') {
          // 3D raised isometric hexagonal pyramids with beveled highlight edges & directional shading
          const hexR = Math.max(28, minDim / (Math.max(5.5, baseRows * 0.72)));
          const dx = hexR * 1.732;
          const dy = hexR * 1.5;
          const cols = Math.ceil(width / dx) + 2;
          const rows = Math.ceil(height / dy) + 2;
          const lightAngle = flowAngle * 0.55 + Math.sin(elapsed * 0.25) * 0.6;
          const lx = Math.cos(lightAngle);
          const ly = Math.sin(lightAngle);

          for (let r = -1; r < rows; r++) {
            const xOff = (r & 1) ? dx * 0.5 : 0;
            const cyH = r * dy;
            for (let c = -1; c < cols; c++) {
              const cxH = c * dx + xOff;
              const meta = cache.tileMeta[((r + 3) * 23 + c + 3) % cache.tileMeta.length];
              const wave = 0.5 + 0.5 * Math.sin(((cxH * dirX + cyH * dirY) / minDim) * 3.2 - elapsed * cache.waveSpeed * 1.15 + meta.seedA * 1.2);
              const elev = (wave * 0.8 + smoothBass * 0.35 * dyn) * (meta.seedB > 0.3 ? 1 : 0.45);
              const apexX = cxH + lx * hexR * 0.14 * elev + Math.sin(elapsed * 0.8 + meta.jitterPhase) * hexR * 0.08;
              const apexY = cyH + ly * hexR * 0.14 * elev - hexR * 0.16 * elev;
              const tHue = (((cxH / width) * 0.75 + (cyH / height) * 0.35 + elapsed * 0.035 + meta.hueJitter / 360) % 1 + 1) % 1;
              const slot = Math.floor(tHue * 6) % 6;

              for (let k = 0; k < 6; k++) {
                const a0 = (k / 6) * Math.PI * 2 + Math.PI / 6;
                const a1 = ((k + 1) / 6) * Math.PI * 2 + Math.PI / 6;
                const vx0 = cxH + Math.cos(a0) * hexR;
                const vy0 = cyH + Math.sin(a0) * hexR;
                const vx1 = cxH + Math.cos(a1) * hexR;
                const vy1 = cyH + Math.sin(a1) * hexR;
                const midA = (a0 + a1) * 0.5;
                const dot = Math.cos(midA) * lx + Math.sin(midA) * ly;
                const lMod = dot * (24 + elev * 12) + smoothHigh * 8 * dyn;

                ctx.fillStyle = sampleZenColor(tHue, slot, isOverlay ? 0.62 : 0.96, lMod);
                ctx.beginPath();
                ctx.moveTo(apexX, apexY);
                ctx.lineTo(vx0, vy0);
                ctx.lineTo(vx1, vy1);
                ctx.closePath();
                ctx.fill();

                ctx.strokeStyle = `rgba(255, 255, 255, ${(0.22 + Math.max(0, dot) * 0.48 + smoothHigh * 0.16 * dyn).toFixed(3)})`;
                ctx.lineWidth = Math.max(0.65, 1.05 * lineScale);
                ctx.stroke();
              }
            }
          }
        } else if (arch === 'origami-wave') {
          // 3D folded origami spikes twisting outward from a drifting focal epicenter
          const step = Math.max(36, minDim / Math.max(8, baseRows * 1.15));
          const cols = Math.ceil(width / step) + 2;
          const rows = Math.ceil(height / step) + 2;
          for (let r = -1; r < rows; r++) {
            const xOff = (r & 1) ? step * 0.5 : 0;
            for (let c = -1; c < cols; c++) {
              const bx = c * step + xOff;
              const by = r * step * 0.88;
              const vx = bx - epiX;
              const vy = by - epiY;
              const dist = Math.hypot(vx, vy) || 1;
              const distN = dist / (minDim * 0.72);
              const meta = cache.tileMeta[((r + 3) * 31 + c + 3) % cache.tileMeta.length];
              const ripple = 0.5 + 0.5 * Math.sin(distN * 7.2 - elapsed * cache.waveSpeed * 1.9 + Math.atan2(vy, vx) * 2);
              const spikeLen = step * (0.28 + ripple * 0.88 + smoothBass * 0.42 * dyn) * Math.min(1.2, 0.35 + distN * 0.85);
              const tipX = bx + (vx / dist) * spikeLen;
              const tipY = by + (vy / dist) * spikeLen;
              const perpX = -vy / dist;
              const perpY = vx / dist;
              const baseW = step * 0.52;
              const ax = bx + perpX * baseW;
              const ay = by + perpY * baseW;
              const cxP = bx - perpX * baseW;
              const cyP = by - perpY * baseW;

              const angHue = ((Math.atan2(vy, vx) / (Math.PI * 2) + 0.5 + elapsed * 0.03 + distN * 0.12) % 1 + 1) % 1;
              const darkCore = Math.max(0, 1 - distN * 2.1);
              const slot = Math.floor(angHue * 6) % 6;

              // Lit origami face
              ctx.fillStyle = sampleZenColor(angHue, slot, isOverlay ? 0.6 : 0.96, 18 - darkCore * 38 + (meta.seedA - 0.5) * 14);
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(tipX, tipY);
              ctx.lineTo(bx, by);
              ctx.closePath();
              ctx.fill();

              // Folded shadow origami face
              ctx.fillStyle = sampleZenColor(angHue, slot, isOverlay ? 0.55 : 0.94, -18 - darkCore * 34);
              ctx.beginPath();
              ctx.moveTo(cxP, cyP);
              ctx.lineTo(tipX, tipY);
              ctx.lineTo(bx, by);
              ctx.closePath();
              ctx.fill();
            }
          }
        } else {
          // 'voronoi-shards' — living low-poly crystal mesh with animated drifting vertices
          const cols = Math.min(20, baseCols + 2);
          const rows = Math.min(14, baseRows + 2);
          const cw = width / (cols - 1);
          const ch = height / (rows - 1);
          const vxArr: number[] = new Array(cols * rows);
          const vyArr: number[] = new Array(cols * rows);

          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const i = r * cols + c;
              const edgeX = c === 0 || c === cols - 1;
              const edgeY = r === 0 || r === rows - 1;
              const meta = cache.tileMeta[i % cache.tileMeta.length];
              const wobbleX = edgeX ? 0 : (meta.jitterX + Math.sin(elapsed * 0.55 + meta.jitterPhase + r * 0.6) * 0.34) * cw;
              const wobbleY = edgeY ? 0 : (meta.jitterY + Math.cos(elapsed * 0.48 + meta.jitterPhase + c * 0.5) * 0.34) * ch;
              vxArr[i] = c * cw + wobbleX;
              vyArr[i] = r * ch + wobbleY;
            }
          }

          for (let r = 0; r < rows - 1; r++) {
            for (let c = 0; c < cols - 1; c++) {
              const i00 = r * cols + c;
              const i10 = i00 + 1;
              const i01 = i00 + cols;
              const i11 = i01 + 1;
              const flip = ((r + c) & 1) === 0;
              const tris: Array<[number, number, number]> = flip
                ? [[i00, i10, i11], [i00, i11, i01]]
                : [[i00, i10, i01], [i10, i11, i01]];

              for (let ti = 0; ti < 2; ti++) {
                const [a, b, d] = tris[ti];
                const midX = (vxArr[a] + vxArr[b] + vxArr[d]) / 3;
                const midY = (vyArr[a] + vyArr[b] + vyArr[d]) / 3;
                const meta = cache.tileMeta[(i00 * 2 + ti) % cache.tileMeta.length];
                const swirl = 0.5 + 0.5 * Math.sin(((midX * dirX + midY * dirY) / minDim) * 4.4 - elapsed * cache.waveSpeed * 1.15);
                const focalBoost = Math.max(0, 1 - Math.hypot((midX - epiX) / width, (midY - epiY) / height) * 1.7);
                const tVal = (swirl * 0.68 + meta.seedA * 0.32 + elapsed * 0.04) % 1;
                const lMod = (meta.seedB - 0.5) * 28 + focalBoost * 24 + smoothHigh * 10 * dyn - (swirl < 0.2 ? 22 : 0);

                ctx.fillStyle = sampleZenColor(tVal, Math.floor((tVal * 6) % 6), isOverlay ? 0.64 : 0.96, lMod);
                ctx.beginPath();
                ctx.moveTo(vxArr[a], vyArr[a]);
                ctx.lineTo(vxArr[b], vyArr[b]);
                ctx.lineTo(vxArr[d], vyArr[d]);
                ctx.closePath();
                ctx.fill();

                ctx.strokeStyle = `rgba(255, 255, 255, ${(0.08 + focalBoost * 0.16).toFixed(3)})`;
                ctx.lineWidth = Math.max(0.45, 0.55 * lineScale);
                ctx.stroke();
              }
            }
          }
        }

        ctx.restore();
      };

      // Render primary archetype + smoothly morph into next archetype with cross-fade!
      if (morphT <= 0.005) {
        renderZenArch(archA, 1.0);
      } else {
        renderZenArch(archA, 1.0 - morphT * 0.92);
        renderZenArch(archB, morphT);
      }

      // Subtle drifting Zen ambient vignette for depth (skipped in mix/custom backdrop modes)
      if (!isOverlay) {
        const vig = ctx.createRadialGradient(width * 0.5, height * 0.5, minDim * 0.3, width * 0.5, height * 0.5, Math.max(width, height) * 0.78);
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, 'rgba(4, 4, 10, 0.36)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);
      }
    } else if (mode === 37) {
      // 38. Laser Fire (7 Spectral Stage Archetypes: Mirror Peaks, Curtain Hills, Aurora Mountains, Glass Pipes, Prism City, LED Matrix & Laser Grid)
      const s = seed + colorOffset * 83.7;
      if (!sim.laserFireCaches) {
        sim.laserFireCaches = {};
      }
      let cache = sim.laserFireCaches[colorOffset];
      if (!cache || cache.seedKey !== s) {
        cache = buildLaserFireCache(s);
        sim.laserFireCaches[colorOffset] = cache;
      }

      const safeDt = Math.min(0.05, Math.max(0.001, dtSec)) * (prefersReducedMotion ? 0.3 : 1);
      const audioTempo = 1 + smoothBass * 0.38 * dyn + smoothMid * 0.28 * dyn + Math.min(0.7, beatImpulse) * 0.24 * dyn;
      cache.simTime += safeDt * stepScale * audioTempo;
      const elapsed = cache.simTime + s * 0.02;
      const vibrancy = Math.max(0.45, glow);
      const lineScale = Math.max(0.72, Math.min(1.65, minDim / 780));
      const isOverlay = colorOffset > 0 || hasCustomBackdrop;

      const [pHue0, pSat0] = hexToHsl(palette[0]);
      const [pHue1, pSat1] = hexToHsl(palette[1]);
      const [pHue2] = hexToHsl(palette[2]);
      const [pHue3] = hexToHsl(palette[3]);
      const isMono = pSat0 < 8 && pSat1 < 8;
      const hueDrift = hueShift + hueOffset + elapsed * cache.hueDriftRate + cache.hueBaseOffset * 0.22;

      // Update silky smoothed spectrum bins (prevents harsh jitter on spires, pipes & LEDs)
      const smoothRate = Math.min(1, safeDt * (10 + smoothBass * 8));
      for (let i = 0; i < 128; i++) {
        const srcIdx = Math.min(freqData.length - 1, Math.floor((i / 128) * Math.min(96, freqData.length)));
        const target = freqData[srcIdx] / 255;
        const curr = cache.smoothedBins[i];
        cache.smoothedBins[i] = target > curr ? curr + (target - curr) * Math.min(1, smoothRate * 1.9) : curr + (target - curr) * smoothRate * 0.65;
      }

      const sampleLaserFreq = (u01: number): number => {
        const u = Math.max(0, Math.min(1, u01));
        const mapped = cache.mirrorSym ? Math.abs(u * 2 - 1) : u;
        const f = mapped * 92;
        const i0 = Math.max(0, Math.min(126, Math.floor(f)));
        const frac = f - i0;
        const base = cache.smoothedBins[i0] * (1 - frac) + cache.smoothedBins[i0 + 1] * frac;
        const wave = 0.08 + 0.06 * Math.sin(u * 14 + elapsed * cache.waveSpeed * 2.2 * cache.waveDir);
        return Math.min(1.18, base * (0.9 + dyn * 0.35) + wave + smoothBass * 0.1 * dyn);
      };

      const sampleFireHue = (u01: number): number => {
        if (isMono) return 212;
        if (pIdx > 0) {
          const pHues = [pHue0, pHue1, pHue2, pHue3];
          const pos = Math.max(0, Math.min(0.999, u01)) * 3;
          const idx = Math.floor(pos);
          const f = pos - idx;
          const h0 = pHues[idx];
          const h1 = pHues[idx + 1];
          const diff = (((h1 - h0) % 360) + 540) % 360 - 180;
          return hexWrapHue(h0 + diff * f + hueDrift * 0.55);
        }
        if (cache.paletteMood === 0) {
          // Cyber Horizon: amber/orange edges -> violet -> electric blue/cyan center -> crimson/gold
          const wave = Math.sin(u01 * Math.PI * 2 + 0.5);
          return hexWrapHue(222 + wave * 135 + hueDrift);
        }
        if (cache.paletteMood === 1) {
          // Aurora Fire: cyan/teal -> indigo -> magenta -> fiery orange/gold
          return hexWrapHue(178 + u01 * 218 + hueDrift);
        }
        if (cache.paletteMood === 2) {
          // Prism Spectrum: bold incandescent rainbow sweep
          return hexWrapHue(18 + u01 * 320 + hueDrift);
        }
        // Molten Laser: gold/orange/crimson -> royal violet -> electric blue
        return hexWrapHue(38 + Math.pow(u01, 0.9) * 240 + hueDrift);
      };

      const satBase = isMono ? 6 : Math.min(100, Math.max(68, 86 + vibrancy * 10));
      const pLen = cache.playlist.length;
      const rawPhase = elapsed / cache.morphPeriodSec;
      const idxA = pLen === 1 ? 0 : ((Math.floor(rawPhase) % pLen) + pLen) % pLen;
      const idxB = pLen === 1 ? 0 : (idxA + 1) % pLen;
      const localFrac = rawPhase - Math.floor(rawPhase);
      const transStart = 1 - cache.morphTransFrac;
      let morphT = 0;
      if (pLen > 1 && localFrac > transStart) {
        const u = Math.min(1, Math.max(0, (localFrac - transStart) / cache.morphTransFrac));
        morphT = u * u * (3 - 2 * u);
      }

      const horizonY = height * (cache.horizonY + Math.sin(elapsed * 0.14) * 0.018);
      const floorH = Math.max(60, height - horizonY);
      const ampMax = Math.min(height * 0.44, horizonY * 0.86) * cache.scaleMult;

      const renderLaserArch = (arch: LaserFireArchetype, archAlpha: number) => {
        if (archAlpha <= 0.015) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, archAlpha * layerAlpha));

        if (!isOverlay) {
          const bgG = ctx.createLinearGradient(0, 0, 0, height);
          bgG.addColorStop(0, '#010105');
          bgG.addColorStop(Math.max(0.1, horizonY / height - 0.08), isMono ? '#0d1018' : `hsla(${sampleFireHue(0.5).toFixed(1)}, 46%, 6%, 1)`);
          bgG.addColorStop(1, '#020208');
          ctx.fillStyle = bgG;
          ctx.fillRect(0, 0, width, height);
        }

        ctx.globalCompositeOperation = 'lighter';

        if (arch === 'mirror-peaks') {
          // 1. Curved glowing neon spectral peaks + glossy perspective tile mirror floor
          const cols = Math.max(38, Math.min(84, Math.round(64 * den * cache.densityMult)));
          const baseCurve = (u: number) => horizonY + Math.sin(u * Math.PI) * (-floorH * 0.12) + Math.pow((u - 0.5) * 2, 2) * (floorH * 0.16);

          // Perspective mosaic floor tiles reflecting the spectral peaks
          const rowsF = 11;
          const tilesX = Math.max(20, Math.round(cols * 0.5));
          for (let r = 0; r < rowsF; r++) {
            const z0 = r / rowsF;
            const z1 = (r + 1) / rowsF;
            const p0 = Math.pow(z0, 1.85);
            const p1 = Math.pow(z1, 1.85);
            const y0 = horizonY + p0 * floorH;
            const y1 = horizonY + p1 * floorH;
            const spread0 = 0.68 + p0 * 0.72;
            const spread1 = 0.68 + p1 * 0.72;
            for (let c = 0; c < tilesX; c++) {
              const u0 = c / tilesX;
              const u1 = (c + 1) / tilesX;
              const uMid = (u0 + u1) * 0.5;
              const amp = sampleLaserFreq(uMid);
              const shimmer = 0.55 + 0.45 * Math.sin(c * 2.1 + r * 1.4 - elapsed * cache.waveSpeed * 3.1 * cache.waveDir);
              const alpha = (0.09 + amp * 0.34 * shimmer) * (1 - z0 * 0.42) * cache.reflectionStrength * 1.3;
              if (alpha < 0.03) continue;
              const h = sampleFireHue(uMid);
              const x00 = width * 0.5 + (u0 - 0.5) * width * spread0;
              const x10 = width * 0.5 + (u1 - 0.5) * width * spread0;
              const x11 = width * 0.5 + (u1 - 0.5) * width * spread1;
              const x01 = width * 0.5 + (u0 - 0.5) * width * spread1;
              ctx.fillStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${isMono ? 68 : 54}%, ${Math.min(0.75, alpha).toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(x00, y0);
              ctx.lineTo(x10, y0);
              ctx.lineTo(x11, y1 - 1);
              ctx.lineTo(x01, y1 - 1);
              ctx.closePath();
              ctx.fill();
            }
          }

          // Multi-layered glowing peak curtains (back soft halo -> sharp incandescent spikes)
          for (let layerI = 0; layerI < 3; layerI++) {
            const sc = layerI === 0 ? 1.12 : layerI === 1 ? 0.96 : 0.78;
            const lw = (layerI === 0 ? 4.2 : layerI === 1 ? 1.9 : 1.05) * lineScale;
            for (let i = 0; i < cols; i++) {
              const u = i / Math.max(1, cols - 1);
              const x = u * width;
              const by = baseCurve(u);
              const amp = sampleLaserFreq(u) * sc;
              const peakH = Math.max(6, amp * ampMax);
              const h = sampleFireHue(u);
              const a = (layerI === 0 ? 0.24 : layerI === 1 ? 0.62 : 0.92) * Math.min(1.2, vibrancy);
              const g = ctx.createLinearGradient(x, by, x, by - peakH);
              g.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, ${isMono ? 86 : 64}%, ${a.toFixed(3)})`);
              g.addColorStop(0.65, `hsla(${hexWrapHue(h + 14).toFixed(1)}, ${satBase}%, 72%, ${(a * 0.72).toFixed(3)})`);
              g.addColorStop(1, `hsla(${h.toFixed(1)}, ${isMono ? 4 : 40}%, 96%, ${(a * 0.95).toFixed(3)})`);
              ctx.strokeStyle = g;
              ctx.lineWidth = lw;
              ctx.beginPath();
              ctx.moveTo(x, by);
              ctx.lineTo(x, by - peakH);
              ctx.stroke();
            }
          }
        } else if (arch === 'curtain-hills') {
          // 2. Ultra-fine vertical needle curtain behind glowing wireframe ribbon hills
          const needles = Math.max(60, Math.min(140, Math.round(112 * den * cache.densityMult)));
          for (let i = 0; i < needles; i++) {
            const u = i / Math.max(1, needles - 1);
            const x = u * width;
            const amp = sampleLaserFreq(u);
            const len = height * (0.28 + amp * 0.62);
            const h = isMono ? 212 : hexWrapHue(sampleFireHue(u * 0.55 + 0.15));
            const ng = ctx.createLinearGradient(x, height * 0.04, x, height * 0.04 + len);
            ng.addColorStop(0, 'rgba(0,0,0,0)');
            ng.addColorStop(0.28, `hsla(${h.toFixed(1)}, ${satBase}%, 68%, ${(0.18 + amp * 0.36).toFixed(3)})`);
            ng.addColorStop(1, `hsla(${hexWrapHue(h + 18).toFixed(1)}, ${satBase}%, 82%, ${(0.08 + amp * 0.2).toFixed(3)})`);
            ctx.strokeStyle = ng;
            ctx.lineWidth = Math.max(0.8, 1.3 * lineScale);
            ctx.beginPath();
            ctx.moveTo(x, height * 0.02);
            ctx.lineTo(x, Math.min(height, height * 0.08 + len));
            ctx.stroke();
          }

          // Flowing multi-ribbon wireframe hills in warm fire / violet / cyan
          const strands = Math.max(12, Math.min(24, Math.round(18 * den)));
          const segs = 64;
          for (let sIdx = 0; sIdx < strands; sIdx++) {
            const f = sIdx / Math.max(1, strands - 1);
            const baseY = height * (0.56 + f * 0.42);
            ctx.beginPath();
            for (let k = 0; k <= segs; k++) {
              const u = k / segs;
              const x = u * width;
              const freqA = sampleLaserFreq(u);
              const hill =
                Math.sin(u * Math.PI * 2.6 + elapsed * cache.waveSpeed * 0.9 * cache.waveDir + f * 3.1) * (height * 0.11) +
                Math.cos(u * Math.PI * 4.4 - elapsed * cache.waveSpeed * 1.35 + f * 1.7) * (height * 0.045);
              const y = baseY + hill * (0.75 + freqA * 0.85) - freqA * height * 0.14;
              if (k === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            const hg = ctx.createLinearGradient(0, 0, width, 0);
            hg.addColorStop(0, `hsla(${sampleFireHue(0.05 + f * 0.18).toFixed(1)}, ${satBase}%, 66%, ${(0.34 + f * 0.36).toFixed(3)})`);
            hg.addColorStop(0.5, `hsla(${sampleFireHue(0.45 + f * 0.15).toFixed(1)}, ${satBase}%, 64%, ${(0.38 + f * 0.36).toFixed(3)})`);
            hg.addColorStop(1, `hsla(${sampleFireHue(0.85 - f * 0.15).toFixed(1)}, ${satBase}%, 68%, ${(0.34 + f * 0.36).toFixed(3)})`);
            ctx.strokeStyle = hg;
            ctx.lineWidth = Math.max(0.8, (1.1 + f * 0.9) * lineScale);
            ctx.stroke();
          }
        } else if (arch === 'aurora-mountains') {
          // 3. Layered translucent silky aurora wave mountains + vertical light pillars + floor reflection
          const layers = Math.max(6, Math.min(11, Math.round(8 * den)));
          const segs = 72;
          // Soft vertical aurora rays behind mountain crests
          const rayCount = 26;
          for (let r = 0; r < rayCount; r++) {
            const u = (r + 0.5) / rayCount;
            const amp = sampleLaserFreq(u);
            if (amp < 0.24) continue;
            const x = u * width;
            const rayW = (width / rayCount) * (0.9 + amp * 0.6);
            const h = sampleFireHue(u);
            const rg = ctx.createLinearGradient(x, horizonY, x, horizonY - ampMax * (0.7 + amp * 0.55));
            rg.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, 68%, ${(amp * 0.34).toFixed(3)})`);
            rg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = rg;
            ctx.fillRect(x - rayW * 0.5, horizonY - ampMax * (0.7 + amp * 0.55), rayW, ampMax * (0.7 + amp * 0.55));
          }

          for (let li = layers - 1; li >= 0; li--) {
            const f = li / Math.max(1, layers - 1);
            const yBase = horizonY + f * floorH * 0.16;
            const hScale = (1 - f * 0.48) * ampMax * 1.15;
            const pts: Array<[number, number]> = [];
            for (let k = 0; k <= segs; k++) {
              const u = k / segs;
              const amp = sampleLaserFreq((u + li * 0.03) % 1);
              const wave = Math.sin(u * Math.PI * (3 + li * 0.5) + elapsed * cache.waveSpeed * (0.7 + f * 0.6) * cache.waveDir + li * 1.3);
              const py = yBase - Math.max(4, (amp * 0.72 + (0.5 + 0.5 * wave) * 0.42) * hScale);
              pts.push([u * width, py]);
            }

            const fg = ctx.createLinearGradient(0, yBase - hScale, width, yBase);
            fg.addColorStop(0, `hsla(${sampleFireHue(0.08 + f * 0.1).toFixed(1)}, ${satBase}%, ${42 + f * 24}%, ${(0.14 + (1 - f) * 0.18).toFixed(3)})`);
            fg.addColorStop(0.5, `hsla(${sampleFireHue(0.52 - f * 0.1).toFixed(1)}, ${satBase}%, ${48 + f * 22}%, ${(0.16 + (1 - f) * 0.18).toFixed(3)})`);
            fg.addColorStop(1, `hsla(${sampleFireHue(0.88 - f * 0.14).toFixed(1)}, ${satBase}%, ${48 + f * 22}%, ${(0.14 + (1 - f) * 0.18).toFixed(3)})`);
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.moveTo(0, yBase);
            for (let k = 0; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
            ctx.lineTo(width, yBase);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = `hsla(${sampleFireHue(0.35 + f * 0.4).toFixed(1)}, ${isMono ? 6 : 78}%, ${76 + f * 18}%, ${(0.46 + f * 0.34).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.85, (1.2 + f * 0.6) * lineScale);
            ctx.beginPath();
            for (let k = 0; k < pts.length; k++) {
              if (k === 0) ctx.moveTo(pts[k][0], pts[k][1]);
              else ctx.lineTo(pts[k][0], pts[k][1]);
            }
            ctx.stroke();

            // Subtle glossy reflection beneath front waves
            if (li <= 2) {
              ctx.strokeStyle = `hsla(${sampleFireHue(0.35 + f * 0.35).toFixed(1)}, ${satBase}%, 62%, ${(0.24 * cache.reflectionStrength).toFixed(3)})`;
              ctx.lineWidth = Math.max(0.7, 1.0 * lineScale);
              ctx.beginPath();
              for (let k = 0; k < pts.length; k++) {
                const ry = yBase + (yBase - pts[k][1]) * 0.38;
                if (k === 0) ctx.moveTo(pts[k][0], ry);
                else ctx.lineTo(pts[k][0], ry);
              }
              ctx.stroke();
            }
          }
        } else if (arch === 'glass-pipes') {
          // 4. Tall segmented glowing cylindrical glass harmonic tubes + swirling parabolic arcs
          const pipeCount = Math.max(20, Math.min(44, Math.round(32 * den * cache.densityMult)));
          const pw = width / pipeCount;
          for (let i = 0; i < pipeCount; i++) {
            const u = (i + 0.5) / pipeCount;
            const x = i * pw;
            const amp = sampleLaserFreq(u);
            const h = sampleFireHue(u);
            const pipeTop = height * (0.04 + (1 - amp) * 0.22 * (0.4 + cache.pipeSeeds[i % cache.pipeSeeds.length] * 0.6));
            const pg = ctx.createLinearGradient(x, pipeTop, x + pw, pipeTop);
            pg.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, 68%, ${(0.28 + amp * 0.32).toFixed(3)})`);
            pg.addColorStop(0.5, `hsla(${h.toFixed(1)}, ${satBase}%, 42%, 0.04)`);
            pg.addColorStop(1, `hsla(${hexWrapHue(h + 16).toFixed(1)}, ${satBase}%, 72%, ${(0.3 + amp * 0.32).toFixed(3)})`);
            ctx.fillStyle = pg;
            ctx.fillRect(x + pw * 0.14, pipeTop, pw * 0.72, height - pipeTop);

            // Glowing horizontal harmonic rings inside each glass pipe
            const rings = 5 + Math.floor(amp * 5);
            for (let rg = 0; rg < rings; rg++) {
              const ry = height * (0.82 - (rg / rings) * (0.55 + amp * 0.22) - Math.sin(elapsed * 1.4 + i) * 0.02);
              ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 58}%, 86%, ${(0.24 + amp * 0.52).toFixed(3)})`;
              ctx.lineWidth = Math.max(0.8, 1.4 * lineScale);
              ctx.beginPath();
              ctx.ellipse(x + pw * 0.5, ry, pw * 0.36, pw * 0.1, 0, 0, Math.PI * 2);
              ctx.stroke();
            }

            // Crisp bright inner laser core bar
            const barH = Math.max(12, amp * ampMax * 0.92);
            const barG = ctx.createLinearGradient(0, height * 0.78, 0, height * 0.78 - barH);
            barG.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, 72%, 0.85)`);
            barG.addColorStop(1, `hsla(${hexWrapHue(h + 24).toFixed(1)}, ${isMono ? 4 : 36}%, 96%, 0.95)`);
            ctx.fillStyle = barG;
            ctx.fillRect(x + pw * 0.42, height * 0.78 - barH, Math.max(2, pw * 0.16), barH);
          }

          // Swirling parabolic wave arcs lacing across bottom stage
          const arcCount = 12;
          for (let a = 0; a < arcCount; a++) {
            const f = a / arcCount;
            ctx.strokeStyle = `hsla(${sampleFireHue(f + elapsed * 0.04).toFixed(1)}, ${satBase}%, 72%, ${(0.3 + smoothMid * 0.3 * dyn).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.8, 1.3 * lineScale);
            ctx.beginPath();
            for (let k = 0; k <= 56; k++) {
              const u = k / 56;
              const y = height * (0.74 + f * 0.22) - Math.abs(Math.sin(u * Math.PI * 3.2 + elapsed * cache.waveSpeed * 1.1 * cache.waveDir + a * 0.85)) * (height * (0.1 + smoothBass * 0.09 * dyn));
              if (k === 0) ctx.moveTo(u * width, y);
              else ctx.lineTo(u * width, y);
            }
            ctx.stroke();
          }
        } else if (arch === 'prism-city') {
          // 5. Bold translucent 3D glowing glass prism towers + laser spline floor reflections
          const pillarCount = Math.max(18, Math.min(36, Math.round(26 * den * cache.densityMult)));
          const slotW = width / pillarCount;

          // Swirling glowing laser lines across reflective dark floor
          const laneCount = 14;
          for (let l = 0; l < laneCount; l++) {
            const uBase = (l + 0.5) / laneCount;
            const lh = sampleFireHue(uBase);
            ctx.strokeStyle = `hsla(${lh.toFixed(1)}, ${satBase}%, 72%, ${(0.34 + smoothMid * 0.26 * dyn).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.8, 1.35 * lineScale);
            ctx.beginPath();
            ctx.moveTo(uBase * width, horizonY);
            const sway = Math.sin(elapsed * 0.7 + l * 0.9) * width * 0.12;
            const endX = width * 0.5 + (uBase - 0.5) * width * 1.55 + sway;
            ctx.bezierCurveTo(uBase * width - sway * 0.4, horizonY + floorH * 0.35, endX + sway * 0.3, horizonY + floorH * 0.7, endX, height);
            ctx.stroke();
          }

          for (let i = 0; i < pillarCount; i++) {
            const u = (i + 0.5) / pillarCount;
            const amp = sampleLaserFreq(u);
            const h = sampleFireHue(u);
            const pw = slotW * (0.52 + (i % 3) * 0.1);
            const px = i * slotW + (slotW - pw) * 0.5;
            const ph = Math.max(24, amp * ampMax * 1.25 + (cache.pipeSeeds[i % cache.pipeSeeds.length] * 48));
            const py = horizonY - ph;

            // Main translucent glass tower
            const tg = ctx.createLinearGradient(px, py, px, horizonY);
            tg.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, ${isMono ? 92 : 76}%, 0.76)`);
            tg.addColorStop(0.55, `hsla(${hexWrapHue(h + 14).toFixed(1)}, ${satBase}%, 58%, 0.46)`);
            tg.addColorStop(1, `hsla(${h.toFixed(1)}, ${satBase}%, 42%, 0.18)`);
            ctx.fillStyle = tg;
            ctx.fillRect(px, py, pw, ph);

            // Bright crisp top & vertical prism edge rims
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 44}%, 94%, 0.68)`;
            ctx.lineWidth = Math.max(0.75, 1.15 * lineScale);
            ctx.strokeRect(px, py, pw, ph);

            // Tall upward skybeam glow extension
            const bg = ctx.createLinearGradient(0, py, 0, 0);
            bg.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, 72%, ${(0.18 + amp * 0.24).toFixed(3)})`);
            bg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = bg;
            ctx.fillRect(px, 0, pw, py);

            // Mirror floor reflection below horizon
            const refH = Math.min(floorH * 0.85, ph * 0.58);
            const rg = ctx.createLinearGradient(0, horizonY, 0, horizonY + refH);
            rg.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, 66%, ${(0.38 * cache.reflectionStrength).toFixed(3)})`);
            rg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = rg;
            ctx.fillRect(px, horizonY, pw, refH);
          }
        } else if (arch === 'led-matrix') {
          // 6. Full-height glowing LED brick matrix wall curving onto glossy grid floor
          const cols = Math.max(26, Math.min(54, Math.round(40 * den * cache.densityMult)));
          const rows = Math.max(18, Math.min(34, Math.round(26 * den)));
          const cw = width / cols;
          const rh = (horizonY - 8) / rows;
          for (let c = 0; c < cols; c++) {
            const u = (c + 0.5) / cols;
            const amp = sampleLaserFreq(u);
            const litRows = Math.max(3, Math.round(amp * rows * 1.05));
            const h = sampleFireHue(u);
            const x = c * cw + 1;
            const bw = Math.max(2, cw - 2);
            for (let r = 0; r < rows; r++) {
              const frac = r / rows;
              if (r > litRows && cache.pipeSeeds[(c * 13 + r) % cache.pipeSeeds.length] < 0.72) continue;
              const isPeak = r <= litRows;
              const y = horizonY - (r + 1) * rh;
              const a = isPeak ? (0.38 + (1 - frac * 0.5) * 0.56) * Math.min(1.2, vibrancy) : 0.14;
              ctx.fillStyle = `hsla(${hexWrapHue(h + (r % 3) * 6).toFixed(1)}, ${satBase}%, ${isPeak ? Math.min(92, 52 + (1 - frac) * 32) : 44}%, ${Math.min(0.95, a).toFixed(3)})`;
              ctx.fillRect(x, y, bw, Math.max(2, rh - 1.8));
            }

            // Curved reflective floor continuation strip
            const fSteps = 7;
            for (let f = 0; f < fSteps; f++) {
              const z0 = f / fSteps;
              const z1 = (f + 1) / fSteps;
              const y0 = horizonY + Math.pow(z0, 1.55) * floorH;
              const y1 = horizonY + Math.pow(z1, 1.55) * floorH;
              const s0 = 0.85 + Math.pow(z0, 1.55) * 0.55;
              const s1 = 0.85 + Math.pow(z1, 1.55) * 0.55;
              const xl0 = width * 0.5 + ((c / cols) - 0.5) * width * s0;
              const xr0 = width * 0.5 + (((c + 1) / cols) - 0.5) * width * s0;
              const xr1 = width * 0.5 + (((c + 1) / cols) - 0.5) * width * s1;
              const xl1 = width * 0.5 + ((c / cols) - 0.5) * width * s1;
              ctx.fillStyle = `hsla(${h.toFixed(1)}, ${satBase}%, 58%, ${(amp * (1 - z0 * 0.72) * 0.52 * cache.reflectionStrength).toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(xl0 + 0.5, y0 + 0.5);
              ctx.lineTo(xr0 - 0.5, y0 + 0.5);
              ctx.lineTo(xr1 - 0.5, y1 - 0.8);
              ctx.lineTo(xl1 + 0.5, y1 - 0.8);
              ctx.closePath();
              ctx.fill();
            }
          }
        } else {
          // 7. 'laser-grid' — dense razor-sharp laser spikes + gossamer ribbons over perspective wireframe floor
          const gridRows = 9;
          const gridCols = 18;
          ctx.lineWidth = Math.max(0.65, 1.0 * lineScale);
          for (let r = 0; r <= gridRows; r++) {
            const p = Math.pow(r / gridRows, 1.75);
            const y = horizonY + p * floorH;
            ctx.strokeStyle = `hsla(${sampleFireHue(0.5 + Math.sin(elapsed * 0.2) * 0.2).toFixed(1)}, ${satBase}%, 66%, ${(0.18 + (1 - p) * 0.34).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
          }
          for (let c = 0; c <= gridCols; c++) {
            const u = c / gridCols;
            const endX = width * 0.5 + (u - 0.5) * width * 1.95;
            ctx.strokeStyle = `hsla(${sampleFireHue(u).toFixed(1)}, ${satBase}%, 68%, 0.36)`;
            ctx.beginPath();
            ctx.moveTo(u * width, horizonY);
            ctx.lineTo(endX, height);
            ctx.stroke();
          }

          // Vertical dense laser spike spectrum
          const spikes = Math.max(70, Math.min(150, Math.round(120 * den * cache.densityMult)));
          for (let i = 0; i < spikes; i++) {
            const u = i / Math.max(1, spikes - 1);
            const x = u * width;
            const amp = sampleLaserFreq(u);
            const len = Math.max(8, amp * ampMax * 1.24);
            const h = sampleFireHue(u);
            const sg = ctx.createLinearGradient(x, horizonY, x, horizonY - len);
            sg.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, 72%, 0.65)`);
            sg.addColorStop(1, `hsla(${hexWrapHue(h + 16).toFixed(1)}, ${isMono ? 4 : 42}%, 96%, 0.92)`);
            ctx.strokeStyle = sg;
            ctx.lineWidth = Math.max(0.75, 1.25 * lineScale);
            ctx.beginPath();
            ctx.moveTo(x, horizonY);
            ctx.lineTo(x, horizonY - len);
            ctx.stroke();
          }

          // Gossamer translucent wave ribbons dancing above the grid horizon
          const waveCount = 7;
          for (let w = 0; w < waveCount; w++) {
            const f = w / waveCount;
            ctx.strokeStyle = `hsla(${sampleFireHue(0.15 + f * 0.7).toFixed(1)}, ${satBase}%, 82%, ${(0.34 + f * 0.34).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.8, 1.3 * lineScale);
            ctx.beginPath();
            for (let k = 0; k <= 72; k++) {
              const u = k / 72;
              const amp = sampleLaserFreq(u);
              const wave = Math.sin(u * Math.PI * (3 + w * 0.6) + elapsed * cache.waveSpeed * (1.1 + f * 0.5) * cache.waveDir + w);
              const y = horizonY - (wave * 0.5 + 0.5) * (amp * ampMax * 0.42 + 22);
              if (k === 0) ctx.moveTo(u * width, y);
              else ctx.lineTo(u * width, y);
            }
            ctx.stroke();
          }
        }

        ctx.restore();
      };

      const archA = cache.playlist[idxA];
      const archB = cache.playlist[idxB];
      if (morphT <= 0.005) {
        renderLaserArch(archA, 1.0);
      } else {
        renderLaserArch(archA, 1.0 - morphT * 0.9);
        renderLaserArch(archB, morphT);
      }
    } else if (mode === 38) {
      // 39. Cosmic Wind (7 Audio-Reactive Vibration & Flicker Archetypes: Tri-Lattice, Dotted Silk, Glass Ribbons, Harmonic Threads, Bokeh Stream, Starlight Chords & Pulse Rains)
      const s = seed + colorOffset * 97.3;
      if (!sim.cosmicWindCaches) {
        sim.cosmicWindCaches = {};
      }
      let cache = sim.cosmicWindCaches[colorOffset];
      if (!cache || cache.seedKey !== s) {
        cache = buildCosmicWindCache(s);
        sim.cosmicWindCaches[colorOffset] = cache;
      }

      const safeDt = Math.min(0.05, Math.max(0.001, dtSec)) * (prefersReducedMotion ? 0.28 : 1);
      const instantEnergy = smoothBass * 0.45 + smoothMid * 0.35 + smoothHigh * 0.2;
      const energyJump = Math.max(0, instantEnergy - cache.prevEnergy) * 5.8;
      cache.prevEnergy = instantEnergy;
      const beatBurst = Math.min(1.0, Math.max(0, beatImpulse) * 0.65 + energyJump);
      cache.sparkPulse = Math.max(cache.sparkPulse * Math.exp(-safeDt * 6.2), Math.min(1.4, beatBurst + smoothHigh * 0.28));

      const audioTempo = 1 + smoothBass * 0.46 * dyn + smoothMid * 0.34 * dyn + cache.sparkPulse * 0.28 * dyn;
      cache.simTime += safeDt * stepScale * audioTempo;
      const elapsed = cache.simTime + s * 0.019;
      const vibrancy = Math.max(0.5, glow);
      const lineScale = Math.max(0.72, Math.min(1.65, minDim / 780));
      const isOverlay = colorOffset > 0 || hasCustomBackdrop;
      const spark = cache.sparkPulse;
      const vibAmp = (0.35 + smoothBass * 0.85 + smoothMid * 0.72 + smoothHigh * 0.55 + spark * 0.65) * dyn;

      // Fast-attack waveform & spectrum tracking for vivid audio vibration
      const waveLen = timeData.length || 128;
      const wAttack = Math.min(1, safeDt * 24);
      const wDecay = Math.min(1, safeDt * 12);
      for (let i = 0; i < 128; i++) {
        const ti = Math.min(waveLen - 1, Math.floor((i / 128) * waveLen));
        const raw = ((timeData[ti] ?? 128) - 128) / 128;
        const curr = cache.smoothedWave[i];
        cache.smoothedWave[i] = Math.abs(raw) > Math.abs(curr) ? curr + (raw - curr) * wAttack : curr + (raw - curr) * wDecay;
      }
      const fAttack = Math.min(1, safeDt * 18);
      const fDecay = Math.min(1, safeDt * 7.5);
      for (let i = 0; i < 96; i++) {
        const fi = Math.min(freqData.length - 1, Math.floor((i / 96) * Math.min(96, freqData.length)));
        const raw = (freqData[fi] ?? 0) / 255;
        const curr = cache.smoothedFreq[i];
        cache.smoothedFreq[i] = raw > curr ? curr + (raw - curr) * fAttack : curr + (raw - curr) * fDecay;
      }

      const sampleWaveOsc = (u01: number): number => {
        const u = Math.max(0, Math.min(1, u01));
        const idxF = u * 126;
        const i0 = Math.max(0, Math.min(126, Math.floor(idxF)));
        const f = idxF - i0;
        return cache.smoothedWave[i0] * (1 - f) + cache.smoothedWave[i0 + 1] * f;
      };

      const sampleWindFreq = (u01: number): number => {
        const u = Math.max(0, Math.min(1, u01));
        const sym = Math.abs(u * 2 - 1);
        const idxF = sym * 88;
        const i0 = Math.max(0, Math.min(94, Math.floor(idxF)));
        const f = idxF - i0;
        return cache.smoothedFreq[i0] * (1 - f) + cache.smoothedFreq[i0 + 1] * f;
      };

      const sampleFlicker = (seedVal: number, speedMult = 1): number => {
        const t = elapsed * cache.flickerRate * speedMult * 6.5;
        const osc = 0.5 + 0.5 * Math.sin(t + seedVal * 11.7) * Math.cos(t * 0.63 + seedVal * 4.3);
        const audioBoost = 0.45 + smoothHigh * 0.85 + spark * 0.95;
        return Math.max(0.15, Math.min(1.65, 0.32 + Math.pow(osc, 1.8) * audioBoost));
      };

      const [pHue0, pSat0] = hexToHsl(palette[0]);
      const [pHue1, pSat1] = hexToHsl(palette[1]);
      const [pHue2] = hexToHsl(palette[2]);
      const [pHue3] = hexToHsl(palette[3]);
      const isMono = pSat0 < 8 && pSat1 < 8;
      const hueDrift = hueShift + hueOffset + elapsed * cache.hueDriftRate + cache.hueBaseOffset * 0.22;

      const sampleWindHue = (u01: number, slot = 0): number => {
        if (isMono) return 208;
        if (pIdx > 0) {
          const pHues = [pHue0, pHue1, pHue2, pHue3];
          const pos = (Math.max(0, Math.min(0.999, u01)) * 3 + slot * 0.4) % 3;
          const idx = Math.floor(pos);
          const f = pos - idx;
          const h0 = pHues[idx];
          const h1 = pHues[(idx + 1) % 4];
          const diff = (((h1 - h0) % 360) + 540) % 360 - 180;
          return hexWrapHue(h0 + diff * f + hueDrift * 0.5);
        }
        if (cache.paletteMood === 0) {
          // Deep Cosmic Cyan (electric cyan, glacier blue, deep teal, luminous aqua)
          return hexWrapHue(188 + Math.sin(u01 * Math.PI * 1.8 + slot * 0.9) * 24 + hueDrift * 0.32);
        }
        if (cache.paletteMood === 1) {
          // Aurora Prism (cyan, violet, neon magenta, warm amber gold)
          const auroraHues = [194, 278, 316, 36];
          const idx = ((Math.floor(slot + u01 * 3.99) % 4) + 4) % 4;
          const next = (idx + 1) % 4;
          const f = (u01 * 3 + slot * 0.25) % 1;
          const diff = (((auroraHues[next] - auroraHues[idx]) % 360) + 540) % 360 - 180;
          return hexWrapHue(auroraHues[idx] + diff * f + hueDrift * 0.42);
        }
        if (cache.paletteMood === 2) {
          // Starlight Indigo (ice cyan, electric blue, royal indigo, violet-pink)
          return hexWrapHue(192 + u01 * 102 + slot * 14 + hueDrift * 0.38);
        }
        // Solar Wind Spectrum
        return hexWrapHue(168 + u01 * 240 + slot * 34 + hueDrift * 0.65);
      };

      const satBase = isMono ? 6 : Math.min(100, Math.max(66, 86 + vibrancy * 10));
      const pLen = cache.playlist.length;
      const rawPhase = elapsed / cache.morphPeriodSec;
      const idxA = pLen === 1 ? 0 : ((Math.floor(rawPhase) % pLen) + pLen) % pLen;
      const idxB = pLen === 1 ? 0 : (idxA + 1) % pLen;
      const localFrac = rawPhase - Math.floor(rawPhase);
      const transStart = 1 - cache.morphTransFrac;
      let morphT = 0;
      if (pLen > 1 && localFrac > transStart) {
        const u = Math.min(1, Math.max(0, (localFrac - transStart) / cache.morphTransFrac));
        morphT = u * u * (3 - 2 * u);
      }

      const drawGlintFlare = (x: number, y: number, radius: number, h: number, a: number, rayCount = 4) => {
        const safeR = Math.max(2, radius);
        const safeA = Math.max(0, Math.min(1, a));
        if (safeA <= 0.01) return;
        const g = ctx.createRadialGradient(x, y, 0, x, y, safeR);
        g.addColorStop(0, `hsla(${h.toFixed(1)}, ${isMono ? 4 : 38}%, 98%, ${safeA.toFixed(3)})`);
        g.addColorStop(0.28, `hsla(${h.toFixed(1)}, ${satBase}%, 72%, ${(safeA * 0.65).toFixed(3)})`);
        g.addColorStop(1, `hsla(${h.toFixed(1)}, ${satBase}%, 50%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, safeR, 0, Math.PI * 2);
        ctx.fill();

        if (rayCount > 0 && safeR > 10) {
          ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 25}%, 98%, ${(safeA * 0.72).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.6, 1.0 * lineScale);
          for (let r = 0; r < rayCount; r++) {
            const ang = (r * Math.PI) / rayCount;
            const len = safeR * (r % 2 === 0 ? 1.15 : 0.72);
            ctx.beginPath();
            ctx.moveTo(x - Math.cos(ang) * len, y - Math.sin(ang) * len);
            ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
            ctx.stroke();
          }
        }
      };

      const cy = height * (cache.centerY + Math.sin(elapsed * 0.16) * 0.025);
      const ampBase = height * 0.19 * cache.scaleMult * (0.85 + smoothBass * 0.34 * dyn + spark * 0.14);
      const drift = elapsed * cache.windSpeed * cache.windDir;

      const renderWindArch = (arch: CosmicWindArchetype, archAlpha: number) => {
        if (archAlpha <= 0.015) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, archAlpha * layerAlpha));

        if (!isOverlay) {
          const bgHue = isMono ? 215 : sampleWindHue(0.45, 0);
          const bgG = ctx.createRadialGradient(
            width * 0.5,
            cy,
            minDim * 0.05,
            width * 0.5,
            cy,
            Math.max(width, height) * 0.78
          );
          if (arch === 'bokeh-stream') {
            bgG.addColorStop(0, `hsla(${hexWrapHue(bgHue + 12).toFixed(1)}, ${isMono ? 8 : 54}%, 16%, 1)`);
            bgG.addColorStop(0.55, `hsla(${hexWrapHue(bgHue + 28).toFixed(1)}, ${isMono ? 8 : 48}%, 9%, 1)`);
            bgG.addColorStop(1, '#04060d');
          } else {
            bgG.addColorStop(0, `hsla(${bgHue.toFixed(1)}, ${isMono ? 6 : 62}%, 12%, 1)`);
            bgG.addColorStop(0.58, `hsla(${hexWrapHue(bgHue + 16).toFixed(1)}, ${isMono ? 6 : 58}%, 5%, 1)`);
            bgG.addColorStop(1, '#010308');
          }
          ctx.fillStyle = bgG;
          ctx.fillRect(0, 0, width, height);
        }

        if (arch === 'tri-lattice') {
          // 1. Triangulated glowing 3D mesh ribbon + subtle grid + vertical anchor stems & luminous vertex nodes
          const gridTop = height * 0.14;
          const gridBot = height * 0.85;
          if (cache.showGrid) {
            ctx.strokeStyle = `hsla(${sampleWindHue(0.5).toFixed(1)}, ${satBase}%, 62%, ${(0.1 + spark * 0.08).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.5, 0.75 * lineScale);
            const gRows = 10;
            const gCols = 22;
            for (let r = 0; r <= gRows; r++) {
              const y = gridTop + (r / gRows) * (gridBot - gridTop);
              ctx.beginPath();
              ctx.moveTo(0, y);
              ctx.lineTo(width, y);
              ctx.stroke();
            }
            for (let c = 0; c <= gCols; c++) {
              const x = (c / gCols) * width;
              ctx.beginPath();
              ctx.moveTo(x, gridTop);
              ctx.lineTo(x, gridBot);
              ctx.stroke();
            }
          }

          const layers = 4;
          const cols = Math.max(24, Math.min(46, Math.round(34 * den * cache.densityMult)));
          const rows = 5;
          const pts: Array<{ x: number; y: number; amp: number; h: number }> = [];

          ctx.globalCompositeOperation = 'lighter';
          for (let l = 0; l < layers; l++) {
            const lf = l / Math.max(1, layers - 1);
            pts.length = 0;
            for (let r = 0; r < rows; r++) {
              const rf = r / (rows - 1);
              for (let c = 0; c <= cols; c++) {
                const u = c / cols;
                const x = u * width;
                const fAmp = sampleWindFreq(u);
                const wOsc = sampleWaveOsc(u);
                const env = Math.sin(u * Math.PI * cache.waveFreq * 2 + drift * (0.9 + lf * 0.45) + l * 1.45 + rf * 1.15);
                const env2 = Math.cos(u * Math.PI * 3.1 - drift * 0.6 + l * 2.1 - rf * 0.9);
                const vibration = wOsc * (28 + fAmp * 46) * vibAmp + Math.sin(elapsed * 26 + c * 1.9 + l * 3.2) * (1.8 + smoothHigh * 6.5 + spark * 5.2);
                const y = cy + (env * 0.72 + env2 * 0.28) * ampBase * (0.62 + rf * 0.68 + fAmp * 0.48) + (rf - 0.5) * 44 + vibration;
                pts.push({ x, y, amp: fAmp, h: sampleWindHue(u, l) });
              }
            }

            const stride = cols + 1;
            for (let r = 0; r < rows - 1; r++) {
              for (let c = 0; c < cols; c++) {
                const p0 = pts[r * stride + c];
                const p1 = pts[r * stride + c + 1];
                const p2 = pts[(r + 1) * stride + c];
                const p3 = pts[(r + 1) * stride + c + 1];
                const flicker = sampleFlicker(c * 0.37 + r * 1.3 + l * 2.7, 0.9);
                const alpha = Math.min(0.85, (0.14 + lf * 0.16 + p0.amp * 0.25) * (0.72 + flicker * 0.28));
                ctx.strokeStyle = `hsla(${p0.h.toFixed(1)}, ${satBase}%, ${Math.min(92, 66 + p0.amp * 22).toFixed(1)}%, ${alpha.toFixed(3)})`;
                ctx.lineWidth = Math.max(0.55, (0.7 + lf * 0.5) * lineScale);
                ctx.beginPath();
                ctx.moveTo(p0.x, p0.y);
                ctx.lineTo(p1.x, p1.y);
                ctx.lineTo(p3.x, p3.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.closePath();
                ctx.moveTo(p0.x, p0.y);
                ctx.lineTo(p3.x, p3.y);
                ctx.stroke();
              }
            }

            // Vertex glowing nodes + anchor drop stems on front layer
            for (let c = 0; c <= cols; c++) {
              const topP = pts[c];
              const botP = pts[(rows - 1) * stride + c];
              const flick = sampleFlicker(c * 0.8 + l * 4.1, 1.3);
              if (l === layers - 1 && c % 3 === 0) {
                ctx.strokeStyle = `hsla(${topP.h.toFixed(1)}, ${satBase}%, 72%, ${(0.18 + flick * 0.14).toFixed(3)})`;
                ctx.lineWidth = Math.max(0.5, 0.7 * lineScale);
                ctx.beginPath();
                ctx.moveTo(botP.x, botP.y);
                ctx.lineTo(botP.x, gridBot);
                ctx.stroke();
              }
              const nr = (1.2 + topP.amp * 2.4) * (0.65 + flick * 0.55) * lineScale;
              ctx.fillStyle = `hsla(${topP.h.toFixed(1)}, ${isMono ? 4 : 36}%, 94%, ${Math.min(0.95, 0.45 + flick * 0.42).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(topP.x, topP.y, nr, 0, Math.PI * 2);
              ctx.fill();
              if (l >= layers - 2 && c % 2 === 0 && (topP.amp > 0.35 || spark > 0.35)) {
                drawGlintFlare(topP.x, topP.y, nr * (3.6 + spark * 2.4), topP.h, 0.25 + flick * 0.28, 0);
              }
            }
          }
        } else if (arch === 'dotted-silk') {
          // 2. Deep-perspective 3D dotted surface wave ribbon + drifting depth-of-field bokeh dots
          const cols = Math.max(46, Math.min(82, Math.round(64 * den * cache.densityMult)));
          const rows = Math.max(12, Math.min(22, Math.round(16 * den)));
          ctx.globalCompositeOperation = 'lighter';

          for (let r = rows - 1; r >= 0; r--) {
            const rf = r / Math.max(1, rows - 1);
            const depth = 1 - rf * 0.62;
            const dotBaseR = (1.1 + (1 - rf) * 2.2) * lineScale;
            for (let c = 0; c < cols; c++) {
              const u = c / Math.max(1, cols - 1);
              const fAmp = sampleWindFreq(u);
              const wOsc = sampleWaveOsc(u);
              const phase = u * Math.PI * (cache.waveFreq * 1.9 + 0.5) - drift * (1.15 - rf * 0.3) + rf * 1.9;
              const yCurve = Math.sin(phase) * (0.72 + fAmp * 0.58) + Math.cos(phase * 0.5 + rf * 2.3) * 0.32;
              const vib = wOsc * 26 * vibAmp * depth + Math.sin(elapsed * 22 + c * 0.9 + r * 1.7) * (1.4 + smoothHigh * 4.2 + spark * 3.8);
              const x = u * width + (rf - 0.5) * width * 0.08 * Math.sin(drift * 0.22);
              const y = cy + yCurve * ampBase * (1.05 - rf * 0.28) + (rf - 0.5) * height * 0.38 * Math.sin(u * Math.PI + 0.4) + (rf - 0.5) * 34 + vib;
              const flick = sampleFlicker(c * 0.41 + r * 2.13, 1.15);
              const h = sampleWindHue(u, Math.floor(rf * 2));
              const rad = Math.max(0.6, dotBaseR * (0.68 + fAmp * 0.85 + flick * 0.35));
              const alpha = Math.min(0.96, (0.22 + depth * 0.52 + fAmp * 0.28) * (0.6 + flick * 0.45));
              ctx.fillStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${Math.min(96, 62 + depth * 28 + flick * 8).toFixed(1)}%, ${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(x, y, rad, 0, Math.PI * 2);
              ctx.fill();

              // Crisp delicate connecting filament along front ridges
              if (c > 0 && r < 4 && c % 2 === 0) {
                const prevU = (c - 1) / Math.max(1, cols - 1);
                const prevPhase = prevU * Math.PI * (cache.waveFreq * 1.9 + 0.5) - drift * (1.15 - rf * 0.3) + rf * 1.9;
                const prevY =
                  cy +
                  (Math.sin(prevPhase) * (0.72 + sampleWindFreq(prevU) * 0.58) + Math.cos(prevPhase * 0.5 + rf * 2.3) * 0.32) *
                    ampBase *
                    (1.05 - rf * 0.28) +
                  (rf - 0.5) * height * 0.38 * Math.sin(prevU * Math.PI + 0.4) +
                  (rf - 0.5) * 34;
                ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, 76%, ${(alpha * 0.28).toFixed(3)})`;
                ctx.lineWidth = Math.max(0.4, 0.55 * lineScale);
                ctx.beginPath();
                ctx.moveTo(prevU * width, prevY);
                ctx.lineTo(x, y);
                ctx.stroke();
              }
            }
          }

          // Floating soft bokeh dust orbs drifting upward from wave crests
          for (let i = 0; i < 42; i++) {
            const st = cache.stars[i];
            const px = ((st.x + drift * 0.03 * (0.5 + st.colorSlot * 0.2)) % 1 + 1) % 1 * width;
            const py = cy + Math.sin(elapsed * 0.65 + st.phase) * ampBase * 1.35 + (st.y - 0.5) * height * 0.55;
            const flick = sampleFlicker(st.phase, 1.3);
            drawGlintFlare(px, py, st.size * (2.6 + spark * 1.8), sampleWindHue(st.x, st.colorSlot), 0.14 + flick * 0.22, 0);
          }
        } else if (arch === 'glass-ribbons') {
          // 3. Translucent silky intersecting wireframe ribbons hovering over a deep reflective surface pool
          const floorY = height * 0.72;
          const floorG = ctx.createLinearGradient(0, floorY, 0, height);
          const fHue = sampleWindHue(0.5);
          floorG.addColorStop(0, `hsla(${fHue.toFixed(1)}, ${isMono ? 8 : 68}%, ${Math.min(34, 15 + smoothBass * 12).toFixed(1)}%, ${(0.58 + spark * 0.16).toFixed(3)})`);
          floorG.addColorStop(0.35, `hsla(${hexWrapHue(fHue + 10).toFixed(1)}, ${isMono ? 8 : 64}%, 10%, 0.42)`);
          floorG.addColorStop(1, 'rgba(1, 5, 10, 0.85)');
          ctx.fillStyle = floorG;
          ctx.fillRect(0, floorY, width, height - floorY);

          // Soft reflected pools directly under wave troughs
          for (let b = 0; b < 5; b++) {
            const bu = (b + 0.5) / 5 + Math.sin(drift * 0.25 + b) * 0.06;
            const bx = bu * width;
            const poolR = width * (0.14 + sampleWindFreq(bu) * 0.09);
            const pg = ctx.createRadialGradient(bx, floorY + 12, 4, bx, floorY + 26, poolR);
            pg.addColorStop(0, `hsla(${sampleWindHue(bu, b).toFixed(1)}, ${satBase}%, 58%, ${(0.22 + smoothBass * 0.18 + spark * 0.14).toFixed(3)})`);
            pg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = pg;
            ctx.beginPath();
            ctx.ellipse(bx, floorY + 18, poolR, 38 + smoothBass * 16, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.globalCompositeOperation = 'lighter';
          const ribbonSets = 3;
          const strands = Math.max(10, Math.min(20, Math.round(14 * den)));
          const segs = 76;
          for (let rs = 0; rs < ribbonSets; rs++) {
            for (let st = 0; st < strands; st++) {
              const sf = st / Math.max(1, strands - 1);
              const h = sampleWindHue(0.18 + rs * 0.26 + sf * 0.2, rs);
              const alpha = (0.16 + Math.sin(sf * Math.PI) * 0.34) * (0.78 + spark * 0.28);
              ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${Math.min(94, 68 + sf * 22).toFixed(1)}%, ${Math.min(0.92, alpha).toFixed(3)})`;
              ctx.lineWidth = Math.max(0.55, (0.75 + sf * 0.45) * lineScale);
              ctx.beginPath();
              for (let k = 0; k <= segs; k++) {
                const u = k / segs;
                const x = u * width;
                const fAmp = sampleWindFreq(u);
                const wOsc = sampleWaveOsc(u);
                const w1 = Math.sin(u * Math.PI * (2.2 + rs * 0.7) + drift * (0.8 + rs * 0.25) + sf * 1.4 + rs * 2.1);
                const w2 = Math.cos(u * Math.PI * 1.4 - drift * 0.45 + sf * 2.2 - rs * 1.3);
                const env = (w1 * 0.68 + w2 * 0.32) * (0.7 + fAmp * 0.6);
                const vib = wOsc * 22 * vibAmp + Math.sin(elapsed * 20 + u * 24 + st * 0.8 + rs * 2) * (1.2 + smoothHigh * 4.5 + spark * 3.8);
                const y = Math.min(floorY - 4, floorY * 0.74 + env * ampBase * 0.92 + (sf - 0.5) * 28 + vib);
                if (k === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
              ctx.stroke();

              // Gliding bright micro-bead pearls along select filaments
              if (st % 4 === 0) {
                for (let bd = 0; bd < 5; bd++) {
                  const bu = ((bd * 0.21 + elapsed * (0.04 + rs * 0.015) * cache.windDir + cache.ribbonSeeds[bd + rs * 5]) % 1 + 1) % 1;
                  const fAmp = sampleWindFreq(bu);
                  const w1 = Math.sin(bu * Math.PI * (2.2 + rs * 0.7) + drift * (0.8 + rs * 0.25) + sf * 1.4 + rs * 2.1);
                  const w2 = Math.cos(bu * Math.PI * 1.4 - drift * 0.45 + sf * 2.2 - rs * 1.3);
                  const by = Math.min(floorY - 4, floorY * 0.74 + (w1 * 0.68 + w2 * 0.32) * (0.7 + fAmp * 0.6) * ampBase * 0.92 + (sf - 0.5) * 28 + sampleWaveOsc(bu) * 22 * vibAmp);
                  const flick = sampleFlicker(bd * 3.7 + st + rs * 5, 1.4);
                  ctx.fillStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 30}%, 96%, ${Math.min(0.95, 0.5 + flick * 0.42).toFixed(3)})`;
                  ctx.beginPath();
                  ctx.arc(bu * width, by, (1.4 + flick * 1.3) * lineScale, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            }
          }
        } else if (arch === 'harmonic-threads') {
          // 4. Ultra-fine layered parallel spline ribbon bundles + orbital outer carrier wires with bright beacon nodes & pinch flares
          ctx.globalCompositeOperation = 'lighter';
          const bundles = 2;
          const linesPerBundle = Math.max(16, Math.min(30, Math.round(22 * den)));
          const segs = 90;
          const pinchPoints: Array<{ x: number; y: number; h: number; power: number }> = [];

          for (let b = 0; b < bundles; b++) {
            for (let i = 0; i < linesPerBundle; i++) {
              const f = i / Math.max(1, linesPerBundle - 1);
              const h = sampleWindHue(0.15 + f * 0.7, b);
              const alpha = (0.14 + Math.sin(f * Math.PI) * 0.28) * (0.8 + spark * 0.3);
              ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${Math.min(92, 62 + f * 24).toFixed(1)}%, ${Math.min(0.88, alpha).toFixed(3)})`;
              ctx.lineWidth = Math.max(0.5, 0.85 * lineScale);
              ctx.beginPath();
              for (let k = 0; k <= segs; k++) {
                const u = k / segs;
                const x = u * width;
                const fAmp = sampleWindFreq(u);
                const wOsc = sampleWaveOsc(u);
                const phase = u * Math.PI * (2.6 + b * 0.85) + drift * (0.72 + b * 0.24) + b * 2.1;
                const spread = Math.sin(phase * 0.8 + u * 3.1) * (24 + fAmp * 58);
                const vib = wOsc * 20 * vibAmp + Math.sin(elapsed * 24 + u * 28 + i * 0.35) * (0.8 + smoothHigh * 4.2 + spark * 4.0);
                const y = cy + Math.sin(phase) * ampBase * (0.52 + fAmp * 0.42) + (f - 0.5) * spread * 1.45 + vib;
                if (k === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
                if (b === 0 && i === Math.floor(linesPerBundle * 0.5) && Math.abs(Math.sin(phase * 0.8 + u * 3.1)) < 0.08 && (k % 12 === 0)) {
                  pinchPoints.push({ x, y, h, power: 0.65 + fAmp * 0.75 + spark * 0.55 });
                }
              }
              ctx.stroke();
            }
          }

          // Floating outer orbital carrier wires with glowing beacon nodes
          for (let orb = 0; orb < 2; orb++) {
            const sign = orb === 0 ? -1 : 1;
            const oh = sampleWindHue(0.32 + orb * 0.45, orb);
            ctx.strokeStyle = `hsla(${oh.toFixed(1)}, ${satBase}%, 72%, ${(0.34 + spark * 0.2).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.75, 1.15 * lineScale);
            ctx.beginPath();
            for (let k = 0; k <= 72; k++) {
              const u = k / 72;
              const oy = cy + sign * height * (0.24 + 0.05 * Math.sin(u * Math.PI * 3.2 + drift * 0.55 + orb)) + sampleWaveOsc(u) * 14 * vibAmp;
              if (k === 0) ctx.moveTo(u * width, oy);
              else ctx.lineTo(u * width, oy);
            }
            ctx.stroke();

            for (let n = 0; n < 4; n++) {
              const nu = ((n * 0.26 + 0.08 + elapsed * 0.025 * (orb === 0 ? 1 : -1)) % 1 + 1) % 1;
              const ny = cy + sign * height * (0.24 + 0.05 * Math.sin(nu * Math.PI * 3.2 + drift * 0.55 + orb)) + sampleWaveOsc(nu) * 14 * vibAmp;
              const flick = sampleFlicker(n * 4.2 + orb * 7.1, 1.5);
              ctx.strokeStyle = `hsla(${oh.toFixed(1)}, ${satBase}%, 76%, ${(0.35 + flick * 0.25).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(nu * width, ny, (9 + flick * 4) * lineScale, 0, Math.PI * 2);
              ctx.stroke();
              drawGlintFlare(nu * width, ny, (16 + flick * 12 + spark * 8) * lineScale, oh, 0.55 + flick * 0.35, 0);
            }
          }

          // White-hot pinch intersection flares
          for (let p = 0; p < pinchPoints.length; p++) {
            const pt = pinchPoints[p];
            const flick = sampleFlicker(p * 3.3, 1.6);
            drawGlintFlare(pt.x, pt.y, (38 + pt.power * 34 + flick * 18) * lineScale, pt.h, 0.58 + flick * 0.35, 4);
          }
        } else if (arch === 'bokeh-stream') {
          // 5. Dreamy diagonal/horizontal aurora wind of blurred neon glowing bokeh dashes & vibrating light trails
          ctx.save();
          ctx.translate(width * 0.5, cy);
          ctx.rotate(cache.tiltAngle + Math.sin(elapsed * 0.14) * 0.04);
          ctx.translate(-width * 0.5, -cy);
          ctx.globalCompositeOperation = 'lighter';

          for (let i = 0; i < cache.bokehDashes.length; i++) {
            const d = cache.bokehDashes[i];
            const u = ((d.u0 + elapsed * d.speed * cache.windSpeed * cache.windDir) % 1.24 + 1.24) % 1.24 - 0.12;
            const uClamped = Math.max(0, Math.min(1, u));
            const fAmp = sampleWindFreq(uClamped);
            const wOsc = sampleWaveOsc(uClamped);
            const waveY =
              Math.sin(u * Math.PI * 2.1 - drift * 0.68 + d.phase * 0.4) * ampBase * (0.68 + fAmp * 0.5) +
              d.lane * height * (0.14 + (1 - d.depth) * 0.12);
            const vib = wOsc * 28 * vibAmp * d.depth + Math.sin(elapsed * 18 + d.phase) * (1.8 + smoothHigh * 6 + spark * 6);
            const x0 = u * width;
            const x1 = x0 + d.len * width * (0.72 + smoothBass * 0.48 + fAmp * 0.4);
            const y0 = cy + waveY + vib;
            const y1 =
              cy +
              Math.sin((u + d.len) * Math.PI * 2.1 - drift * 0.68 + d.phase * 0.4) * ampBase * (0.68 + fAmp * 0.5) +
              d.lane * height * (0.14 + (1 - d.depth) * 0.12) +
              vib;
            const flick = sampleFlicker(d.phase, 1.35);
            const h = isMono ? 208 : pIdx > 0 ? sampleWindHue(uClamped, d.colorSlot) : [196, 286, 326, 34][d.colorSlot];
            const sat = isMono ? 6 : 92;
            const w = Math.max(1.6, d.width * (0.85 + d.depth * 0.5 + smoothBass * 0.35 + spark * 0.25) * lineScale);
            const a = Math.min(0.88, (0.2 + d.depth * 0.36 + fAmp * 0.24) * (0.58 + flick * 0.45));

            // Soft wide out-of-focus outer glow stroke
            ctx.lineCap = 'round';
            ctx.strokeStyle = `hsla(${hexWrapHue(h + hueDrift * 0.35).toFixed(1)}, ${sat}%, 62%, ${(a * 0.32).toFixed(3)})`;
            ctx.lineWidth = w * 3.1;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();

            // Bright crisp inner shimmer dash
            ctx.strokeStyle = `hsla(${hexWrapHue(h + hueDrift * 0.35).toFixed(1)}, ${isMono ? 4 : 62}%, ${Math.min(96, 72 + flick * 18).toFixed(1)}%, ${a.toFixed(3)})`;
            ctx.lineWidth = w * (d.depth > 0.72 ? 0.52 : 0.9);
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
          }
          ctx.restore();
        } else if (arch === 'starlight-chords') {
          // 6. Razor-thin intersecting sinusoidal neon light strings + diamond crossing glints & twinkling stars
          ctx.globalCompositeOperation = 'lighter';
          const chords = Math.max(5, Math.min(9, Math.round(6 + den * 2)));
          const segs = 96;
          const chordYAt = (cIdx: number, u: number): number => {
            const f = cIdx / Math.max(1, chords - 1);
            const freq = 1.35 + (cIdx % 4) * 0.62;
            const spd = (0.55 + (cIdx % 3) * 0.32) * (cIdx % 2 === 0 ? 1 : -1);
            const fAmp = sampleWindFreq(u);
            const wOsc = sampleWaveOsc(u);
            const mainW = Math.sin(u * Math.PI * freq + drift * spd + cIdx * 1.65) * ampBase * (0.62 + f * 0.45 + fAmp * 0.42);
            const tremble = wOsc * 26 * vibAmp * (0.7 + f * 0.5) + Math.sin(elapsed * (22 + cIdx * 3) + u * 30) * (1.2 + smoothHigh * 5.2 + spark * 4.8);
            return cy + mainW + tremble + (f - 0.5) * 32;
          };

          for (let cIdx = 0; cIdx < chords; cIdx++) {
            const h = sampleWindHue(0.2 + cIdx * 0.14, cIdx);
            const flick = sampleFlicker(cIdx * 2.4, 1.1);
            const g = ctx.createLinearGradient(0, cy, width, cy);
            g.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, 72%, ${(0.35 + flick * 0.25).toFixed(3)})`);
            g.addColorStop(0.5, `hsla(${hexWrapHue(h + 24).toFixed(1)}, ${isMono ? 4 : 68}%, 88%, ${(0.68 + flick * 0.26).toFixed(3)})`);
            g.addColorStop(1, `hsla(${hexWrapHue(h + 48).toFixed(1)}, ${satBase}%, 70%, ${(0.38 + flick * 0.25).toFixed(3)})`);

            // Soft aura pass
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, 68%, ${(0.16 + spark * 0.12).toFixed(3)})`;
            ctx.lineWidth = Math.max(2.2, 4.2 * lineScale);
            ctx.beginPath();
            for (let k = 0; k <= segs; k++) {
              const u = k / segs;
              const y = chordYAt(cIdx, u);
              if (k === 0) ctx.moveTo(u * width, y);
              else ctx.lineTo(u * width, y);
            }
            ctx.stroke();

            // Crisp razor string
            ctx.strokeStyle = g;
            ctx.lineWidth = Math.max(0.85, (1.15 + (cIdx % 2) * 0.45) * lineScale);
            ctx.stroke();
          }

          // Detect & flare real intersections between chords
          let flares = 0;
          for (let a = 0; a < chords - 1 && flares < 14; a++) {
            for (let b = a + 1; b < chords && flares < 14; b++) {
              let prevDiff = chordYAt(a, 0) - chordYAt(b, 0);
              for (let k = 1; k <= 36; k++) {
                const u = k / 36;
                const diff = chordYAt(a, u) - chordYAt(b, u);
                if (prevDiff * diff <= 0) {
                  const ix = u * width;
                  const iy = chordYAt(a, u);
                  const flick = sampleFlicker(a * 5 + b * 7 + k, 1.8);
                  drawGlintFlare(ix, iy, (24 + flick * 18 + spark * 18) * lineScale, sampleWindHue(u, a + b), 0.62 + flick * 0.34, 4);
                  flares++;
                }
                prevDiff = diff;
              }
            }
          }

          // Twinkling 4-point & 5-point cosmic wind stars
          for (let i = 0; i < cache.stars.length; i++) {
            const st = cache.stars[i];
            const px = ((st.x + drift * 0.018 * (0.6 + st.speed * 0.14)) % 1 + 1) % 1 * width;
            const py = cy + (st.y - 0.5) * height * 0.72 + Math.sin(elapsed * 0.7 + st.phase) * 14;
            const flick = sampleFlicker(st.phase * 1.4, 1.55);
            const r = st.size * (0.62 + flick * 0.58 + spark * 0.25) * lineScale;
            const h = sampleWindHue(st.x, st.colorSlot);
            ctx.fillStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 32}%, 96%, ${Math.min(0.96, 0.28 + flick * 0.58).toFixed(3)})`;
            ctx.beginPath();
            const outerR = r;
            const innerR = r * 0.36;
            for (let p = 0; p < st.points * 2; p++) {
              const ang = (p * Math.PI) / st.points - Math.PI * 0.5;
              const rad = p % 2 === 0 ? outerR : innerR;
              const sx = px + Math.cos(ang) * rad;
              const sy = py + Math.sin(ang) * rad;
              if (p === 0) ctx.moveTo(sx, sy);
              else ctx.lineTo(sx, sy);
            }
            ctx.closePath();
            ctx.fill();
          }
        } else {
          // 7. 'pulse-rains' — silky multi-strand wave ribbon + vertical shimmering rain-stem pillars tipped with pulsing pearl orbs
          const waveYBase = height * 0.68;
          ctx.globalCompositeOperation = 'lighter';

          // Vertical pulsing rain-stem pillars & pearl orbs rising and dipping around the wave
          for (let i = 0; i < cache.rainStems.length; i++) {
            const st = cache.rainStems[i];
            const x = st.u * width;
            const fAmp = sampleWindFreq(st.u);
            const wOsc = sampleWaveOsc(st.u);
            const flick = sampleFlicker(st.flickerSeed, 1.5);
            const h = sampleWindHue(st.u, i % 3);
            const waveOffset = Math.sin(st.u * Math.PI * 3.1 + drift * 0.85) * ampBase * 0.5;
            const yRoot = waveYBase + waveOffset + wOsc * 18 * vibAmp;
            const riseH = (height * 0.08 + st.heightMult * height * 0.24) * (0.52 + fAmp * 0.72 + Math.abs(wOsc) * 0.4 + spark * 0.35);
            const dirSign = i % 5 === 0 ? 1 : -1;
            const yTip = yRoot + dirSign * riseH * (dirSign > 0 ? 0.55 : 1);

            const sg = ctx.createLinearGradient(x, yRoot, x, yTip);
            sg.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, 70%, 0.02)`);
            sg.addColorStop(0.65, `hsla(${h.toFixed(1)}, ${satBase}%, 72%, ${(0.18 + flick * 0.2).toFixed(3)})`);
            sg.addColorStop(1, `hsla(${h.toFixed(1)}, ${isMono ? 4 : 38}%, 94%, ${(0.48 + flick * 0.35).toFixed(3)})`);
            ctx.strokeStyle = sg;
            ctx.lineWidth = Math.max(0.55, 0.85 * lineScale);
            ctx.beginPath();
            ctx.moveTo(x, yRoot);
            ctx.lineTo(x, yTip);
            ctx.stroke();

            const pr = st.size * (0.7 + fAmp * 0.55 + flick * 0.42) * lineScale;
            ctx.fillStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 28}%, 96%, ${Math.min(0.98, 0.42 + flick * 0.48).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, yTip, pr, 0, Math.PI * 2);
            ctx.fill();
            if (fAmp > 0.42 || flick > 1.05) {
              drawGlintFlare(x, yTip, pr * 3.8, h, 0.22 + flick * 0.2, 0);
            }
          }

          // Silky layered harmonic wave ribbons across the base
          const strands = Math.max(12, Math.min(24, Math.round(18 * den)));
          const segs = 88;
          for (let st = 0; st < strands; st++) {
            const f = st / Math.max(1, strands - 1);
            const h = sampleWindHue(0.2 + f * 0.65, st % 2);
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${Math.min(94, 66 + f * 24).toFixed(1)}%, ${(0.16 + Math.sin(f * Math.PI) * 0.36 + spark * 0.1).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.55, 0.85 * lineScale);
            ctx.beginPath();
            for (let k = 0; k <= segs; k++) {
              const u = k / segs;
              const fAmp = sampleWindFreq(u);
              const wOsc = sampleWaveOsc(u);
              const w = Math.sin(u * Math.PI * 3.1 + drift * 0.85 + f * 1.45) * (0.65 + fAmp * 0.52);
              const vib = wOsc * 24 * vibAmp + Math.sin(elapsed * 22 + u * 26 + st * 0.6) * (1.2 + smoothHigh * 4.5 + spark * 4);
              const y = waveYBase + w * ampBase * 0.68 + (f - 0.5) * 32 + vib;
              if (k === 0) ctx.moveTo(u * width, y);
              else ctx.lineTo(u * width, y);
            }
            ctx.stroke();
          }

          // Radiant intersection flares along the main ribbon
          for (let fl = 0; fl < 4; fl++) {
            const fu = ((fl * 0.24 + 0.14 + Math.sin(elapsed * 0.28 + fl) * 0.04) % 1 + 1) % 1;
            const fy = waveYBase + Math.sin(fu * Math.PI * 3.1 + drift * 0.85 + 0.72) * ampBase * 0.68 + sampleWaveOsc(fu) * 20 * vibAmp;
            const flick = sampleFlicker(fl * 4.9, 1.4);
            drawGlintFlare(fu * width, fy, (28 + flick * 22 + spark * 18) * lineScale, sampleWindHue(fu, fl), 0.55 + flick * 0.38, 4);
          }
        }

        ctx.restore();
      };

      const archA = cache.playlist[idxA];
      const archB = cache.playlist[idxB];
      if (morphT <= 0.005) {
        renderWindArch(archA, 1.0);
      } else {
        renderWindArch(archA, 1.0 - morphT * 0.9);
        renderWindArch(archB, morphT);
      }
    } else if (mode === 39) {
      // 40. Photon Dance (7 Luminous Archetypes: Prism Stream, Glass Tubes, Fiber Burst, Bokeh Strings, Silk Aurora, Photon Nexus & Solar Bridge)
      const s = seed + colorOffset * 109.4;
      if (!sim.photonDanceCaches) {
        sim.photonDanceCaches = {};
      }
      let cache = sim.photonDanceCaches[colorOffset];
      if (!cache || cache.seedKey !== s) {
        cache = buildPhotonDanceCache(s);
        sim.photonDanceCaches[colorOffset] = cache;
      }

      const safeDt = Math.min(0.05, Math.max(0.001, dtSec)) * (prefersReducedMotion ? 0.28 : 1);
      const instantEnergy = smoothBass * 0.45 + smoothMid * 0.35 + smoothHigh * 0.2;
      const energyJump = Math.max(0, instantEnergy - cache.prevEnergy) * 5.6;
      cache.prevEnergy = instantEnergy;
      const beatBurst = Math.min(1.0, Math.max(0, beatImpulse) * 0.65 + energyJump);
      cache.photonPulse = Math.max(cache.photonPulse * Math.exp(-safeDt * 5.8), Math.min(1.4, beatBurst + smoothHigh * 0.26));

      const audioTempo = 1 + smoothBass * 0.44 * dyn + smoothMid * 0.32 * dyn + cache.photonPulse * 0.26 * dyn;
      cache.simTime += safeDt * stepScale * audioTempo;
      const elapsed = cache.simTime + s * 0.023;
      const vibrancy = Math.max(0.55, glow);
      const lineScale = Math.max(0.72, Math.min(1.65, minDim / 780));
      const isOverlay = colorOffset > 0 || hasCustomBackdrop;
      const pulse = cache.photonPulse;
      const vibAmp = (0.32 + smoothBass * 0.8 + smoothMid * 0.65 + smoothHigh * 0.5 + pulse * 0.6) * dyn;

      // Fast-attack waveform & spectrum tracking
      const waveLen = timeData.length || 128;
      const wAttack = Math.min(1, safeDt * 24);
      const wDecay = Math.min(1, safeDt * 12);
      for (let i = 0; i < 128; i++) {
        const ti = Math.min(waveLen - 1, Math.floor((i / 128) * waveLen));
        const raw = ((timeData[ti] ?? 128) - 128) / 128;
        const curr = cache.smoothedWave[i];
        cache.smoothedWave[i] = Math.abs(raw) > Math.abs(curr) ? curr + (raw - curr) * wAttack : curr + (raw - curr) * wDecay;
      }
      const fAttack = Math.min(1, safeDt * 18);
      const fDecay = Math.min(1, safeDt * 7.5);
      for (let i = 0; i < 96; i++) {
        const fi = Math.min(freqData.length - 1, Math.floor((i / 96) * Math.min(96, freqData.length)));
        const raw = (freqData[fi] ?? 0) / 255;
        const curr = cache.smoothedFreq[i];
        cache.smoothedFreq[i] = raw > curr ? curr + (raw - curr) * fAttack : curr + (raw - curr) * fDecay;
      }

      const sampleWaveOsc = (u01: number): number => {
        const u = Math.max(0, Math.min(1, u01));
        const idxF = u * 126;
        const i0 = Math.max(0, Math.min(126, Math.floor(idxF)));
        const f = idxF - i0;
        return cache.smoothedWave[i0] * (1 - f) + cache.smoothedWave[i0 + 1] * f;
      };

      const samplePhotonFreq = (u01: number): number => {
        const u = Math.max(0, Math.min(1, u01));
        const sym = Math.abs(u * 2 - 1);
        const idxF = sym * 88;
        const i0 = Math.max(0, Math.min(94, Math.floor(idxF)));
        const f = idxF - i0;
        return cache.smoothedFreq[i0] * (1 - f) + cache.smoothedFreq[i0 + 1] * f;
      };

      const sampleShimmer = (seedVal: number, speedMult = 1): number => {
        const t = elapsed * cache.flickerRate * speedMult * 5.8;
        const osc = 0.5 + 0.5 * Math.sin(t + seedVal * 9.3) * Math.cos(t * 0.71 + seedVal * 3.7);
        return Math.max(0.18, Math.min(1.6, 0.34 + Math.pow(osc, 1.6) * (0.45 + smoothHigh * 0.75 + pulse * 0.9)));
      };

      const [pHue0, pSat0] = hexToHsl(palette[0]);
      const [pHue1, pSat1] = hexToHsl(palette[1]);
      const [pHue2] = hexToHsl(palette[2]);
      const [pHue3] = hexToHsl(palette[3]);
      const isMono = pSat0 < 8 && pSat1 < 8;
      const hueDrift = hueShift + hueOffset + elapsed * cache.hueDriftRate + cache.hueBaseOffset * 0.22;

      const samplePhotonHue = (u01: number, slot = 0): number => {
        if (isMono) return 212;
        if (pIdx > 0) {
          const pHues = [pHue0, pHue1, pHue2, pHue3];
          const pos = (Math.max(0, Math.min(0.999, u01)) * 3 + slot * 0.45) % 3;
          const idx = Math.floor(pos);
          const f = pos - idx;
          const h0 = pHues[idx];
          const h1 = pHues[(idx + 1) % 4];
          const diff = (((h1 - h0) % 360) + 540) % 360 - 180;
          return hexWrapHue(h0 + diff * f + hueDrift * 0.5);
        }
        if (cache.paletteMood === 0) {
          // Prism Waterfall (cyan -> blue -> violet -> magenta -> crimson -> amber gold)
          return hexWrapHue(178 + Math.max(0, Math.min(1, u01)) * 228 + slot * 14 + hueDrift * 0.36);
        }
        if (cache.paletteMood === 1) {
          // Vivid Glass & Solar (orange gold, electric cyan, neon pink, cobalt, emerald)
          const pal = [28, 192, 326, 224, 152];
          return hexWrapHue(pal[((slot % pal.length) + pal.length) % pal.length] + (u01 - 0.5) * 32 + hueDrift * 0.35);
        }
        if (cache.paletteMood === 2) {
          // Neon Pink & Cyan Silk (magenta, hot pink, violet, electric cyan)
          const pal = [322, 302, 266, 194, 212];
          return hexWrapHue(pal[((slot % pal.length) + pal.length) % pal.length] + (u01 - 0.5) * 28 + hueDrift * 0.32);
        }
        // Fire & Ice Bridge (fiery amber gold vs electric cyan)
        const base = slot % 2 === 0 ? 32 : 198;
        return hexWrapHue(base + (u01 - 0.5) * 36 + hueDrift * 0.32);
      };

      const satBase = isMono ? 6 : Math.min(100, Math.max(70, 88 + vibrancy * 10));
      const pLen = cache.playlist.length;
      const rawPhase = elapsed / cache.morphPeriodSec;
      const idxA = pLen === 1 ? 0 : ((Math.floor(rawPhase) % pLen) + pLen) % pLen;
      const idxB = pLen === 1 ? 0 : (idxA + 1) % pLen;
      const localFrac = rawPhase - Math.floor(rawPhase);
      const transStart = 1 - cache.morphTransFrac;
      let morphT = 0;
      if (pLen > 1 && localFrac > transStart) {
        const u = Math.min(1, Math.max(0, (localFrac - transStart) / cache.morphTransFrac));
        morphT = u * u * (3 - 2 * u);
      }

      const drawGlowOrb = (x: number, y: number, r: number, h: number, a: number, specular = false) => {
        const safeR = Math.max(1.5, r);
        const safeA = Math.max(0, Math.min(1, a));
        if (safeA <= 0.01) return;
        const g = ctx.createRadialGradient(
          specular ? x - safeR * 0.28 : x,
          specular ? y - safeR * 0.3 : y,
          specular ? safeR * 0.05 : 0,
          x,
          y,
          safeR
        );
        if (specular) {
          g.addColorStop(0, `hsla(${h.toFixed(1)}, ${isMono ? 4 : 28}%, 98%, ${safeA.toFixed(3)})`);
          g.addColorStop(0.32, `hsla(${h.toFixed(1)}, ${satBase}%, 62%, ${(safeA * 0.92).toFixed(3)})`);
          g.addColorStop(0.75, `hsla(${hexWrapHue(h - 14).toFixed(1)}, ${satBase}%, 30%, ${(safeA * 0.85).toFixed(3)})`);
          g.addColorStop(1, `hsla(${hexWrapHue(h + 18).toFixed(1)}, ${satBase}%, 72%, ${(safeA * 0.4).toFixed(3)})`);
        } else {
          g.addColorStop(0, `hsla(${h.toFixed(1)}, ${isMono ? 4 : 42}%, 96%, ${safeA.toFixed(3)})`);
          g.addColorStop(0.35, `hsla(${h.toFixed(1)}, ${satBase}%, 66%, ${(safeA * 0.62).toFixed(3)})`);
          g.addColorStop(1, `hsla(${h.toFixed(1)}, ${satBase}%, 50%, 0)`);
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, safeR, 0, Math.PI * 2);
        ctx.fill();
      };

      const cx = width * (cache.centerX + Math.sin(elapsed * 0.14) * 0.04);
      const cy = height * (cache.centerY + Math.cos(elapsed * 0.12) * 0.03);
      const drift = elapsed * cache.flowSpeed * cache.flowDir;

      const renderPhotonArch = (arch: PhotonDanceArchetype, archAlpha: number) => {
        if (archAlpha <= 0.015) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, archAlpha * layerAlpha));

        if (!isOverlay) {
          const bgH = isMono ? 215 : samplePhotonHue(0.45, 0);
          const bgG = ctx.createRadialGradient(cx, cy, minDim * 0.04, width * 0.5, height * 0.5, Math.max(width, height) * 0.8);
          if (arch === 'prism-stream') {
            bgG.addColorStop(0, `hsla(${bgH.toFixed(1)}, ${isMono ? 6 : 55}%, 8%, 1)`);
            bgG.addColorStop(1, '#010104');
          } else if (arch === 'silk-aurora') {
            bgG.addColorStop(0, `hsla(${hexWrapHue(bgH + 40).toFixed(1)}, ${isMono ? 8 : 58}%, 16%, 1)`);
            bgG.addColorStop(0.6, `hsla(${bgH.toFixed(1)}, ${isMono ? 8 : 48}%, 7%, 1)`);
            bgG.addColorStop(1, '#020208');
          } else {
            bgG.addColorStop(0, `hsla(${bgH.toFixed(1)}, ${isMono ? 6 : 60}%, 11%, 1)`);
            bgG.addColorStop(0.6, `hsla(${hexWrapHue(bgH + 18).toFixed(1)}, ${isMono ? 6 : 52}%, 4%, 1)`);
            bgG.addColorStop(1, '#010207');
          }
          ctx.fillStyle = bgG;
          ctx.fillRect(0, 0, width, height);
        }

        if (arch === 'prism-stream') {
          // 1. Rainbow ribbon waterfall of silky glowing fibers studded with sparkling luminous confetti photon beads
          ctx.globalCompositeOperation = 'lighter';
          const ribbons = Math.max(32, Math.min(58, Math.round(44 * den * cache.densityMult)));
          const segs = 56;
          for (let i = 0; i < ribbons; i++) {
            const rf = i / Math.max(1, ribbons - 1);
            const h = isMono ? 212 : pIdx > 0 ? samplePhotonHue(rf, i % 4) : hexWrapHue(178 + rf * 212 + hueDrift * 0.45);
            const baseX = width * (0.34 + rf * 0.68);
            const alpha = (0.14 + Math.sin(rf * Math.PI) * 0.46) * (0.82 + pulse * 0.25);
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${Math.min(90, 56 + rf * 16).toFixed(1)}%, ${Math.min(0.92, alpha).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.9, (1.6 + (i % 4 === 0 ? 1.8 : 0.4)) * lineScale);
            ctx.beginPath();
            for (let k = 0; k <= segs; k++) {
              const v = k / segs;
              const fAmp = samplePhotonFreq(rf * 0.7 + v * 0.3);
              const wOsc = sampleWaveOsc(v);
              const sCurve = Math.sin(v * Math.PI * 1.45 - drift * 0.52 + rf * 0.85) * width * 0.14;
              const sweepLeft = Math.pow(1 - v, 1.35) * width * 0.18;
              const x = baseX + sCurve - sweepLeft + wOsc * 16 * vibAmp + (fAmp - 0.3) * 28;
              const y = v * height * 1.06 - height * 0.03;
              if (k === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }

          // Crisp shimmering photon beads flowing downward/upward along the waterfall + left scatter spray
          for (let i = 0; i < cache.orbs.length; i++) {
            const o = cache.orbs[i];
            const v = ((o.v + elapsed * o.speed * 0.9 * cache.flowSpeed * cache.flowDir) % 1 + 1) % 1;
            const inSpray = i % 4 === 0;
            const rf = inSpray ? o.u * 0.4 : o.u;
            const sCurve = Math.sin(v * Math.PI * 1.45 - drift * 0.52 + rf * 0.85) * width * 0.14;
            const sweepLeft = Math.pow(1 - v, 1.35) * width * 0.18;
            const x = inSpray
              ? width * (0.04 + o.u * 0.56) + Math.sin(elapsed * 0.8 + o.phase) * 22
              : width * (0.34 + rf * 0.68) + sCurve - sweepLeft + sampleWaveOsc(v) * 14 * vibAmp;
            const y = v * height;
            const flick = sampleShimmer(o.phase, 1.25);
            const h = isMono ? 212 : pIdx > 0 ? samplePhotonHue(rf, o.colorSlot) : hexWrapHue(inSpray ? 24 + o.u * 65 : 178 + rf * 212 + hueDrift * 0.45);
            const sz = Math.max(1.8, (2.4 + (o.radius / 18) * 5.2) * (0.72 + flick * 0.45) * lineScale);
            ctx.fillStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${Math.min(96, 68 + flick * 22).toFixed(1)}%, ${Math.min(0.96, 0.35 + flick * 0.52).toFixed(3)})`;
            ctx.beginPath();
            ctx.roundRect(x - sz * 0.45, y - sz * 0.55, sz * 0.9, sz * 1.1, sz * 0.32);
            ctx.fill();
            if (o.depth > 0.72 || flick > 1.0) {
              drawGlowOrb(x, y, sz * 2.5, h, 0.22 + flick * 0.24);
            }
          }
        } else if (arch === 'glass-tubes') {
          // 2. Sculpted 3D-shaded braided color ribbons/cables + floating specular glass photon spheres
          const tubeCount = 7;
          const segs = 68;
          for (let t = 0; t < tubeCount; t++) {
            const tf = t / Math.max(1, tubeCount - 1);
            const h = samplePhotonHue(tf, t);
            const thick = (18 + (t % 3) * 10 + smoothBass * 8 * dyn) * lineScale * cache.scaleMult;
            const pts: Array<{ x: number; y: number }> = [];
            for (let k = 0; k <= segs; k++) {
              const u = k / segs;
              const fAmp = samplePhotonFreq(u);
              const wOsc = sampleWaveOsc(u);
              const x = -width * 0.08 + u * width * 1.16;
              const wave =
                Math.sin(u * Math.PI * (1.85 + (t % 3) * 0.55) + drift * (0.52 + (t % 2) * 0.28) + t * 1.35) *
                  height *
                  (0.24 + fAmp * 0.14) +
                Math.cos(u * Math.PI * 3.1 - drift * 0.4 + t * 2.1) * height * 0.09;
              const y = cy + wave + (tf - 0.5) * height * 0.22 + wOsc * 14 * vibAmp;
              pts.push({ x, y });
            }

            const tracePath = () => {
              ctx.beginPath();
              for (let k = 0; k < pts.length; k++) {
                if (k === 0) ctx.moveTo(pts[k].x, pts[k].y);
                else ctx.lineTo(pts[k].x, pts[k].y);
              }
            };

            // Deep outer shadow tube
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, 16%, 0.78)`;
            ctx.lineWidth = thick * 1.25;
            tracePath();
            ctx.stroke();

            // Rich colored core cable
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, 50%, 0.92)`;
            ctx.lineWidth = thick * 0.92;
            tracePath();
            ctx.stroke();

            // Bright sculpted sub-strands & specular rim highlight
            for (let sOff = -1; sOff <= 1; sOff++) {
              ctx.strokeStyle = `hsla(${hexWrapHue(h + sOff * 12).toFixed(1)}, ${sOff === 0 ? (isMono ? 4 : 46) : satBase}%, ${sOff === 0 ? 90 : 66}%, ${sOff === 0 ? 0.72 : 0.48})`;
              ctx.lineWidth = Math.max(1.2, thick * (sOff === 0 ? 0.14 : 0.1));
              ctx.save();
              ctx.translate(0, sOff * thick * 0.24);
              tracePath();
              ctx.stroke();
              ctx.restore();
            }
          }

          // Floating glossy metallic/glass specular photon spheres
          for (let i = 0; i < 64; i++) {
            const o = cache.orbs[i];
            const ox = ((o.u + elapsed * o.speed * 0.35 * cache.flowDir) % 1.12 + 1.12) % 1.12 - 0.06;
            const oy = o.v * height + Math.sin(elapsed * 0.9 + o.phase) * (24 + smoothBass * 22);
            const flick = sampleShimmer(o.phase, 1.1);
            const sr = Math.max(2.2, o.radius * (0.6 + o.depth * 0.75 + pulse * 0.2) * lineScale);
            drawGlowOrb(ox * width, oy, sr, samplePhotonHue(ox, o.colorSlot), Math.min(0.96, 0.55 + o.depth * 0.35 + flick * 0.15), true);
          }
        } else if (arch === 'fiber-burst') {
          // 3. Dramatic 3D radial burst of blazing multi-colored fiber-optic light bundles + twinkling spark dust
          ctx.globalCompositeOperation = 'lighter';
          const burstX = width * (0.42 + Math.sin(elapsed * 0.16) * 0.08);
          const burstY = height * (0.6 + Math.cos(elapsed * 0.13) * 0.06);
          const maxR = Math.hypot(width, height) * 0.85 * cache.scaleMult;

          // Deep warm/cool nebula glow at burst core
          drawGlowOrb(burstX, burstY, minDim * (0.28 + smoothBass * 0.12 + pulse * 0.08), samplePhotonHue(0.2, 0), 0.36 + pulse * 0.2);

          const rayCount = Math.max(48, Math.min(84, Math.round(68 * den * cache.densityMult)));
          for (let i = 0; i < rayCount; i++) {
            const r = cache.rays[i % cache.rays.length];
            const ang = r.angle + Math.sin(elapsed * 0.18 + r.phase) * 0.12 + elapsed * 0.04 * cache.flowDir;
            const fAmp = samplePhotonFreq(i / rayCount);
            const wOsc = sampleWaveOsc((i / rayCount));
            const len = maxR * r.lenMult * (0.58 + fAmp * 0.52 + smoothBass * 0.18);
            const h = samplePhotonHue(i / rayCount, r.colorSlot);
            const flick = sampleShimmer(r.phase, 1.3);

            const ex = burstX + Math.cos(ang) * len;
            const ey = burstY + Math.sin(ang) * len;
            const perpAng = ang + Math.PI * 0.5;
            const bend = (r.curveAmp + Math.sin(elapsed * 0.9 + r.phase) * 0.22 + wOsc * 0.35 * vibAmp) * len * 0.34;
            const cpx = burstX + Math.cos(ang) * len * 0.45 + Math.cos(perpAng) * bend;
            const cpy = burstY + Math.sin(ang) * len * 0.45 + Math.sin(perpAng) * bend;

            const rg = ctx.createLinearGradient(burstX, burstY, ex, ey);
            rg.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, 48%, 0.08)`);
            rg.addColorStop(0.55, `hsla(${hexWrapHue(h + 18).toFixed(1)}, ${satBase}%, 68%, ${(0.32 + flick * 0.28).toFixed(3)})`);
            rg.addColorStop(1, `hsla(${hexWrapHue(h + 36).toFixed(1)}, ${isMono ? 4 : 58}%, 92%, ${(0.56 + flick * 0.32).toFixed(3)})`);

            // Soft thick outer fiber glow
            ctx.strokeStyle = rg;
            ctx.lineWidth = Math.max(1.4, r.width * (1.2 + fAmp * 0.8 + pulse * 0.3) * lineScale);
            ctx.beginPath();
            ctx.moveTo(burstX, burstY);
            ctx.quadraticCurveTo(cpx, cpy, ex, ey);
            ctx.stroke();

            // Crisp specular core strand
            ctx.strokeStyle = `hsla(${hexWrapHue(h + 12).toFixed(1)}, ${isMono ? 4 : 32}%, 96%, ${(0.36 + flick * 0.32).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.5, r.width * 0.34 * lineScale);
            ctx.stroke();

            // Bright traveling photon spark riding outward along each fiber
            const tRide = ((elapsed * r.speed * 0.35 * cache.flowSpeed + r.phase) % 1 + 1) % 1;
            const omt = 1 - tRide;
            const sx = omt * omt * burstX + 2 * omt * tRide * cpx + tRide * tRide * ex;
            const sy = omt * omt * burstY + 2 * omt * tRide * cpy + tRide * tRide * ey;
            drawGlowOrb(sx, sy, (3.2 + r.width * 2.2 + flick * 2.2) * lineScale, h, 0.55 + flick * 0.35);
          }

          // Surrounding soft depth-of-field bokeh sparkles
          for (let i = 0; i < 42; i++) {
            const o = cache.orbs[i];
            const dist = ((o.u + elapsed * o.speed * 0.25) % 1 + 1) % 1;
            const ang = o.phase + elapsed * 0.03 * cache.flowDir;
            const bx = burstX + Math.cos(ang) * dist * maxR * 0.88;
            const by = burstY + Math.sin(ang) * dist * maxR * 0.88;
            const flick = sampleShimmer(o.phase, 1.45);
            drawGlowOrb(bx, by, o.radius * (0.45 + o.depth * 0.7) * lineScale, samplePhotonHue(dist, o.colorSlot), 0.22 + flick * 0.32);
          }
        } else if (arch === 'bokeh-strings') {
          // 4. Intertwining rainbow frequency filaments + perspective radial floor lines + vivid colored bokeh orbs
          ctx.globalCompositeOperation = 'lighter';

          // Perspective fan lines shooting down into bottom foreground
          const fanCols = 22;
          for (let c = 0; c <= fanCols; c++) {
            const u = c / fanCols;
            const h = samplePhotonHue(u, c % 5);
            const xTop = u * width;
            const xBot = width * 0.5 + (u - 0.5) * width * 2.25;
            const yTop = cy + Math.sin(u * Math.PI * 2.4 + drift * 0.6) * height * 0.08;
            const fg = ctx.createLinearGradient(xTop, yTop, xBot, height);
            fg.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, 72%, ${(0.34 + pulse * 0.18).toFixed(3)})`);
            fg.addColorStop(1, `hsla(${h.toFixed(1)}, ${satBase}%, 52%, 0)`);
            ctx.strokeStyle = fg;
            ctx.lineWidth = Math.max(0.8, 1.5 * lineScale);
            ctx.beginPath();
            ctx.moveTo(xTop, yTop);
            ctx.lineTo(xBot, height);
            ctx.stroke();
          }

          // Multi-colored sweeping intertwining filaments
          const strands = Math.max(16, Math.min(28, Math.round(22 * den)));
          const segs = 80;
          for (let st = 0; st < strands; st++) {
            const f = st / Math.max(1, strands - 1);
            const h = samplePhotonHue(f, st % 5);
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${Math.min(92, 62 + f * 24).toFixed(1)}%, ${(0.28 + Math.sin(f * Math.PI) * 0.36 + pulse * 0.14).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.75, (0.9 + (st % 3) * 0.45) * lineScale);
            ctx.beginPath();
            for (let k = 0; k <= segs; k++) {
              const u = k / segs;
              const fAmp = samplePhotonFreq(u);
              const wOsc = sampleWaveOsc(u);
              const w1 = Math.sin(u * Math.PI * (2.6 + (st % 4) * 0.35) + drift * (0.72 + f * 0.35) + f * 3.1);
              const w2 = Math.cos(u * Math.PI * 1.4 - drift * 0.5 + st * 0.5);
              const y = cy + (w1 * 0.65 + w2 * 0.35) * height * (0.18 + fAmp * 0.16) * cache.scaleMult + wOsc * 18 * vibAmp;
              if (k === 0) ctx.moveTo(u * width, y);
              else ctx.lineTo(u * width, y);
            }
            ctx.stroke();
          }

          // Radiant glowing white-hot pinch flares along the spine
          for (let p = 0; p < 5; p++) {
            const pu = 0.12 + p * 0.19 + Math.sin(elapsed * 0.25 + p) * 0.03;
            const py = cy + Math.sin(pu * Math.PI * 2.6 + drift * 0.72) * height * 0.14;
            const flick = sampleShimmer(p * 3.7, 1.35);
            drawGlowOrb(pu * width, py, (28 + flick * 22 + pulse * 18) * lineScale, samplePhotonHue(pu, p), 0.72 + flick * 0.25);
          }

          // Vivid rainbow bokeh orbs in foreground & background
          for (let i = 0; i < 62; i++) {
            const o = cache.orbs[i];
            const bx = ((o.u + elapsed * o.speed * 0.22 * cache.flowDir) % 1 + 1) % 1 * width;
            const by = o.v * height + Math.sin(elapsed * 0.75 + o.phase) * 18;
            const flick = sampleShimmer(o.phase, 1.2);
            const h = isMono ? 212 : pIdx > 0 ? samplePhotonHue(o.u, o.colorSlot) : [18, 128, 198, 286, 342][o.colorSlot];
            const br = Math.max(4, o.radius * (0.75 + o.depth * 1.15) * lineScale);
            drawGlowOrb(bx, by, br, h, Math.min(0.85, (0.28 + o.depth * 0.36) * (0.65 + flick * 0.45)));
          }
        } else if (arch === 'silk-aurora') {
          // 5. Ethereal neon magenta & electric cyan silky ribbons with bright white crests & perspective light floor
          const floorY = height * 0.72;
          ctx.globalCompositeOperation = 'lighter';

          // Perspective radiant floor lines sweeping beneath ribbons
          for (let i = 0; i < 16; i++) {
            const u = i / 15;
            const h = isMono ? 212 : samplePhotonHue(u, i % 2 === 0 ? 0 : 3);
            const tx = width * (0.15 + u * 0.7);
            const bx = width * 0.5 + (u - 0.5) * width * 1.85;
            const lg = ctx.createLinearGradient(tx, floorY - 24, bx, height);
            lg.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, 74%, ${(0.45 + pulse * 0.22).toFixed(3)})`);
            lg.addColorStop(1, `hsla(${h.toFixed(1)}, ${satBase}%, 52%, 0)`);
            ctx.strokeStyle = lg;
            ctx.lineWidth = Math.max(1.1, 2.4 * lineScale);
            ctx.beginPath();
            ctx.moveTo(tx, floorY - 24);
            ctx.lineTo(bx, height);
            ctx.stroke();
          }

          // Translucent sweeping neon magenta & cyan silk sheets
          const sheets = 5;
          const segs = 76;
          for (let sh = 0; sh < sheets; sh++) {
            const sf = sh / Math.max(1, sheets - 1);
            const h = isMono ? 212 : pIdx > 0 ? samplePhotonHue(sf, sh) : hexWrapHue(sh % 2 === 0 ? 318 + hueDrift * 0.28 : 196 + hueDrift * 0.28);
            const topPts: Array<{ x: number; y: number }> = [];
            const botPts: Array<{ x: number; y: number }> = [];
            for (let k = 0; k <= segs; k++) {
              const u = k / segs;
              const fAmp = samplePhotonFreq(u);
              const wOsc = sampleWaveOsc(u);
              const sweep = Math.sin(u * Math.PI * 1.9 - drift * (0.55 + sf * 0.22) + sh * 1.15) * height * (0.2 + fAmp * 0.14);
              const tilt = (0.5 - u) * height * 0.16;
              const yMid = height * 0.54 + sweep + tilt + wOsc * 16 * vibAmp;
              const thick = (18 + Math.sin(u * Math.PI * 2 + drift * 0.4 + sh) * 28 + fAmp * 32) * cache.scaleMult;
              topPts.push({ x: u * width, y: yMid - Math.abs(thick) * 0.55 });
              botPts.push({ x: u * width, y: yMid + Math.abs(thick) * 0.45 });
            }

            // Translucent glowing sheet fill
            const fillG = ctx.createLinearGradient(0, height * 0.2, 0, height * 0.8);
            fillG.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, 72%, 0.04)`);
            fillG.addColorStop(0.5, `hsla(${h.toFixed(1)}, ${satBase}%, 66%, ${(0.18 + pulse * 0.12).toFixed(3)})`);
            fillG.addColorStop(1, `hsla(${h.toFixed(1)}, ${satBase}%, 58%, 0.03)`);
            ctx.fillStyle = fillG;
            ctx.beginPath();
            for (let k = 0; k <= segs; k++) {
              if (k === 0) ctx.moveTo(topPts[k].x, topPts[k].y);
              else ctx.lineTo(topPts[k].x, topPts[k].y);
            }
            for (let k = segs; k >= 0; k--) ctx.lineTo(botPts[k].x, botPts[k].y);
            ctx.closePath();
            ctx.fill();

            // Crisp luminous white-hot leading ribbon edge
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 42}%, 92%, ${(0.68 + pulse * 0.24).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.2, (2.2 + (sh === 0 ? 1.8 : 0)) * lineScale);
            ctx.beginPath();
            for (let k = 0; k <= segs; k++) {
              if (k === 0) ctx.moveTo(topPts[k].x, topPts[k].y);
              else ctx.lineTo(topPts[k].x, topPts[k].y);
            }
            ctx.stroke();
          }

          // Dreamy glowing white/pink bokeh orbs drifting smoothly
          for (let i = 0; i < 42; i++) {
            const o = cache.orbs[i];
            const bx = ((o.u + elapsed * o.speed * 0.3 * cache.flowDir) % 1 + 1) % 1 * width;
            const by = o.v * height * 0.85 + Math.sin(elapsed * 0.65 + o.phase) * 20;
            const flick = sampleShimmer(o.phase, 1.3);
            const h = isMono ? 212 : o.colorSlot % 2 === 0 ? 326 + hueDrift * 0.25 : 200 + hueDrift * 0.25;
            drawGlowOrb(bx, by, o.radius * (0.65 + o.depth * 1.1) * lineScale, hexWrapHue(h), 0.24 + flick * 0.34);
          }
        } else if (arch === 'photon-nexus') {
          // 6. Luminous focal energy nexus radiating wavy beaded photon trails in blue, cyan, pink & fiery orange
          ctx.globalCompositeOperation = 'lighter';
          const nx = width * (0.62 + Math.sin(elapsed * 0.18) * 0.08);
          const ny = height * (0.48 + Math.cos(elapsed * 0.14) * 0.06);
          const maxR = Math.max(width, height) * 0.82;

          // Blazing white-cyan nexus core
          drawGlowOrb(nx, ny, minDim * (0.24 + smoothBass * 0.12 + pulse * 0.1), isMono ? 212 : 196, 0.78 + pulse * 0.2);

          const trailCount = Math.max(24, Math.min(42, Math.round(32 * den * cache.densityMult)));
          for (let i = 0; i < trailCount; i++) {
            const r = cache.rays[i % cache.rays.length];
            const baseAng = (i / trailCount) * Math.PI * 2 + Math.sin(elapsed * 0.14 + r.phase) * 0.1;
            const h = isMono ? 212 : pIdx > 0 ? samplePhotonHue(i / trailCount, r.colorSlot) : [196, 218, 326, 26, 282][r.colorSlot];
            const segs = 26;
            const len = maxR * (0.48 + r.lenMult * 0.44) * cache.scaleMult;
            const perpX = -Math.sin(baseAng);
            const perpY = Math.cos(baseAng);

            // Delicate connecting filament
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, 68%, ${(0.22 + pulse * 0.14).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.65, 1.0 * lineScale);
            ctx.beginPath();
            for (let k = 0; k <= segs; k++) {
              const t = k / segs;
              const fAmp = samplePhotonFreq(t);
              const wave = Math.sin(t * Math.PI * 4.2 - drift * (1.2 + r.speed * 0.45) + r.phase) * (16 + t * 52) * (0.75 + fAmp * 0.5);
              const px = nx + Math.cos(baseAng) * t * len + perpX * wave;
              const py = ny + Math.sin(baseAng) * t * len + perpY * wave;
              if (k === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();

            // Glowing beaded photon dots streaming along the wavy curve
            const dots = 12;
            for (let d = 0; d < dots; d++) {
              const t = ((d / dots + elapsed * r.speed * 0.18 * cache.flowSpeed) % 1 + 1) % 1;
              const fAmp = samplePhotonFreq(t);
              const wave = Math.sin(t * Math.PI * 4.2 - drift * (1.2 + r.speed * 0.45) + r.phase) * (16 + t * 52) * (0.75 + fAmp * 0.5);
              const px = nx + Math.cos(baseAng) * t * len + perpX * wave;
              const py = ny + Math.sin(baseAng) * t * len + perpY * wave;
              const flick = sampleShimmer(r.phase + d * 1.1, 1.4);
              const dotR = (1.5 + t * 4.2 + fAmp * 2.0) * (0.7 + flick * 0.4) * lineScale;
              ctx.fillStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 52}%, ${Math.min(96, 68 + flick * 22).toFixed(1)}%, ${Math.min(0.96, 0.35 + (1 - t * 0.3) * flick * 0.52).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(px, py, dotR, 0, Math.PI * 2);
              ctx.fill();
              if (t > 0.72 || flick > 1.05) {
                drawGlowOrb(px, py, dotR * 3.1, h, 0.24 + flick * 0.2);
              }
            }
          }
        } else {
          // 7. 'solar-bridge' — opposing rivers of amber-gold & electric-cyan photon beads pinching into an incandescent central bridge
          ctx.globalCompositeOperation = 'lighter';
          const warmH = isMono ? 212 : pIdx > 0 ? pHue0 : hexWrapHue(32 + hueDrift * 0.28);
          const coolH = isMono ? 212 : pIdx > 0 ? pHue1 : hexWrapHue(198 + hueDrift * 0.28);

          // Blazing incandescent pinch bridge glow
          drawGlowOrb(cx, cy, minDim * (0.2 + smoothBass * 0.1 + pulse * 0.08), warmH, 0.65 + pulse * 0.25);

          const streams = Math.max(24, Math.min(40, Math.round(32 * den * cache.densityMult)));
          const segs = 36;
          for (let st = 0; st < streams; st++) {
            const sf = st / Math.max(1, streams - 1);
            const isWarm = st < streams * 0.5;
            const side = isWarm ? -1 : 1;
            const localF = isWarm ? sf * 2 : (sf - 0.5) * 2;
            const h = hexWrapHue((isWarm ? warmH : coolH) + (localF - 0.5) * 26);

            // Delicate silky dotted curve fanning away from center bridge
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, 66%, ${(0.18 + localF * 0.22).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.55, 0.9 * lineScale);
            ctx.beginPath();
            for (let k = 0; k <= segs; k++) {
              const t = k / segs;
              const u = isWarm ? 1 - t : t;
              const fAmp = samplePhotonFreq(t);
              const spread = Math.pow(t, 1.35) * height * (0.14 + localF * 0.58) * (isWarm ? 1 : -1) * Math.sin(localF * Math.PI * 1.4 + 0.4);
              const wave = Math.sin(t * 7.2 - drift * (1.1 + localF * 0.4) + st * 0.45) * (14 + t * 28) * (0.65 + fAmp * 0.55);
              const px = cx + side * t * width * 0.66;
              const py = cy + spread + wave + sampleWaveOsc(u) * 12 * vibAmp;
              if (k === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();

            // Flowing luminous photon beads along each river
            const beadCount = 10;
            for (let b = 0; b < beadCount; b++) {
              const t = ((b / beadCount + elapsed * (0.12 + localF * 0.14) * cache.flowSpeed * (isWarm ? -1 : 1)) % 1 + 1) % 1;
              const fAmp = samplePhotonFreq(t);
              const spread = Math.pow(t, 1.35) * height * (0.14 + localF * 0.58) * (isWarm ? 1 : -1) * Math.sin(localF * Math.PI * 1.4 + 0.4);
              const wave = Math.sin(t * 7.2 - drift * (1.1 + localF * 0.4) + st * 0.45) * (14 + t * 28) * (0.65 + fAmp * 0.55);
              const px = cx + side * t * width * 0.66;
              const py = cy + spread + wave;
              const flick = sampleShimmer(st * 1.7 + b * 2.3, 1.4);
              const br = (1.6 + t * 3.8 + fAmp * 2.0) * (0.72 + flick * 0.38) * lineScale;
              ctx.fillStyle = `hsla(${h.toFixed(1)}, ${t < 0.2 ? (isMono ? 4 : 28) : satBase}%, ${Math.min(98, 66 + (1 - t) * 28 + flick * 8).toFixed(1)}%, ${Math.min(0.96, 0.42 + flick * 0.46).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(px, py, br, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Foreground glowing amber & cyan bokeh spheres
          for (let i = 0; i < 36; i++) {
            const o = cache.orbs[i];
            const bx = o.u * width;
            const by = o.v * height + Math.sin(elapsed * 0.7 + o.phase) * 16;
            const h = i % 2 === 0 ? warmH : coolH;
            const flick = sampleShimmer(o.phase, 1.15);
            drawGlowOrb(bx, by, o.radius * (0.7 + o.depth * 1.15) * lineScale, h, 0.18 + flick * 0.32);
          }
        }

        ctx.restore();
      };

      const archA = cache.playlist[idxA];
      const archB = cache.playlist[idxB];
      if (morphT <= 0.005) {
        renderPhotonArch(archA, 1.0);
      } else {
        renderPhotonArch(archA, 1.0 - morphT * 0.9);
        renderPhotonArch(archB, morphT);
      }
    } else if (mode === 40) {
      // 41. Electro Spiral (7 Tunnel/Spiral Archetypes: EQ Vortex, Cyber Corridor, Arc Turbine, Event Horizon, Plasma Funnel, Glass Helix & Fractal Bloom)
      const s = seed + colorOffset * 121.6;
      if (!sim.electroSpiralCaches) {
        sim.electroSpiralCaches = {};
      }
      let cache = sim.electroSpiralCaches[colorOffset];
      if (!cache || cache.seedKey !== s) {
        cache = buildElectroSpiralCache(s);
        sim.electroSpiralCaches[colorOffset] = cache;
      }

      const safeDt = Math.min(0.05, Math.max(0.001, dtSec)) * (prefersReducedMotion ? 0.25 : 1);
      const instantEnergy = smoothBass * 0.48 + smoothMid * 0.32 + smoothHigh * 0.2;
      const energyJump = Math.max(0, instantEnergy - cache.prevEnergy) * 5.8;
      cache.prevEnergy = instantEnergy;
      const beatBurst = Math.min(1.0, Math.max(0, beatImpulse) * 0.72 + energyJump);
      cache.surgePulse = Math.max(cache.surgePulse * Math.exp(-safeDt * 5.5), Math.min(1.45, beatBurst + smoothHigh * 0.24));

      const audioTempo = 1 + smoothBass * 0.52 * dyn + smoothMid * 0.32 * dyn + cache.surgePulse * 0.32 * dyn;
      cache.simTime += safeDt * stepScale * audioTempo;
      const elapsed = cache.simTime + s * 0.029;
      const pulse = cache.surgePulse;
      const vibrancy = Math.max(0.55, glow);
      const lineScale = Math.max(0.72, Math.min(1.65, minDim / 780));
      const isOverlay = colorOffset > 0 || hasCustomBackdrop;

      // 5-iteration smooth warp speed modulation (slow drift <-> blazing hyperdrive)
      const sPhase = elapsed / cache.speedPeriodSec;
      const sIdx0 = ((Math.floor(sPhase) % 5) + 5) % 5;
      const sIdx1 = (sIdx0 + 1) % 5;
      const sFrac = sPhase - Math.floor(sPhase);
      const sEase = sFrac * sFrac * (3 - 2 * sFrac);
      const speedMult = cache.speedIterations[sIdx0] * (1 - sEase) + cache.speedIterations[sIdx1] * sEase;

      // Dynamic forward/reverse tunnel travel & smooth inside-out eversion twist
      const travelWave = Math.sin(elapsed / cache.flipPeriodSec * Math.PI * 2);
      const travelSign = travelWave >= -0.22 ? cache.travelDir : -cache.travelDir;
      const travelFactor = travelSign * (0.45 + Math.abs(travelWave) * 0.55);
      const spinWave = Math.cos(elapsed / (cache.flipPeriodSec * 1.18) * Math.PI * 2);
      const spinFactor = cache.spinDir * (0.35 + spinWave * 0.95);
      // Smooth eversion scalar (-1..+1): flips spiral curvature & tunnel perspective inside-out like a wormhole
      const evert = Math.sin((elapsed / cache.evertPeriodSec) * Math.PI * 2);
      const evertMix = evert; // -1 inverted <-> +1 normal

      cache.warpDist += safeDt * speedMult * travelFactor * (0.72 + smoothBass * 0.65 + pulse * 0.55);
      cache.spinAngle += safeDt * speedMult * spinFactor * (0.62 + smoothMid * 0.55 + pulse * 0.35);

      // Fast-attack waveform & spectrum tracking
      const waveLen = timeData.length || 128;
      const wAtk = Math.min(1, safeDt * 24);
      const wDec = Math.min(1, safeDt * 11);
      for (let i = 0; i < 128; i++) {
        const ti = Math.min(waveLen - 1, Math.floor((i / 128) * waveLen));
        const raw = ((timeData[ti] ?? 128) - 128) / 128;
        const curr = cache.smoothedWave[i];
        cache.smoothedWave[i] = Math.abs(raw) > Math.abs(curr) ? curr + (raw - curr) * wAtk : curr + (raw - curr) * wDec;
      }
      const fAtk = Math.min(1, safeDt * 18);
      const fDec = Math.min(1, safeDt * 7.5);
      for (let i = 0; i < 96; i++) {
        const fi = Math.min(freqData.length - 1, Math.floor((i / 96) * Math.min(96, freqData.length)));
        const raw = (freqData[fi] ?? 0) / 255;
        const curr = cache.smoothedFreq[i];
        cache.smoothedFreq[i] = raw > curr ? curr + (raw - curr) * fAtk : curr + (raw - curr) * fDec;
      }

      const sampleSpiralFreq = (u01: number): number => {
        const u = ((u01 % 1) + 1) % 1;
        const sym = Math.abs(u * 2 - 1);
        const f = sym * 88;
        const i0 = Math.max(0, Math.min(94, Math.floor(f)));
        const frac = f - i0;
        return cache.smoothedFreq[i0] * (1 - frac) + cache.smoothedFreq[i0 + 1] * frac;
      };

      const sampleWaveOsc = (u01: number): number => {
        const u = ((u01 % 1) + 1) % 1;
        const f = u * 126;
        const i0 = Math.max(0, Math.min(126, Math.floor(f)));
        const frac = f - i0;
        return cache.smoothedWave[i0] * (1 - frac) + cache.smoothedWave[i0 + 1] * frac;
      };

      const [pHue0, pSat0] = hexToHsl(palette[0]);
      const [pHue1, pSat1] = hexToHsl(palette[1]);
      const [pHue2] = hexToHsl(palette[2]);
      const [pHue3] = hexToHsl(palette[3]);
      const isMono = pSat0 < 8 && pSat1 < 8;
      const hueDrift = hueShift + hueOffset + elapsed * cache.hueDriftRate + cache.hueBaseOffset * 0.24;

      const sampleSpiralHue = (u01: number, slot = 0): number => {
        if (isMono) return 212;
        if (pIdx > 0) {
          const pHues = [pHue0, pHue1, pHue2, pHue3];
          const pos = (Math.max(0, Math.min(0.999, ((u01 % 1) + 1) % 1)) * 3 + slot * 0.45) % 3;
          const idx = Math.floor(pos);
          const f = pos - idx;
          const h0 = pHues[idx];
          const h1 = pHues[(idx + 1) % 4];
          const diff = (((h1 - h0) % 360) + 540) % 360 - 180;
          return hexWrapHue(h0 + diff * f + hueDrift * 0.5);
        }
        if (cache.paletteMood === 0) {
          // Electric Cyan & Hot Magenta Cyber Tunnel
          return hexWrapHue(slot % 2 === 0 ? 192 + u01 * 28 + hueDrift * 0.35 : 318 + u01 * 28 + hueDrift * 0.35);
        }
        if (cache.paletteMood === 1) {
          // Event Horizon Violet/Pink/Cyan
          return hexWrapHue(196 + ((u01 * 148 + slot * 26) % 165) + hueDrift * 0.35);
        }
        if (cache.paletteMood === 2) {
          // Molten Gold -> Hot Pink -> Electric Cyan
          const stops = [32, 326, 276, 194];
          return hexWrapHue(stops[((slot % 4) + 4) % 4] + (u01 - 0.5) * 34 + hueDrift * 0.36);
        }
        // Full Plasma Rainbow Vortex
        return hexWrapHue(u01 * 360 + slot * 36 + hueDrift * 0.65);
      };

      const satBase = isMono ? 6 : Math.min(100, Math.max(72, 90 + vibrancy * 8));
      const pLen = cache.playlist.length;
      const rawPhase = elapsed / cache.morphPeriodSec;
      const idxA = pLen === 1 ? 0 : ((Math.floor(rawPhase) % pLen) + pLen) % pLen;
      const idxB = pLen === 1 ? 0 : (idxA + 1) % pLen;
      const localFrac = rawPhase - Math.floor(rawPhase);
      const transStart = 1 - cache.morphTransFrac;
      let morphT = 0;
      if (pLen > 1 && localFrac > transStart) {
        const u = Math.min(1, Math.max(0, (localFrac - transStart) / cache.morphTransFrac));
        morphT = u * u * (3 - 2 * u);
      }

      // Eccentric gently drifting vanishing point for vivid 3D swooping flight
      const vx = width * (0.5 + Math.sin(elapsed * 0.24) * 0.08 * cache.scaleMult);
      const vy = height * (0.5 + Math.cos(elapsed * 0.19) * 0.07 * cache.scaleMult);
      const maxR = Math.hypot(width, height) * 0.62 * cache.scaleMult;
      const warpPhase = ((cache.warpDist % 1) + 1) % 1;

      const drawCoreGlow = (x: number, y: number, rad: number, h: number, a: number) => {
        const safeR = Math.max(2, rad);
        const safeA = Math.max(0, Math.min(1, a));
        if (safeA <= 0.01) return;
        const g = ctx.createRadialGradient(x, y, 0, x, y, safeR);
        g.addColorStop(0, `hsla(${h.toFixed(1)}, ${isMono ? 4 : 42}%, 96%, ${safeA.toFixed(3)})`);
        g.addColorStop(0.35, `hsla(${h.toFixed(1)}, ${satBase}%, 62%, ${(safeA * 0.58).toFixed(3)})`);
        g.addColorStop(1, `hsla(${h.toFixed(1)}, ${satBase}%, 48%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, safeR, 0, Math.PI * 2);
        ctx.fill();
      };

      const renderSpiralArch = (arch: ElectroSpiralArchetype, archAlpha: number) => {
        if (archAlpha <= 0.015) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, archAlpha * layerAlpha));

        if (!isOverlay) {
          const bgH = isMono ? 215 : sampleSpiralHue(0.3, 0);
          const bgG = ctx.createRadialGradient(vx, vy, minDim * 0.04, vx, vy, Math.max(width, height) * 0.78);
          bgG.addColorStop(0, arch === 'eq-vortex' || arch === 'cyber-corridor' ? `hsla(${bgH.toFixed(1)}, ${isMono ? 8 : 72}%, 16%, 1)` : '#020208');
          bgG.addColorStop(0.55, `hsla(${hexWrapHue(bgH + 40).toFixed(1)}, ${isMono ? 6 : 54}%, 5%, 1)`);
          bgG.addColorStop(1, '#010104');
          ctx.fillStyle = bgG;
          ctx.fillRect(0, 0, width, height);
        }

        ctx.translate(vx, vy);
        ctx.rotate(Math.sin(elapsed * 0.17) * 0.14);
        ctx.globalCompositeOperation = 'lighter';

        // Periodic smear/dissolve breathing wave: sharp electric <-> wide dissolving paint-splash plumes
        const smearWave = 0.5 + 0.5 * Math.sin((elapsed / cache.flarePeriodSec) * Math.PI * 2 + 0.4);
        const smearBoost = (0.35 + Math.pow(smearWave, 1.35) * 0.95) * cache.flareIntensity * (0.8 + pulse * 0.32);

        // Helper: draws a tapered, randomly widening spiral plume filled with a dissolving gradient (thin sharp core -> wide transparent smear)
        const drawFlaredPlume = (
          pts: Array<{ x: number; y: number }>,
          wStart: number,
          wEnd: number,
          hStart: number,
          hEnd: number,
          alphaPeak: number,
          seedOffset: number
        ) => {
          if (pts.length < 3 || alphaPeak <= 0.015) return;
          const left: Array<{ x: number; y: number }> = [];
          const right: Array<{ x: number; y: number }> = [];
          for (let k = 0; k < pts.length; k++) {
            const t = k / (pts.length - 1);
            const pPrev = pts[Math.max(0, k - 1)];
            const pNext = pts[Math.min(pts.length - 1, k + 1)];
            const dx = pNext.x - pPrev.x;
            const dy = pNext.y - pPrev.y;
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len;
            const ny = dx / len;
            const randWobble = 0.72 + 0.48 * Math.sin(t * 7.5 + elapsed * 1.4 + seedOffset * 6.2);
            const halfW = (wStart + (wEnd - wStart) * Math.pow(t, 1.45)) * randWobble * 0.5;
            left.push({ x: pts[k].x + nx * halfW, y: pts[k].y + ny * halfW });
            right.push({ x: pts[k].x - nx * halfW, y: pts[k].y - ny * halfW });
          }
          const p0 = pts[0];
          const pLast = pts[pts.length - 1];
          const grad = ctx.createLinearGradient(p0.x, p0.y, pLast.x, pLast.y);
          grad.addColorStop(0, `hsla(${hStart.toFixed(1)}, ${isMono ? 4 : 38}%, 92%, ${Math.min(0.9, alphaPeak * 0.85).toFixed(3)})`);
          grad.addColorStop(0.32, `hsla(${hexWrapHue((hStart + hEnd) * 0.5).toFixed(1)}, ${satBase}%, 68%, ${Math.min(0.85, alphaPeak).toFixed(3)})`);
          grad.addColorStop(0.72, `hsla(${hEnd.toFixed(1)}, ${satBase}%, 58%, ${(alphaPeak * 0.36).toFixed(3)})`);
          grad.addColorStop(1, `hsla(${hEnd.toFixed(1)}, ${satBase}%, 48%, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          for (let k = 0; k < left.length; k++) {
            if (k === 0) ctx.moveTo(left[k].x, left[k].y);
            else ctx.lineTo(left[k].x, left[k].y);
          }
          for (let k = right.length - 1; k >= 0; k--) {
            ctx.lineTo(right[k].x, right[k].y);
          }
          ctx.closePath();
          ctx.fill();
        };

        // Helper: glowing radial smear/splash droplets flying out from widening arms and dissolving into darkness
        const drawSplashSpray = (intensity: number) => {
          if (intensity <= 0.08) return;
          const count = Math.min(cache.splashDrops.length, Math.round(cache.splashDrops.length * Math.min(1, 0.4 + intensity * 0.55)));
          for (let i = 0; i < count; i++) {
            const d = cache.splashDrops[i];
            const z = ((d.z0 + cache.warpDist * d.speed * 0.85) % 1 + 1) % 1;
            const r0 = maxR * (0.14 + Math.pow(z, 1.5) * 0.96);
            const r1 = r0 + d.size * d.stretch * (0.65 + smearBoost * 1.45 + pulse * 0.65) * lineScale;
            const ang = d.angle + cache.spinAngle * 0.38 + evertMix * 0.75 * z + Math.sin(elapsed * 1.1 + d.phase) * 0.08;
            const h = isMono ? 212 : sampleSpiralHue(z, d.colorSlot);
            const fade = Math.sin(z * Math.PI) * Math.min(0.88, 0.22 + intensity * 0.42);
            const x0 = Math.cos(ang) * r0;
            const y0 = Math.sin(ang) * r0;
            const x1 = Math.cos(ang) * r1;
            const y1 = Math.sin(ang) * r1;
            const sg = ctx.createLinearGradient(x0, y0, x1, y1);
            sg.addColorStop(0, `hsla(${h.toFixed(1)}, ${isMono ? 4 : 42}%, 94%, ${fade.toFixed(3)})`);
            sg.addColorStop(0.55, `hsla(${hexWrapHue(h + 22).toFixed(1)}, ${satBase}%, 64%, ${(fade * 0.55).toFixed(3)})`);
            sg.addColorStop(1, `hsla(${h.toFixed(1)}, ${satBase}%, 52%, 0)`);
            ctx.lineCap = 'round';
            ctx.strokeStyle = sg;
            ctx.lineWidth = Math.max(1.2, d.size * (0.55 + z * 1.55) * (0.7 + smearBoost * 0.45) * lineScale);
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
          }
        };

        if (arch === 'eq-vortex') {
          // 1. Spiral neon EQ tunnel rings + inward radial blue spectrum teeth + flared dissolving smear arms + high-speed warp streaks
          const smearArms = 6;
          for (let a = 0; a < smearArms; a++) {
            const af = a / smearArms;
            const baseA = af * Math.PI * 2 + cache.spinAngle * 0.55;
            const pts: Array<{ x: number; y: number }> = [];
            for (let k = 0; k <= 24; k++) {
              const t = k / 24;
              const r = maxR * (0.08 + Math.pow(t, 1.45) * 1.05);
              const ang = baseA + (evertMix >= 0 ? 1 : -1) * Math.pow(t, 0.9) * 2.2;
              pts.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r });
            }
            const wSeed = cache.armWidthSeeds[a % cache.armWidthSeeds.length];
            drawFlaredPlume(
              pts,
              2 * lineScale,
              (28 + smearBoost * 42) * wSeed * lineScale,
              sampleSpiralHue(af, a),
              sampleSpiralHue(af + 0.35, a + 1),
              0.14 * smearBoost,
              a * 1.7
            );
          }

          const rings = 9;
          for (let rIdx = 0; rIdx < rings; rIdx++) {
            const zRaw = (rIdx / rings + warpPhase) % 1;
            const depth = Math.pow(zRaw, 1.85);
            const r = Math.max(12, maxR * (0.08 + depth * 0.96));
            const hPink = isMono ? 212 : sampleSpiralHue(zRaw, 1);
            const hCyan = isMono ? 212 : sampleSpiralHue(zRaw + 0.3, 0);
            const alpha = Math.min(0.95, Math.sin(zRaw * Math.PI) * 0.95 + 0.12);

            ctx.strokeStyle = `hsla(${hPink.toFixed(1)}, ${satBase}%, 68%, ${alpha.toFixed(3)})`;
            ctx.lineWidth = Math.max(1.2, (1.4 + depth * 5.2 + pulse * 1.4) * lineScale);
            ctx.beginPath();
            const segs = 64;
            for (let k = 0; k <= segs; k++) {
              const t = k / segs;
              const ang = t * Math.PI * 2 + cache.spinAngle * (0.65 + rIdx * 0.08) + evertMix * 0.45 * zRaw;
              const radMod = r * (1 + (t - 0.5) * 0.16 * evertMix + sampleWaveOsc(t) * 0.045 * (0.5 + pulse));
              const px = Math.cos(ang) * radMod;
              const py = Math.sin(ang) * radMod;
              if (k === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();

            const teeth = Math.max(28, Math.min(64, Math.round(44 * den)));
            ctx.strokeStyle = `hsla(${hCyan.toFixed(1)}, ${satBase}%, 66%, ${(alpha * 0.85).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.0, (1.1 + depth * 2.5) * lineScale);
            for (let t = 0; t < teeth; t++) {
              const u = t / teeth;
              const ang = u * Math.PI * 2 + cache.spinAngle * (0.65 + rIdx * 0.08);
              const amp = sampleSpiralFreq(u + rIdx * 0.07);
              const barLen = r * (0.06 + amp * 0.24 + pulse * 0.06) * (evertMix >= 0 ? -1 : 1);
              ctx.beginPath();
              ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
              ctx.lineTo(Math.cos(ang) * (r + barLen), Math.sin(ang) * (r + barLen));
              ctx.stroke();
            }
          }

          for (let i = 0; i < cache.streaks.length; i++) {
            const st = cache.streaks[i];
            const z0 = ((st.zOffset + cache.warpDist * st.speed * 1.15) % 1 + 1) % 1;
            const z1 = Math.min(1.06, z0 + st.len * (0.65 + speedMult * 0.42 + pulse * 0.25));
            const r0 = maxR * Math.pow(z0, 1.9);
            const r1 = maxR * Math.pow(z1, 1.9);
            const ang = st.angle + cache.spinAngle * 0.14 + evertMix * 0.28 * z0;
            const h = isMono ? 212 : pIdx > 0 ? sampleSpiralHue(z0, st.colorSlot) : [192, 318, 12, 224][st.colorSlot];
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${Math.min(94, 62 + z0 * 28).toFixed(1)}%, ${(Math.sin(z0 * Math.PI) * 0.88).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.0, (0.9 + z0 * 4.2) * lineScale);
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
            ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
            ctx.stroke();
          }
          drawSplashSpray(smearBoost * 0.72);
        } else if (arch === 'cyber-corridor') {
          // 2. Deep 3D polygonal octagonal mirrored glass tunnel with glowing neon magenta/cyan struts & corner nodes
          const sides = cache.sides;
          const rings = 14;
          for (let rIdx = 0; rIdx < rings; rIdx++) {
            const zRaw = (rIdx / rings + warpPhase) % 1;
            const depth = Math.pow(zRaw, 2.05);
            const r = Math.max(10, maxR * (0.04 + depth * 1.12));
            const rot = cache.spinAngle * 0.22 + evertMix * (1 - zRaw) * 0.95;

            const alpha = Math.min(0.95, 0.2 + depth * 0.78);
            ctx.strokeStyle = `hsla(${sampleSpiralHue(zRaw, rIdx % 2).toFixed(1)}, ${satBase}%, 68%, ${alpha.toFixed(3)})`;
            ctx.lineWidth = Math.max(1.0, (1.1 + depth * 4.2 + pulse * 1.1) * lineScale);
            ctx.beginPath();
            for (let sIdx = 0; sIdx <= sides; sIdx++) {
              const ang = (sIdx / sides) * Math.PI * 2 + rot;
              const px = Math.cos(ang) * r;
              const py = Math.sin(ang) * r;
              if (sIdx === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();

            for (let sIdx = 0; sIdx < sides; sIdx++) {
              const ang = ((sIdx + 0.5) / sides) * Math.PI * 2 + rot;
              const amp = sampleSpiralFreq(sIdx / sides + zRaw * 0.3);
              if (amp > 0.32 || rIdx % 2 === 0) {
                const nr = Math.max(1.5, (1.2 + depth * 5.2) * (0.65 + amp * 0.6));
                ctx.fillStyle = `hsla(${sampleSpiralHue(zRaw + 0.2, sIdx % 2).toFixed(1)}, ${satBase}%, 82%, ${alpha.toFixed(3)})`;
                ctx.fillRect(Math.cos(ang) * r * 0.92 - nr * 0.5, Math.sin(ang) * r * 0.92 - nr * 0.5, nr, nr);
              }
            }
          }

          // Converging perspective neon corner rails + soft dissolving light smears expanding toward corners
          for (let sIdx = 0; sIdx < sides; sIdx++) {
            const h = sampleSpiralHue(sIdx / sides, sIdx % 2);
            const railAng0 = (sIdx / sides) * Math.PI * 2 + cache.spinAngle * 0.22 + evertMix * 0.95;
            const railAng1 = (sIdx / sides) * Math.PI * 2 + cache.spinAngle * 0.22;
            const pts: Array<{ x: number; y: number }> = [];
            for (let k = 0; k <= 16; k++) {
              const t = k / 16;
              const r = maxR * (0.04 + Math.pow(t, 1.45) * 1.12);
              const ang = railAng0 + (railAng1 - railAng0) * t + evertMix * 0.14 * Math.sin(t * Math.PI);
              pts.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r });
            }
            const wSeed = cache.armWidthSeeds[sIdx % cache.armWidthSeeds.length];
            drawFlaredPlume(pts, 1.5 * lineScale, (16 + smearBoost * 24) * wSeed * lineScale, h, hexWrapHue(h + 24), 0.16 * smearBoost, sIdx);

            const g = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[pts.length - 1].x, pts[pts.length - 1].y);
            g.addColorStop(0, `hsla(${h.toFixed(1)}, ${satBase}%, 68%, 0.22)`);
            g.addColorStop(1, `hsla(${h.toFixed(1)}, ${satBase}%, 72%, ${(0.72 + pulse * 0.25).toFixed(3)})`);
            ctx.strokeStyle = g;
            ctx.lineWidth = Math.max(1.2, (sIdx % 2 === 0 ? 3.4 : 1.6) * lineScale);
            ctx.beginPath();
            for (let k = 0; k < pts.length; k++) {
              if (k === 0) ctx.moveTo(pts[k].x, pts[k].y);
              else ctx.lineTo(pts[k].x, pts[k].y);
            }
            ctx.stroke();
          }
          drawCoreGlow(0, 0, minDim * (0.14 + smoothBass * 0.08 + pulse * 0.06), sampleSpiralHue(0.1, 0), 0.72);
          drawSplashSpray(smearBoost * 0.48);
        } else if (arch === 'arc-turbine') {
          // 3. Concentric thick rotating glowing cyan/indigo/magenta segmented arc rings spiraling into a dark eye
          const totalRings = 16;
          for (let i = 0; i < cache.arcs.length; i++) {
            const arc = cache.arcs[i];
            const zRaw = (arc.ring / totalRings + warpPhase * (0.85 + (arc.ring % 3) * 0.1)) % 1;
            const depth = Math.pow(zRaw, 1.85);
            const r = Math.max(14, maxR * (0.09 + depth * 0.94));
            const amp = sampleSpiralFreq(arc.ring / totalRings);
            const a0 = arc.startAngle + cache.spinAngle * arc.speed * 0.72 + evertMix * 0.65 * zRaw;
            const span = arc.span * (0.68 + amp * 0.58 + pulse * 0.16);
            const h = isMono ? 212 : sampleSpiralHue(zRaw, arc.colorSlot);
            const alpha = Math.min(0.95, Math.sin(zRaw * Math.PI) * 0.92 + 0.08);
            const w = Math.max(1.2, arc.width * (0.35 + depth * 1.65) * (0.85 + smearBoost * 0.35) * lineScale);

            ctx.lineCap = 'round';
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${Math.min(95, 62 + depth * 28).toFixed(1)}%, ${alpha.toFixed(3)})`;
            ctx.lineWidth = w;
            ctx.beginPath();
            ctx.arc(0, 0, r, a0, a0 + span);
            ctx.stroke();

            if (i % 5 === 0) {
              ctx.fillStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 30}%, 96%, ${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(Math.cos(a0 + span) * r, Math.sin(a0 + span) * r, w * 0.95, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          drawSplashSpray(smearBoost * 0.65);
          ctx.globalCompositeOperation = 'source-over';
          const eyeG = ctx.createRadialGradient(0, 0, minDim * 0.02, 0, 0, minDim * 0.16);
          eyeG.addColorStop(0, 'rgba(1, 2, 8, 0.96)');
          eyeG.addColorStop(0.7, 'rgba(1, 2, 8, 0.65)');
          eyeG.addColorStop(1, 'rgba(1, 2, 8, 0)');
          ctx.fillStyle = eyeG;
          ctx.beginPath();
          ctx.arc(0, 0, minDim * 0.16, 0, Math.PI * 2);
          ctx.fill();
        } else if (arch === 'event-horizon') {
          // 4. Sleek black-hole eye ringed by tightly wound glowing swept fibers + flared dissolving smear arms & splash rings
          const eyeR = minDim * (0.16 + smoothBass * 0.04 * dyn + Math.sin(elapsed * 0.4) * 0.02);
          const plumeArms = 10;
          for (let a = 0; a < plumeArms; a++) {
            const af = a / plumeArms;
            const startA = af * Math.PI * 2 + cache.spinAngle * 0.72;
            const pts: Array<{ x: number; y: number }> = [];
            for (let k = 0; k <= 26; k++) {
              const t = k / 26;
              const r = eyeR * (0.98 + Math.pow(t, 1.42) * 3.8 * cache.scaleMult);
              const ang = startA + t * (2.6 + evertMix * 2.2) * (evertMix >= 0 ? 1 : -1) * cache.spinDir;
              pts.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r });
            }
            const wSeed = cache.armWidthSeeds[a % cache.armWidthSeeds.length];
            drawFlaredPlume(
              pts,
              3 * lineScale,
              (28 + smearBoost * 46) * wSeed * lineScale,
              sampleSpiralHue(af, a),
              sampleSpiralHue(af + 0.25, a + 1),
              0.24 * smearBoost,
              a * 2.1
            );
          }

          const fiberCount = Math.max(40, Math.min(72, Math.round(56 * den * cache.densityMult)));
          for (let i = 0; i < fiberCount; i++) {
            const f = i / fiberCount;
            const startA = f * Math.PI * 2 + cache.spinAngle * (0.7 + (i % 4) * 0.18);
            const h = isMono ? 212 : sampleSpiralHue(f, i % 3);
            const amp = sampleSpiralFreq(f);
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${Math.min(94, 58 + amp * 30).toFixed(1)}%, ${(0.24 + (i % 3) * 0.2 + pulse * 0.14).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.85, (1.1 + (i % 4 === 0 ? 2.4 : 0.6)) * lineScale);
            ctx.beginPath();
            const segs = 28;
            for (let k = 0; k <= segs; k++) {
              const t = k / segs;
              const r = eyeR * (0.98 + Math.pow(t, 1.45) * 3.4 * cache.scaleMult) + sampleWaveOsc(t + f) * 14 * t;
              const ang = startA + t * (2.6 + evertMix * 2.2) * (evertMix >= 0 ? 1 : -1) * cache.spinDir;
              const px = Math.cos(ang) * r;
              const py = Math.sin(ang) * r;
              if (k === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
          }

          const ringG = ctx.createRadialGradient(0, 0, eyeR * 0.85, 0, 0, eyeR * 1.45);
          ringG.addColorStop(0, 'rgba(0,0,0,0)');
          ringG.addColorStop(0.32, `hsla(${sampleSpiralHue(0.15, 0).toFixed(1)}, ${satBase}%, 82%, ${(0.85 + pulse * 0.15).toFixed(3)})`);
          ringG.addColorStop(0.55, `hsla(${sampleSpiralHue(0.65, 1).toFixed(1)}, ${satBase}%, 64%, 0.48)`);
          ringG.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = ringG;
          ctx.beginPath();
          ctx.arc(0, 0, eyeR * 1.45, 0, Math.PI * 2);
          ctx.fill();

          for (let b = 0; b < 24; b++) {
            const st = cache.streaks[b];
            const z = ((st.zOffset + cache.warpDist * 0.65) % 1 + 1) % 1;
            const r = eyeR * (1.25 + z * 3.1);
            const ang = st.angle + cache.spinAngle * 0.25 + z * 1.4;
            ctx.strokeStyle = `hsla(${sampleSpiralHue(z, st.colorSlot).toFixed(1)}, ${satBase}%, 72%, ${(Math.sin(z * Math.PI) * 0.55).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.8, 1.5 * lineScale);
            ctx.beginPath();
            ctx.arc(Math.cos(ang) * r, Math.sin(ang) * r, (4 + z * 14) * lineScale, 0, Math.PI * 2);
            ctx.stroke();
          }

          drawSplashSpray(smearBoost * 0.82);
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = '#010105';
          ctx.beginPath();
          ctx.arc(0, 0, eyeR * 0.96, 0, Math.PI * 2);
          ctx.fill();
        } else if (arch === 'plasma-funnel') {
          // 5. Ultra-luminous flared dissolving plasma vortex ribbons whipping smoothly into a tunnel core
          const ribbons = Math.max(18, Math.min(34, Math.round(26 * den * cache.densityMult)));
          for (let i = 0; i < ribbons; i++) {
            const f = i / ribbons;
            const baseA = f * Math.PI * 2 + cache.spinAngle * 0.95;
            const h = isMono ? 212 : sampleSpiralHue(f, i % 2);
            const hEnd = hexWrapHue(h + 38 * (i % 2 === 0 ? 1 : -1));
            const isBright = i % 3 === 0;
            const segs = 34;
            const pts: Array<{ x: number; y: number }> = [];
            for (let k = 0; k <= segs; k++) {
              const t = k / segs;
              const z = (t + warpPhase * 0.5) % 1;
              const r = maxR * (0.1 + Math.pow(t, 1.52) * 1.04);
              const twist = (evertMix >= 0 ? 1 : -1) * Math.pow(1 - t, 1.15) * (2.8 + Math.abs(evertMix) * 2.2);
              const ang = baseA + twist + Math.sin(z * Math.PI * 2 + i) * 0.08 + sampleWaveOsc(t) * 0.09 * pulse;
              pts.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r });
            }

            // Tapered dissolving wide smear plume expanding from tight center out into soft transparent nebula edges
            const wSeed = cache.armWidthSeeds[i % cache.armWidthSeeds.length];
            drawFlaredPlume(
              pts,
              (isBright ? 3.2 : 1.8) * lineScale,
              (isBright ? 46 : 28) * wSeed * (0.7 + smearBoost * 0.95) * lineScale,
              h,
              hEnd,
              (isBright ? 0.42 : 0.22) * (0.65 + smearBoost * 0.55),
              i * 1.3
            );

            // Crisp white-hot inner plasma filament spine
            if (isBright) {
              ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 32}%, 96%, ${(0.72 + pulse * 0.25).toFixed(3)})`;
              ctx.lineWidth = Math.max(0.8, 2.2 * lineScale);
              ctx.beginPath();
              for (let k = 0; k < pts.length; k++) {
                if (k === 0) ctx.moveTo(pts[k].x, pts[k].y);
                else ctx.lineTo(pts[k].x, pts[k].y);
              }
              ctx.stroke();
            }
          }
          drawSplashSpray(smearBoost * 0.95);
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = '#020208';
          ctx.beginPath();
          ctx.arc(0, 0, minDim * 0.09, 0, Math.PI * 2);
          ctx.fill();
        } else if (arch === 'glass-helix') {
          // 6. Sculpted flared translucent glass/liquid neon spirals expanding & dissolving outward
          const arms = cache.armCount;
          const segs = 40;
          for (let a = 0; a < arms; a++) {
            const af = a / arms;
            const baseA = af * Math.PI * 2 + cache.spinAngle * 0.72;
            const pts: Array<{ x: number; y: number }> = [];
            for (let k = 0; k <= segs; k++) {
              const t = k / segs;
              const r = maxR * (0.08 + Math.pow(t, 1.5) * 1.06);
              const twist = (2.8 + evertMix * 2.4) * (1 - t);
              const ang = baseA + twist + Math.sin(elapsed * 0.55 + t * 4 + a) * 0.14;
              pts.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r });
            }

            const wSeed = cache.armWidthSeeds[a % cache.armWidthSeeds.length];
            drawFlaredPlume(
              pts,
              (5 + smoothBass * 4 * dyn) * lineScale,
              (48 + smearBoost * 68 + smoothBass * 18) * wSeed * lineScale,
              sampleSpiralHue(0.08, a),
              sampleSpiralHue(0.85, a + 2),
              0.46 * Math.min(1.25, 0.72 + smearBoost * 0.38),
              a * 2.7
            );

            // Specular glassy inner highlight edge
            const g = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[pts.length - 1].x, pts[pts.length - 1].y);
            g.addColorStop(0, `hsla(${sampleSpiralHue(0.05, a).toFixed(1)}, ${isMono ? 4 : 36}%, 96%, 0.72)`);
            g.addColorStop(0.65, `hsla(${sampleSpiralHue(0.55, a + 1).toFixed(1)}, ${isMono ? 4 : 42}%, 92%, 0.42)`);
            g.addColorStop(1, `hsla(${sampleSpiralHue(0.9, a + 2).toFixed(1)}, ${satBase}%, 72%, 0)`);
            ctx.lineCap = 'round';
            ctx.strokeStyle = g;
            ctx.lineWidth = Math.max(1.1, 2.8 * lineScale);
            ctx.beginPath();
            for (let k = 0; k < pts.length; k++) {
              if (k === 0) ctx.moveTo(pts[k].x, pts[k].y);
              else ctx.lineTo(pts[k].x, pts[k].y);
            }
            ctx.stroke();
          }
          drawSplashSpray(smearBoost * 0.88);
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = 'rgba(2, 2, 10, 0.92)';
          ctx.beginPath();
          ctx.arc(0, 0, minDim * 0.08, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // 7. 'fractal-bloom' — explosive flared incandescent plasma arms expanding from center & dissolving with bright splash bursts
          const blades = cache.armCount * 2;
          const segs = 36;
          drawCoreGlow(0, 0, minDim * (0.28 + smoothBass * 0.14 + pulse * 0.12), sampleSpiralHue(0.25, 2), 0.72);
          for (let b = 0; b < blades; b++) {
            const bf = b / blades;
            const baseA = bf * Math.PI * 2 + cache.spinAngle * (b % 2 === 0 ? 0.92 : -0.58);
            const h = isMono ? 212 : sampleSpiralHue(bf, b);
            const hEnd = hexWrapHue(h + 44);
            const amp = sampleSpiralFreq(bf);

            const pts: Array<{ x: number; y: number }> = [];
            for (let k = 0; k <= segs; k++) {
              const t = k / segs;
              const r = maxR * (0.04 + Math.pow(t, 1.38) * (0.94 + amp * 0.35));
              const curl = (evertMix * 2.2 + (b % 2 === 0 ? 2.4 : -1.8)) * Math.pow(t, 0.85);
              const wave = Math.sin(t * 9 - elapsed * 4.5 + b) * (8 + t * 24) * (0.5 + pulse * 0.6);
              const ang = baseA + curl;
              pts.push({
                x: Math.cos(ang) * r - Math.sin(ang) * wave,
                y: Math.sin(ang) * r + Math.cos(ang) * wave,
              });
            }

            // Wide tapered dissolving plasma fan
            const wSeed = cache.armWidthSeeds[b % cache.armWidthSeeds.length];
            drawFlaredPlume(
              pts,
              (2.6 + amp * 2.5) * lineScale,
              (42 + smearBoost * 62 + amp * 32) * wSeed * lineScale,
              h,
              hEnd,
              0.44 * Math.min(1.2, 0.68 + smearBoost * 0.42),
              b * 1.9
            );

            // Razor hot core filament
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 38}%, 94%, 0.88)`;
            ctx.lineWidth = Math.max(0.8, 1.6 * lineScale);
            ctx.beginPath();
            for (let k = 0; k < pts.length; k++) {
              if (k === 0) ctx.moveTo(pts[k].x, pts[k].y);
              else ctx.lineTo(pts[k].x, pts[k].y);
            }
            ctx.stroke();

            const tFlare = ((warpPhase * 0.9 + bf * 1.7) % 1 + 1) % 1;
            const rFlare = maxR * (0.08 + Math.pow(tFlare, 1.38) * 0.78);
            const aFlare = baseA + (evertMix * 2.2 + (b % 2 === 0 ? 2.4 : -1.8)) * Math.pow(tFlare, 0.85);
            drawCoreGlow(Math.cos(aFlare) * rFlare, Math.sin(aFlare) * rFlare, (18 + amp * 20 + pulse * 18) * lineScale, h, 0.72);
          }
          drawSplashSpray(smearBoost);
        }

        ctx.restore();
      };

      const archA = cache.playlist[idxA];
      const archB = cache.playlist[idxB];
      if (morphT <= 0.005) {
        renderSpiralArch(archA, 1.0);
      } else {
        renderSpiralArch(archA, 1.0 - morphT * 0.9);
        renderSpiralArch(archB, morphT);
      }
    } else if (mode === 41) {
      // 42. Radiant Rings (7 Luminous Ring/Portal Archetypes: Tilted Orbit, Violet Nova, Cyber HUD, Circuit Tunnel, Data Vortex, Curved Portal & Mirror Rings)
      const s = seed + colorOffset * 133.9;
      if (!sim.radiantRingsCaches) {
        sim.radiantRingsCaches = {};
      }
      let cache = sim.radiantRingsCaches[colorOffset];
      if (!cache || cache.seedKey !== s) {
        cache = buildRadiantRingsCache(s);
        sim.radiantRingsCaches[colorOffset] = cache;
      }

      const safeDt = Math.min(0.05, Math.max(0.001, dtSec)) * (prefersReducedMotion ? 0.25 : 1);
      const instantEnergy = smoothBass * 0.46 + smoothMid * 0.34 + smoothHigh * 0.2;
      const energyJump = Math.max(0, instantEnergy - cache.prevEnergy) * 5.6;
      cache.prevEnergy = instantEnergy;
      const beatBurst = Math.min(1.0, Math.max(0, beatImpulse) * 0.7 + energyJump);
      cache.ringPulse = Math.max(cache.ringPulse * Math.exp(-safeDt * 5.8), Math.min(1.4, beatBurst + smoothHigh * 0.26));

      const audioTempo = 1 + smoothBass * 0.48 * dyn + smoothMid * 0.32 * dyn + cache.ringPulse * 0.28 * dyn;
      cache.simTime += safeDt * stepScale * audioTempo;
      const elapsed = cache.simTime + s * 0.031;
      const pulse = cache.ringPulse;
      const vibrancy = Math.max(0.55, glow);
      const lineScale = Math.max(0.72, Math.min(1.65, minDim / 780));
      const isOverlay = colorOffset > 0 || hasCustomBackdrop;

      // 5-iteration random warp speed modulation
      const sPhase = elapsed / cache.speedPeriodSec;
      const sIdx0 = ((Math.floor(sPhase) % 5) + 5) % 5;
      const sIdx1 = (sIdx0 + 1) % 5;
      const sFrac = sPhase - Math.floor(sPhase);
      const sEase = sFrac * sFrac * (3 - 2 * sFrac);
      const speedMult = cache.speedIterations[sIdx0] * (1 - sEase) + cache.speedIterations[sIdx1] * sEase;

      const travelWave = Math.sin((elapsed / cache.flipPeriodSec) * Math.PI * 2);
      const travelSign = travelWave >= -0.2 ? cache.travelDir : -cache.travelDir;
      const spinWave = Math.cos((elapsed / (cache.flipPeriodSec * 1.15)) * Math.PI * 2);
      const evert = Math.sin((elapsed / cache.evertPeriodSec) * Math.PI * 2);

      cache.warpDist += safeDt * speedMult * travelSign * (0.42 + Math.abs(travelWave) * 0.58) * (0.7 + smoothBass * 0.62 + pulse * 0.45);
      cache.spinAngle += safeDt * speedMult * cache.spinDir * (0.35 + spinWave * 0.92) * (0.65 + smoothMid * 0.52 + pulse * 0.32);

      // Fast-attack waveform & spectrum tracking
      const waveLen = timeData.length || 128;
      const wAtk = Math.min(1, safeDt * 24);
      const wDec = Math.min(1, safeDt * 12);
      for (let i = 0; i < 128; i++) {
        const ti = Math.min(waveLen - 1, Math.floor((i / 128) * waveLen));
        const raw = ((timeData[ti] ?? 128) - 128) / 128;
        const curr = cache.smoothedWave[i];
        cache.smoothedWave[i] = Math.abs(raw) > Math.abs(curr) ? curr + (raw - curr) * wAtk : curr + (raw - curr) * wDec;
      }
      const fAtk = Math.min(1, safeDt * 18);
      const fDec = Math.min(1, safeDt * 7.5);
      for (let i = 0; i < 96; i++) {
        const fi = Math.min(freqData.length - 1, Math.floor((i / 96) * Math.min(96, freqData.length)));
        const raw = (freqData[fi] ?? 0) / 255;
        const curr = cache.smoothedFreq[i];
        cache.smoothedFreq[i] = raw > curr ? curr + (raw - curr) * fAtk : curr + (raw - curr) * fDec;
      }

      const sampleRingFreq = (u01: number): number => {
        const u = ((u01 % 1) + 1) % 1;
        const sym = Math.abs(u * 2 - 1);
        const f = sym * 88;
        const i0 = Math.max(0, Math.min(94, Math.floor(f)));
        const frac = f - i0;
        return cache.smoothedFreq[i0] * (1 - frac) + cache.smoothedFreq[i0 + 1] * frac;
      };

      const sampleWaveOsc = (u01: number): number => {
        const u = ((u01 % 1) + 1) % 1;
        const f = u * 126;
        const i0 = Math.max(0, Math.min(126, Math.floor(f)));
        const frac = f - i0;
        return cache.smoothedWave[i0] * (1 - frac) + cache.smoothedWave[i0 + 1] * frac;
      };

      const [pHue0, pSat0] = hexToHsl(palette[0]);
      const [pHue1, pSat1] = hexToHsl(palette[1]);
      const [pHue2] = hexToHsl(palette[2]);
      const [pHue3] = hexToHsl(palette[3]);
      const isMono = pSat0 < 8 && pSat1 < 8;
      const hueDrift = hueShift + hueOffset + elapsed * cache.hueDriftRate + cache.hueBaseOffset * 0.24;

      const sampleRingHue = (u01: number, slot = 0): number => {
        if (isMono) return 212;
        if (pIdx > 0) {
          const pHues = [pHue0, pHue1, pHue2, pHue3];
          const pos = (Math.max(0, Math.min(0.999, ((u01 % 1) + 1) % 1)) * 3 + slot * 0.45) % 3;
          const idx = Math.floor(pos);
          const f = pos - idx;
          const h0 = pHues[idx];
          const h1 = pHues[(idx + 1) % 4];
          const diff = (((h1 - h0) % 360) + 540) % 360 - 180;
          return hexWrapHue(h0 + diff * f + hueDrift * 0.5);
        }
        if (cache.paletteMood === 0) {
          // Electric Cyan / Deep Blue / Hot Pink
          return hexWrapHue(slot % 2 === 0 ? 202 + u01 * 28 + hueDrift * 0.34 : 316 + u01 * 24 + hueDrift * 0.34);
        }
        if (cache.paletteMood === 1) {
          // Violet Nova (magenta, violet, lavender, ice white)
          return hexWrapHue(274 + u01 * 64 + slot * 16 + hueDrift * 0.32);
        }
        if (cache.paletteMood === 2) {
          // Cyber HUD Amber Gold vs Electric Cyan Split
          return hexWrapHue(slot % 2 === 0 ? 34 + (u01 - 0.5) * 32 + hueDrift * 0.28 : 194 + (u01 - 0.5) * 30 + hueDrift * 0.28);
        }
        // Full Spectrum Portal
        return hexWrapHue(u01 * 340 + slot * 34 + hueDrift * 0.58);
      };

      const satBase = isMono ? 6 : Math.min(100, Math.max(72, 90 + vibrancy * 8));
      const pLen = cache.playlist.length;
      const rawPhase = elapsed / cache.morphPeriodSec;
      const idxA = pLen === 1 ? 0 : ((Math.floor(rawPhase) % pLen) + pLen) % pLen;
      const idxB = pLen === 1 ? 0 : (idxA + 1) % pLen;
      const localFrac = rawPhase - Math.floor(rawPhase);
      const transStart = 1 - cache.morphTransFrac;
      let morphT = 0;
      if (pLen > 1 && localFrac > transStart) {
        const u = Math.min(1, Math.max(0, (localFrac - transStart) / cache.morphTransFrac));
        morphT = u * u * (3 - 2 * u);
      }

      const vx = width * (0.5 + Math.sin(elapsed * 0.22) * 0.06 * cache.scaleMult);
      const vy = height * (0.5 + Math.cos(elapsed * 0.18) * 0.05 * cache.scaleMult);
      const maxR = Math.hypot(width, height) * 0.6 * cache.scaleMult;
      const warpPhase = ((cache.warpDist % 1) + 1) % 1;

      const drawGlowSphere = (x: number, y: number, r: number, h: number, a: number) => {
        const safeR = Math.max(2, r);
        const safeA = Math.max(0, Math.min(1, a));
        if (safeA <= 0.01) return;
        const g = ctx.createRadialGradient(x, y, 0, x, y, safeR);
        g.addColorStop(0, `hsla(${h.toFixed(1)}, ${isMono ? 4 : 30}%, 98%, ${safeA.toFixed(3)})`);
        g.addColorStop(0.32, `hsla(${h.toFixed(1)}, ${satBase}%, 68%, ${(safeA * 0.62).toFixed(3)})`);
        g.addColorStop(1, `hsla(${h.toFixed(1)}, ${satBase}%, 48%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, safeR, 0, Math.PI * 2);
        ctx.fill();
      };

      const renderRingArch = (arch: RadiantRingsArchetype, archAlpha: number) => {
        if (archAlpha <= 0.015) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, archAlpha * layerAlpha));

        if (!isOverlay) {
          const bgH = isMono ? 215 : arch === 'violet-nova' ? 278 : sampleRingHue(0.35, 0);
          const bgG = ctx.createRadialGradient(vx, vy, minDim * 0.04, vx, vy, Math.max(width, height) * 0.8);
          bgG.addColorStop(0, `hsla(${bgH.toFixed(1)}, ${isMono ? 8 : 66}%, ${arch === 'violet-nova' ? 16 : 12}%, 1)`);
          bgG.addColorStop(0.6, `hsla(${hexWrapHue(bgH + 22).toFixed(1)}, ${isMono ? 6 : 58}%, 5%, 1)`);
          bgG.addColorStop(1, '#010106');
          ctx.fillStyle = bgG;
          ctx.fillRect(0, 0, width, height);
        }

        ctx.translate(vx, vy);
        ctx.globalCompositeOperation = 'lighter';

        if (arch === 'tilted-orbit') {
          // 1. Tilted 3D elliptical concentric neon blue & hot magenta arcs with bright comet tips
          ctx.rotate(cache.tiltAngle + Math.sin(elapsed * 0.16) * 0.18);
          ctx.scale(1, cache.ovalAspect + Math.sin(elapsed * 0.25) * 0.08 * evert);
          for (let i = 0; i < cache.arcs.length; i++) {
            const arc = cache.arcs[i];
            const z = ((arc.ring / 14 + warpPhase * 0.72) % 1 + 1) % 1;
            const r = Math.max(18, maxR * (0.11 + Math.pow(z, 1.55) * 0.92));
            const amp = sampleRingFreq(arc.ring / 14);
            const a0 = arc.startAngle + cache.spinAngle * arc.speed * 0.95;
            const span = arc.span * (0.65 + amp * 0.55);
            const h = isMono ? 212 : pIdx > 0 ? sampleRingHue(z, arc.colorSlot) : arc.colorSlot % 2 === 0 ? 204 + hueDrift * 0.25 : 312 + hueDrift * 0.25;
            const w = Math.max(1.2, arc.width * (0.45 + z * 2.2) * lineScale);
            const alpha = Math.min(0.96, Math.sin(z * Math.PI) * 0.92 + 0.1);

            // Soft depth-of-field outer aura
            ctx.lineCap = 'round';
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, 64%, ${(alpha * 0.28).toFixed(3)})`;
            ctx.lineWidth = w * 3.1;
            ctx.beginPath();
            ctx.arc(0, 0, r, a0, a0 + span);
            ctx.stroke();

            // Crisp neon inner arc
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 68}%, ${Math.min(96, 68 + z * 26).toFixed(1)}%, ${alpha.toFixed(3)})`;
            ctx.lineWidth = w;
            ctx.stroke();

            if (arc.hasBead) {
              const tipX = Math.cos(a0 + span) * r;
              const tipY = Math.sin(a0 + span) * r;
              drawGlowSphere(tipX, tipY, (w * 2.6 + pulse * 6) * lineScale, h, alpha);
            }
          }
        } else if (arch === 'violet-nova') {
          // 2. Symmetrical neon violet/magenta arc rings radiating from a blazing pure-white central star sphere
          drawGlowSphere(0, 0, minDim * (0.28 + smoothBass * 0.12 + pulse * 0.1), isMono ? 212 : 284 + hueDrift * 0.25, 0.92);
          for (let i = 0; i < cache.arcs.length; i++) {
            const arc = cache.arcs[i];
            const z = ((arc.ring / 14 + warpPhase * 0.85) % 1 + 1) % 1;
            const r = Math.max(24, maxR * (0.14 + Math.pow(z, 1.5) * 0.92));
            const a0 = arc.startAngle + cache.spinAngle * arc.speed * 0.65;
            const span = arc.span * (0.72 + sampleRingFreq(arc.ring / 14) * 0.45);
            const h = isMono ? 212 : pIdx > 0 ? sampleRingHue(z, arc.colorSlot) : hexWrapHue(274 + (arc.colorSlot % 3) * 26 + hueDrift * 0.28);
            const w = Math.max(1.0, arc.width * (0.4 + z * 1.65) * lineScale);
            const alpha = Math.min(0.95, Math.sin(z * Math.PI) * 0.94 + 0.08);
            ctx.lineCap = 'round';
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${arc.ring % 4 === 0 ? (isMono ? 4 : 38) : satBase}%, ${arc.ring % 4 === 0 ? 94 : 68}%, ${alpha.toFixed(3)})`;
            ctx.lineWidth = w;
            ctx.beginPath();
            ctx.arc(0, 0, r, a0, a0 + span);
            ctx.stroke();

            if (arc.hasBead) {
              ctx.fillStyle = `hsla(${h.toFixed(1)}, ${isMono ? 4 : 24}%, 98%, ${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(Math.cos(a0) * r, Math.sin(a0) * r, Math.max(1.5, w * 0.85), 0, Math.PI * 2);
              ctx.fill();
            }
          }
          // Bright crisp white core disc
          drawGlowSphere(0, 0, minDim * (0.09 + pulse * 0.04), isMono ? 212 : 282, 0.98);
        } else if (arch === 'cyber-hud') {
          // 3. Detailed split-hue high-tech circular HUD ring (warm amber/pink left vs electric cyan/blue right)
          const leftH = isMono ? 212 : pIdx > 0 ? pHue0 : hexWrapHue(36 + hueDrift * 0.25);
          const rightH = isMono ? 212 : pIdx > 0 ? pHue1 : hexWrapHue(194 + hueDrift * 0.25);
          const hudRings = 11;
          for (let rIdx = 0; rIdx < hudRings; rIdx++) {
            const rf = rIdx / (hudRings - 1);
            const r = minDim * (0.14 + rf * 0.56) * cache.scaleMult * (1 + Math.sin(elapsed * 0.6 + rIdx) * 0.02 + smoothBass * 0.04 * dyn);
            const rot = cache.spinAngle * (rIdx % 2 === 0 ? 0.24 : -0.32);
            const amp = sampleRingFreq(rf);

            // Split left/right neon arc brackets
            for (let side = 0; side < 2; side++) {
              const h = side === 0 ? leftH : rightH;
              const startA = rot + side * Math.PI + 0.14;
              const endA = startA + Math.PI - 0.28;
              ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${Math.min(94, 62 + amp * 26).toFixed(1)}%, ${(0.34 + rf * 0.52).toFixed(3)})`;
              ctx.lineWidth = Math.max(1.0, (rIdx % 3 === 0 ? 4.8 : 1.6) * lineScale * (0.85 + amp * 0.45));
              ctx.beginPath();
              ctx.arc(0, 0, r, startA, endA);
              ctx.stroke();
            }

            // Concentric dial ticks synced to audio
            if (rIdx % 2 === 0) {
              const ticks = 36 + rIdx * 4;
              for (let t = 0; t < ticks; t++) {
                const ang = (t / ticks) * Math.PI * 2 + rot;
                const isLeft = Math.cos(ang) < 0;
                const tAmp = sampleRingFreq(t / ticks);
                const tLen = (4 + tAmp * 16 + pulse * 6) * lineScale;
                ctx.strokeStyle = `hsla(${(isLeft ? leftH : rightH).toFixed(1)}, ${satBase}%, 78%, ${(0.28 + tAmp * 0.62).toFixed(3)})`;
                ctx.lineWidth = Math.max(0.8, 1.3 * lineScale);
                ctx.beginPath();
                ctx.moveTo(Math.cos(ang) * (r + 3), Math.sin(ang) * (r + 3));
                ctx.lineTo(Math.cos(ang) * (r + 3 + tLen), Math.sin(ang) * (r + 3 + tLen));
                ctx.stroke();
              }
            }
          }

          // Vertical & horizontal crosshair reticles + outward circuit rays
          ctx.strokeStyle = `hsla(${hexWrapHue((leftH + rightH) * 0.5).toFixed(1)}, ${isMono ? 4 : 42}%, 88%, ${(0.38 + pulse * 0.25).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.8, 1.4 * lineScale);
          ctx.beginPath();
          ctx.moveTo(-maxR * 0.85, 0);
          ctx.lineTo(maxR * 0.85, 0);
          ctx.moveTo(0, -maxR * 0.85);
          ctx.lineTo(0, maxR * 0.85);
          ctx.stroke();
          drawGlowSphere(-minDim * 0.34, 0, minDim * (0.14 + pulse * 0.08), leftH, 0.42);
          drawGlowSphere(minDim * 0.34, 0, minDim * (0.14 + pulse * 0.08), rightH, 0.42);
        } else if (arch === 'circuit-tunnel') {
          // 4. Deep 3D stepped/jogged radial circuit-board concentric rings in electric blue & violet-magenta
          const rings = 14;
          for (let rIdx = 0; rIdx < rings; rIdx++) {
            const zRaw = (rIdx / rings + warpPhase) % 1;
            const depth = Math.pow(zRaw, 1.9);
            const rBase = Math.max(14, maxR * (0.09 + depth * 0.96));
            const rot = cache.spinAngle * 0.25 + evert * (1 - zRaw) * 0.35;
            const segs = 28;
            const h = isMono ? 212 : sampleRingHue(zRaw, rIdx % 2);
            const alpha = Math.min(0.95, 0.2 + depth * 0.78);

            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${Math.min(94, 62 + depth * 28).toFixed(1)}%, ${alpha.toFixed(3)})`;
            ctx.lineWidth = Math.max(1.0, (1.1 + depth * 3.4 + pulse * 0.8) * lineScale);
            ctx.beginPath();
            for (let sIdx = 0; sIdx <= segs; sIdx++) {
              const stepIdx = sIdx % segs;
              const seedVal = cache.circuitSeeds[(stepIdx + rIdx * 7) % cache.circuitSeeds.length];
              const stepOffset = (seedVal > 0.62 ? 1 : seedVal < 0.28 ? -1 : 0) * rBase * (0.09 + sampleRingFreq(stepIdx / segs) * 0.09);
              const r = rBase + stepOffset;
              const a0 = (sIdx / segs) * Math.PI * 2 + rot;
              const a1 = ((sIdx + 1) / segs) * Math.PI * 2 + rot;
              if (sIdx === 0) ctx.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
              else ctx.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
              ctx.arc(0, 0, r, a0, a1);
            }
            ctx.stroke();
          }

          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = '#02020a';
          ctx.beginPath();
          ctx.arc(0, 0, minDim * 0.09, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `hsla(${sampleRingHue(0.1, 0).toFixed(1)}, ${satBase}%, 78%, 0.92)`;
          ctx.lineWidth = Math.max(1.4, 2.6 * lineScale);
          ctx.beginPath();
          ctx.arc(0, 0, minDim * 0.09, 0, Math.PI * 2);
          ctx.stroke();
        } else if (arch === 'data-vortex') {
          // 5. Hyper-dense rotating concentric rings of cyan, violet & amber telemetry dashes + radial pixel rays
          for (let i = 0; i < cache.dashes.length; i++) {
            const d = cache.dashes[i];
            const z0 = ((d.zOffset + cache.warpDist * d.speed * 0.95) % 1 + 1) % 1;
            const z1 = Math.min(1.06, z0 + d.len * (0.65 + speedMult * 0.35 + pulse * 0.25));
            const r0 = maxR * (0.12 + Math.pow(z0, 1.65) * 0.92);
            const r1 = maxR * (0.12 + Math.pow(z1, 1.65) * 0.92);
            const ang = d.angle + cache.spinAngle * 0.22;
            const h = isMono ? 212 : pIdx > 0 ? sampleRingHue(z0, d.colorSlot) : [192, 276, 30, 326][d.colorSlot];
            const alpha = Math.min(0.95, Math.sin(z0 * Math.PI) * 0.92);
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${Math.min(96, 64 + z0 * 28).toFixed(1)}%, ${alpha.toFixed(3)})`;
            ctx.lineWidth = Math.max(1.0, d.width * (0.55 + z0 * 1.4) * lineScale);
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
            ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
            ctx.stroke();
          }

          for (let i = 0; i < cache.arcs.length; i++) {
            const arc = cache.arcs[i];
            const z = ((arc.ring / 14 + warpPhase * 0.65) % 1 + 1) % 1;
            const r = maxR * (0.12 + Math.pow(z, 1.6) * 0.9);
            const a0 = arc.startAngle + cache.spinAngle * arc.speed * 0.85;
            const h = isMono ? 212 : pIdx > 0 ? sampleRingHue(z, arc.colorSlot) : [192, 276, 30, 326][arc.colorSlot];
            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, 76%, ${(Math.sin(z * Math.PI) * 0.92).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.2, (1.4 + z * 4.5) * lineScale);
            ctx.beginPath();
            ctx.arc(0, 0, r, a0, a0 + arc.span * 0.72);
            ctx.stroke();
          }
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = '#010105';
          ctx.beginPath();
          ctx.arc(0, 0, minDim * 0.11, 0, Math.PI * 2);
          ctx.fill();
        } else if (arch === 'curved-portal') {
          // 6. Dynamic curved/bent 3D perspective ring tunnel with pink/blue/cyan neon hoops & star-dot speed bursts
          const rings = 15;
          for (let rIdx = 0; rIdx < rings; rIdx++) {
            const zRaw = (rIdx / rings + warpPhase) % 1;
            const depth = Math.pow(zRaw, 1.85);
            const r = Math.max(16, maxR * (0.09 + depth * 0.98));
            const bendX = Math.sin(elapsed * 0.42) * minDim * 0.24 * (1 - zRaw) * evert;
            const bendY = Math.cos(elapsed * 0.34) * minDim * 0.18 * (1 - zRaw);
            const h = isMono ? 212 : sampleRingHue(zRaw, rIdx % 2);
            const alpha = Math.min(0.96, Math.sin(zRaw * Math.PI) * 0.92 + 0.14);

            ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, ${Math.min(96, 68 + depth * 26).toFixed(1)}%, ${alpha.toFixed(3)})`;
            ctx.lineWidth = Math.max(1.4, (1.8 + depth * 7.8 + pulse * 2.2) * lineScale);
            ctx.beginPath();
            ctx.arc(bendX, bendY, r, 0, Math.PI * 2);
            ctx.stroke();

            // Glowing bead dots orbiting around each curving hoop
            const dots = 16;
            for (let d = 0; d < dots; d++) {
              const ang = (d / dots) * Math.PI * 2 + cache.spinAngle * 0.55 + rIdx * 0.4;
              const px = bendX + Math.cos(ang) * r;
              const py = bendY + Math.sin(ang) * r;
              const amp = sampleRingFreq(d / dots);
              if (amp > 0.28 || d % 3 === 0) {
                ctx.fillStyle = `hsla(${hexWrapHue(h + 28).toFixed(1)}, ${isMono ? 4 : 36}%, 96%, ${alpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(px, py, Math.max(1.5, (1.6 + depth * 4.2) * (0.7 + amp * 0.5)), 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }

          // Streaked speed bursts shooting through the curving wormhole
          for (let i = 0; i < 64; i++) {
            const d = cache.dashes[i];
            const z0 = ((d.zOffset + cache.warpDist * d.speed * 1.1) % 1 + 1) % 1;
            const z1 = Math.min(1.06, z0 + d.len * (0.75 + speedMult * 0.35));
            const r0 = maxR * Math.pow(z0, 1.85);
            const r1 = maxR * Math.pow(z1, 1.85);
            const bx = Math.sin(elapsed * 0.42) * minDim * 0.24 * (1 - z0) * evert;
            const by = Math.cos(elapsed * 0.34) * minDim * 0.18 * (1 - z0);
            ctx.strokeStyle = `hsla(${sampleRingHue(z0, d.colorSlot).toFixed(1)}, ${satBase}%, 76%, ${(Math.sin(z0 * Math.PI) * 0.85).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.0, (1.0 + z0 * 3.2) * lineScale);
            ctx.beginPath();
            ctx.moveTo(bx + Math.cos(d.angle) * r0, by + Math.sin(d.angle) * r0);
            ctx.lineTo(Math.cos(d.angle) * r1, Math.sin(d.angle) * r1);
            ctx.stroke();
          }
        } else {
          // 7. 'mirror-rings' — crisp cyan/pink concentric portal rings inside a glossy mirror-tube lined with LED dot strips & neon rails
          const rings = 9;
          for (let rIdx = 0; rIdx < rings; rIdx++) {
            const zRaw = (rIdx / rings + warpPhase) % 1;
            const depth = Math.pow(zRaw, 1.9);
            const r = Math.max(14, maxR * (0.09 + depth * 0.96));
            const hL = isMono ? 212 : sampleRingHue(0.25, 0);
            const hR = isMono ? 212 : sampleRingHue(0.75, 1);
            const g = ctx.createLinearGradient(-r, 0, r, 0);
            g.addColorStop(0, `hsla(${hL.toFixed(1)}, ${satBase}%, 72%, ${(Math.sin(zRaw * Math.PI) * 0.95).toFixed(3)})`);
            g.addColorStop(1, `hsla(${hR.toFixed(1)}, ${satBase}%, 72%, ${(Math.sin(zRaw * Math.PI) * 0.95).toFixed(3)})`);
            ctx.strokeStyle = g;
            ctx.lineWidth = Math.max(1.2, (1.4 + depth * 4.8 + pulse * 1.4) * lineScale);
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Parallel converging neon rail beams & glowing LED dot strips lining the mirror cylinder
          const strips = 24;
          for (let sIdx = 0; sIdx < strips; sIdx++) {
            const ang = (sIdx / strips) * Math.PI * 2 + cache.spinAngle * 0.14;
            const isRail = sIdx % 4 === 0;
            const h = isMono ? 212 : Math.cos(ang) < 0 ? sampleRingHue(0.2, 0) : sampleRingHue(0.8, 1);
            if (isRail) {
              ctx.strokeStyle = `hsla(${h.toFixed(1)}, ${satBase}%, 76%, ${(0.72 + pulse * 0.25).toFixed(3)})`;
              ctx.lineWidth = Math.max(1.2, 3.2 * lineScale);
              ctx.beginPath();
              ctx.moveTo(Math.cos(ang) * maxR * 0.11, Math.sin(ang) * maxR * 0.11);
              ctx.lineTo(Math.cos(ang) * maxR * 1.15, Math.sin(ang) * maxR * 1.15);
              ctx.stroke();
            } else {
              for (let d = 0; d < 8; d++) {
                const z = (d / 8 + warpPhase) % 1;
                const r = maxR * (0.12 + Math.pow(z, 1.9) * 0.98);
                const dr = Math.max(1.4, (1.2 + z * 5.2) * (0.7 + sampleWaveOsc(z) * 0.35) * lineScale);
                ctx.fillStyle = `hsla(${h.toFixed(1)}, ${satBase}%, 82%, ${(Math.sin(z * Math.PI) * 0.88).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(Math.cos(ang) * r, Math.sin(ang) * r, dr, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }

          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = '#010105';
          ctx.beginPath();
          ctx.arc(0, 0, minDim * 0.085, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      };

      const archA = cache.playlist[idxA];
      const archB = cache.playlist[idxB];
      if (morphT <= 0.005) {
        renderRingArch(archA, 1.0);
      } else {
        renderRingArch(archA, 1.0 - morphT * 0.9);
        renderRingArch(archB, morphT);
      }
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
