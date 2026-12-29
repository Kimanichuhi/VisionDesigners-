'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, CloudOff, RefreshCw, Trash2, X } from 'lucide-react';
import { refreshLoadedRemote } from '@/shared/lib/remote';
import { discardOp, myOps, outboxStore, retryOp, type OutboxOp } from '@/shared/lib/outbox';
import { useStore } from '@/shared/lib/use-store';
import { loadEngine, syncNow, syncStore, watchConnection } from '../services/sync-state';

const timeOf = (ms: number) => new Date(ms).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/**
 * Small "Offline / N changes waiting / Syncing…" button, shown only when there is something to
 * say. Opens a list of the waiting changes, with send-again and remove for ones that failed.
 * Mounting it also starts the background syncing.
 */
export function SyncStatus() {
  const all = useStore(outboxStore);
  const sync = useStore(syncStore);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    watchConnection();
    setMounted(true);
    // The engine (with Supabase) is only needed in signed-in areas, or when something is
    // waiting to be sent. Public pages skip it, which keeps them small and fast.
    const path = window.location.pathname;
    if (path.startsWith('/dashboard') || path.startsWith('/account') || myOps().length > 0) void loadEngine();
    // Something queued later on this page (e.g. a booking made offline): start it then.
    return outboxStore.subscribe(() => {
      if (myOps().length > 0) void loadEngine();
    });
  }, []);

  if (!mounted) return null;
  const ops = myOps(all);
  const pending = ops.filter((o) => o.state === 'pending').length;
  const problems = ops.filter((o) => o.state !== 'pending').length;
  if (sync.online && ops.length === 0 && !sync.syncing) return null;

  const tone = problems ? 'bg-coral text-white' : !sync.online ? 'bg-ink text-white' : 'bg-orangebrand text-white';
  const text = problems
    ? `${problems} ${problems === 1 ? 'change needs' : 'changes need'} attention`
    : sync.syncing
      ? `Syncing ${pending} ${pending === 1 ? 'change' : 'changes'}…`
      : !sync.online
        ? pending
          ? `Offline · ${pending} ${pending === 1 ? 'change' : 'changes'} saved on this device`
          : 'Offline · showing saved copy'
        : `${pending} ${pending === 1 ? 'change' : 'changes'} waiting to sync`;

  return (
    <div className="fixed z-[90] bottom-20 left-4 lg:bottom-6 lg:left-[17rem] print:hidden">
      {open && (
        <div role="dialog" aria-label="Changes waiting to sync" className="mb-2 w-[min(24rem,calc(100vw-2rem))] max-h-[60vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">{sync.online ? 'Saved on this device' : 'You are offline'}</h2>
              <p className="text-[11px] text-slateink">
                {sync.online ? 'These changes are sent to the server in the order you made them.' : 'Keep working. These changes are kept safely on this device and sent automatically when the connection is back.'}
              </p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="p-1 rounded-full hover:bg-mist" aria-label="Close">
              <X className="w-4 h-4" aria-hidden />
            </button>
          </div>
          {ops.length === 0 ? (
            <p className="text-xs text-slateink">No changes waiting. Lists show the copy saved the last time you were online.</p>
          ) : (
            <ul className="space-y-2">
              {ops.map((o) => (
                <OpRow key={o.id} op={o} />
              ))}
            </ul>
          )}
          {pending > 0 && sync.online && (
            <button type="button" onClick={() => void syncNow()} disabled={sync.syncing} className="w-full inline-flex justify-center items-center gap-1.5 px-4 py-2 rounded-full bg-jungle text-white text-xs font-bold disabled:opacity-60">
              <RefreshCw className={`w-3.5 h-3.5 ${sync.syncing ? 'animate-spin' : ''}`} aria-hidden /> {sync.syncing ? 'Syncing…' : 'Sync now'}
            </button>
          )}
        </div>
      )}
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className={`inline-flex items-center gap-2 px-4 py-2 rounded-full shadow-lg text-xs font-semibold ${tone}`}>
        {problems ? <AlertTriangle className="w-3.5 h-3.5" aria-hidden /> : !sync.online ? <CloudOff className="w-3.5 h-3.5" aria-hidden /> : <RefreshCw className={`w-3.5 h-3.5 ${sync.syncing ? 'animate-spin' : ''}`} aria-hidden />}
        {text}
      </button>
    </div>
  );
}

function OpRow({ op }: { op: OutboxOp }) {
  const bad = op.state !== 'pending';
  return (
    <li className={`rounded-xl border p-2.5 ${bad ? 'border-coral/40 bg-coral-soft/40' : 'border-slate-100 bg-alabaster'}`}>
      <div className="text-xs font-semibold text-ink">{op.label}</div>
      <div className="text-[10px] text-slateink">{timeOf(op.createdAt)} · {op.state === 'pending' ? 'Waiting' : op.state === 'check' ? 'Check' : 'Not saved'}</div>
      {op.error && <p className="text-[11px] text-coral mt-1">{op.error}</p>}
      {bad && (
        <div className="flex gap-2 mt-2">
          <button type="button" onClick={() => retryOp(op.id)} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-jungle text-white text-[11px] font-semibold">
            <RefreshCw className="w-3 h-3" aria-hidden /> Send again
          </button>
          <button
            type="button"
            onClick={() => {
              if (!window.confirm('Remove this change? It will not be saved.')) return;
              discardOp(op.id);
              refreshLoadedRemote(); // drop it from the lists too
            }}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-slate-300 text-[11px] font-semibold text-ink"
          >
            <Trash2 className="w-3 h-3" aria-hidden /> Remove
          </button>
        </div>
      )}
    </li>
  );
}
