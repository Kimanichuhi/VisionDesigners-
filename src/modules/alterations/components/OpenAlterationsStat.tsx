'use client';

import { Scissors } from 'lucide-react';
import { Panel, PanelEmpty } from '@/shared/components/ui/Panel';
import { daysUntil, fmtShortDate } from '@/shared/lib/format';
import { useRemote } from '@/shared/lib/use-store';
import { alterationsRemote, isOpenTicket } from '../services/alterations.service';

/** Open alteration tickets, soonest due first; overdue ones say so in words. */
export function OpenAlterationsStat() {
  const { data: tickets, loading, failed, refresh } = useRemote(alterationsRemote);
  const open = tickets.filter(isOpenTicket).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  return (
    <Panel failed={failed} onRetry={() => void refresh()} title="open alterations" subtitle={!loading ? `${open.length} ticket${open.length === 1 ? '' : 's'} in progress` : 'Loading…'} href="/dashboard/alterations">
      {!loading && open.length === 0 ? (
        <PanelEmpty>No open alteration tickets.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-slate-100">
          {open.slice(0, 5).map((a) => {
            const d = daysUntil(a.due);
            const overdue = d !== null && d < 0;
            return (
              <li key={a.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <span className="flex items-center gap-2.5 min-w-0">
                  <Scissors className="w-4 h-4 text-slateink shrink-0" aria-hidden />
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink truncate">{a.client} · {a.garment}</span>
                    <span className="block text-[11px] text-slateink truncate">{a.id} · {a.type.toLowerCase()} · {a.status.toLowerCase()}</span>
                  </span>
                </span>
                <span className={`text-[11px] font-semibold shrink-0 ${overdue ? 'text-coral' : 'text-slateink'}`}>
                  {overdue ? `overdue ${-d!}d` : d === 0 ? 'due today' : `due ${fmtShortDate(a.due)}`}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
