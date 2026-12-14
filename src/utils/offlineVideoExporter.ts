import {
  ALL_FORMATS,
  AudioBufferSource,
  BlobSource,
  BufferTarget,
  CanvasSink,
  CanvasSource,
  Input,
  Mp4OutputFormat,
  Output,
  Quality,
  StreamTarget,
  canEncodeAudio,
  canEncodeVideo,
} from 'mediabunny';
import type { StreamTargetChunk, WrappedCanvas } from 'mediabunny';
import { getRecordingDimensions } from '../constants/recording';
import {
  CAROUSEL_INTERVAL_OPTIONS,
  createRandomVisualDna,
  DEFAULT_COVER_IMAGE,
  DEFAULT_STAGE_MEDIA_TRANSITION,
  getStageMediaTransitionDurationSec,
  PALETTES,
  VIZ_MODES,
} from '../constants/visualizer';
import {
  CustomStageMedia,
  FrameMotionMode,
  FrameRotationTarget,
  RecordAspectRatio,
  RecordCompressionLevel,
  RecordQualityPreset,
  StageBgAudio,
  StageMediaItem,
  StageMediaTransition,
  Track,
  VisualDNA,
} from '../types/audio';
import {
  concatenateAudioSegments,
  decodeAndApplyEqAudio,
  mixLoopedOverlayAudio,
  OfflineAnalyserSampler,
  OfflineCorsAudioError,
} from './offlineAudioFft';
import { MediaTransitionState } from './stageTransitionRenderer';
import { LiveOrbSnapshot, StudioFrameState } from './studioFrameRenderer';
import {
  cloneOrbSnapshots,
  cloneStudioFrameState,
  createVisualizerSimState,
  fillIdleSpectrum,
  stepAndRenderVisualizerFrame,
} from './visualizerEngine';

export { OfflineCorsAudioError };

export type OfflineExportStage = 'preparing' | 'rendering' | 'finalizing';

export interface OfflineExportProgress {
  progress: number;
  stage: OfflineExportStage;
}

export interface OfflineExportOptions {
  tracks: Track[];
  startIndex: number;
  allowMultiSlide: boolean;
  imageSlideDurationSec: number;
  aspect: RecordAspectRatio;
  quality: RecordQualityPreset;
  compression?: RecordCompressionLevel;
  vizMode: number;
  paletteIndex: number;
  visualDna: VisualDNA;
  isCarouselMode?: boolean;
  carouselIntervalSec?: number;
  mixEnabled?: boolean;
  isZenMode: boolean;
  studioActive: boolean;
  layeredBg: boolean;
  eqGains: number[];
  volume: number;
  isMuted: boolean;
  studioFrameSnapshot: StudioFrameState | null;
  customStageMedia?: CustomStageMedia | null;
  stageMediaQueue?: StageMediaItem[];
  stageMediaIndex?: number;
  stageMediaSlideDurationSec?: number;
  stageMediaTransition?: StageMediaTransition;
  stageAudio?: StageBgAudio | null;
  coverFrameMotion?: FrameMotionMode;
  coverRotationTarget?: FrameRotationTarget;
  showCoverCaption?: boolean;
  orbSnapshots: LiveOrbSnapshot[] | null;
  orbViewportWidth?: number;
  orbViewportHeight?: number;
  previewCanvas?: HTMLCanvasElement | null;
  onProgress?: (info: OfflineExportProgress) => void;
  signal?: AbortSignal;
  /** Optional direct-to-disk writable stream (from showSaveFilePicker) for multi-GB exports. */
  directFileWritable?: FileSystemWritableFileStream | null;
  /** Optional cleanup hook if direct-file export is aborted or fails before finalizing. */
  onAbortDirectFile?: () => Promise<void>;
}

export interface OfflineExportResult {
  blob: Blob | null;
  savedDirectlyToDisk?: boolean;
  cleanupAfterDownload?: () => Promise<void>;
  fileExtension: 'mp4';
  durationSec: number;
  width: number;
  height: number;
  fps: number;
  hasAudio: boolean;
}

type RenderMediaSource = CanvasImageSource;

interface VideoFrameSource {
  duration: number;
  frameAt(time: number): Promise<RenderMediaSource | null>;
  dispose(): void;
}

const PREPARE_SHARE = 0.08;
const FINALIZE_SHARE = 0.04;
const PROGRESS_INTERVAL_MS = 90;
const PREVIEW_INTERVAL_MS = 120;
const YIELD_INTERVAL_MS = 40;
const NATIVE_AAC_SAFE_BITRATE = 192_000;
const STREAM_CHUNK_SIZE = 16 * 1024 * 1024;
const STREAM_EXPORT_THRESHOLD_BYTES = 64 * 1024 * 1024;
const OPFS_EXPORT_THRESHOLD_BYTES = 180 * 1024 * 1024;
const OPFS_TEMP_PREFIX = 'yritmx-export-';

export const DIRECT_FILE_THRESHOLD_BYTES = 180 * 1024 * 1024;

export function estimateOfflineOutputBytes(
  durationSec: number,
  aspect: RecordAspectRatio,
  quality: RecordQualityPreset,
  compression: RecordCompressionLevel = 'normal'
): number {
  if (!Number.isFinite(durationSec) || durationSec <= 0) return 0;
  const dims = getRecordingDimensions(aspect, quality, compression);
  return Math.round(((dims.offlineBitrate + dims.audioBitrate) / 8) * durationSec);
}

interface ChunkedBlobBlock {
  buf: Uint8Array<ArrayBuffer> | null;
  blob: Blob | null;
  filledEnd: number;
}

