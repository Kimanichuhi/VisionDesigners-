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
      <div role="status" className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-xs font-bold uppercase tracking-wider text-slateink animate-pulse">
        Loading {name.toLowerCase()}…
      </div>
    );
  }
  return <>{children}</>;
}

const isEmpty = (data: unknown) => Array.isArray(data) && data.length === 0;
