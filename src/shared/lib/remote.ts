/**
 * A cached, shared copy of one Supabase table for the browser. Several widgets can read
 * the same collection; it loads once, and mutations call refresh(). Never throws:
 * failures become { status: 'error', error } for the UI to show with a retry button.
 *
 * Offline: a collection created with a `cache` name keeps its last good copy on the device
 * (IndexedDB). It shows that copy straight away on the next visit, and keeps showing it
 * (with `stale: true` and `savedAt`) when the network is down instead of an error.
 */
import type { Result } from '../types/result';
import { readCached, writeCached } from './offline-cache';
import { createStore, type Store } from './storage';

export type RemoteStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface RemoteState<T> {
  data: T;
  status: RemoteStatus;
  error?: string;
  /** True while showing the copy saved on this device rather than fresh data. */
  stale?: boolean;
  /** When the shown data was last loaded from the server (ms). */
  savedAt?: number;
}

export interface RemoteCollection<T> {
  store: Store<RemoteState<T>>;
  refresh(): Promise<void>;
  reset(): void;
  /** Change the data on this device only (offline edits waiting to sync); saved with the offline copy. */
  update(change: (data: T) => T): void;
}

export interface RemoteOptions {
  /** Name for the offline copy, e.g. "clients". Leave out for data that should never be kept. */
  cache?: string;
}

const registry: RemoteCollection<unknown>[] = [];

export function createRemoteCollection<T>(empty: T, load: () => Promise<Result<T>>, options: RemoteOptions = {}): RemoteCollection<T> {
  const store = createStore<RemoteState<T>>({ data: empty, status: 'idle' });
  const key = options.cache ? `remote:${options.cache}` : null;
  let inFlight: Promise<void> | null = null;
  let hydrated = false;
  let generation = 0; // bumped by reset(), so a load that finishes after sign-out is ignored

  const hydrate = async () => {
    if (hydrated || !key) return;
    hydrated = true;
    const gen = generation;
    const saved = await readCached<T>(key);
    // Only fill in if nothing fresher arrived meanwhile.
    if (saved && gen === generation && store.get().status !== 'ready') {
      store.set({ data: saved.data, status: 'loading', stale: true, savedAt: saved.savedAt });
    }
  };

  const collection: RemoteCollection<T> = {
    store,
    refresh() {
      inFlight ??= (async () => {
        const gen = generation;
        await hydrate();
        store.set((s) => ({ ...s, status: 'loading', error: undefined }));
        let r: Result<T>;
        try {
          r = await load();
        } catch {
          r = { ok: false, error: 'Could not reach the server.' };
        }
        if (gen !== generation) return;
        if (r.ok) {
          const savedAt = Date.now();
          store.set({ data: r.data, status: 'ready', stale: false, savedAt });
          if (key) void writeCached(key, r.data);
        } else {
          const { savedAt, stale } = store.get();
          // Keep showing what we have (offline copy or earlier load) rather than an error card.
          const haveCopy = savedAt !== undefined || stale;
          store.set((s) => (haveCopy ? { ...s, status: 'ready', stale: true, error: r.error } : { ...s, status: 'error', error: r.error }));
        }
      })().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
    reset() {
      generation += 1;
      hydrated = false;
      store.set({ data: empty, status: 'idle' });
    },
    update(change) {
      const next = change(store.get().data);
      store.set((s) => ({ ...s, data: next }));
      if (key) void writeCached(key, next, store.get().savedAt);
    },
  };
  registry.push(collection as RemoteCollection<unknown>);
  return collection;
}

/** Forget all cached data (on sign-out), so the next person on this device sees nothing stale. */
export function resetAllRemote(): void {
  registry.forEach((c) => c.reset());
}

/** Reload every collection that has been opened (after offline changes finished syncing). */
export function refreshLoadedRemote(): void {
  registry.forEach((c) => {
    if (c.store.get().status !== 'idle') void c.refresh();
  });
}
