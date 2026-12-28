/**
 * Safe browser storage. Every read/write is wrapped in try/catch, so private browsing,
 * full quotas or corrupted JSON fall back to defaults instead of crashing the page.
 * Also safe to import on the server: nothing touches `window` until it is called in a browser.
 */
import { logger } from './logger';

export type StorageArea = 'local' | 'session';

function getArea(area: StorageArea): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return area === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function clone<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

export function safeRead<T>(key: string, fallback: T, area: StorageArea = 'local'): T {
  const store = getArea(area);
  if (!store) return clone(fallback);
  try {
    const raw = store.getItem(key);
    return raw ? (JSON.parse(raw) as T) : clone(fallback);
  } catch (error) {
    logger.warn('storage', `Read failed for "${key}"; using defaults`, { error: String(error) });
    return clone(fallback);
  }
}

export function safeWrite(key: string, value: unknown, area: StorageArea = 'local'): boolean {
  const store = getArea(area);
  if (!store) return false;
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    logger.warn('storage', `Write skipped for "${key}"`, { error: String(error) });
    return false;
  }
}

export function safeRemove(key: string, area: StorageArea = 'local'): void {
  try {
    getArea(area)?.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** A tiny observable store. With a `key` it persists to browser storage; without one it is in-memory. */
export interface Store<T> {
  get(): T;
  getServerSnapshot(): T;
  set(next: T | ((prev: T) => T)): void;
  subscribe(listener: () => void): () => void;
}

export function createStore<T>(seed: T, options: { key?: string; area?: StorageArea } = {}): Store<T> {
  const { key, area = 'local' } = options;
  const listeners = new Set<() => void>();
  let value: T = seed;
  let loaded = false;
  let crossTabBound = false;

  const notify = () => listeners.forEach((l) => l());

  const get = (): T => {
    if (!loaded && typeof window !== 'undefined') {
      value = key ? safeRead(key, seed, area) : seed;
      loaded = true;
    }
    return value;
  };

  return {
    get,
    getServerSnapshot: () => seed,
    set(next) {
      const resolved = typeof next === 'function' ? (next as (prev: T) => T)(get()) : next;
      value = resolved;
      loaded = true;
      if (key) safeWrite(key, resolved, area);
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      // Keep several open tabs in sync (localStorage only fires this in *other* tabs).
      if (key && area === 'local' && !crossTabBound && typeof window !== 'undefined') {
        crossTabBound = true;
        window.addEventListener('storage', (e) => {
          if (e.key !== key) return;
          value = safeRead(key, seed, area);
          loaded = true;
          notify();
        });
      }
      return () => listeners.delete(listener);
    },
  };
}
