/**
 * PWA install + service worker registration. Every step is optional: if the browser
 * does not support it, the site simply keeps working as a normal website.
 */
import { isEnabled } from '../config/features';
import { logger } from './logger';
import { createStore } from './storage';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
}

export interface PwaState {
  bannerVisible: boolean;
  iosHelpOpen: boolean;
}

export const pwaStore = createStore<PwaState>({ bannerVisible: false, iosHelpOpen: false });

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let initialised = false;

export function initPwa(): void {
  if (initialised || typeof window === 'undefined' || !isEnabled('pwa')) return;
  initialised = true;

  // Only in production: a caching service worker during `next dev` serves stale code.
  if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
    navigator.serviceWorker
      .register('/sw.js')
      .catch((error) => logger.warn('pwa', 'Service worker registration failed', { error: String(error) }));
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    pwaStore.set((s) => ({ ...s, bannerVisible: true }));
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    pwaStore.set((s) => ({ ...s, bannerVisible: false }));
  });
  // Online/offline messages and syncing: modules/sync.
}

/** Show the native install prompt, or the "Add to Home Screen" help where there is none (iOS). */
export async function requestInstall(): Promise<void> {
  if (deferredPrompt) {
    const prompt = deferredPrompt;
    deferredPrompt = null;
    pwaStore.set((s) => ({ ...s, bannerVisible: false }));
    try {
      await prompt.prompt();
    } catch (error) {
      logger.warn('pwa', 'Install prompt failed', { error: String(error) });
    }
    return;
  }
  pwaStore.set((s) => ({ ...s, iosHelpOpen: true }));
}

export const dismissInstallBanner = (): void => pwaStore.set((s) => ({ ...s, bannerVisible: false }));
export const closeIosHelp = (): void => pwaStore.set((s) => ({ ...s, iosHelpOpen: false }));

/**
 * Ask the service worker to save these pages now (once per browser session), so they open
 * offline even if they were never visited, e.g. every dashboard tab.
 */
export function warmOfflinePages(urls: string[]): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || navigator.onLine === false) return;
  const key = `vd-warm:${urls.join(',')}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    /* private mode: just do it */
  }
  void navigator.serviceWorker.ready.then((reg) => reg.active?.postMessage({ type: 'warm', urls })).catch(() => undefined);
}
