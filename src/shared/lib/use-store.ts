'use client';

import { useEffect, useSyncExternalStore } from 'react';
import type { RemoteCollection, RemoteState } from './remote';
import type { Store } from './storage';

/** Subscribe a client component to a Store. Server render uses the seed data. */
export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.getServerSnapshot);
}

/** Read a Supabase-backed collection; the first component that needs it triggers the load. */
export function useRemote<T>(collection: RemoteCollection<T>): RemoteState<T> & { refresh: () => Promise<void> } {
  const state = useStore(collection.store);
  useEffect(() => {
    if (collection.store.get().status === 'idle') void collection.refresh();
  }, [collection]);
  return { ...state, refresh: collection.refresh };
}