function createChunkedBlobSink(chunkSize = STREAM_CHUNK_SIZE) {
  const blocks: ChunkedBlobBlock[] = [];
  let sealedUpTo = 0;
  let finalBlob: Blob | null = null;

  const ensureBlock = async (idx: number): Promise<ChunkedBlobBlock> => {
    while (blocks.length <= idx) {
      const newIdx = blocks.length;
      if (newIdx < idx && newIdx >= 1) {
        blocks.push({
          buf: null,
          blob: new Blob([new Uint8Array(chunkSize)]),
          filledEnd: chunkSize,
        });
      } else {
        blocks.push({
          buf: new Uint8Array(chunkSize),
          blob: null,
          filledEnd: 0,
        });
      }
    }
    const block = blocks[idx];
    if (!block.buf) {
      const nextBuf = new Uint8Array(chunkSize);
      if (block.blob) {
        const ab = await block.blob.arrayBuffer();
        nextBuf.set(new Uint8Array(ab), 0);
        block.blob = null;
      }
      block.buf = nextBuf;
    }
    return block;
  };

  const sealCompletedBlocksBefore = (activeIdx: number) => {
    const startSeal = Math.max(1, sealedUpTo);
    for (let i = startSeal; i < activeIdx; i++) {
      const block = blocks[i];
      if (block && block.buf) {
        const view =
          block.filledEnd === block.buf.byteLength
            ? block.buf
            : block.buf.subarray(0, block.filledEnd);
        block.blob = new Blob([view]);
        block.buf = null;
      }
      if (i >= sealedUpTo) {
        sealedUpTo = i + 1;
      }
    }
  };

  const writable = new WritableStream<StreamTargetChunk>(
    {
      async write(chunk) {
        const data = chunk.data;
        if (!data || data.byteLength === 0) return;
        let offset = 0;
        let remaining = data.byteLength;
        let pos = chunk.position;

        while (remaining > 0) {
          const idx = Math.floor(pos / chunkSize);
          const inBlockOffset = pos % chunkSize;
          const writeLen = Math.min(remaining, chunkSize - inBlockOffset);
          const block = await ensureBlock(idx);
          block.buf!.set(data.subarray(offset, offset + writeLen), inBlockOffset);
          block.filledEnd = Math.max(block.filledEnd, inBlockOffset + writeLen);

          if (idx > 1) {
            sealCompletedBlocksBefore(idx);
          }

          pos += writeLen;
          offset += writeLen;
          remaining -= writeLen;
        }
      },
      close() {
        const parts: Blob[] = [];
        for (let i = 0; i < blocks.length; i++) {
          const block = blocks[i];
          if (block.blob) {
            parts.push(block.blob);
            block.blob = null;
          } else if (block.buf && block.filledEnd > 0) {
            const view =
              block.filledEnd === block.buf.byteLength
                ? block.buf
                : block.buf.subarray(0, block.filledEnd);
            parts.push(new Blob([view]));
            block.buf = null;
          }
        }
        blocks.length = 0;
        finalBlob = new Blob(parts, { type: 'video/mp4' });
      },
      abort() {
        blocks.length = 0;
        finalBlob = null;
      },
    },
    new CountQueuingStrategy({ highWaterMark: 4 })
  );

  return {
    writable,
    getBlob(): Blob | null {
      return finalBlob;
    },
    dispose() {
      blocks.length = 0;
      finalBlob = null;
    },
  };
}

interface OpfsTempTarget {
  writable: FileSystemWritableFileStream;
  getFile: () => Promise<File>;
  cleanup: () => Promise<void>;
}

async function purgeStaleOpfsTempExports(keepName?: string): Promise<void> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) return;
    const root = await navigator.storage.getDirectory();
    const dir = root as unknown as {
      entries?: () => AsyncIterable<[string, FileSystemHandle]>;
    };
    if (typeof dir.entries !== 'function') return;
    const stale: string[] = [];
    for await (const [name] of dir.entries()) {
      if (typeof name === 'string' && name.startsWith(OPFS_TEMP_PREFIX) && name !== keepName) {
        stale.push(name);
      }
    }
    for (const name of stale) {
      await root.removeEntry(name).catch(() => {});
    }
  } catch {
    // Ignore when OPFS is unsupported or opaque origin (e.g. file://)
  }
}

async function tryOpenOpfsTempTarget(estimatedBytes: number): Promise<OpfsTempTarget | null> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) return null;
    if (typeof navigator.storage.estimate === 'function') {
      const est = await navigator.storage.estimate();
      if (
        typeof est.quota === 'number' &&
        typeof est.usage === 'number' &&
        est.quota - est.usage < estimatedBytes * 1.15
      ) {
        return null;
      }
    }
    const root = await navigator.storage.getDirectory();
    const fileName = `${OPFS_TEMP_PREFIX}${Date.now()}.mp4`;
    const handle = await root.getFileHandle(fileName, { create: true });
    if (typeof handle.createWritable !== 'function') {
      await root.removeEntry(fileName).catch(() => {});
      return null;
    }
    const writable = await handle.createWritable();
    return {
      writable,
      getFile: () => handle.getFile(),
      cleanup: async () => {
        try {
          await writable.abort().catch(() => {});
        } catch {
          // ignore
        }
        await root.removeEntry(fileName).catch(() => {});
      },
    };
  } catch {
    return null;
  }
}

let aacEncoderRegistered = false;

export function isExportAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException('Export cancelled', 'AbortError');
  }
}

/** Yields a macrotask so the page can repaint progress (MessageChannel is not throttled in background tabs). */
function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => resolve();
    channel.port2.postMessage(null);
  });
}

/**
 * Surgical binary duration patcher for MP4 (ISOBMFF / fragmented MP4) files
 * generated by browser MediaRecorder live streaming.
 */
export async function safeFixMp4(
  rawBlob: Blob,
  targetDurationSec?: number
): Promise<Blob> {
  if (rawBlob.size < 32 || !targetDurationSec || targetDurationSec <= 0) {
    return rawBlob;
  }

  try {
    const headerSliceSize = Math.min(rawBlob.size, 4 * 1024 * 1024);
    const arrayBuffer = await rawBlob.slice(0, headerSliceSize).arrayBuffer();
    const u8 = new Uint8Array(arrayBuffer);
    const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);

    function readBoxHeader(offset: number): { size: number; type: string; headerSize: number } | null {
      if (offset + 8 > u8.length) return null;
      let size = view.getUint32(offset);
      const type = String.fromCharCode(
        u8[offset + 4],
        u8[offset + 5],
        u8[offset + 6],
        u8[offset + 7]
      );
      let headerSize = 8;
      if (size === 1) {
        if (offset + 16 > u8.length) return null;
        const high = view.getUint32(offset + 8);
        const low = view.getUint32(offset + 12);
        size = high * 4294967296 + low;
        headerSize = 16;
      } else if (size === 0) {
        size = u8.length - offset;
      }
      return { size, type, headerSize };
    }

    let movieTimescale = 1000;
    let patchedCount = 0;
    const searchLimit = u8.length;

    function walkBoxes(start: number, end: number) {
      let pos = start;
      while (pos + 8 <= end) {
        const box = readBoxHeader(pos);
        if (!box || box.size < 8) break;
        const boxEnd = Math.min(end, pos + box.size);

        if (box.type === 'moov' || box.type === 'trak' || box.type === 'mdia' || box.type === 'mvex') {
          walkBoxes(pos + box.headerSize, boxEnd);
        } else if (box.type === 'mvhd') {
          const version = u8[pos + 8];
          const timescaleOffset = pos + 8 + 4 + (version === 1 ? 16 : 8);
          if (timescaleOffset + 8 <= boxEnd) {
            movieTimescale = view.getUint32(timescaleOffset) || 1000;
            const durOffset = timescaleOffset + 4;
            const durVal = Math.round(targetDurationSec! * movieTimescale);
            if (version === 1) {
              view.setUint32(durOffset, Math.floor(durVal / 4294967296));
              view.setUint32(durOffset + 4, durVal >>> 0);
            } else {
              view.setUint32(durOffset, durVal >>> 0);
            }
            patchedCount++;
          }
        } else if (box.type === 'tkhd') {
          const version = u8[pos + 8];
          const durOffset = pos + 8 + 4 + (version === 1 ? 16 : 8) + 8;
          if (durOffset + (version === 1 ? 8 : 4) <= boxEnd) {
            const durVal = Math.round(targetDurationSec! * movieTimescale);
            if (version === 1) {
              view.setUint32(durOffset, Math.floor(durVal / 4294967296));
              view.setUint32(durOffset + 4, durVal >>> 0);
            } else {
              view.setUint32(durOffset, durVal >>> 0);
            }
            patchedCount++;
          }
        } else if (box.type === 'mdhd') {
          const version = u8[pos + 8];
          const timescaleOffset = pos + 8 + 4 + (version === 1 ? 16 : 8);
          if (timescaleOffset + 8 <= boxEnd) {
            const mediaTimescale = view.getUint32(timescaleOffset) || movieTimescale;
            const durOffset = timescaleOffset + 4;
            const durVal = Math.round(targetDurationSec! * mediaTimescale);
            if (version === 1) {
              view.setUint32(durOffset, Math.floor(durVal / 4294967296));
              view.setUint32(durOffset + 4, durVal >>> 0);
            } else {
              view.setUint32(durOffset, durVal >>> 0);
            }
            patchedCount++;
          }
        } else if (box.type === 'mehd') {
          const version = u8[pos + 8];
          const durOffset = pos + 8 + 4;
          if (durOffset + (version === 1 ? 8 : 4) <= boxEnd) {
            const durVal = Math.round(targetDurationSec! * movieTimescale);
            if (version === 1) {
              view.setUint32(durOffset, Math.floor(durVal / 4294967296));
              view.setUint32(durOffset + 4, durVal >>> 0);
            } else {
              view.setUint32(durOffset, durVal >>> 0);
            }
            patchedCount++;
          }
        }

        pos = boxEnd;
      }
    }

    walkBoxes(0, searchLimit);

    if (patchedCount > 0) {
      return headerSliceSize < rawBlob.size
        ? new Blob([u8, rawBlob.slice(headerSliceSize)], { type: rawBlob.type || 'video/mp4' })
        : new Blob([u8], { type: rawBlob.type || 'video/mp4' });
    }
    return rawBlob;
  } catch (err) {
    console.warn('[safeFixMp4] Binary patch note:', err);
    return rawBlob;
  }
}

