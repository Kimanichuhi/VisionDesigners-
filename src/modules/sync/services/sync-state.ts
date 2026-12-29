/**
 * The light part of syncing, loaded on every page: connection state for the status button.
 * The engine (sync.service: Supabase, sending the outbox) loads separately, after the page
 * is ready, so public pages stay small and fast.
 */
import { myOps } from '@/shared/lib/outbox';
import { createStore } from '@/shared/lib/storage';
import { showToast } from '@/shared/lib/toast';

export interface SyncState {
  online: boolean;
  syncing: boolean;
  lastSyncAt?: number;
}

export const syncStore = createStore<SyncState>({ online: true, syncing: false });

type Engine = typeof import('./sync.service');
let engine: Promise<Engine> | null = null;

/** Load (once) and start the sync engine. Fails quietly offline if it was never downloaded. */
export function loadEngine(): Promise<Engine | null> {
  engine ??= import('./sync.service').then((m) => {
    m.startSync();
    return m;
  });
  return engine.catch(() => {
    engine = null; // try again later, e.g. when back online
    return null;
  });
}

export const syncNow = (): Promise<void> => loadEngine().then((m) => m?.syncNow());

let watching = false;

export function watchConnection(): void {
  if (watching || typeof window === 'undefined') return;
  watching = true;
  syncStore.set((s) => ({ ...s, online: navigator.onLine !== false }));
  window.addEventListener('online', () => {
    syncStore.set((s) => ({ ...s, online: true }));
    const waiting = myOps().filter((o) => o.state === 'pending').length;
    showToast(waiting ? `Back online. Sending ${waiting} saved ${waiting === 1 ? 'change' : 'changes'}…` : 'Back online.');
    void syncNow();
  });
  window.addEventListener('offline', () => {
    syncStore.set((s) => ({ ...s, online: false }));
    showToast('You are offline. You can keep working: changes are saved on this device and sync later.');
  });
}
