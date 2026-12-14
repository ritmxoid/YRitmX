import {
  RecordAspectRatio,
  RecordCompressionLevel,
  RecordQualityPreset,
} from '../types/audio';

export type RecordingSpeedPreset = 'medium' | 'fast' | 'veryfast';

export interface RecordingDimensions {
  exportWidth: number;
  exportHeight: number;
  logicalWidth: number;
  logicalHeight: number;
  bitrate: number;
  offlineBitrate: number;
  offlineFps: number;
  gopFrames: number;
  audioBitrate: number;
  crf: number;
  preset: RecordingSpeedPreset;
  videoCodec: string;
  pixelFormat: 'yuv420p';
  fastStart: boolean;
}

export const RECORD_ASPECT_OPTIONS: RecordAspectRatio[] = ['9:16', '1:1', '16:9'];

export const RECORD_QUALITY_OPTIONS: Array<{
  id: RecordQualityPreset;
  shortLabel: string;
  pxValue: number;
}> = [
  { id: '480p', shortLabel: '480 px', pxValue: 480 },
  { id: '720p', shortLabel: '720 px', pxValue: 720 },
  { id: '1080p', shortLabel: '1080 px', pxValue: 1080 },
];

export const RECORD_COMPRESSION_OPTIONS: Array<{
  id: RecordCompressionLevel;
  crf: number;
  preset: RecordingSpeedPreset;
  audioBitrate: number;
}> = [
  { id: 'max', crf: 20, preset: 'medium', audioBitrate: 256_000 },
  { id: 'normal', crf: 23, preset: 'fast', audioBitrate: 192_000 },
  { id: 'min', crf: 26, preset: 'veryfast', audioBitrate: 128_000 },
];

const VIDEO_BITRATE_BY_MATRIX: Record<
  RecordQualityPreset,
  Record<RecordCompressionLevel, number>
> = {
  '480p': { max: 2_800_000, normal: 1_800_000, min: 1_000_000 },
  '720p': { max: 5_500_000, normal: 3_500_000, min: 1_900_000 },
  '1080p': { max: 8_500_000, normal: 5_500_000, min: 3_000_000 },
};

const COMPRESSION_SPEC_BY_LEVEL: Record<
  RecordCompressionLevel,
  { crf: number; preset: RecordingSpeedPreset; audioBitrate: number }
> = {
  max: { crf: 20, preset: 'medium', audioBitrate: 256_000 },
  normal: { crf: 23, preset: 'fast', audioBitrate: 192_000 },
  min: { crf: 26, preset: 'veryfast', audioBitrate: 128_000 },
};

const LOGICAL_BY_ASPECT: Record<RecordAspectRatio, { w: number; h: number }> = {
  '9:16': { w: 540, h: 960 },
  '1:1': { w: 720, h: 720 },
  '16:9': { w: 1280, h: 720 },
};

const EXPORT_DIMS: Record<RecordAspectRatio, Record<RecordQualityPreset, [number, number]>> = {
  '9:16': {
    '480p': [480, 854],
    '720p': [720, 1280],
    '1080p': [1080, 1920],
  },
  '1:1': {
    '480p': [480, 480],
    '720p': [720, 720],
    '1080p': [1080, 1080],
  },
  '16:9': {
    '480p': [854, 480],
    '720p': [1280, 720],
    '1080p': [1920, 1080],
  },
};

export function getRecordingDimensions(
  aspect: RecordAspectRatio,
  quality: RecordQualityPreset,
  compression: RecordCompressionLevel = 'normal'
): RecordingDimensions {
  const [exportWidth, exportHeight] = EXPORT_DIMS[aspect][quality];
  const logical = LOGICAL_BY_ASPECT[aspect];
  const videoBitrate =
    VIDEO_BITRATE_BY_MATRIX[quality]?.[compression] ?? VIDEO_BITRATE_BY_MATRIX['720p'].normal;
  const spec = COMPRESSION_SPEC_BY_LEVEL[compression] ?? COMPRESSION_SPEC_BY_LEVEL.normal;
  return {
    exportWidth,
    exportHeight,
    logicalWidth: logical.w,
    logicalHeight: logical.h,
    bitrate: videoBitrate,
    offlineBitrate: videoBitrate,
    offlineFps: 30,
    gopFrames: 60,
    audioBitrate: spec.audioBitrate,
    crf: spec.crf,
    preset: spec.preset,
    // H.264 High Profile Level 4.2 (avc1.64002a), yuv420p, +faststart
    videoCodec: 'avc1.64002a',
    pixelFormat: 'yuv420p',
    fastStart: true,
  };
}