/** Resolves supported H.264 WebCodecs profile (High@4.2 first, fallback to default AVC) at 30fps. */
export async function resolveOfflineVideoCapability(
  aspect: RecordAspectRatio,
  quality: RecordQualityPreset,
  compression: RecordCompressionLevel = 'normal'
): Promise<{ supported: boolean; fps: number; fullCodecString?: string }> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return { supported: false, fps: 30 };
  }
  const dims = getRecordingDimensions(aspect, quality, compression);
  const fpsCandidates = dims.offlineFps > 30 ? [dims.offlineFps, 30] : [dims.offlineFps];
  const codecCandidates: Array<string | undefined> = [dims.videoCodec, undefined];
  for (const fps of fpsCandidates) {
    for (const fullCodecString of codecCandidates) {
      try {
        const ok = await canEncodeVideo('avc', {
          width: dims.exportWidth,
          height: dims.exportHeight,
          frameRate: fps,
          quality: new Quality({ bitrate: dims.offlineBitrate }),
          ...(fullCodecString ? { fullCodecString } : {}),
        });
        if (ok) {
          return { supported: true, fps, fullCodecString };
        }
      } catch {
        // try lower candidate
      }
    }
  }
  return { supported: false, fps: 30 };
}

async function openDecodedFrameSource(
  blob: Blob,
  coverWidth: number,
  coverHeight: number
): Promise<VideoFrameSource | null> {
  const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) {
      input.dispose();
      return null;
    }
    const firstTimestamp = await track.getFirstTimestamp();
    const duration = (await track.computeDuration()) - firstTimestamp;
    if (!(duration > 0)) {
      input.dispose();
      return null;
    }

    const scale = Math.min(
      1,
      Math.max(
        coverWidth / Math.max(1, track.displayWidth),
        coverHeight / Math.max(1, track.displayHeight)
      )
    );
    const sink = new CanvasSink(track, {
      width: Math.max(2, Math.round(track.displayWidth * scale)),
      poolSize: 3,
    });

    let frames: AsyncGenerator<WrappedCanvas, void, unknown> | null = null;
    let current: WrappedCanvas | null = null;
    let upcoming: WrappedCanvas | null = null;
    let lastTimestamp = Infinity;

    return {
      duration,
      async frameAt(time) {
        const timestamp = firstTimestamp + (time % duration);
        if (!frames || timestamp < lastTimestamp) {
          void frames?.return();
          frames = sink.canvases(firstTimestamp);
          current = null;
          upcoming = null;
        }
        lastTimestamp = timestamp;

        while (true) {
          if (!upcoming) {
            const next = await frames.next();
            if (next.done) break;
            upcoming = next.value as WrappedCanvas;
          }
          if (upcoming.timestamp > timestamp + 1e-6) break;
          current = upcoming;
          upcoming = null;
        }
        return current ? current.canvas : upcoming ? upcoming.canvas : null;
      },
      dispose() {
        void frames?.return();
        input.dispose();
      },
    };
  } catch (err) {
    input.dispose();
    throw err;
  }
}

function seekVideo(video: HTMLVideoElement, time: number): Promise<void> {
  if (Math.abs(video.currentTime - time) < 0.001 && video.readyState >= 2) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      video.removeEventListener('seeked', onSeeked);
      resolve();
    };
    const onSeeked = () => {
      setTimeout(finish, 150);
      if ('requestVideoFrameCallback' in video) {
        video.requestVideoFrameCallback(() => finish());
      } else {
        finish();
      }
    };
    const timeout = setTimeout(finish, 3000);
    video.addEventListener('seeked', onSeeked);
    video.currentTime = time;
  });
}

async function openSeekingFrameSource(url: string): Promise<VideoFrameSource | null> {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  if (!url.startsWith('blob:') && !url.startsWith('data:')) {
    video.crossOrigin = 'anonymous';
  }
  video.style.cssText =
    'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.001;pointer-events:none;z-index:-1;';
  document.body.appendChild(video);
  video.src = url;

  const dispose = () => {
    video.removeAttribute('src');
    video.load();
    video.remove();
  };

  const loaded = await new Promise<boolean>((resolve) => {
    const timeout = setTimeout(() => resolve(false), 15000);
    video.addEventListener(
      'loadeddata',
      () => {
        clearTimeout(timeout);
        resolve(true);
      },
      { once: true }
    );
    video.addEventListener(
      'error',
      () => {
        clearTimeout(timeout);
        resolve(false);
      },
      { once: true }
    );
  });

  const duration = video.duration;
  if (!loaded || !Number.isFinite(duration) || duration <= 0) {
    dispose();
    return null;
  }

  return {
    duration,
    async frameAt(time) {
      await seekVideo(video, time % duration);
      return video;
    },
    dispose,
  };
}

