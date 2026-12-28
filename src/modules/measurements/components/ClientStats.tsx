'use client';

import { PackageCheck, Users } from 'lucide-react';
import { whatsappUrl } from '@/modules/notifications';
import { Panel, PanelEmpty } from '@/shared/components/ui/Panel';
import { StatTile } from '@/shared/components/ui/StatTile';
import { fmtKES } from '@/shared/lib/format';
import { useRemote } from '@/shared/lib/use-store';
import { balanceOf, clientsRemote } from '../services/measurements.service';
import { ORDER_STAGES } from '../types';

export function ActiveClientsStat() {
  const { data: clients, loading, failed } = useRemote(clientsRemote);
  const inProgress = clients.filter((c) => c.status !== 'Ready for Pickup').length;
  return (
    <StatTile
      label="Active orders"
      icon={Users}
      value={clients.length}
      hint={`${inProgress} in the workshop`}
      loading={loading}
      failed={failed}
    />
  );
}

/** How many orders sit at each stage: one series, so one hue and a label on every bar. */
export function OrderPipeline() {
  const { data: clients, loading, failed, refresh } = useRemote(clientsRemote);
  const counts = ORDER_STAGES.map((stage) => ({ stage, n: clients.filter((c) => c.status === stage).length }));
  const max = Math.max(1, ...counts.map((c) => c.n));

  return (
    <Panel failed={failed} onRetry={() => void refresh()} title="order pipeline" subtitle="Where every suit is right now" href="/dashboard/clients" className="lg:col-span-2">
      {loading ? (
        <div className="space-y-3" role="status" aria-label="Loading orders">
          {ORDER_STAGES.map((s) => <div key={s} className="h-7 rounded-lg bg-mist animate-pulse" />)}
        </div>
      ) : clients.length === 0 ? (
        <PanelEmpty>No orders yet. Add one under clients &amp; measurements.</PanelEmpty>
      ) : (
        <ol className="space-y-3">
          {counts.map(({ stage, n }, i) => (
            <li key={stage} className="grid grid-cols-[8.5rem_1fr_2rem] items-center gap-3 text-xs" title={`${stage}: ${n} order${n === 1 ? '' : 's'}`}>
              <span className="flex items-center gap-2 text-slateink truncate">
                <span className="w-5 h-5 rounded-md bg-mist text-[10px] font-bold text-ink flex items-center justify-center shrink-0">{i + 1}</span>
                {stage}
              </span>
              <span className="h-2.5 rounded-full bg-mist overflow-hidden" aria-hidden>
                <span className="block h-full rounded-full bg-jungle transition-all duration-500" style={{ width: `${(n / max) * 100}%`, minWidth: n > 0 ? 6 : 0 }} />
              </span>
              <span className="text-right font-bold text-ink tabular-nums">{n}</span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

/** Finished suits waiting to be collected, with the balance to collect and a WhatsApp nudge. */
export function SuitsReadyStat() {
  const { data: clients, loading, failed, refresh } = useRemote(clientsRemote);
  const ready = clients.filter((c) => c.status === 'Ready for Pickup');
  return (
    <Panel failed={failed} onRetry={() => void refresh()} title="ready for pickup" subtitle={!loading ? `${ready.length} suit${ready.length === 1 ? '' : 's'} waiting` : 'Loading…'} href="/dashboard/clients">
      {!loading && ready.length === 0 ? (
        <PanelEmpty>Nothing waiting for collection.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-slate-100">
          {ready.slice(0, 5).map((c) => {
            const bal = balanceOf(c);
            return (
              <li key={c.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <span className="flex items-center gap-2.5 min-w-0">
                  <PackageCheck className="w-4 h-4 text-jungle shrink-0" aria-hidden />
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink truncate">{c.name}</span>
                    <span className="block text-[11px] text-slateink truncate">{c.id} · {bal > 0 ? `${fmtKES(bal)} to collect` : 'fully paid'}</span>
                  </span>
                </span>
                <a
                  href={whatsappUrl(c.phone, `Hello ${c.name}, your Vision Designers order ${c.id} is ready for pickup.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-jungle-soft text-jungle text-[11px] font-semibold shrink-0 hover:bg-jungle hover:text-white transition"
                >
                  notify
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
