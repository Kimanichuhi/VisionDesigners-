/**
 * Keeps the outbox moving: sends waiting changes when the connection returns, when the app
 * comes back to the foreground, every 20 seconds while something is waiting, and on start-up.
 * Also makes sure the offline copy on this device belongs to whoever is signed in.
 */
import { logger } from '@/shared/lib/logger';
import { ensureCacheOwner, cacheOwner } from '@/shared/lib/offline-cache';
import { flushOutbox, isOffline, myOps, outboxStore, setFlushRequester } from '@/shared/lib/outbox';
import { refreshLoadedRemote } from '@/shared/lib/remote';
import { createStore } from '@/shared/lib/storage';
import { getSupabase } from '@/shared/lib/supabase/client';
import { showToast } from '@/shared/lib/toast';

export interface SyncState {
  online: boolean;
  syncing: boolean;
  lastSyncAt?: number;
}

export const syncStore = createStore<SyncState>({ online: true, syncing: false });

let started = false;
let running: Promise<void> | null = null;
let again = false;

async function currentUser(): Promise<{ id: string | null; known: boolean }> {
  const sb = getSupabase();
  if (!sb) return { id: null, known: true };
  try {
    const { data, error } = await sb.auth.getSession();
    // Offline with an expired token: we cannot tell, so keep things as they are.
    if (error) return { id: cacheOwner(), known: false };
    return { id: data.session?.user.id ?? null, known: true };
  } catch {
    return { id: cacheOwner(), known: false };
  }
}

/** Send what is waiting now (no-op when offline or nothing is waiting). */
export function syncNow(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      if (isOffline() || !myOps().some((o) => o.state === 'pending')) break;
      const user = await currentUser();
      if (!user.known) break;
      syncStore.set((s) => ({ ...s, syncing: true }));
      try {
        const { OUTBOX_HANDLERS } = await import('./handlers');
        const r = await flushOutbox(OUTBOX_HANDLERS, user.id);
        if (r.sent > 0) {
          refreshLoadedRemote();
          if (r.failed === 0 && !myOps().length) showToast(r.sent === 1 ? 'Your offline change is now saved online.' : `All ${r.sent} offline changes are now saved online.`);
        }
        if (r.failed > 0) showToast(r.failed === 1 ? 'One change could not be saved. Tap the sync button to see why.' : `${r.failed} changes could not be saved. Tap the sync button to see why.`);
        syncStore.set((s) => ({ ...s, lastSyncAt: Date.now() }));
      } catch (error) {
        logger.warn('sync', 'Sync failed', { error: String(error) });
      } finally {
        syncStore.set((s) => ({ ...s, syncing: false }));
      }
    } while (again);
  })().finally(() => {
    running = null;
  });
  return running;
}

export function startSync(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  setFlushRequester(() => void syncNow());
  syncStore.set((s) => ({ ...s, online: !isOffline() }));

  void currentUser().then(async (u) => {
    await ensureCacheOwner(u.id, !u.known);
    void syncNow();
  });
  getSupabase()?.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') void ensureCacheOwner(session?.user.id ?? null).then(() => void syncNow());
  });

  window.addEventListener('online', () => {
    syncStore.set((s) => ({ ...s, online: true }));
    const waiting = myOps().filter((o) => o.state === 'pending').length;
    showToast(waiting ? `Back online. Sending ${waiting} saved ${waiting === 1 ? 'change' : 'changes'}…` : 'Back online.');
    void syncNow().then(refreshLoadedRemote);
  });
  window.addEventListener('offline', () => {
    syncStore.set((s) => ({ ...s, online: false }));
    showToast('You are offline. You can keep working: changes are saved on this device and sync later.');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncNow();
  });
  setInterval(() => {
    if (myOps().some((o) => o.state === 'pending')) void syncNow();
  }, 20_000);
  // Subscribing switches on cross-tab updates, so changes queued in another tab show here too.
  outboxStore.subscribe(() => undefined);
}
