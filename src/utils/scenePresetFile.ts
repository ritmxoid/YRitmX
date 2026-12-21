import { PALETTES, VIZ_MODES } from '../constants/visualizer';
import { ScenePreset } from '../types/audio';
import { sanitizeScenePresetForStorage, toScenePresetDocId } from './firebaseCloud';

export const SCENE_PRESET_FILE_FORMAT = 'yritmx-scene-preset';
export const SCENE_PRESET_FILE_VERSION = 1;
export const MAX_PRESET_FILE_BYTES = 512 * 1024;

const DATA_START_MARKER = '--- YRITMX_PRESET_DATA_START ---';
const DATA_END_MARKER = '--- YRITMX_PRESET_DATA_END ---';

export interface ScenePresetFileEnvelope {
  format: typeof SCENE_PRESET_FILE_FORMAT;
  version: number;
  exportedAt: string;
  preset: Omit<ScenePreset, 'id'>;
}

export function buildPresetDownloadFilename(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return `yritmx-preset-${cleaned || 'scene'}.txt`;
}

export function formatScenePresetAsText(preset: ScenePreset): string {
  const sanitized = sanitizeScenePresetForStorage(preset, 'export');
  const { ownerId: _ignoredOwner, ...exportablePreset } = sanitized;
  void _ignoredOwner;

  const vizLabel = VIZ_MODES[exportablePreset.vizMode]?.label ?? `#${exportablePreset.vizMode}`;
  const paletteLabel = PALETTES[exportablePreset.paletteIndex]?.name ?? `#${exportablePreset.paletteIndex}`;
  const mixLayerNames = exportablePreset.visualDna.mixLayers
    .map((id) => VIZ_MODES[id]?.label ?? `#${id}`)
    .join(', ');

  const exportedAt = new Date().toISOString();
  const envelope: ScenePresetFileEnvelope = {
    format: SCENE_PRESET_FILE_FORMAT,
    version: SCENE_PRESET_FILE_VERSION,
    exportedAt,
    preset: exportablePreset,
  };

  const summaryLines = [
    '========================================',
    'YRitmX — Saved Visual Composition Preset',
    '========================================',
    `Name: ${exportablePreset.name}`,
    `Exported: ${exportedAt}`,
    `Style: ${vizLabel} (id: ${exportablePreset.vizMode})`,
    `Palette: ${paletteLabel} (id: ${exportablePreset.paletteIndex})`,
    `Mix Enabled: ${exportablePreset.mixEnabled ? 'Yes' : 'No'}${mixLayerNames ? ` [${mixLayerNames}]` : ''}`,
    `Carousel: ${exportablePreset.isCarouselMode ? `Yes (${exportablePreset.carouselIntervalSec}s)` : 'No'}`,
    `Orbs: ${exportablePreset.showOrbs ? `Visible (${exportablePreset.orbPreset.totalOrbs})` : `Hidden (${exportablePreset.orbPreset.totalOrbs})`} | Captions: ${exportablePreset.showOrbCaptions ? 'On' : 'Off'}`,
    `Cover Frame: shape=${exportablePreset.studioFrame.shape}, fx=${exportablePreset.studioFrame.fxMode}, scale=${exportablePreset.studioFrame.scaleX}x${exportablePreset.studioFrame.scaleY}, rot=${exportablePreset.studioFrame.rotation}`,
    `Cover Motion: ${exportablePreset.coverFrameMotion} | Rotation: ${exportablePreset.coverRotationTarget} | Caption: ${exportablePreset.showCoverCaption ? 'On' : 'Off'}`,
    `Visual DNA: seed=${exportablePreset.visualDna.seed}, hueShift=${exportablePreset.visualDna.hueShift}, dynamics=${exportablePreset.visualDna.dynamics}, density=${exportablePreset.visualDna.density}, glow=${exportablePreset.visualDna.glow}, dir=${exportablePreset.visualDna.direction}`,
    '',
    'Import this file in YRitmX -> Presets modal (Upload button) to restore the exact look.',
    'Do not edit the data block below if you want exact restoration.',
    '',
    DATA_START_MARKER,
    JSON.stringify(envelope, null, 2),
    DATA_END_MARKER,
    '',
  ];

  return summaryLines.join('\n');
}

export function downloadScenePresetAsTextFile(preset: ScenePreset): void {
  const text = formatScenePresetAsText(preset);
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = buildPresetDownloadFilename(preset.name);
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

export function parseScenePresetFileText(rawText: string): ScenePreset | null {
  if (typeof rawText !== 'string') return null;
  const trimmed = rawText.trim();
  if (!trimmed || trimmed.length > MAX_PRESET_FILE_BYTES) return null;

  let jsonText = trimmed;
  const startIdx = trimmed.indexOf(DATA_START_MARKER);
  const endIdx = trimmed.indexOf(DATA_END_MARKER);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    jsonText = trimmed.slice(startIdx + DATA_START_MARKER.length, endIdx).trim();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }

  const record = parsed as Record<string, unknown>;
  const candidate =
    record.format === SCENE_PRESET_FILE_FORMAT &&
    record.preset &&
    typeof record.preset === 'object' &&
    !Array.isArray(record.preset)
      ? (record.preset as Partial<ScenePreset>)
      : (record as Partial<ScenePreset>);

  // Require at least a valid vizMode or visualDna object so arbitrary JSON files are rejected cleanly
  const hasVizMode = typeof candidate.vizMode === 'number' && Number.isFinite(candidate.vizMode);
  const hasDna = Boolean(candidate.visualDna && typeof candidate.visualDna === 'object');
  if (!hasVizMode && !hasDna) {
    return null;
  }

  const rawName = typeof candidate.name === 'string' && candidate.name.trim() ? candidate.name.trim() : 'Imported Preset';
  const tempPreset: ScenePreset = {
    id: toScenePresetDocId(),
    name: rawName,
    vizMode: typeof candidate.vizMode === 'number' ? candidate.vizMode : 0,
    paletteIndex: typeof candidate.paletteIndex === 'number' ? candidate.paletteIndex : 0,
    mixEnabled: Boolean(candidate.mixEnabled),
    isCarouselMode: Boolean(candidate.isCarouselMode),
    carouselIntervalSec:
      typeof candidate.carouselIntervalSec === 'number' ? candidate.carouselIntervalSec : 10,
    autoVisualPerTrack: Boolean(candidate.autoVisualPerTrack),
    showOrbs: candidate.showOrbs !== false,
    showOrbCaptions: Boolean(candidate.showOrbCaptions),
    coverFrameMotion: candidate.coverFrameMotion ?? 'static',
    coverRotationTarget: candidate.coverRotationTarget ?? 'none',
    showCoverCaption: Boolean(candidate.showCoverCaption),
    visualDna: candidate.visualDna as ScenePreset['visualDna'],
    orbPreset: candidate.orbPreset as ScenePreset['orbPreset'],
    studioFrame: candidate.studioFrame as ScenePreset['studioFrame'],
    ...(typeof candidate.previewDataUrl === 'string' ? { previewDataUrl: candidate.previewDataUrl } : {}),
    addedAt: Date.now(),
  };

  const sanitized = sanitizeScenePresetForStorage(tempPreset, 'import');
  const { ownerId: _ignoredOwner, ...rest } = sanitized;
  void _ignoredOwner;
  return {
    id: toScenePresetDocId(),
    ...rest,
    addedAt: Date.now(),
  };
}
