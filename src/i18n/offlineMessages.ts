import { SupportedLang } from './translations';

export interface OfflineMessages {
  downloadOfflineHtmlBtn: string;
  downloadingOfflineHtmlBtn: string;
  downloadOfflineHtmlSub: string;
  downloadOfflineHtmlSuccessToast: string;
  downloadOfflineHtmlErrorToast: string;
  standaloneBadge: string;
  standaloneLocalPresetsHint: string;
  networkLockedShort: string;
  networkLockedNotice: string;
}

const EN_OFFLINE: OfflineMessages = {
  downloadOfflineHtmlBtn: 'Download Offline yritmx.html',
  downloadingOfflineHtmlBtn: 'Preparing yritmx.html...',
  downloadOfflineHtmlSub: 'Standalone desktop file · works with zero internet',
  downloadOfflineHtmlSuccessToast: 'Saved yritmx.html — open it directly without internet',
  downloadOfflineHtmlErrorToast: 'Could not download offline yritmx.html',
  standaloneBadge: 'Offline Edition',
  standaloneLocalPresetsHint: 'Saved locally in your browser storage',
  networkLockedShort: 'Offline mode · disk files only',
  networkLockedNotice: 'Network sources and cloud sign-in are locked in the standalone offline version. Local folders, media files, effects & MP4/WebM recording work with zero internet.',
};

const RU_OFFLINE: OfflineMessages = {
  downloadOfflineHtmlBtn: 'Скачать офлайн yritmx.html',
  downloadingOfflineHtmlBtn: 'Подготовка yritmx.html...',
  downloadOfflineHtmlSub: 'Автономный файл для ПК · работает без интернета',
  downloadOfflineHtmlSuccessToast: 'Файл yritmx.html скачан — запускайте прямо с диска без интернета',
  downloadOfflineHtmlErrorToast: 'Не удалось скачать автономный yritmx.html',
  standaloneBadge: 'Автономная версия',
  standaloneLocalPresetsHint: 'Шаблоны сохраняются локально на этом компьютере',
  networkLockedShort: 'Автономный режим · только файлы с диска',
  networkLockedNotice: 'В автономной офлайн-версии сетевые источники (Audius, радио, URL) и облако отключены. Локальные папки, фото, видео, музыка и запись клипов работают полностью без интернета.',
};

const UK_OFFLINE: OfflineMessages = {
  downloadOfflineHtmlBtn: 'Завантажити офлайн yritmx.html',
  downloadingOfflineHtmlBtn: 'Підготовка yritmx.html...',
  downloadOfflineHtmlSub: 'Автономний файл для ПК · працює без інтернету',
  downloadOfflineHtmlSuccessToast: 'Файл yritmx.html завантажено — запускайте з диска без інтернету',
  downloadOfflineHtmlErrorToast: 'Не вдалося завантажити автономний yritmx.html',
  standaloneBadge: 'Автономна версія',
  standaloneLocalPresetsHint: 'Шаблони зберігаються локально на цьому комп’ютері',
  networkLockedShort: 'Автономний режим · лише файли з диска',
  networkLockedNotice: 'В автономній офлайн-версії мережеві джерела (Audius, радіо, URL) та хмара вимкнені. Локальні теки, фото, відео, музика й запис кліпів працюють без інтернету.',
};

const ES_OFFLINE: OfflineMessages = {
  ...EN_OFFLINE,
  downloadOfflineHtmlBtn: 'Descargar yritmx.html sin conexión',
  downloadingOfflineHtmlBtn: 'Preparando yritmx.html...',
  downloadOfflineHtmlSub: 'Archivo autónomo · funciona sin internet',
  downloadOfflineHtmlSuccessToast: 'yritmx.html guardado — ábrelo sin internet',
  standaloneBadge: 'Edición sin conexión',
  networkLockedNotice: 'Las fuentes de red y la nube están bloqueadas en la versión sin conexión. Los archivos locales y la grabación MP4/WebM funcionan sin internet.',
};

const FR_OFFLINE: OfflineMessages = {
  ...EN_OFFLINE,
  downloadOfflineHtmlBtn: 'Télécharger yritmx.html hors ligne',
  downloadingOfflineHtmlBtn: 'Préparation de yritmx.html...',
  downloadOfflineHtmlSub: 'Fichier autonome · fonctionne sans internet',
  downloadOfflineHtmlSuccessToast: 'yritmx.html enregistré — ouvrez-le sans internet',
  standaloneBadge: 'Édition hors ligne',
  networkLockedNotice: 'Les sources réseau et le cloud sont verrouillés dans la version hors ligne. Les fichiers locaux et l’enregistrement MP4/WebM fonctionnent sans internet.',
};

const DE_OFFLINE: OfflineMessages = {
  ...EN_OFFLINE,
  downloadOfflineHtmlBtn: 'Offline-Version yritmx.html laden',
  downloadingOfflineHtmlBtn: 'yritmx.html wird vorbereitet...',
  downloadOfflineHtmlSub: 'Eigenständige Datei · funktioniert ohne Internet',
  downloadOfflineHtmlSuccessToast: 'yritmx.html gespeichert — direkt ohne Internet öffnen',
  standaloneBadge: 'Offline-Edition',
  networkLockedNotice: 'Netzwerkquellen und Cloud sind in der Offline-Version gesperrt. Lokale Dateien und MP4/WebM-Aufnahme funktionieren ohne Internet.',
};

const OFFLINE_MESSAGES_MAP: Partial<Record<SupportedLang, OfflineMessages>> = {
  en: EN_OFFLINE,
  ru: RU_OFFLINE,
  uk: UK_OFFLINE,
  es: ES_OFFLINE,
  fr: FR_OFFLINE,
  de: DE_OFFLINE,
};

export function getOfflineMessages(lang: SupportedLang): OfflineMessages {
  return OFFLINE_MESSAGES_MAP[lang] ?? EN_OFFLINE;
}
