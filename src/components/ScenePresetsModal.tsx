import {
  BookmarkPlus,
  Check,
  Cloud,
  CloudOff,
  Download,
  HardDrive,
  Loader2,
  Mail,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { PALETTES, VIZ_MODES } from '../constants/visualizer';
import { useI18n } from '../i18n/I18nContext';
import { getOfflineMessages } from '../i18n/offlineMessages';
import { getPresetMessages } from '../i18n/presetMessages';
import { OrbPresetConfig, ScenePreset } from '../types/audio';
import { CloudUserInfo, MAX_SCENE_PRESET_NAME_LENGTH } from '../utils/firebaseCloud';
import { getPresetPreviewDataUrl } from '../utils/scenePresetThumbnail';

interface ScenePresetsModalProps {
  isOpen: boolean;
  presets: ScenePreset[];
  activePresetId: string | null;
  isSaving: boolean;
  cloudUser: CloudUserInfo | null;
  currentVizMode: number;
  currentPaletteIndex: number;
  currentMixEnabled: boolean;
  currentIsCarouselMode: boolean;
  currentCarouselIntervalSec: number;
  currentOrbPreview: OrbPresetConfig | null;
  currentPreviewDataUrl?: string | null;
  onClose: () => void;
  onSavePreset: (name: string) => Promise<boolean>;
  onApplyPreset: (preset: ScenePreset) => void;
  onDownloadPreset: (preset: ScenePreset) => void;
  onImportPresetFile: (file: File) => Promise<void>;
  onDeletePreset: (presetId: string) => Promise<void>;
  onSignInGoogleCloud: () => Promise<{ ok: boolean; errorMsg?: string }>;
  onSignInEmailCloud: (
    email: string,
    password: string,
    mode: 'signin' | 'register'
  ) => Promise<{ ok: boolean; errorMsg?: string }>;
  onResetPasswordCloud: (email: string) => Promise<{ ok: boolean; errorMsg?: string }>;
  isStandaloneOffline?: boolean;
}

export function ScenePresetsModal({
  isOpen,
  presets,
  activePresetId,
  isSaving,
  cloudUser,
  currentVizMode,
  currentPaletteIndex,
  currentMixEnabled,
  currentIsCarouselMode,
  currentCarouselIntervalSec,
  currentOrbPreview,
  currentPreviewDataUrl = null,
  onClose,
  onSavePreset,
  onApplyPreset,
  onDownloadPreset,
  onImportPresetFile,
  onDeletePreset,
  onSignInGoogleCloud,
  onSignInEmailCloud,
  onResetPasswordCloud,
  isStandaloneOffline = false,
}: ScenePresetsModalProps) {
  const { lang } = useI18n();
  const presetT = getPresetMessages(lang);
  const offlineT = getOfflineMessages(lang);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [importingFile, setImportingFile] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const triggerImportPicker = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportingFile(true);
    void onImportPresetFile(file).finally(() => {
      setImportingFile(false);
    });
  };

  useEffect(() => {
    if (!isOpen) {
      setConfirmDeleteId(null);
      setShowEmailForm(false);
      setAuthError(null);
      setAuthPassword('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentPalette = PALETTES[currentPaletteIndex] ?? PALETTES[0];
  const currentVizLabel = VIZ_MODES[currentVizMode]?.label ?? `#${currentVizMode}`;
  const currentOrbCount = currentOrbPreview?.totalOrbs ?? null;

  const handleSaveSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim().slice(0, MAX_SCENE_PRESET_NAME_LENGTH);
    if (!trimmed) {
      const fallbackName = `${currentVizLabel} · ${currentPalette.name}`.slice(
        0,
        MAX_SCENE_PRESET_NAME_LENGTH
      );
      const ok = await onSavePreset(fallbackName);
      if (ok) {
        setNameInput('');
      }
      return;
    }
    const ok = await onSavePreset(trimmed);
    if (ok) {
      setNameInput('');
    }
  };

  const handleGoogleClick = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await onSignInGoogleCloud();
      if (!res.ok && res.errorMsg) {
        setAuthError(res.errorMsg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const email = authEmail.trim();
    if (!email || authPassword.length < 6) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await onSignInEmailCloud(email, authPassword, authMode);
      if (res.ok) {
        setShowEmailForm(false);
        setAuthPassword('');
      } else if (res.errorMsg) {
        setAuthError(res.errorMsg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleForgotClick = async () => {
    const email = authEmail.trim();
    if (!email) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await onResetPasswordCloud(email);
      if (!res.ok && res.errorMsg) {
        setAuthError(res.errorMsg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div
      data-no-zen-toggle="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scene-presets-modal-title"
      onClick={onClose}
    >
      <div
        data-no-zen-toggle="true"
        onClick={(e) => e.stopPropagation()}
        className="glass-modal w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-4 sm:p-5 border border-white/15 shadow-2xl max-h-[88dvh] flex flex-col gap-3.5 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500/30 to-fuchsia-500/20 border border-purple-400/30 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-purple-200" />
            </div>
            <div className="min-w-0">
              <h2
                id="scene-presets-modal-title"
                className="text-base font-bold text-white leading-tight truncate"
              >
                {presetT.modalTitle}
              </h2>
              <p className="text-[11px] text-gray-400 leading-snug mt-0.5 line-clamp-2">
                {presetT.modalSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={presetT.closeLabel}
            className="min-h-[44px] min-w-[44px] rounded-xl text-gray-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Account Status / Quick Inline Auth */}
        {isStandaloneOffline ? (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-gray-300 shrink-0">
            <HardDrive className="w-3.5 h-3.5 text-purple-300 shrink-0" />
            <span className="truncate">{offlineT.standaloneLocalPresetsHint}</span>
          </div>
        ) : cloudUser ? (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-400/20 text-[11px] text-emerald-200 shrink-0">
            <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">
              {presetT.cloudConnectedLabel} ·{' '}
              <span className="font-semibold text-white">
                {cloudUser.email || cloudUser.displayName || 'Google'}
              </span>
            </span>
          </div>
        ) : (
          <div className="rounded-xl bg-white/[0.04] border border-white/10 p-2.5 space-y-2 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-gray-300">
                <CloudOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="truncate">{presetT.signInPromptTitle}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleGoogleClick()}
                  className="px-2.5 py-1.5 rounded-lg bg-white text-gray-900 hover:bg-gray-100 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {presetT.signInGoogleBtn}
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => {
                    setShowEmailForm((v) => !v);
                    setAuthError(null);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <Mail className="w-3 h-3 shrink-0" />
                  <span>{presetT.signInEmailBtn}</span>
                </button>
              </div>
            </div>

            {showEmailForm && (
              <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-2 pt-1 border-t border-white/10">
                <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-black/30">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signin');
                      setAuthError(null);
                    }}
                    className={`py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      authMode === 'signin' ? 'bg-purple-600 text-white' : 'text-gray-300'
                    }`}
                  >
                    {presetT.authModeSignIn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setAuthError(null);
                    }}
                    className={`py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      authMode === 'register' ? 'bg-purple-600 text-white' : 'text-gray-300'
                    }`}
                  >
                    {presetT.authModeRegister}
                  </button>
                </div>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder={presetT.authEmailPlaceholder}
                  className="w-full min-h-[38px] rounded-lg bg-black/40 border border-white/15 px-2.5 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-400"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder={presetT.authPasswordPlaceholder}
                  className="w-full min-h-[38px] rounded-lg bg-black/40 border border-white/15 px-2.5 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-400"
                />
                {authError && (
                  <p className="text-[11px] text-red-300 leading-snug">{authError}</p>
                )}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={authBusy || !authEmail.trim()}
                    onClick={() => void handleForgotClick()}
                    className="text-[11px] text-gray-400 hover:text-gray-200 underline-offset-2 hover:underline cursor-pointer disabled:opacity-40"
                  >
                    {presetT.authForgotPassword}
                  </button>
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    {authMode === 'register'
                      ? presetT.authSubmitRegister
                      : presetT.authSubmitSignIn}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Save Current Composition Section */}
        <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3 space-y-2.5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative w-[76px] h-[48px] rounded-xl overflow-hidden border border-white/15 bg-black/55 shrink-0 shadow-inner">
              {currentPreviewDataUrl ? (
                <img
                  src={currentPreviewDataUrl}
                  alt=""
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, ${currentPalette.colors[0]}55, ${currentPalette.colors[1]}33 55%, #090a10)`,
                  }}
                />
              )}
              <div className="absolute bottom-1 right-1 flex items-center gap-0.5 px-1 py-0.5 rounded-full bg-black/55 backdrop-blur-sm">
                {currentPalette.colors.slice(0, 4).map((hex, i) => (
                  <span
                    key={i}
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-gray-100 truncate">
                  {presetT.saveSectionTitle}
                </span>
              </div>
              <p className="text-[11px] text-gray-400 line-clamp-2 leading-snug">
                {[
                  currentVizLabel,
                  currentPalette.name,
                  currentOrbCount ? presetT.orbsCountLabel(currentOrbCount) : null,
                  currentMixEnabled ? presetT.mixOnLabel : null,
                  currentIsCarouselMode ? presetT.carouselLabel(currentCarouselIntervalSec) : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </div>

          <form onSubmit={(e) => void handleSaveSubmit(e)} className="flex items-stretch gap-2">
            <input
              type="text"
              value={nameInput}
              maxLength={MAX_SCENE_PRESET_NAME_LENGTH}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder={presetT.namePlaceholder}
              className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-black/45 border border-white/15 px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-400"
            />
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] px-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 shadow-lg shadow-purple-950/40 transition"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <BookmarkPlus className="w-4 h-4 shrink-0" />
              )}
              <span>{isSaving ? presetT.savingBtn : presetT.saveBtn}</span>
            </button>
          </form>
        </div>

        {/* Saved Presets List */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.json,text/plain,application/json"
          className="hidden"
          onChange={handleFileChange}
        />
        <div className="flex items-center justify-between px-0.5 shrink-0">
          <span className="text-xs font-semibold text-gray-300 truncate">{presetT.listSectionTitle}</span>
          <span className="text-[11px] text-gray-500 font-mono tabular-nums">{presets.length}</span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
          {presets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-6 text-center space-y-2.5">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-gray-300">{presetT.emptyStateTitle}</p>
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  {presetT.emptyStateHint}
                </p>
              </div>
              <button
                type="button"
                disabled={importingFile}
                onClick={triggerImportPicker}
                title={presetT.uploadTitle}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-[11px] font-semibold text-gray-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60 transition"
              >
                {importingFile ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Upload className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                )}
                <span>{presetT.uploadBtn}</span>
              </button>
            </div>
          ) : (
            presets.map((preset) => {
              const isActive = preset.id === activePresetId;
              const isConfirmingDelete = confirmDeleteId === preset.id;
              const isDeleting = deletingId === preset.id;
              const palette = PALETTES[preset.paletteIndex] ?? PALETTES[0];
              const vizLabel = VIZ_MODES[preset.vizMode]?.label ?? `#${preset.vizMode}`;
              const metaLine = [
                vizLabel,
                preset.orbPreset?.totalOrbs
                  ? presetT.orbsCountLabel(preset.orbPreset.totalOrbs)
                  : null,
                preset.mixEnabled ? presetT.mixOnLabel : null,
                preset.isCarouselMode
                  ? presetT.carouselLabel(preset.carouselIntervalSec)
                  : null,
              ]
                .filter(Boolean)
                .join(' · ');

              const thumbUrl = getPresetPreviewDataUrl(preset);

              return (
                <div
                  key={preset.id}
                  className={`flex items-center gap-2 rounded-2xl border p-1.5 transition ${
                    isActive
                      ? 'bg-purple-500/15 border-purple-400/50'
                      : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onApplyPreset(preset);
                      onClose();
                    }}
                    className="flex-1 min-w-0 min-h-[52px] px-1.5 py-1 text-left flex items-center gap-3 cursor-pointer rounded-xl"
                  >
                    <div className="relative w-[56px] sm:w-[76px] h-[44px] sm:h-[48px] rounded-xl overflow-hidden bg-black/55 border border-white/15 shrink-0 shadow-sm">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt=""
                          loading="lazy"
                          className="w-full h-full object-cover"
                          draggable={false}
                        />
                      ) : (
                        <div
                          className="w-full h-full"
                          style={{
                            background: `radial-gradient(circle at 30% 30%, ${palette.colors[0]}66, ${palette.colors[1]}44 55%, #090a10)`,
                          }}
                        />
                      )}
                      <div
                        className="absolute bottom-1 right-1 flex items-center gap-0.5 px-1 py-0.5 rounded-full bg-black/55 backdrop-blur-sm"
                        aria-hidden="true"
                      >
                        {palette.colors.slice(0, 4).map((hex, i) => (
                          <span
                            key={i}
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm font-semibold text-white truncate">
                          {preset.name}
                        </span>
                        {isActive && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-purple-200 shrink-0">
                            <Check className="w-3 h-3 text-purple-300" />
                            <span>{presetT.activeBadge}</span>
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-gray-400 truncate mt-0.5">{metaLine}</p>
                    </div>
                  </button>

                  {isConfirmingDelete ? (
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => {
                        setDeletingId(preset.id);
                        void onDeletePreset(preset.id).finally(() => {
                          setDeletingId(null);
                          setConfirmDeleteId(null);
                        });
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      {isDeleting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        presetT.deleteConfirmLabel
                      )}
                    </button>
                  ) : (
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={importingFile}
                        aria-label={presetT.uploadTitle}
                        title={presetT.uploadTitle}
                        onClick={triggerImportPicker}
                        className="min-h-[40px] min-w-[36px] sm:min-w-[40px] rounded-xl text-gray-400 hover:text-purple-300 hover:bg-white/10 flex items-center justify-center transition cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        {importingFile ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`${presetT.downloadTitle}: ${preset.name}`}
                        title={presetT.downloadTitle}
                        onClick={() => onDownloadPreset(preset)}
                        className="min-h-[40px] min-w-[36px] sm:min-w-[40px] rounded-xl text-gray-400 hover:text-emerald-300 hover:bg-white/10 flex items-center justify-center transition cursor-pointer shrink-0"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`${presetT.deleteTitle}: ${preset.name}`}
                        title={presetT.deleteTitle}
                        onClick={() => setConfirmDeleteId(preset.id)}
                        className="min-h-[40px] min-w-[36px] sm:min-w-[40px] rounded-xl text-gray-400 hover:text-red-400 hover:bg-white/10 flex items-center justify-center transition cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
