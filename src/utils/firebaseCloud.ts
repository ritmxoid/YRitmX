import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  initializeFirestore,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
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

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  {
    experimentalForceLongPolling: true,
    experimentalLongPollingOptions: { timeoutSeconds: 20 },
  },
  firebaseConfig.firestoreDatabaseId
);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Validation Synchronicity with firebase-blueprint.json & firestore.rules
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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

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

function toCloudUserInfo(user: User | null): CloudUserInfo | null {
  if (!user) return null;
  return {
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
    emailVerified: Boolean(user.emailVerified),
  };
}

export function subscribeCloudAuth(cb: (user: CloudUserInfo | null) => void): () => void {
  return onAuthStateChanged(auth, (user) => {
    cb(toCloudUserInfo(user));
  });
}

export async function signInWithGoogleCloud(): Promise<CloudUserInfo | null> {
  if (auth.currentUser) {
    return toCloudUserInfo(auth.currentUser);
  }
  const cred = await signInWithPopup(auth, googleProvider);
  return toCloudUserInfo(cred.user);
}

export async function signInWithEmailCloud(
  email: string,
  password: string
): Promise<CloudUserInfo | null> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return toCloudUserInfo(cred.user);
}

export async function registerWithEmailCloud(
  email: string,
  password: string
): Promise<CloudUserInfo | null> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  return toCloudUserInfo(cred.user);
}

