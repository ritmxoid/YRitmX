import { ChevronDown, Film, ImagePlus, Radio } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  getRecordingDimensions,
  RECORD_ASPECT_OPTIONS,
  RECORD_COMPRESSION_OPTIONS,
  RECORD_QUALITY_OPTIONS,
} from '../constants/recording';
import { useI18n } from '../i18n/I18nContext';
import { getStudioMessages } from '../i18n/studioMessages';
import {
  RecordAspectRatio,
  RecordCompressionLevel,
  RecordQualityPreset,
  RecordRenderMode,
} from '../types/audio';

interface StudioRecordBarProps {
  aspect: RecordAspectRatio;
  quality: RecordQualityPreset;
  compression: RecordCompressionLevel;
  renderMode: RecordRenderMode;
  uiVisible: boolean;
  isRecording: boolean;
  hasCustomMedia?: boolean;
  isLiveMediaActive?: boolean;
  onChangeAspect: (next: RecordAspectRatio) => void;
  onChangeQuality: (next: RecordQualityPreset) => void;
  onChangeCompression: (next: RecordCompressionLevel) => void;
  onChangeRenderMode: (next: RecordRenderMode) => void;
  onOpenCustomMedia?: () => void;
}

function AspectGlyph({ ratio }: { ratio: RecordAspectRatio }) {
  if (ratio === '9:16') {
    return (
      <span
        aria-hidden="true"
        className="inline-block w-2.5 h-4 rounded-[2px] border-[1.5px] border-current shrink-0"
      />
    );
  }
  if (ratio === '1:1') {
    return (
      <span
        aria-hidden="true"
        className="inline-block w-3.5 h-3.5 rounded-[2px] border-[1.5px] border-current shrink-0"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-block w-4 h-2.5 rounded-[2px] border-[1.5px] border-current shrink-0"
    />
  );
}

function calcDropdownPosition(btn: HTMLButtonElement | null, menuWidth: number) {
  if (!btn) return null;
  const rect = btn.getBoundingClientRect();
  const vw = typeof window !== 'undefined' ? window.innerWidth : 360;
  const idealLeft = rect.left + rect.width / 2 - menuWidth / 2;
  const clampedLeft = Math.max(8, Math.min(vw - menuWidth - 8, idealLeft));
  return {
    top: Math.round(rect.bottom + 8),
    left: Math.round(clampedLeft),
  };
}

export function StudioRecordBar({
  aspect,
  quality,
  compression,
  renderMode,
  uiVisible,
  isRecording,
  hasCustomMedia = false,
  isLiveMediaActive = false,
  onChangeAspect,
  onChangeQuality,
  onChangeCompression,
  onChangeRenderMode,
  onOpenCustomMedia,
}: StudioRecordBarProps) {
  const { lang } = useI18n();
  const studioT = getStudioMessages(lang);

  const [isResolutionOpen, setIsResolutionOpen] = useState(false);
  const [resolutionPos, setResolutionPos] = useState<{ top: number; left: number }>({
    top: 108,
    left: 16,
  });

  const [isCompressionOpen, setIsCompressionOpen] = useState(false);
  const [compressionPos, setCompressionPos] = useState<{ top: number; left: number }>({
    top: 108,
    left: 16,
  });

  const barRef = useRef<HTMLDivElement | null>(null);
  const resolutionTriggerRef = useRef<HTMLButtonElement | null>(null);
  const resolutionDropdownRef = useRef<HTMLDivElement | null>(null);
  const compressionTriggerRef = useRef<HTMLButtonElement | null>(null);
  const compressionDropdownRef = useRef<HTMLDivElement | null>(null);

  const updateResolutionPos = useCallback(() => {
    const pos = calcDropdownPosition(resolutionTriggerRef.current, 212);
    if (pos) setResolutionPos(pos);
  }, []);

  const updateCompressionPos = useCallback(() => {
    const pos = calcDropdownPosition(compressionTriggerRef.current, 148);
    if (pos) setCompressionPos(pos);
  }, []);

  useEffect(() => {
    if (isRecording) {
      setIsResolutionOpen(false);
      setIsCompressionOpen(false);
    }
  }, [isRecording]);

  useEffect(() => {
    if (isLiveMediaActive) {
      setIsCompressionOpen(false);
    }
  }, [isLiveMediaActive]);

  useEffect(() => {
    if (!isResolutionOpen && !isCompressionOpen) return;

    const updateAll = () => {
      if (isResolutionOpen) updateResolutionPos();
      if (isCompressionOpen) updateCompressionPos();
    };
    updateAll();

    const handlePointerDown = (ev: PointerEvent) => {
      const target = ev.target as Node;
      const inResolution =
        resolutionTriggerRef.current?.contains(target) ||
        resolutionDropdownRef.current?.contains(target);
      const inCompression =
        compressionTriggerRef.current?.contains(target) ||
        compressionDropdownRef.current?.contains(target);

      if (!inResolution) setIsResolutionOpen(false);
      if (!inCompression) setIsCompressionOpen(false);
    };

    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setIsResolutionOpen(false);
        setIsCompressionOpen(false);
      }
    };

    const barEl = barRef.current;
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updateAll);
    barEl?.addEventListener('scroll', updateAll);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updateAll);
      barEl?.removeEventListener('scroll', updateAll);
    };
  }, [isResolutionOpen, isCompressionOpen, uiVisible, updateResolutionPos, updateCompressionPos]);

  const activeQuality =
    RECORD_QUALITY_OPTIONS.find((opt) => opt.id === quality) ?? RECORD_QUALITY_OPTIONS[1];

  const qualityLabelMap: Record<RecordQualityPreset, string> = {
    '1080p': studioT.qualityMaxLabel,
    '720p': studioT.qualityMedLabel,
    '480p': studioT.qualityMinLabel,
  };

  const compressionLabelMap: Record<RecordCompressionLevel, string> = {
    max: studioT.compressionMaxLabel,
    normal: studioT.compressionNormalLabel,
    min: studioT.compressionMinLabel,
  };
  const activeCompressionLabel =
    compressionLabelMap[compression] ?? studioT.compressionNormalLabel;

  return (
    <div
      ref={barRef}
      data-no-zen-toggle="true"
      onClick={(e) => e.stopPropagation()}
      className={`fixed left-1/2 -translate-x-1/2 z-30 flex flex-nowrap items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-1 rounded-2xl bg-[#0e0f14]/88 backdrop-blur-xl border border-white/15 shadow-2xl shadow-black/70 max-w-[calc(100vw-0.75rem)] overflow-x-auto hide-scrollbar transition-all duration-300 ${
        uiVisible ? 'top-[68px] sm:top-[72px]' : 'top-3'
      }`}
    >
      {/* 1. Orientation Icons ONLY */}
      <div
        role="group"
        aria-label={studioT.orientationAria}
        className="flex items-center gap-0.5 sm:gap-1 shrink-0"
      >
        {RECORD_ASPECT_OPTIONS.map((ratio) => {
          const isActive = aspect === ratio;
          return (
            <button
              key={ratio}
              type="button"
              disabled={isRecording}
              aria-label={ratio}
              title={ratio}
              aria-pressed={isActive}
              onClick={() => onChangeAspect(ratio)}
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0 transition ${
                isActive
                  ? 'bg-rose-500/25 text-white border border-rose-400/55 shadow-sm shadow-rose-950/50'
                  : 'text-gray-300 border border-transparent hover:text-white hover:bg-white/10'
              } ${isRecording ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <AspectGlyph ratio={ratio} />
            </button>
          );
        })}
      </div>

      <div aria-hidden="true" className="w-px h-4 bg-white/15 shrink-0" />

      {/* 2. Resolution selector (480 / 720 / 1080) */}
      <div className="relative shrink-0">
        <button
          ref={resolutionTriggerRef}
          type="button"
          disabled={isRecording}
          aria-haspopup="listbox"
          aria-expanded={isResolutionOpen}
          aria-label={studioT.qualityBtnAria}
          title={`${studioT.qualityBtnAria}: ${activeQuality.shortLabel}`}
          onClick={() => {
            setIsCompressionOpen(false);
            if (!isResolutionOpen) updateResolutionPos();
            setIsResolutionOpen((v) => !v);
          }}
          className={`px-2 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center gap-1 whitespace-nowrap border transition ${
            isResolutionOpen
              ? 'bg-purple-500/25 text-white border-purple-400/50'
              : 'bg-white/5 text-gray-100 border-white/10 hover:bg-white/10'
          } ${isRecording ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <span>{activeQuality.pxValue}</span>
          <ChevronDown
            className={`w-3 h-3 text-gray-300 transition-transform duration-150 shrink-0 ${
              isResolutionOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isResolutionOpen &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              ref={resolutionDropdownRef}
              role="listbox"
              data-no-zen-toggle="true"
              aria-label={studioT.qualityBtnAria}
              onClick={(e) => e.stopPropagation()}
              style={{ top: `${resolutionPos.top}px`, left: `${resolutionPos.left}px` }}
              className="fixed w-[212px] rounded-2xl bg-[#12131a]/95 backdrop-blur-xl border border-white/15 p-1 shadow-2xl shadow-black/80 space-y-0.5 z-50"
            >
              {RECORD_QUALITY_OPTIONS.map((opt) => {
                const selected = opt.id === quality;
                const dims = getRecordingDimensions(aspect, opt.id, compression);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChangeQuality(opt.id);
                      setIsResolutionOpen(false);
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-xl text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                      selected
                        ? 'bg-purple-500/25 text-white border border-purple-400/45 font-semibold'
                        : 'text-gray-300 border border-transparent hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="whitespace-nowrap">
                      {opt.shortLabel} · {qualityLabelMap[opt.id]}
                    </span>
                    <span className="text-[10px] font-mono text-gray-400 shrink-0">
                      {dims.exportWidth}×{dims.exportHeight}
                    </span>
                  </button>
                );
              })}
            </div>,
            document.body
          )}
      </div>

      {/* 3. Мой фон */}
      {onOpenCustomMedia && (
        <>
          <div aria-hidden="true" className="w-px h-4 bg-white/15 shrink-0" />
          <button
            type="button"
            disabled={isRecording}
            aria-pressed={hasCustomMedia}
            title={studioT.customMediaTitle}
            onClick={() => {
              setIsResolutionOpen(false);
              setIsCompressionOpen(false);
              onOpenCustomMedia();
            }}
            className={`px-2 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 border transition ${
              hasCustomMedia
                ? 'bg-fuchsia-500/25 text-white border-fuchsia-400/55 shadow-sm shadow-fuchsia-950/40'
                : 'bg-white/5 text-gray-200 border-white/10 hover:bg-white/10'
            } ${isRecording ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <ImagePlus className="w-3.5 h-3.5 text-fuchsia-300 shrink-0" />
            <span>
              {hasCustomMedia ? studioT.customMediaActiveBtn : studioT.customMediaBtn}
            </span>
          </button>
        </>
      )}

      <div aria-hidden="true" className="w-px h-4 bg-white/15 shrink-0" />

      {/* 4. Быстро / Качественно (+ compact 3-item compression dropdown) */}
      <div
        role="group"
        aria-label={studioT.renderModeAria}
        className="flex items-center gap-0.5 bg-white/5 p-0.5 rounded-xl border border-white/10 shrink-0"
      >
        <button
          type="button"
          disabled={isRecording}
          aria-pressed={renderMode === 'live'}
          title={studioT.renderModeLiveTitle}
          onClick={() => {
            setIsResolutionOpen(false);
            setIsCompressionOpen(false);
            onChangeRenderMode('live');
          }}
          className={`px-1.5 sm:px-2 py-1 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition ${
            renderMode === 'live'
              ? 'bg-sky-500/25 text-white border border-sky-400/50'
              : 'text-gray-300 border border-transparent hover:text-white hover:bg-white/10'
          } ${isRecording ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <Radio className="w-3 h-3 text-sky-300 shrink-0 hidden sm:inline" />
          <span>{studioT.renderModeLiveLabel}</span>
        </button>

        <button
          ref={compressionTriggerRef}
          type="button"
          disabled={isRecording || isLiveMediaActive}
          aria-pressed={renderMode === 'offline'}
          aria-haspopup="listbox"
          aria-expanded={isCompressionOpen}
          title={
            isLiveMediaActive
              ? studioT.customMediaLiveRequiredToast
              : `${studioT.renderModeOfflineTitle} (${activeCompressionLabel})`
          }
          onClick={() => {
            setIsResolutionOpen(false);
            if (renderMode !== 'offline') {
              onChangeRenderMode('offline');
              updateCompressionPos();
              setIsCompressionOpen(true);
            } else {
              if (!isCompressionOpen) updateCompressionPos();
              setIsCompressionOpen((v) => !v);
            }
          }}
          className={`px-1.5 sm:px-2 py-1 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition ${
            renderMode === 'offline'
              ? 'bg-emerald-500/25 text-white border border-emerald-400/55 shadow-sm shadow-emerald-950/50'
              : 'text-gray-300 border border-transparent hover:text-white hover:bg-white/10'
          } ${isRecording || isLiveMediaActive ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <Film className="w-3 h-3 text-emerald-300 shrink-0 hidden sm:inline" />
          <span>{studioT.renderModeOfflineLabel}</span>
          <ChevronDown
            className={`w-3 h-3 text-emerald-200/80 transition-transform duration-150 shrink-0 ${
              isCompressionOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isCompressionOpen &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              ref={compressionDropdownRef}
              role="listbox"
              data-no-zen-toggle="true"
              aria-label={studioT.compressionMenuAria}
              onClick={(e) => e.stopPropagation()}
              style={{ top: `${compressionPos.top}px`, left: `${compressionPos.left}px` }}
              className="fixed w-[148px] rounded-2xl bg-[#12131a]/95 backdrop-blur-xl border border-white/15 p-1 shadow-2xl shadow-black/80 space-y-0.5 z-50"
            >
              {RECORD_COMPRESSION_OPTIONS.map((opt) => {
                const selected = opt.id === compression;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChangeCompression(opt.id);
                      setIsCompressionOpen(false);
                    }}
                    className={`w-full px-3 py-1.5 rounded-xl text-xs font-medium text-left flex items-center transition cursor-pointer ${
                      selected
                        ? 'bg-emerald-500/25 text-white border border-emerald-400/45'
                        : 'text-gray-300 border border-transparent hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="whitespace-nowrap">{compressionLabelMap[opt.id]}</span>
                  </button>
                );
              })}
            </div>,
            document.body
          )}
      </div>
    </div>
  );
}
