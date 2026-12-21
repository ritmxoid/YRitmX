import { SupportedLang } from './translations';

export interface PresetMessages {
  buttonLabel: string;
  buttonTitle: string;
  modalTitle: string;
  modalSubtitle: string;
  closeLabel: string;
  saveSectionTitle: string;
  namePlaceholder: string;
  saveBtn: string;
  savingBtn: string;
  listSectionTitle: string;
  emptyStateTitle: string;
  emptyStateHint: string;
  applyBtn: string;
  activeBadge: string;
  deleteTitle: string;
  deleteConfirmLabel: string;
  downloadTitle: string;
  uploadTitle: string;
  uploadBtn: string;
  orbsCountLabel: (count: number) => string;
  mixOnLabel: string;
  carouselLabel: (sec: number) => string;
  cloudConnectedLabel: string;
  localOnlyHint: string;
  signInPromptTitle: string;
  signInGoogleBtn: string;
  signInEmailBtn: string;
  signOutLabel: string;
  savedToast: (name: string) => string;
  appliedToast: (name: string) => string;
  deletedToast: (name: string) => string;
  enterNameToast: string;
  saveErrorToast: string;
  deleteErrorToast: string;
  downloadedToast: (name: string) => string;
  importedToast: (name: string) => string;
  importErrorToast: string;
  importTooLargeToast: string;
  authModalTitle: string;
  authEmailPlaceholder: string;
  authPasswordPlaceholder: string;
  authModeSignIn: string;
  authModeRegister: string;
  authSubmitSignIn: string;
  authSubmitRegister: string;
  authForgotPassword: string;
  authOrDivider: string;
  authBackBtn: string;
}

const EN_PRESETS: PresetMessages = {
  buttonLabel: 'Preset',
  buttonTitle: 'Visual composition presets',
  modalTitle: 'Visual Presets',
  modalSubtitle: 'Save and replay this exact background, colors, orbs & frame across tracks',
  closeLabel: 'Close',
  saveSectionTitle: 'Save current preset',
  namePlaceholder: 'Preset name (e.g. Neon Cosmos)',
  saveBtn: 'Save preset',
  savingBtn: 'Saving...',
  listSectionTitle: 'Saved presets',
  emptyStateTitle: 'No saved presets yet',
  emptyStateHint: 'Pick colors, visualizer & orbs you love, then save them above to reuse on any track.',
  applyBtn: 'Apply',
  activeBadge: 'Active',
  deleteTitle: 'Delete preset',
  deleteConfirmLabel: 'Delete?',
  downloadTitle: 'Download settings (.txt)',
  uploadTitle: 'Load preset from file (.txt)',
  uploadBtn: 'Load file',
  orbsCountLabel: (count: number) => `${count} orbs`,
  mixOnLabel: 'Mix',
  carouselLabel: (sec: number) => `Carousel ${sec}s`,
  cloudConnectedLabel: 'Synced to account',
  localOnlyHint: 'Saved locally · Sign in to sync across devices',
  signInPromptTitle: 'Sign in to sync presets with your account',
  signInGoogleBtn: 'Google',
  signInEmailBtn: 'Email',
  signOutLabel: 'Sign out',
  savedToast: (name: string) => `Preset saved: ${name}`,
  appliedToast: (name: string) => `Preset applied: ${name}`,
  deletedToast: (name: string) => `Preset deleted: ${name}`,
  enterNameToast: 'Enter a preset name',
  saveErrorToast: 'Could not save preset to cloud (saved locally)',
  deleteErrorToast: 'Could not delete preset from cloud',
  downloadedToast: (name: string) => `Saved preset file: ${name}`,
  importedToast: (name: string) => `Loaded preset: ${name}`,
  importErrorToast: 'Invalid or corrupted preset file',
  importTooLargeToast: 'Preset file is too large (max 512 KB)',
  authModalTitle: 'Sign in to YRitmX Account',
  authEmailPlaceholder: 'Email address',
  authPasswordPlaceholder: 'Password (min 6 chars)',
  authModeSignIn: 'Sign In',
  authModeRegister: 'Register',
  authSubmitSignIn: 'Sign In',
  authSubmitRegister: 'Create Account',
  authForgotPassword: 'Forgot password?',
  authOrDivider: 'or email & password',
  authBackBtn: 'Cancel',
};

