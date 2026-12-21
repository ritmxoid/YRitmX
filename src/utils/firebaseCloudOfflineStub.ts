import {
  FrameMotionMode,
  FrameRotationTarget,
  OrbPresetConfig,
  OrbPresetEffect,
  OrbPresetItemSpec,
  SavedFolderEntry,
  SavedUrlEntry,
  ScenePreset,
  StudioFramePresetConfig,
  VisualDNA,
} from '../types/audio';
import { VIZ_MODES } from '../constants/visualizer';

export const db = null;
export const auth = null;

export const MAX_AUDIUS_HANDLE_LENGTH = 100;
export const MAX_URL_LENGTH = 2048;
export const MAX_LABEL_LENGTH = 200;
export const MAX_FOLDER_NAME_LENGTH = 200;
export const MAX_SCENE_PRESET_NAME_LENGTH = 80;
export const MAX_SCENE_PRESET_PREVIEW_LENGTH = 36000;
export const MAX_SCENE_PRESETS_FETCH = 50;
export const AUDIUS_HANDLE_PATTERN = /^[a-zA-Z0-9_.\-]+$/;
export const URL_PATTERN = /^https?:\/\/[\s\S]+/;
export const PREVIEW_DATA_URL_PATTERN = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export interface CloudUserInfo {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  emailVerified: boolean;
}

export interface CloudMediaSourcesSnapshot {
  audiusProfiles: Array<{ handle: string; isActive: boolean; addedAt: number }>;
  urlEntries: SavedUrlEntry[];
  activeUrlId: string | null;
  folderBookmarks: SavedFolderEntry[];
}

export function handleFirestoreError(
  error: unknown,
  _operationType: OperationType,
  _path: string | null
): never {
  throw error instanceof Error ? error : new Error(String(error));
}

function hashKey(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function toAudiusDocId(handle: string): string {
  return `audius_${hashKey(handle.trim().toLowerCase())}`;
}

export function toUrlDocId(entry: Pick<SavedUrlEntry, 'id' | 'url'>): string {
  if (/^[a-zA-Z0-9_\-]{1,128}$/.test(entry.id)) {
    return entry.id;
  }
  return `url_${hashKey(entry.url.trim())}`;
}

export function toFolderDocId(folder: Pick<SavedFolderEntry, 'id' | 'name'>): string {
  if (/^[a-zA-Z0-9_\-]{1,128}$/.test(folder.id)) {
    return folder.id;
  }
  return `folder_${hashKey(folder.name.trim())}`;
}

export function subscribeCloudAuth(cb: (user: CloudUserInfo | null) => void): () => void {
  cb(null);
  return () => {};
}

export async function signInWithGoogleCloud(): Promise<CloudUserInfo | null> {
  return null;
}

export async function signInWithEmailCloud(): Promise<CloudUserInfo | null> {
  return null;
}

export async function registerWithEmailCloud(): Promise<CloudUserInfo | null> {
  return null;
}

export async function sendPasswordResetCloud(): Promise<void> {}

export async function signOutCloud(): Promise<void> {}

export async function fetchCloudMediaSources(): Promise<CloudMediaSourcesSnapshot> {
  return {
    audiusProfiles: [],
    urlEntries: [],
    activeUrlId: null,
    folderBookmarks: [],
  };
}

export async function saveCloudMediaSources(): Promise<void> {}

export async function deleteCloudSourceItem(): Promise<void> {}

const VALID_ORB_EFFECTS: OrbPresetEffect[] = ['pulse', 'shimmer', 'sparkle', 'neon', 'aurora'];
const VALID_FRAME_MOTIONS: FrameMotionMode[] = ['static', 'floating'];
const VALID_FRAME_ROTATIONS: FrameRotationTarget[] = ['none', 'frame-only', 'both', 'media-only'];

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.round(Math.max(min, Math.min(max, val)));
}

function sanitizeOrbItemSpec(raw: unknown, fallbackEffectIdx = 0): OrbPresetItemSpec {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<OrbPresetItemSpec>;
  const shape =
    typeof src.shape === 'string' && src.shape.trim().length > 0
      ? src.shape.trim().slice(0, 24)
      : 'circle';
  const fxMode =
    typeof src.fxMode === 'string' && src.fxMode.trim().length > 0
      ? src.fxMode.trim().slice(0, 32)
      : 'neon_halos';
  const effect = VALID_ORB_EFFECTS.includes(src.effect as OrbPresetEffect)
    ? (src.effect as OrbPresetEffect)
    : VALID_ORB_EFFECTS[fallbackEffectIdx % VALID_ORB_EFFECTS.length];
  const glowRgb =
    typeof src.glowRgb === 'string' && src.glowRgb.trim().length > 0
      ? src.glowRgb.trim().slice(0, 32)
      : '168, 85, 247';
  const radarHueA = clampNum(src.radarHueA, 200, 0, 360);
  const radarHueB = clampNum(src.radarHueB, 280, 0, 360);
  const radarHueC = clampNum(src.radarHueC, 340, 0, 360);
  const sizeOffset = clampInt(src.sizeOffset, 0, 0, 60);
  return { shape, fxMode, effect, glowRgb, sizeOffset, radarHueA, radarHueB, radarHueC };
}

