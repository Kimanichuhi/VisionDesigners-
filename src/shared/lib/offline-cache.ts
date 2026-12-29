/**
 * Offline copy of the data each screen last loaded, kept in IndexedDB on this device.
 * Used when the network is down so the dashboard and "My orders" still show something useful.
 *
 * Privacy: the copy belongs to whoever was signed in when it was saved. When a different
 * person (or nobody) is signed in, ensureCacheOwner() wipes it before anything can be read.
 */
import { logger } from './logger';

const DB = 'vd-offline';
const STORE = 'kv';
const OWNER_KEY = '__owner';
/** Pages that show one person's data; their saved copies are removed with the data. */
export const PRIVATE_PATHS = ['/dashboard', '/account'];

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  dbPromise ??= new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

async function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await openDb();
  if (!db) return undefined;
  return new Promise((resolve) => {
    try {
      const t = db.transaction(STORE, mode);
      const req = run(t.objectStore(STORE));
      t.oncomplete = () => resolve(req ? req.result : undefined);
      t.onerror = () => resolve(undefined);
      t.onabort = () => resolve(undefined);
    } catch (error) {
      logger.warn('offline-cache', `IndexedDB ${mode} failed`, { error: String(error) });
      resolve(undefined);
    }
  });
}

export interface CachedEntry<T> {
  data: T;
  savedAt: number;
}

let owner: string | null | undefined; // undefined = not checked yet
let resolveReady: () => void = () => {};
const ready = new Promise<void>((r) => (resolveReady = r));

/** The signed-in user the offline copy belongs to (null = nobody). */
export const cacheOwner = (): string | null => owner ?? null;

/**
 * Call once per page load with the signed-in user id (null when signed out).
 * Pass `unknown: true` when the session could not be checked (offline): the copy is kept.
 */
export async function ensureCacheOwner(userId: string | null, unknown = false): Promise<void> {
  try {
    const saved = (await tx<string | undefined>('readonly', (s) => s.get(OWNER_KEY) as IDBRequest<string | undefined>)) ?? null;
    if (unknown) {
      owner = saved;
      return;
    }
    if (saved !== userId) {
      await clearOfflineData();
      await tx('readwrite', (s) => {
        s.put(userId, OWNER_KEY);
      });
    }
    owner = userId;
  } finally {
    resolveReady();
  }
}

/** Waits (briefly) until the owner check has run, so nobody reads another person's copy. */
async function whenReady(): Promise<boolean> {
  if (owner !== undefined) return true;
  const timeout = new Promise<'timeout'>((r) => setTimeout(() => r('timeout'), 3000));
  return (await Promise.race([ready.then(() => 'ok' as const), timeout])) === 'ok';
}

export async function readCached<T>(key: string): Promise<CachedEntry<T> | null> {
  if (!(await whenReady())) return null;
  const v = await tx<CachedEntry<T> | undefined>('readonly', (s) => s.get(key) as IDBRequest<CachedEntry<T> | undefined>);
  return v && typeof v === 'object' && 'savedAt' in v ? v : null;
}

export async function writeCached<T>(key: string, data: T, savedAt = Date.now()): Promise<void> {
  if (!(await whenReady())) return;
  await tx('readwrite', (s) => {
    s.put({ data, savedAt } satisfies CachedEntry<T>, key);
  });
}

/** Remove every saved list, and the saved copies of private pages (dashboard, account). */
export async function clearOfflineData(): Promise<void> {
  await tx('readwrite', (s) => {
    s.clear();
  });
  try {
    if (typeof caches === 'undefined') return;
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const req of await cache.keys()) {
        const path = new URL(req.url).pathname;
        if (PRIVATE_PATHS.some((p) => path === p || path.startsWith(`${p}/`))) await cache.delete(req);
      }
    }
  } catch (error) {
    logger.warn('offline-cache', 'Could not clear saved pages', { error: String(error) });
  }
}