export async function sendPasswordResetCloud(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutCloud(): Promise<void> {
  await signOut(auth);
}

async function ensureUserWorkspace(uid: string): Promise<void> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  let exists = false;
  try {
    const snap = await getDoc(userRef);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!exists) {
    try {
      await setDoc(userRef, {
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  }
}

export interface CloudMediaSourcesSnapshot {
  audiusProfiles: Array<{ handle: string; isActive: boolean; addedAt: number }>;
  urlEntries: SavedUrlEntry[];
  activeUrlId: string | null;
  folderBookmarks: SavedFolderEntry[];
}

export async function fetchCloudMediaSources(
  uid: string
): Promise<CloudMediaSourcesSnapshot> {
  const audiusPath = `users/${uid}/audiusProfiles`;
  const urlPath = `users/${uid}/urlSources`;
  const folderPath = `users/${uid}/folderBookmarks`;

  const audiusProfiles: Array<{ handle: string; isActive: boolean; addedAt: number }> = [];
  const urlEntries: SavedUrlEntry[] = [];
  const folderBookmarks: SavedFolderEntry[] = [];
  let activeUrlId: string | null = null;

  try {
    const audiusSnap = await getDocs(
      query(collection(db, 'users', uid, 'audiusProfiles'), where('ownerId', '==', uid))
    );
    audiusSnap.forEach((docSnap) => {
      const data = docSnap.data();
      if (typeof data.handle === 'string' && data.handle.trim()) {
        audiusProfiles.push({
          handle: data.handle.trim(),
          isActive: Boolean(data.isActive),
          addedAt: typeof data.addedAt === 'number' ? data.addedAt : 0,
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, audiusPath);
  }

  try {
    const urlSnap = await getDocs(
      query(collection(db, 'users', uid, 'urlSources'), where('ownerId', '==', uid))
    );
    urlSnap.forEach((docSnap) => {
      const data = docSnap.data();
      if (typeof data.url === 'string' && URL_PATTERN.test(data.url)) {
        const entry: SavedUrlEntry = {
          id: docSnap.id,
          url: data.url,
          label:
            typeof data.label === 'string' && data.label.trim()
              ? data.label.trim()
              : 'URL',
          addedAt: typeof data.addedAt === 'number' ? data.addedAt : Date.now(),
        };
        urlEntries.push(entry);
        if (data.isActive) {
          activeUrlId = docSnap.id;
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, urlPath);
  }

  try {
    const folderSnap = await getDocs(
      query(collection(db, 'users', uid, 'folderBookmarks'), where('ownerId', '==', uid))
    );
    folderSnap.forEach((docSnap) => {
      const data = docSnap.data();
      if (typeof data.name === 'string' && data.name.trim()) {
        folderBookmarks.push({
          id: docSnap.id,
          name: data.name.trim(),
          trackCount: typeof data.trackCount === 'number' ? data.trackCount : 0,
          addedAt: typeof data.addedAt === 'number' ? data.addedAt : Date.now(),
          hasDirectoryHandle: false,
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, folderPath);
  }

  audiusProfiles.sort((a, b) => b.addedAt - a.addedAt);
  urlEntries.sort((a, b) => b.addedAt - a.addedAt);
  folderBookmarks.sort((a, b) => b.addedAt - a.addedAt);

  return {
    audiusProfiles,
    urlEntries,
    activeUrlId,
    folderBookmarks,
  };
}

export async function saveCloudMediaSources(
  uid: string,
  payload: {
    audiusProfiles: string[];
    activeHandle: string;
    urlEntries: SavedUrlEntry[];
    activeUrlId: string | null;
    folderEntries?: SavedFolderEntry[];
  }
): Promise<void> {
  await ensureUserWorkspace(uid);

  const audiusColPath = `users/${uid}/audiusProfiles`;
  const urlColPath = `users/${uid}/urlSources`;
  const folderColPath = `users/${uid}/folderBookmarks`;

  const existingAudiusIds = new Set<string>();
  const existingUrlIds = new Set<string>();
  const existingFolderIds = new Set<string>();

  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'audiusProfiles'), where('ownerId', '==', uid))
    );
    snap.forEach((d) => existingAudiusIds.add(d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, audiusColPath);
  }

  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'urlSources'), where('ownerId', '==', uid))
    );
    snap.forEach((d) => existingUrlIds.add(d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, urlColPath);
  }

  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'folderBookmarks'), where('ownerId', '==', uid))
    );
    snap.forEach((d) => existingFolderIds.add(d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, folderColPath);
  }

  const batch = writeBatch(db);
  const now = Date.now();
  let ops = 0;

  // Sanitize and constrain payloads strictly matching firebase-blueprint.json
  const activeHandleLower = payload.activeHandle.trim().toLowerCase();
  payload.audiusProfiles.forEach((rawHandle, idx) => {
    const handle = rawHandle.trim().replace(/^@+/, '').slice(0, MAX_AUDIUS_HANDLE_LENGTH);
    if (!handle || !AUDIUS_HANDLE_PATTERN.test(handle)) return;
    const docId = toAudiusDocId(handle);
    const ref = doc(db, 'users', uid, 'audiusProfiles', docId);
    const isActive = handle.toLowerCase() === activeHandleLower;
    const addedAt = Math.max(0, now - idx);
    if (existingAudiusIds.has(docId)) {
      batch.update(ref, {
        handle,
        isActive,
        addedAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(ref, {
        ownerId: uid,
        handle,
        isActive,
        addedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    ops++;
  });

  payload.urlEntries.forEach((entry) => {
    const url = entry.url.trim().slice(0, MAX_URL_LENGTH);
    if (url.length < 4 || !URL_PATTERN.test(url)) return;
    const label = (entry.label.trim() || 'URL').slice(0, MAX_LABEL_LENGTH);
    const docId = toUrlDocId({ id: entry.id, url });
    const ref = doc(db, 'users', uid, 'urlSources', docId);
    const isActive = Boolean(payload.activeUrlId && payload.activeUrlId === entry.id);
    const addedAt = typeof entry.addedAt === 'number' && entry.addedAt >= 0 ? entry.addedAt : now;
    if (existingUrlIds.has(docId)) {
      batch.update(ref, {
        url,
        label,
        isActive,
        addedAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(ref, {
        ownerId: uid,
        url,
        label,
        isActive,
        addedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    ops++;
  });

  if (payload.folderEntries) {
    payload.folderEntries.forEach((folder) => {
      const name = folder.name.trim().slice(0, MAX_FOLDER_NAME_LENGTH);
      if (!name) return;
      const docId = toFolderDocId(folder);
      const ref = doc(db, 'users', uid, 'folderBookmarks', docId);
      const trackCount = Math.max(0, Math.min(50000, Math.round(folder.trackCount || 0)));
      const addedAt =
        typeof folder.addedAt === 'number' && folder.addedAt >= 0 ? folder.addedAt : now;
      if (existingFolderIds.has(docId)) {
        batch.update(ref, {
          name,
          trackCount,
          addedAt,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ownerId: uid,
          name,
          trackCount,
          addedAt,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      ops++;
    });
  }

  if (ops === 0) return;

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function deleteCloudSourceItem(
  uid: string,
  kind: 'audius' | 'url' | 'folder',
  docId: string
): Promise<void> {
  if (!/^[a-zA-Z0-9_\-]{1,128}$/.test(docId)) return;
  const subcol =
    kind === 'audius'
      ? 'audiusProfiles'
      : kind === 'url'
      ? 'urlSources'
      : 'folderBookmarks';
  const path = `users/${uid}/${subcol}/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, subcol, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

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
  const mixLayers = rawMixLayers
    .slice(0, 8)
    .map((m) => clampInt(m, 0, 0, maxVizMode));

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

export async function fetchCloudScenePresets(uid: string): Promise<ScenePreset[]> {
  const path = `users/${uid}/scenePresets`;
  try {
    const snap = await getDocs(
      query(
        collection(db, 'users', uid, 'scenePresets'),
        where('ownerId', '==', uid),
        limit(MAX_SCENE_PRESETS_FETCH)
      )
    );
    const presets: ScenePreset[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (typeof data.name !== 'string' || !data.name.trim()) return;
      const sanitized = sanitizeScenePresetForStorage(
        {
          id: docSnap.id,
          name: data.name,
          vizMode: data.vizMode,
          paletteIndex: data.paletteIndex,
          mixEnabled: data.mixEnabled,
          isCarouselMode: data.isCarouselMode,
          carouselIntervalSec: data.carouselIntervalSec,
          autoVisualPerTrack: data.autoVisualPerTrack,
          showOrbs: data.showOrbs,
          showOrbCaptions: data.showOrbCaptions,
          coverFrameMotion: data.coverFrameMotion,
          coverRotationTarget: data.coverRotationTarget,
          showCoverCaption: data.showCoverCaption,
          visualDna: data.visualDna,
          orbPreset: data.orbPreset,
          studioFrame: data.studioFrame,
          previewDataUrl: data.previewDataUrl,
          addedAt: data.addedAt,
        } as ScenePreset,
        uid
      );
      presets.push({
        id: docSnap.id,
        name: sanitized.name,
        vizMode: sanitized.vizMode,
        paletteIndex: sanitized.paletteIndex,
        mixEnabled: sanitized.mixEnabled,
        isCarouselMode: sanitized.isCarouselMode,
        carouselIntervalSec: sanitized.carouselIntervalSec,
        autoVisualPerTrack: sanitized.autoVisualPerTrack,
        showOrbs: sanitized.showOrbs,
        showOrbCaptions: sanitized.showOrbCaptions,
        coverFrameMotion: sanitized.coverFrameMotion,
        coverRotationTarget: sanitized.coverRotationTarget,
        showCoverCaption: sanitized.showCoverCaption,
        visualDna: sanitized.visualDna,
        orbPreset: sanitized.orbPreset,
        studioFrame: sanitized.studioFrame,
        ...(sanitized.previewDataUrl ? { previewDataUrl: sanitized.previewDataUrl } : {}),
        addedAt: sanitized.addedAt,
      });
    });
    presets.sort((a, b) => b.addedAt - a.addedAt);
    return presets;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudScenePreset(
  uid: string,
  preset: ScenePreset,
  options?: { isNew?: boolean }
): Promise<ScenePreset> {
  // Best-effort workspace doc creation; scenePresets rules authorize via isOwner(userId) directly.
  try {
    await ensureUserWorkspace(uid);
  } catch {
    // Non-fatal: do not block scene preset writes if workspace doc init fails or is unnecessary
  }

  const docId = toScenePresetDocId(preset.id);
  const path = `users/${uid}/scenePresets/${docId}`;
  const ref = doc(db, 'users', uid, 'scenePresets', docId);
  const sanitized = sanitizeScenePresetForStorage(preset, uid);

  if (options?.isNew) {
    try {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    let existingSnap;
    try {
      existingSnap = await getDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (existingSnap.exists()) {
      try {
        await setDoc(
          ref,
          {
            ...sanitized,
            createdAt: existingSnap.data()?.createdAt ?? serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: false }
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    } else {
      try {
        await setDoc(ref, {
          ...sanitized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  }

  return {
    id: docId,
    name: sanitized.name,
    vizMode: sanitized.vizMode,
    paletteIndex: sanitized.paletteIndex,
    mixEnabled: sanitized.mixEnabled,
    isCarouselMode: sanitized.isCarouselMode,
    carouselIntervalSec: sanitized.carouselIntervalSec,
    autoVisualPerTrack: sanitized.autoVisualPerTrack,
    showOrbs: sanitized.showOrbs,
    showOrbCaptions: sanitized.showOrbCaptions,
    coverFrameMotion: sanitized.coverFrameMotion,
    coverRotationTarget: sanitized.coverRotationTarget,
    showCoverCaption: sanitized.showCoverCaption,
    visualDna: sanitized.visualDna,
    orbPreset: sanitized.orbPreset,
    studioFrame: sanitized.studioFrame,
    ...(sanitized.previewDataUrl ? { previewDataUrl: sanitized.previewDataUrl } : {}),
    addedAt: sanitized.addedAt,
  };
}

export async function deleteCloudScenePreset(uid: string, presetId: string): Promise<void> {
  if (!/^[a-zA-Z0-9_\-]{1,128}$/.test(presetId)) return;
  const path = `users/${uid}/scenePresets/${presetId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'scenePresets', presetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function isValidTrackStatId(trackId: string | undefined | null): trackId is string {
  return Boolean(
    trackId &&
      trackId.startsWith('audius-') &&
      trackId.length <= 128 &&
      /^[a-zA-Z0-9_\-]+$/.test(trackId)
  );
}

function isPermissionDeniedError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return msg.includes('permission-denied') || msg.includes('missing or insufficient permissions');
}

export async function fetchTrackPlayerPlays(
  trackIds: string[]
): Promise<Record<string, number>> {
  const result: Record<string, number> = {};
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return result;
  }

  const uniqueIds = Array.from(new Set(trackIds.filter((id) => isValidTrackStatId(id))));
  if (uniqueIds.length === 0) return result;

  const CHUNK_SIZE = 20;
  for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
    const chunk = uniqueIds.slice(i, i + CHUNK_SIZE);
    await Promise.all(
      chunk.map(async (trackId) => {
        const path = `trackStats/${trackId}`;
        try {
          const snap = await getDoc(doc(db, 'trackStats', trackId));
          if (snap.exists()) {
            const val = snap.data()?.playerPlays;
            if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
              result[trackId] = Math.floor(val);
            }
          }
        } catch (error) {
          if (isPermissionDeniedError(error)) {
            handleFirestoreError(error, OperationType.GET, path);
          }
        }
      })
    );
  }

  return result;
}

export async function incrementTrackPlayerPlay(trackId: string): Promise<number | null> {
  if (!isValidTrackStatId(trackId)) return null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  const path = `trackStats/${trackId}`;
  const ref = doc(db, 'trackStats', trackId);
  try {
    const nextCount = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          trackId,
          playerPlays: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return 1;
      }
      const rawPrev = snap.data()?.playerPlays;
      const prev =
        typeof rawPrev === 'number' && Number.isFinite(rawPrev) && rawPrev >= 0
          ? Math.floor(rawPrev)
          : 0;
      const next = prev + 1;
      tx.update(ref, {
        playerPlays: next,
        updatedAt: serverTimestamp(),
      });
      return next;
    });
    return nextCount;
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return null;
  }
}