async function openVideoFrameSource(
  url: string,
  coverWidth: number,
  coverHeight: number
): Promise<VideoFrameSource | null> {
  let blobUrl = url;
  try {
    const response = await fetch(url, {
      mode: url.startsWith('blob:') || url.startsWith('data:') ? 'same-origin' : 'cors',
    });
    if (response.ok) {
      const blob = await response.blob();
      blobUrl = URL.createObjectURL(blob);
      const decoded = await openDecodedFrameSource(blob, coverWidth, coverHeight);
      if (decoded) {
        const origDispose = decoded.dispose;
        decoded.dispose = () => {
          try {
            URL.revokeObjectURL(blobUrl);
          } catch {
            // ignore
          }
          origDispose();
        };
        return decoded;
      }
    }
  } catch (err) {
    console.warn('[MP4 export] WebCodecs decoding unavailable, seeking hidden video instead:', err);
  }

  const seekingSource = await openSeekingFrameSource(blobUrl !== url ? blobUrl : url);
  if (seekingSource && blobUrl !== url) {
    const origDispose = seekingSource.dispose;
    seekingSource.dispose = () => {
      try {
        URL.revokeObjectURL(blobUrl);
      } catch {
        // ignore
      }
      origDispose();
    };
  }
  return seekingSource;
}

async function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  const tryLoad = (url: string) =>
    new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      if (!url.startsWith('blob:') && !url.startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        if (typeof img.decode === 'function') {
          void img.decode().then(() => resolve(img)).catch(() => resolve(img));
        } else {
          resolve(img);
        }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });

  const primary = await tryLoad(src || DEFAULT_COVER_IMAGE);
  if (primary && primary.naturalWidth > 0) return primary;
  if (src !== DEFAULT_COVER_IMAGE) {
    return await tryLoad(DEFAULT_COVER_IMAGE);
  }
  return null;
}

function sliceAudioBuffer(buffer: AudioBuffer, startFrame: number, endFrame: number): AudioBuffer {
  const slice = new AudioBuffer({
    length: Math.max(1, endFrame - startFrame),
    numberOfChannels: buffer.numberOfChannels,
    sampleRate: buffer.sampleRate,
  });
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    slice.copyToChannel(buffer.getChannelData(channel).subarray(startFrame, endFrame), channel);
  }
  return slice;
}

async function resolveAacBitrate(buffer: AudioBuffer, requestedBitrate: number): Promise<number> {
  const probe = (bitrate: number) =>
    canEncodeAudio('aac', {
      numberOfChannels: buffer.numberOfChannels,
      sampleRate: buffer.sampleRate,
      quality: new Quality({ bitrate }),
    }).catch(() => false);

  if (await probe(requestedBitrate)) return requestedBitrate;
  const safeBitrate = Math.min(requestedBitrate, NATIVE_AAC_SAFE_BITRATE);
  if (safeBitrate !== requestedBitrate && (await probe(safeBitrate))) return safeBitrate;
  if (!aacEncoderRegistered) {
    const { registerAacEncoder } = await import('@mediabunny/aac-encoder');
    registerAacEncoder();
    aacEncoderRegistered = true;
  }
  return requestedBitrate;
}

interface ExportClipItem {
  track: Track;
  startSec: number;
  endSec: number;
  durationSec: number;
  videoSource: VideoFrameSource | null;
  imageEl: HTMLImageElement | null;
}