export function sanitizeScenePresetForStorage(
  preset: ScenePreset,
  ownerId: string
): Omit<ScenePreset, 'id'> & { ownerId: string } {
  const rawDna = (preset.visualDna || {}) as Partial<VisualDNA>;
  const rawMixLayers = Array.isArray(rawDna.mixLayers) ? rawDna.mixLayers : [];
  const maxVizMode = Math.max(0, VIZ_MODES.length - 1);
  const mixLayers = rawMixLayers.slice(0, 8).map((m) => clampInt(m, 0, 0, maxVizMode));

  const visualDna: VisualDNA = {
    seed: clampNum(rawDna.seed, 100, 0, 100000),
    hueShift: clampNum(rawDna.hueShift, 0, -360, 360),
    dynamics: clampNum(rawDna.dynamics, 1, 0.1, 5),
    density: clampNum(rawDna.density, 1, 0.1, 5),
    glow: clampNum(rawDna.glow, 1, 0.1, 5),
    direction: rawDna.direction === -1 ? -1 : 1,
    mixLayers,
  };

  const rawOrbPreset = (preset.orbPreset || {}) as Partial<OrbPresetConfig>;
  const active = sanitizeOrbItemSpec(rawOrbPreset.active, 0);
  const rawCompanions = Array.isArray(rawOrbPreset.companions) ? rawOrbPreset.companions : [];
  const companions = rawCompanions
    .slice(0, 4)
    .map((item, idx) => sanitizeOrbItemSpec(item, idx + 1));
  const totalOrbs = clampInt(
    rawOrbPreset.totalOrbs ?? 1 + companions.length,
    1 + companions.length,
    1,
    5
  );

  const rawFrame = (preset.studioFrame || {}) as Partial<StudioFramePresetConfig>;
  const studioFrame: StudioFramePresetConfig = {
    shape:
      typeof rawFrame.shape === 'string' && rawFrame.shape.trim().length > 0
        ? rawFrame.shape.trim().slice(0, 24)
        : 'circle',
    fxMode:
      typeof rawFrame.fxMode === 'string' && rawFrame.fxMode.trim().length > 0
        ? rawFrame.fxMode.trim().slice(0, 32)
        : 'neon_halos',
    scaleX: clampNum(rawFrame.scaleX, 1, 0.2, 3.0),
    scaleY: clampNum(rawFrame.scaleY, 1, 0.2, 3.0),
    rotation: clampNum(rawFrame.rotation, 0, -100, 100),
  };

  const coverFrameMotion: FrameMotionMode = VALID_FRAME_MOTIONS.includes(preset.coverFrameMotion)
    ? preset.coverFrameMotion
    : 'static';
  const coverRotationTarget: FrameRotationTarget = VALID_FRAME_ROTATIONS.includes(
    preset.coverRotationTarget
  )
    ? preset.coverRotationTarget
    : 'none';

  const rawPreview =
    typeof preset.previewDataUrl === 'string' ? preset.previewDataUrl.trim() : '';
  const validPreview =
    rawPreview.length > 0 &&
    rawPreview.length <= MAX_SCENE_PRESET_PREVIEW_LENGTH &&
    PREVIEW_DATA_URL_PATTERN.test(rawPreview)
      ? rawPreview
      : undefined;

  return {
    ownerId,
    name: (preset.name.trim() || 'Preset').slice(0, MAX_SCENE_PRESET_NAME_LENGTH),
    vizMode: clampInt(preset.vizMode, 0, 0, maxVizMode),
    paletteIndex: clampInt(preset.paletteIndex, 0, 0, 7),
    mixEnabled: Boolean(preset.mixEnabled),
    isCarouselMode: Boolean(preset.isCarouselMode),
    carouselIntervalSec: clampInt(preset.carouselIntervalSec, 10, 1, 120),
    autoVisualPerTrack: Boolean(preset.autoVisualPerTrack),
    showOrbs: Boolean(preset.showOrbs),
    showOrbCaptions: Boolean(preset.showOrbCaptions),
    coverFrameMotion,
    coverRotationTarget,
    showCoverCaption: Boolean(preset.showCoverCaption),
    visualDna,
    orbPreset: {
      totalOrbs,
      active,
      companions,
    },
    studioFrame,
    ...(validPreview ? { previewDataUrl: validPreview } : {}),
    addedAt:
      typeof preset.addedAt === 'number' && Number.isFinite(preset.addedAt) && preset.addedAt >= 0
        ? preset.addedAt
        : Date.now(),
  };
}

export function toScenePresetDocId(id?: string): string {
  if (id && /^[a-zA-Z0-9_\-]{1,128}$/.test(id)) {
    return id;
  }
  return `preset_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

export async function fetchCloudScenePresets(): Promise<ScenePreset[]> {
  return [];
}

export async function saveCloudScenePreset(
  _uid: string,
  preset: ScenePreset
): Promise<ScenePreset> {
  return preset;
}

export async function deleteCloudScenePreset(): Promise<void> {}

export function isValidTrackStatId(): boolean {
  return false;
}

export async function fetchTrackPlayerPlays(): Promise<Record<string, number>> {
  return {};
}

export async function incrementTrackPlayerPlay(): Promise<number | null> {
  return null;
}
