'use client';

import type { ReactNode } from 'react';
import type { RemoteState } from '../../lib/remote';
import { FallbackCard } from '../FallbackCard';

interface RemoteGateProps<T> {
  state: RemoteState<T> & { refresh: () => Promise<void> };
  /** Section name for the error card, e.g. "Clients". */
  name: string;
  children: ReactNode;
}

/** Shows "Loading…" on first load and a retry card on failure; otherwise the children. */
export function RemoteGate<T>({ state, name, children }: RemoteGateProps<T>) {
  if (state.status === 'error') {
    return <FallbackCard title={`${name} could not load`} message={state.error} onRetry={() => void state.refresh()} />;
  }
  if (state.status === 'idle' || (state.status === 'loading' && isEmpty(state.data))) {
    return (
      <div role="status" className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs font-semibold text-slateink animate-pulse">
        Loading {name.toLowerCase()}…
      </div>
    );
  }
  // Only after a load failed: while a fresh load is running the saved copy is shown without comment.
  if (state.status === 'ready' && state.stale && state.savedAt) {
    return (
      <>
        <p role="status" className="mb-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-mist text-[11px] font-semibold text-slateink">
          <span className="w-1.5 h-1.5 rounded-full bg-orangebrand" aria-hidden />
          Offline copy from {new Date(state.savedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}. New changes sync when you are back online.
        </p>
        {children}
      </>
    );
  }
  return <>{children}</>;
}

const isEmpty = (data: unknown) => Array.isArray(data) && data.length === 0;