export async function exportStudioVideoOffline(
  options: OfflineExportOptions
): Promise<OfflineExportResult> {
  const {
    tracks,
    startIndex,
    allowMultiSlide,
    imageSlideDurationSec,
    aspect,
    quality,
    compression = 'normal',
    vizMode,
    paletteIndex,
    visualDna,
    isCarouselMode = false,
    carouselIntervalSec = 10,
    mixEnabled = true,
    isZenMode,
    studioActive,
    layeredBg,
    eqGains,
    volume,
    isMuted,
    studioFrameSnapshot,
    customStageMedia = null,
    stageMediaQueue = [],
    stageMediaIndex = 0,
    stageMediaSlideDurationSec,
    stageAudio = null,
    coverFrameMotion = 'static',
    coverRotationTarget = 'none',
    showCoverCaption = false,
    orbSnapshots,
    orbViewportWidth,
    orbViewportHeight,
    previewCanvas,
    onProgress,
    signal,
    directFileWritable = null,
    onAbortDirectFile,
  } = options;

  const dims = getRecordingDimensions(aspect, quality, compression);
  const cap = await resolveOfflineVideoCapability(aspect, quality, compression);
  if (!cap.supported) {
    throw new Error('Offline WebCodecs H.264 encoding is not supported in this browser.');
  }
  const fps = cap.fps;

  let lastProgressMs = 0;
  const reportProgress = (
    progress: number,
    stage: OfflineExportStage,
    force = false
  ) => {
    const now = performance.now();
    if (!onProgress || (!force && now - lastProgressMs < PROGRESS_INTERVAL_MS)) return;
    lastProgressMs = now;
    onProgress({ progress: Math.max(0, Math.min(1, progress)), stage });
  };

  const activeTrack = tracks[startIndex] ?? tracks[0];
  if (!activeTrack) {
    throw new Error('No track selected for export.');
  }

  const sequenceTracks: Track[] = [activeTrack];
  if (
    allowMultiSlide &&
    (activeTrack.mediaType === 'image' || activeTrack.mediaType === 'video')
  ) {
    for (let idx = startIndex + 1; idx < tracks.length; idx++) {
      const candidate = tracks[idx];
      if (candidate.mediaType === 'image' || candidate.mediaType === 'video') {
        sequenceTracks.push(candidate);
      } else {
        break;
      }
    }
  }

  interface CustomQueueRenderItem {
    kind: 'image' | 'video';
    startSec: number;
    endSec: number;
    durationSec: number;
    videoSource: VideoFrameSource | null;
    imageEl: HTMLImageElement | null;
  }

  const clips: ExportClipItem[] = [];
  const audioSegments: Array<{ buffer: AudioBuffer | null; durationSec: number }> = [];
  const orbImageMap = new Map<string, { img: HTMLImageElement; ok: boolean }>();
  const customQueueItems: CustomQueueRenderItem[] = [];
  const customAudioSegments: Array<{ buffer: AudioBuffer | null; durationSec: number; loop?: boolean }> = [];
  let customQueueCycleDurationSec = 0;
  let customOverlayAudio: AudioBuffer | null = null;
  let stageBgAudioBuf: AudioBuffer | null = null;
  let output: Output<Mp4OutputFormat, BufferTarget | StreamTarget> | null = null;
  let bufferTarget: BufferTarget | null = null;
  let chunkedBlobSink: ReturnType<typeof createChunkedBlobSink> | null = null;
  let opfsTarget: OpfsTempTarget | null = null;
  let exportSucceeded = false;

  const useCustomStageMedia =
    Boolean(customStageMedia) &&
    customStageMedia?.kind !== 'camera';

  try {
    reportProgress(0, 'preparing', true);
    throwIfAborted(signal);

    // Preload Zen orb cover images if exporting Zen Orbs scene
    if (orbSnapshots && orbSnapshots.length > 0) {
      const uniqueCovers = Array.from(new Set(orbSnapshots.map((s) => s.coverSrc)));
      await Promise.all(
        uniqueCovers.map(async (src) => {
          const img = await loadImageSafe(src);
          if (img) {
            orbImageMap.set(src, { img, ok: img.naturalWidth > 0 });
          }
        })
      );
    }
    const defaultCoverImg = await loadImageSafe(DEFAULT_COVER_IMAGE);
    if (defaultCoverImg) {
      orbImageMap.set(DEFAULT_COVER_IMAGE, {
        img: defaultCoverImg,
        ok: defaultCoverImg.naturalWidth > 0,
      });
    }
    throwIfAborted(signal);

    // Prepare audio + video/image sources for each clip in the sequence
    let timelineCursor = 0;
    for (let i = 0; i < sequenceTracks.length; i++) {
      throwIfAborted(signal);
      const tr = sequenceTracks[i];
      let clipDur = imageSlideDurationSec;
      let videoSource: VideoFrameSource | null = null;
      let imageEl: HTMLImageElement | null = null;
      let clipAudio: AudioBuffer | null = null;

      if (tr.mediaType === 'video') {
        videoSource = await openVideoFrameSource(tr.src, dims.exportWidth, dims.exportHeight);
        if (!videoSource) {
          throw new Error(`Video clip "${tr.title}" could not be decoded for export.`);
        }
        const audioRes = await decodeAndApplyEqAudio(tr.src, eqGains, volume, isMuted, true);
        clipAudio = audioRes.buffer;
        clipDur =
          videoSource.duration > 0
            ? videoSource.duration
            : audioRes.durationSec > 0
            ? audioRes.durationSec
            : tr.durationHint ?? 10;
      } else if (tr.mediaType === 'image') {
        imageEl = await loadImageSafe(tr.cover || tr.src);
        clipDur = tr.durationHint && tr.durationHint > 0 ? tr.durationHint : imageSlideDurationSec;
      } else {
        // Primary Audio track: require full EQ-processed audio decoding (throw OfflineCorsAudioError on CORS block)
        const audioRes = await decodeAndApplyEqAudio(tr.src, eqGains, volume, isMuted, false);
        clipAudio = audioRes.buffer;
        clipDur =
          audioRes.durationSec > 0
            ? audioRes.durationSec
            : tr.durationHint && tr.durationHint > 0
            ? tr.durationHint
            : 30;
        imageEl = await loadImageSafe(tr.cover || DEFAULT_COVER_IMAGE);
      }

      clips.push({
        track: tr,
        startSec: timelineCursor,
        endSec: timelineCursor + clipDur,
        durationSec: clipDur,
        videoSource,
        imageEl,
      });
      audioSegments.push({ buffer: clipAudio, durationSec: clipDur });
      timelineCursor += clipDur;

      reportProgress(
        PREPARE_SHARE * ((i + 1) / sequenceTracks.length),
        'preparing',
        true
      );
    }

    if (useCustomStageMedia && customStageMedia) {
      throwIfAborted(signal);
      const baseQueue: StageMediaItem[] =
        stageMediaQueue.length > 0
          ? stageMediaQueue
          : [
              {
                kind: customStageMedia.kind === 'video' ? 'video' : 'image',
                src: customStageMedia.src,
                name: customStageMedia.name,
              },
            ];
      const safeStartIdx =
        baseQueue.length > 0
          ? ((Math.trunc(stageMediaIndex) % baseQueue.length) + baseQueue.length) % baseQueue.length
          : 0;
      const orderedQueue =
        safeStartIdx > 0
          ? [...baseQueue.slice(safeStartIdx), ...baseQueue.slice(0, safeStartIdx)]
          : baseQueue;

      let customCursor = 0;
      const customSoundActive =
        customStageMedia.soundEnabled && customStageMedia.soundVolume > 0;
      const validStageSlideSec =
        Number.isFinite(stageMediaSlideDurationSec) && (stageMediaSlideDurationSec ?? 0) > 0
          ? (stageMediaSlideDurationSec as number)
          : imageSlideDurationSec;
      const isMultiStageQueue = orderedQueue.length > 1;

      for (const item of orderedQueue) {
        throwIfAborted(signal);
        if (item.kind === 'video') {
          const itemVideoSource = await openVideoFrameSource(
            item.src,
            dims.exportWidth,
            dims.exportHeight
          );
          let itemAudioBuf: AudioBuffer | null = null;
          let itemAudioDur = 0;
          if (customSoundActive) {
            const overlayRes = await decodeAndApplyEqAudio(
              item.src,
              [0, 0, 0, 0, 0],
              customStageMedia.soundVolume,
              isMuted,
              true
            );
            itemAudioBuf = overlayRes.buffer;
            itemAudioDur = overlayRes.durationSec;
          }
          const dur = isMultiStageQueue
            ? validStageSlideSec
            : itemVideoSource && itemVideoSource.duration > 0
            ? itemVideoSource.duration
            : itemAudioDur > 0
            ? itemAudioDur
            : validStageSlideSec;
          customQueueItems.push({
            kind: 'video',
            startSec: customCursor,
            endSec: customCursor + dur,
            durationSec: dur,
            videoSource: itemVideoSource,
            imageEl: null,
          });
          customAudioSegments.push({
            buffer: itemAudioBuf,
            durationSec: dur,
            loop: isMultiStageQueue,
          });
          customCursor += dur;
        } else {
          const itemImageEl = await loadImageSafe(item.src);
          const dur = validStageSlideSec;
          customQueueItems.push({
            kind: 'image',
            startSec: customCursor,
            endSec: customCursor + dur,
            durationSec: dur,
            videoSource: null,
            imageEl: itemImageEl,
          });
          customAudioSegments.push({ buffer: null, durationSec: dur });
          customCursor += dur;
        }
      }

      customQueueCycleDurationSec = customCursor;
      if (customAudioSegments.some((seg) => seg.buffer !== null)) {
        customOverlayAudio = concatenateAudioSegments(customAudioSegments);
      }
    }

    if (stageAudio && stageAudio.enabled && stageAudio.volume > 0) {
      throwIfAborted(signal);
      const bgRes = await decodeAndApplyEqAudio(
        stageAudio.src,
        [0, 0, 0, 0, 0],
        stageAudio.volume,
        isMuted,
        true
      );
      stageBgAudioBuf = bgRes.buffer;
    }

    throwIfAborted(signal);

    const totalDurationSec = Math.max(0.2, timelineCursor);
    let soundtrack = concatenateAudioSegments(audioSegments);
    audioSegments.length = 0;
    if (!soundtrack && (customOverlayAudio || stageBgAudioBuf)) {
      const sampleRate =
        stageBgAudioBuf?.sampleRate ?? customOverlayAudio?.sampleRate ?? 48000;
      const frameCount = Math.max(1, Math.ceil(totalDurationSec * sampleRate));
      soundtrack = new AudioBuffer({
        length: frameCount,
        numberOfChannels: 2,
        sampleRate,
      });
    }
    if (soundtrack && customOverlayAudio) {
      soundtrack = mixLoopedOverlayAudio(soundtrack, customOverlayAudio);
    }
    customOverlayAudio = null;
    if (soundtrack && stageBgAudioBuf) {
      soundtrack = mixLoopedOverlayAudio(soundtrack, stageBgAudioBuf);
    }
    stageBgAudioBuf = null;
    const totalFrames = Math.max(1, Math.round(totalDurationSec * fps));
    const exportDuration = totalFrames / fps;
    let fftSampler: OfflineAnalyserSampler | null = soundtrack
      ? new OfflineAnalyserSampler(soundtrack, fps)
      : null;

    // Render canvas matches recording dimensions directly with logical coordinate scaling
    const renderCanvas = document.createElement('canvas');
    renderCanvas.width = dims.exportWidth;
    renderCanvas.height = dims.exportHeight;
    const renderCtx = renderCanvas.getContext('2d', { alpha: false });
    if (!renderCtx) {
      throw new Error('Canvas 2D context is unavailable.');
    }
    const scaleX = dims.exportWidth / dims.logicalWidth;
    const scaleY = dims.exportHeight / dims.logicalHeight;
    renderCtx.imageSmoothingEnabled = true;
    renderCtx.imageSmoothingQuality = 'high';

    await purgeStaleOpfsTempExports();
    const estimatedBytes = estimateOfflineOutputBytes(
      exportDuration,
      aspect,
      quality,
      compression
    );

    const useReserveFastStart = Boolean(directFileWritable);

    if (directFileWritable) {
      output = new Output({
        format: new Mp4OutputFormat({ fastStart: 'reserve' }),
        target: new StreamTarget(directFileWritable as unknown as WritableStream<StreamTargetChunk>, {
          chunked: true,
          chunkSize: STREAM_CHUNK_SIZE,
        }),
      });
    } else {
      if (estimatedBytes >= OPFS_EXPORT_THRESHOLD_BYTES) {
        opfsTarget = await tryOpenOpfsTempTarget(estimatedBytes);
      }
      if (opfsTarget) {
        output = new Output({
          format: new Mp4OutputFormat({ fastStart: 'reserve' }),
          target: new StreamTarget(
            opfsTarget.writable as unknown as WritableStream<StreamTargetChunk>,
            {
              chunked: true,
              chunkSize: STREAM_CHUNK_SIZE,
            }
          ),
        });
      } else if (estimatedBytes >= STREAM_EXPORT_THRESHOLD_BYTES) {
        chunkedBlobSink = createChunkedBlobSink(STREAM_CHUNK_SIZE);
        output = new Output({
          format: new Mp4OutputFormat({ fastStart: 'reserve' }),
          target: new StreamTarget(chunkedBlobSink.writable, { chunked: false }),
        });
      } else {
        bufferTarget = new BufferTarget();
        output = new Output({
          format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
          target: bufferTarget,
        });
      }
    }

    const useReservedMoov = useReserveFastStart || Boolean(opfsTarget) || Boolean(chunkedBlobSink);
    const maxVideoPackets = Math.max(128, Math.ceil(totalFrames * 1.35) + 128);
    const maxAudioPackets = soundtrack
      ? Math.max(
          256,
          Math.ceil(
            (soundtrack.length || Math.ceil(exportDuration * soundtrack.sampleRate)) / 512
          ) + 256
        )
      : 0;

    const videoSource = new CanvasSource(renderCanvas, {
      codec: 'avc',
      ...(cap.fullCodecString ? { fullCodecString: cap.fullCodecString } : {}),
      quality: new Quality({ bitrate: dims.offlineBitrate }),
      keyFrameInterval: dims.gopFrames / fps,
      latencyMode: 'quality',
      alpha: 'discard',
    });
    output.addVideoTrack(
      videoSource,
      useReservedMoov ? { frameRate: fps, maximumPacketCount: maxVideoPackets } : { frameRate: fps }
    );

    let audioSource: AudioBufferSource | null = null;
    if (soundtrack) {
      const audioBitrate = await resolveAacBitrate(soundtrack, dims.audioBitrate);
      audioSource = new AudioBufferSource({
        codec: 'aac',
        quality: new Quality({ bitrate: audioBitrate }),
      });
      output.addAudioTrack(
        audioSource,
        useReservedMoov ? { maximumPacketCount: maxAudioPackets } : undefined
      );
    }

    await output.start();

    const audioFrames = soundtrack
      ? Math.min(soundtrack.length, Math.round(exportDuration * soundtrack.sampleRate))
      : 0;
    let audioCursor = 0;
    const pushAudioUntil = async (time: number) => {
      if (!soundtrack || !audioSource) return;
      const until = Math.min(audioFrames, Math.ceil(time * soundtrack.sampleRate));
      while (audioCursor < until) {
        const end = Math.min(until, audioCursor + soundtrack.sampleRate);
        await audioSource.add(sliceAudioBuffer(soundtrack, audioCursor, end));
        audioCursor = end;
      }
    };

    const sim = createVisualizerSimState(dims.logicalWidth, dims.logicalHeight);
    const studioFrameCopy = studioFrameSnapshot ? cloneStudioFrameState(studioFrameSnapshot) : null;
    const orbsCopy = orbSnapshots && orbSnapshots.length > 0 ? cloneOrbSnapshots(orbSnapshots) : null;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const previewCtx = previewCanvas?.getContext('2d') ?? null;
    let lastPreviewMs = 0;
    let lastYieldMs = performance.now();
    const dt = 1 / fps;

    const validCarouselSec = Math.max(1, carouselIntervalSec || CAROUSEL_INTERVAL_OPTIONS[1]);
    const carouselSteps: Array<{ vizMode: number; paletteIndex: number; visualDna: VisualDNA }> = [
      { vizMode, paletteIndex, visualDna },
    ];
    if (isCarouselMode) {
      const stepCount = Math.max(1, Math.ceil(totalDurationSec / validCarouselSec));
      for (let s = 1; s < stepCount; s++) {
        const prevStep = carouselSteps[s - 1];
        let nextMode = Math.floor(Math.random() * VIZ_MODES.length);
        if (nextMode === prevStep.vizMode) {
          nextMode = (prevStep.vizMode + 1 + Math.floor(Math.random() * 5)) % VIZ_MODES.length;
        }
        let nextPalette = Math.floor(Math.random() * PALETTES.length);
        if (nextPalette === prevStep.paletteIndex) {
          nextPalette = (prevStep.paletteIndex + 1) % PALETTES.length;
        }
        carouselSteps.push({
          vizMode: nextMode,
          paletteIndex: nextPalette,
          visualDna: createRandomVisualDna(nextMode, mixEnabled),
        });
      }
    }

    const stageMediaTransitionMode: StageMediaTransition =
      options.stageMediaTransition ?? DEFAULT_STAGE_MEDIA_TRANSITION;
    let prevCustomQueueIdx = -1;
    let prevCustomWrapCount = -1;
    let lastCustomSnapCanvas: HTMLCanvasElement | null = null;
    let lastCustomSnapW = 0;
    let lastCustomSnapH = 0;
    let transPrevCustomCanvas: HTMLCanvasElement | null = null;
    let transPrevCustomW = 0;
    let transPrevCustomH = 0;

    const saveCustomSnapOffline = (src: CanvasImageSource, sw: number, sh: number) => {
      if (sw <= 0 || sh <= 0) return;
      const maxSide = 960;
      const scale = Math.min(1, maxSide / Math.max(sw, sh));
      const tw = Math.max(2, Math.round(sw * scale));
      const th = Math.max(2, Math.round(sh * scale));
      if (!lastCustomSnapCanvas) {
        lastCustomSnapCanvas = document.createElement('canvas');
      }
      if (lastCustomSnapCanvas.width !== tw || lastCustomSnapCanvas.height !== th) {
        lastCustomSnapCanvas.width = tw;
        lastCustomSnapCanvas.height = th;
      }
      const sctx = lastCustomSnapCanvas.getContext('2d');
      if (!sctx) return;
      try {
        sctx.clearRect(0, 0, tw, th);
        sctx.drawImage(src, 0, 0, tw, th);
        lastCustomSnapW = tw;
        lastCustomSnapH = th;
      } catch {
        // ignore unready snap
      }
    };

    const promoteOfflineSnapToTransPrev = () => {
      if (!lastCustomSnapCanvas || lastCustomSnapW <= 0 || lastCustomSnapH <= 0) return;
      if (!transPrevCustomCanvas) {
        transPrevCustomCanvas = document.createElement('canvas');
      }
      if (
        transPrevCustomCanvas.width !== lastCustomSnapW ||
        transPrevCustomCanvas.height !== lastCustomSnapH
      ) {
        transPrevCustomCanvas.width = lastCustomSnapW;
        transPrevCustomCanvas.height = lastCustomSnapH;
      }
      const tctx = transPrevCustomCanvas.getContext('2d');
      if (!tctx) return;
      tctx.clearRect(0, 0, lastCustomSnapW, lastCustomSnapH);
      tctx.drawImage(lastCustomSnapCanvas, 0, 0);
      transPrevCustomW = lastCustomSnapW;
      transPrevCustomH = lastCustomSnapH;
    };

    for (let frame = 0; frame < totalFrames; frame++) {
      throwIfAborted(signal);
      const time = frame / fps;
      await pushAudioUntil(time + 1);

      const carouselStepIdx = isCarouselMode
        ? Math.min(carouselSteps.length - 1, Math.floor(time / validCarouselSec))
        : 0;
      const activeStep = carouselSteps[carouselStepIdx] ?? carouselSteps[0];
      const stepVizMode = activeStep.vizMode;
      const stepPaletteIndex = activeStep.paletteIndex;
      const stepVisualDna = activeStep.visualDna;
      const stepLayeredBg = isCarouselMode
        ? mixEnabled && stepVisualDna.mixLayers.length > 0
        : layeredBg;

      // Resolve active clip at `time`
      const activeClip =
        clips.find((c) => time >= c.startSec && time < c.endSec) ?? clips[clips.length - 1];
      const localTime = Math.max(0, time - activeClip.startSec);

      const isVideoClip = activeClip.track.mediaType === 'video';
      const isImageClip = activeClip.track.mediaType === 'image';
      const isMainMediaClip = isVideoClip || isImageClip;

      let mediaSource: CanvasImageSource | null = isMainMediaClip ? null : activeClip.imageEl;
      let mediaWidth = isMainMediaClip ? 0 : activeClip.imageEl?.naturalWidth ?? 0;
      let mediaHeight = isMainMediaClip ? 0 : activeClip.imageEl?.naturalHeight ?? 0;

      let backdropSource: CanvasImageSource | null = isImageClip ? activeClip.imageEl : null;
      let backdropWidth = isImageClip ? activeClip.imageEl?.naturalWidth ?? 0 : 0;
      let backdropHeight = isImageClip ? activeClip.imageEl?.naturalHeight ?? 0 : 0;
      let skipFallbackCenterOrb = isMainMediaClip;
      let frameStudioActive = isMainMediaClip
        ? Boolean(useCustomStageMedia && customStageMedia)
        : studioActive;

      if (activeClip.videoSource) {
        const vFrame = await activeClip.videoSource.frameAt(localTime);
        if (vFrame) {
          let vw = 0;
          let vh = 0;
          if (vFrame instanceof HTMLVideoElement) {
            vw = vFrame.videoWidth;
            vh = vFrame.videoHeight;
          } else if ('width' in vFrame && 'height' in vFrame) {
            vw = Number((vFrame as { width: number }).width) || dims.logicalWidth;
            vh = Number((vFrame as { height: number }).height) || dims.logicalHeight;
          }
          if (isMainMediaClip) {
            backdropSource = vFrame;
            backdropWidth = vw;
            backdropHeight = vh;
          } else {
            mediaSource = vFrame;
            mediaWidth = vw;
            mediaHeight = vh;
          }
        }
      }

      let offlineMediaTransition: MediaTransitionState | null = null;
      let offlineBackdropTransition: MediaTransitionState | null = null;

      if (useCustomStageMedia && customStageMedia && customQueueItems.length > 0) {
        const queueLen = customQueueItems.length;
        const wrapCount =
          queueLen > 1 && customQueueCycleDurationSec > 0
            ? Math.floor(time / customQueueCycleDurationSec)
            : 0;
        const cycleTime =
          queueLen > 1 && customQueueCycleDurationSec > 0
            ? time - wrapCount * customQueueCycleDurationSec
            : time;
        let activeIdx = 0;
        if (queueLen > 1) {
          const foundIdx = customQueueItems.findIndex(
            (item) => cycleTime >= item.startSec && cycleTime < item.endSec
          );
          activeIdx = foundIdx >= 0 ? foundIdx : queueLen - 1;
        }
        const activeCustom = customQueueItems[activeIdx];

        let offlineCustomTrans: MediaTransitionState | null = null;
        if (queueLen > 1) {
          if (
            prevCustomQueueIdx !== -1 &&
            (activeIdx !== prevCustomQueueIdx || wrapCount !== prevCustomWrapCount)
          ) {
            promoteOfflineSnapToTransPrev();
          }
          prevCustomQueueIdx = activeIdx;
          prevCustomWrapCount = wrapCount;

          const slideElapsed = Math.max(0, cycleTime - activeCustom.startSec);
          const transDur = Math.min(
            activeCustom.durationSec * 0.85,
            getStageMediaTransitionDurationSec(activeCustom.durationSec)
          );
          if (
            (wrapCount > 0 || activeIdx > 0) &&
            transPrevCustomCanvas &&
            transPrevCustomW > 0 &&
            transPrevCustomH > 0 &&
            slideElapsed < transDur
          ) {
            offlineCustomTrans = {
              prevSource: transPrevCustomCanvas,
              prevWidth: transPrevCustomW,
              prevHeight: transPrevCustomH,
              progress: Math.max(0, Math.min(1, slideElapsed / Math.max(0.08, transDur))),
              transition: stageMediaTransitionMode,
            };
          }
        }

        let customSrc: CanvasImageSource | null = activeCustom.imageEl;
        let customW = activeCustom.imageEl?.naturalWidth ?? 0;
        let customH = activeCustom.imageEl?.naturalHeight ?? 0;

        if (activeCustom.videoSource) {
          const itemTime =
            queueLen === 1
              ? time
              : Math.max(0, cycleTime - activeCustom.startSec);
          const cFrame = await activeCustom.videoSource.frameAt(itemTime);
          if (cFrame) {
            customSrc = cFrame;
            if (cFrame instanceof HTMLVideoElement) {
              customW = cFrame.videoWidth;
              customH = cFrame.videoHeight;
            } else if ('width' in cFrame && 'height' in cFrame) {
              customW = Number((cFrame as { width: number }).width) || dims.logicalWidth;
              customH = Number((cFrame as { height: number }).height) || dims.logicalHeight;
            }
          }
        }

        if (customSrc && customW > 0 && customH > 0) {
          if (queueLen > 1 && !offlineCustomTrans) {
            saveCustomSnapOffline(customSrc, customW, customH);
          }
          if (isMainMediaClip || customStageMedia.displayMode === 'frame') {
            mediaSource = customSrc;
            mediaWidth = customW;
            mediaHeight = customH;
            offlineMediaTransition = offlineCustomTrans;
            frameStudioActive = true;
          } else {
            backdropSource = customSrc;
            backdropWidth = customW;
            backdropHeight = customH;
            offlineBackdropTransition = offlineCustomTrans;
            skipFallbackCenterOrb = true;
          }
        }
      }

      if (fftSampler) {
        fftSampler.sampleAt(time, sim.freqData, sim.timeData);
      } else {
        fillIdleSpectrum(
          sim.freqData,
          sim.timeData,
          time,
          stepVisualDna.dynamics,
          stepVisualDna.seed,
          prefersReducedMotion
        );
      }

      const isCustomFrameActive = Boolean(
        useCustomStageMedia &&
          customStageMedia &&
          (isMainMediaClip || customStageMedia.displayMode === 'frame')
      );
      const isCustomCleanBackdrop = Boolean(
        isMainMediaClip ||
          (useCustomStageMedia &&
            customStageMedia?.displayMode === 'backdrop' &&
            customStageMedia.backdropOverlay === 'clean')
      );
      const effectiveFrameMotion: FrameMotionMode = isCustomFrameActive
        ? customStageMedia!.frameMotion
        : coverFrameMotion;
      const effectiveRotationTarget: FrameRotationTarget = isCustomFrameActive
        ? customStageMedia!.frameRotationTarget
        : coverRotationTarget;
      const captionVisible =
        showCoverCaption &&
        !isCustomFrameActive &&
        !isCustomCleanBackdrop &&
        !isMainMediaClip;

      renderCtx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
      stepAndRenderVisualizerFrame({
        ctx: renderCtx,
        sim,
        width: dims.logicalWidth,
        height: dims.logicalHeight,
        nowSec: time,
        dtSec: dt,
        isPlaying: true,
        vizMode: stepVizMode,
        paletteIndex: stepPaletteIndex,
        visualDna: stepVisualDna,
        isZenMode,
        isRecordArmed: true,
        isRecording: true,
        studioActive: frameStudioActive,
        layeredBg: stepLayeredBg,
        prefersReducedMotion,
        studioFrame: studioFrameCopy,
        frameMotion: effectiveFrameMotion,
        frameRotationTarget: effectiveRotationTarget,
        isEditingStudioFrame: false,
        mediaSource,
        mediaWidth,
        mediaHeight,
        mediaTransition: offlineMediaTransition,
        coverCaptionTitle: captionVisible ? activeClip.track.title : null,
        coverCaptionArtist: captionVisible ? activeClip.track.artist : null,
        backdropSource,
        backdropWidth,
        backdropHeight,
        backdropTransition: offlineBackdropTransition,
        backdropOverlay: isMainMediaClip
          ? 'clean'
          : useCustomStageMedia && customStageMedia?.displayMode === 'backdrop'
          ? customStageMedia.backdropOverlay
          : undefined,
        skipFallbackCenterOrb,
        showStudioOverlay: false,
        orbSnapshots: orbsCopy,
        orbViewportWidth,
        orbViewportHeight,
        resolveOrbImage: (src) => orbImageMap.get(src) ?? orbImageMap.get(DEFAULT_COVER_IMAGE) ?? null,
        advanceOrbPhysics: true,
      });

      await videoSource.add(time, dt);

      const now = performance.now();
      if (previewCtx && previewCanvas && now - lastPreviewMs > PREVIEW_INTERVAL_MS) {
        lastPreviewMs = now;
        previewCtx.drawImage(renderCanvas, 0, 0, previewCanvas.width, previewCanvas.height);
      }
      reportProgress(
        PREPARE_SHARE + (1 - PREPARE_SHARE - FINALIZE_SHARE) * ((frame + 1) / totalFrames),
        'rendering'
      );
      if (now - lastYieldMs > YIELD_INTERVAL_MS) {
        await yieldToEventLoop();
        lastYieldMs = performance.now();
      }
    }

    const hasAudioTrack = Boolean(audioSource);
    await pushAudioUntil(Infinity);
    throwIfAborted(signal);
    reportProgress(1 - FINALIZE_SHARE * 0.5, 'finalizing', true);

    videoSource.close();
    audioSource?.close();
    // Release large uncompressed audio & FFT buffers before finalizing MP4 muxer
    soundtrack = null;
    fftSampler = null;
    audioSource = null;
    await yieldToEventLoop();

    await output.finalize();
    reportProgress(1, 'finalizing', true);

    if (directFileWritable) {
      exportSucceeded = true;
      return {
        blob: null,
        savedDirectlyToDisk: true,
        fileExtension: 'mp4',
        durationSec: exportDuration,
        width: dims.exportWidth,
        height: dims.exportHeight,
        fps,
        hasAudio: hasAudioTrack,
      };
    }

    let finalBlob: Blob | null = null;
    let cleanupAfterDownload: (() => Promise<void>) | undefined;
    if (opfsTarget) {
      finalBlob = await opfsTarget.getFile();
      const opfsCleanup = opfsTarget.cleanup;
      cleanupAfterDownload = opfsCleanup;
    } else if (chunkedBlobSink) {
      finalBlob = chunkedBlobSink.getBlob();
      chunkedBlobSink.dispose();
    } else if (bufferTarget?.buffer) {
      finalBlob = new Blob([bufferTarget.buffer], { type: 'video/mp4' });
      bufferTarget.buffer = null;
    }

    if (!finalBlob || finalBlob.size === 0) {
      throw new Error('MP4 muxer produced an empty file.');
    }

    exportSucceeded = true;
    return {
      blob: finalBlob,
      cleanupAfterDownload,
      fileExtension: 'mp4',
      durationSec: exportDuration,
      width: dims.exportWidth,
      height: dims.exportHeight,
      fps,
      hasAudio: hasAudioTrack,
    };
  } catch (err) {
    if (directFileWritable) {
      await onAbortDirectFile?.().catch(() => {});
    }
    if (output && output.state !== 'finalized' && output.state !== 'canceled') {
      await output.cancel().catch(() => {});
    }
    if (!exportSucceeded && opfsTarget) {
      await opfsTarget.cleanup().catch(() => {});
    }
    chunkedBlobSink?.dispose();
    throw err;
  } finally {
    if (!exportSucceeded && directFileWritable) {
      await onAbortDirectFile?.().catch(() => {});
    }
    for (const item of customQueueItems) {
      try {
        item.videoSource?.dispose();
      } catch {
        // ignore cleanup error
      }
    }
    for (const clip of clips) {
      try {
        clip.videoSource?.dispose();
      } catch {
        // ignore cleanup error
      }
    }
  }
}
