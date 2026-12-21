import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import App from './App.tsx';
import {I18nProvider} from './i18n/I18nContext.tsx';
import { IS_STANDALONE_OFFLINE } from './utils/standaloneMode.ts';
import './index.css';

let isReloadingForSwUpdate = false;
let hasPendingSwReload = false;

const isRecordingActive = () =>
  typeof document !== 'undefined' &&
  (document.documentElement.dataset.recording === 'true' ||
    document.querySelector('[data-recording="true"]') !== null);

const reloadForNewVersion = () => {
  if (isReloadingForSwUpdate) return;
  if (isRecordingActive()) {
    hasPendingSwReload = true;
    return;
  }
  isReloadingForSwUpdate = true;
  window.location.reload();
};

if (!IS_STANDALONE_OFFLINE && !import.meta.env.DEV) {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) {
        reloadForNewVersion();
      }
    });
  }

  registerSW({
    immediate: true,
    onNeedRefresh() {
      // Fallback for clients upgrading from older waiting-style SW builds
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        void navigator.serviceWorker.getRegistration().then((reg) => {
          if (reg?.waiting) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
        });
      }
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      if (registration.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      }

      const checkForUpdates = () => {
        if (hasPendingSwReload && !isRecordingActive()) {
          reloadForNewVersion();
          return;
        }
        void registration.update().catch(() => {});
      };

      // Check immediately after startup so returning users get the latest release right away
      window.setTimeout(checkForUpdates, 1200);
      window.setInterval(checkForUpdates, 5 * 60 * 1000);
      window.addEventListener('focus', checkForUpdates);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkForUpdates();
        }
      });
    },
  });
} else if (!IS_STANDALONE_OFFLINE && import.meta.env.DEV) {
  // Self-heal browsers that previously cached a stale Vite dev-sw.js service worker
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    void navigator.serviceWorker.getRegistrations().then((regs) => {
      for (const reg of regs) {
        void reg.unregister();
      }
    });
  }
  if (typeof caches !== 'undefined') {
    void caches.keys().then((keys) => {
      for (const key of keys) {
        void caches.delete(key);
      }
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <I18nProvider>
      <App />
    </I18nProvider>
  </ErrorBoundary>
);
