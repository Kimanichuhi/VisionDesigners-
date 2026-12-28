/**
 * A cached, shared copy of one Supabase table for the browser. Several widgets can read
 * the same collection; it loads once, and mutations call refresh(). Never throws:
 * failures become { status: 'error', error } for the UI to show with a retry button.
 */
import type { Result } from '../types/result';
import { createStore, type Store } from './storage';

export type RemoteStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface RemoteState<T> {
  data: T;
  status: RemoteStatus;
  error?: string;
}

export interface RemoteCollection<T> {
  store: Store<RemoteState<T>>;
  refresh(): Promise<void>;
  reset(): void;
}

const registry: RemoteCollection<unknown>[] = [];

export function createRemoteCollection<T>(empty: T, load: () => Promise<Result<T>>): RemoteCollection<T> {
  const store = createStore<RemoteState<T>>({ data: empty, status: 'idle' });
  let inFlight: Promise<void> | null = null;

  const collection: RemoteCollection<T> = {
    store,
    refresh() {
      inFlight ??= (async () => {
        store.set((s) => ({ ...s, status: 'loading', error: undefined }));
        try {
          const r = await load();
          store.set(r.ok ? { data: r.data, status: 'ready' } : (s) => ({ ...s, status: 'error', error: r.error }));
        } catch {
          store.set((s) => ({ ...s, status: 'error', error: 'Could not reach the server.' }));
        } finally {
          inFlight = null;
        }
      })();
      return inFlight;
    },
    reset() {
      store.set({ data: empty, status: 'idle' });
    },
  };
  registry.push(collection as RemoteCollection<unknown>);
  return collection;
}

/** Forget all cached data (on sign-out), so the next person on this device sees nothing stale. */
export function resetAllRemote(): void {
  registry.forEach((c) => c.reset());
}