const RU_PRESETS: PresetMessages = {
  buttonLabel: 'Шаблон',
  buttonTitle: 'Сохранить или выбрать шаблон композиции',
  modalTitle: 'Шаблоны композиций',
  modalSubtitle: 'Сохраняйте удачные сочетания фона, цветов, сфер и рамки для любых треков',
  closeLabel: 'Закрыть',
  saveSectionTitle: 'Сохранить текущий шаблон',
  namePlaceholder: 'Название шаблона (например, Неон космос)',
  saveBtn: 'Сохранить шаблон',
  savingBtn: 'Сохранение...',
  listSectionTitle: 'Сохранённые шаблоны',
  emptyStateTitle: 'Пока нет сохранённых шаблонов',
  emptyStateHint: 'Подберите фон, цвета и сферы по вкусу, задайте имя выше и сохраните композицию.',
  applyBtn: 'Применить',
  activeBadge: 'Активен',
  deleteTitle: 'Удалить шаблон',
  deleteConfirmLabel: 'Удалить?',
  downloadTitle: 'Скачать настройки (.txt)',
  uploadTitle: 'Загрузить шаблон из файла (.txt)',
  uploadBtn: 'Загрузить',
  orbsCountLabel: (count: number) => `${count} сфер`,
  mixOnLabel: 'Микс',
  carouselLabel: (sec: number) => `Карусель ${sec}с`,
  cloudConnectedLabel: 'Синхронизация с аккаунтом',
  localOnlyHint: 'Сохранено локально · Войдите для синхронизации с аккаунтом',
  signInPromptTitle: 'Войдите, чтобы сохранять шаблоны в аккаунт',
  signInGoogleBtn: 'Google',
  signInEmailBtn: 'Email',
  signOutLabel: 'Выйти',
  savedToast: (name: string) => `Шаблон сохранён: ${name}`,
  appliedToast: (name: string) => `Применён шаблон: ${name}`,
  deletedToast: (name: string) => `Шаблон удалён: ${name}`,
  enterNameToast: 'Введите название шаблона',
  saveErrorToast: 'Не удалось сохранить в облако (сохранено локально)',
  deleteErrorToast: 'Не удалось удалить шаблон из облака',
  downloadedToast: (name: string) => `Файл шаблона скачан: ${name}`,
  importedToast: (name: string) => `Загружен шаблон: ${name}`,
  importErrorToast: 'Неверный или повреждённый файл шаблона',
  importTooLargeToast: 'Файл шаблона слишком большой (макс. 512 КБ)',
  authModalTitle: 'Вход в аккаунт YRitmX',
  authEmailPlaceholder: 'Ваш Email',
  authPasswordPlaceholder: 'Пароль (минимум 6 символов)',
  authModeSignIn: 'Вход',
  authModeRegister: 'Регистрация',
  authSubmitSignIn: 'Войти',
  authSubmitRegister: 'Создать аккаунт',
  authForgotPassword: 'Забыли пароль?',
  authOrDivider: 'или по Email и паролю',
  authBackBtn: 'Отмена',
};

const UK_PRESETS: PresetMessages = {
  buttonLabel: 'Шаблон',
  buttonTitle: 'Зберегти або вибрати шаблон композиції',
  modalTitle: 'Шаблони композицій',
  modalSubtitle: 'Зберігайте вдалі поєднання фону, кольорів, сфер і рамки для будь-яких треків',
  closeLabel: 'Закрити',
  saveSectionTitle: 'Зберегти поточний шаблон',
  namePlaceholder: 'Назва шаблону (наприклад, Неон космос)',
  saveBtn: 'Зберегти шаблон',
  savingBtn: 'Збереження...',
  listSectionTitle: 'Збережені шаблони',
  emptyStateTitle: 'Поки немає збережених шаблонів',
  emptyStateHint: 'Підберіть фон, кольори та сфери до смаку, задайте назву вище та збережіть композицію.',
  applyBtn: 'Застосувати',
  activeBadge: 'Активний',
  deleteTitle: 'Видалити шаблон',
  deleteConfirmLabel: 'Видалити?',
  downloadTitle: 'Завантажити налаштування (.txt)',
  uploadTitle: 'Імпортувати шаблон із файлу (.txt)',
  uploadBtn: 'Імпорт',
  orbsCountLabel: (count: number) => `${count} сфер`,
  mixOnLabel: 'Мікс',
  carouselLabel: (sec: number) => `Карусель ${sec}с`,
  cloudConnectedLabel: 'Синхронізація з акаунтом',
  localOnlyHint: 'Збережено локально · Увійдіть для синхронізації з акаунтом',
  signInPromptTitle: 'Увійдіть, щоб зберігати шаблони в акаунт',
  signInGoogleBtn: 'Google',
  signInEmailBtn: 'Email',
  signOutLabel: 'Вийти',
  savedToast: (name: string) => `Шаблон збережено: ${name}`,
  appliedToast: (name: string) => `Застосовано шаблон: ${name}`,
  deletedToast: (name: string) => `Шаблон видалено: ${name}`,
  enterNameToast: 'Введіть назву шаблону',
  saveErrorToast: 'Не вдалося зберегти в хмару (збережено локально)',
  deleteErrorToast: 'Не вдалося видалити шаблон із хмари',
  downloadedToast: (name: string) => `Файл шаблону збережено: ${name}`,
  importedToast: (name: string) => `Імпортовано шаблон: ${name}`,
  importErrorToast: 'Невірний або пошкоджений файл шаблону',
  importTooLargeToast: 'Файл шаблону завеликий (макс. 512 КБ)',
  authModalTitle: 'Вхід до акаунту YRitmX',
  authEmailPlaceholder: 'Ваш Email',
  authPasswordPlaceholder: 'Пароль (мінімум 6 символів)',
  authModeSignIn: 'Вхід',
  authModeRegister: 'Реєстрація',
  authSubmitSignIn: 'Увійти',
  authSubmitRegister: 'Створити акаунт',
  authForgotPassword: 'Забули пароль?',
  authOrDivider: 'або через Email і пароль',
  authBackBtn: 'Скасувати',
};

const PRESET_MESSAGES_MAP: Partial<Record<SupportedLang, PresetMessages>> = {
  en: EN_PRESETS,
  ru: RU_PRESETS,
  uk: UK_PRESETS,
};

export function getPresetMessages(lang: SupportedLang): PresetMessages {
  return PRESET_MESSAGES_MAP[lang] ?? EN_PRESETS;
}
