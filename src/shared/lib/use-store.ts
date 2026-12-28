'use client';

import { useEffect, useSyncExternalStore } from 'react';
import type { RemoteCollection, RemoteState } from './remote';
import type { Store } from './storage';

/** Subscribe a client component to a Store. Server render uses the seed data. */
export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.getServerSnapshot);
}

export interface RemoteView<T> extends RemoteState<T> {
  refresh: () => Promise<void>;
  /** First load still running (a background refresh of existing data does not count). */
  loading: boolean;
  /** The last load failed; `error` says why. */
  failed: boolean;
}

/** Read a Supabase-backed collection; the first component that needs it triggers the load. */
export function useRemote<T>(collection: RemoteCollection<T>): RemoteView<T> {
  const state = useStore(collection.store);
  useEffect(() => {
    if (collection.store.get().status === 'idle') void collection.refresh();
  }, [collection]);
  const empty = Array.isArray(state.data) && state.data.length === 0;
  return {
    ...state,
    refresh: collection.refresh,
    loading: state.status === 'idle' || (state.status === 'loading' && empty),
    failed: state.status === 'error',
  };
}
