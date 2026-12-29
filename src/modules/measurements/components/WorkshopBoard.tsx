'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Pencil, Scissors } from 'lucide-react';
import { fabricsRemote } from '@/modules/inventory';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { daysUntil, fmtShortDate, todayIso } from '@/shared/lib/format';
import { showToast } from '@/shared/lib/toast';
import { useRemote } from '@/shared/lib/use-store';
import { loadOrderOptions, type OrderOptions } from '../services/options.service';
import { announceStageChange, clientsRemote, updateOrder } from '../services/measurements.service';
import { ORDER_STAGES, type ClientRecord, type OrderStage } from '../types';
import { ClientFormModal } from './ClientFormModal';

const UNASSIGNED = '__none';
/** Show at most this many finished orders in the last column. */
const READY_LIMIT = 12;

function dueBadge(due?: string): { text: string; cls: string } | null {
  const d = daysUntil(due);
  if (d === null) return null;
  if (d < 0) return { text: `${-d}d late`, cls: 'bg-coral-soft text-coral' };
  if (d === 0) return { text: 'Due today', cls: 'bg-orangebrand-soft text-orangebrand-dark' };
  if (d <= 3) return { text: `Due in ${d}d`, cls: 'bg-orangebrand-soft text-orangebrand-dark' };
  return { text: fmtShortDate(due), cls: 'bg-mist text-slateink' };
}

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Workshop tab: every order by stage, who is sewing it, and what is due in the next two weeks. */
export function WorkshopBoard() {
  const clients = useRemote(clientsRemote);
  const fabrics = useRemote(fabricsRemote);
  const [options, setOptions] = useState<OrderOptions>({ weddings: [], tailors: [] });
  const [tailor, setTailor] = useState('');
  const [editing, setEditing] = useState<ClientRecord | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    void loadOrderOptions().then(setOptions);
  }, []);

  const tailors = useMemo(() => [...new Set([...options.tailors, ...clients.data.map((c) => c.assignedTo ?? '').filter(Boolean)])], [options.tailors, clients.data]);
  const weddingName = (id?: string | null) => options.weddings.find((w) => w.id === id)?.title ?? id ?? '';
  const fabricName = (code?: string | null) => fabrics.data.find((f) => f.code === code)?.name ?? code ?? '';

  const shown = clients.data.filter((c) => !tailor || (tailor === UNASSIGNED ? !c.assignedTo : c.assignedTo === tailor));
  const today = todayIso();
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const open = shown.filter((c) => c.status !== 'Ready for Pickup');
  const late = open.filter((c) => c.due && c.due < today);

  const move = async (c: ClientRecord, dir: -1 | 1) => {
    const next = ORDER_STAGES[ORDER_STAGES.indexOf(c.status) + dir] as OrderStage | undefined;
    if (!next || busy) return;
    setBusy(c.id);
    const r = await updateOrder(c.id, { status: next });
    setBusy(null);
    if (!r.ok) return showToast(r.error);
    if (r.data.fabricDeductedAt && !c.fabricDeductedAt) {
      showToast(`${r.data.fabricMeters} m of ${r.data.fabricCode} taken off the stock.`);
      void fabricsRemote.refresh();
    }
    void announceStageChange(c.id, c.status, next);
  };

  const assign = async (c: ClientRecord, name: string) => {
    const r = await updateOrder(c.id, { assignedTo: name });
    showToast(r.ok ? (name ? `${c.name}'s order assigned to ${name}.` : 'Tailor removed.') : r.error);
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Show orders for">
        {[
          ['', 'Everyone'],
          ...tailors.map((t) => [t, t]),
          [UNASSIGNED, 'Not assigned'],
        ].map(([value, label]) => (
          <button
            key={value || 'all'}
            type="button"
            onClick={() => setTailor(value)}
            aria-pressed={tailor === value}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${tailor === value ? 'bg-jungle border-jungle text-white' : 'bg-white border-slate-200 text-ink hover:border-jungle/40'}`}
          >
            {label}
            <span className={`ml-1.5 tabular-nums ${tailor === value ? 'text-white/70' : 'text-slateink'}`}>
              {clients.data.filter((c) => c.status !== 'Ready for Pickup' && (!value || (value === UNASSIGNED ? !c.assignedTo : c.assignedTo === value))).length}
            </span>
          </button>
        ))}
        {tailors.length === 0 && <span className="text-[11px] text-slateink">Add tailor names in the Website tab to assign orders.</span>}
      </div>

      <RemoteGate state={clients} name="Orders">
        {/* Due calendar: the next 14 days. */}
        <div className="bg-white border border-slate-200 rounded-2xl soft-card-shadow p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-ink">Due in the next two weeks</h2>
            {late.length > 0 && <span className="px-2 py-0.5 rounded-full bg-coral-soft text-coral text-[11px] font-semibold">{late.length} late</span>}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {days.map((d) => {
              const due = open.filter((c) => c.due === d);
              const date = new Date(`${d}T00:00:00`);
              const sunday = date.getDay() === 0;
              return (
                <div key={d} className={`min-h-[4.5rem] rounded-xl border p-1.5 ${d === today ? 'border-jungle bg-jungle-soft/40' : sunday ? 'border-slate-100 bg-mist/50' : 'border-slate-100'}`}>
                  <div className="text-[10px] text-slateink flex justify-between">
                    <span>{date.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                    <span className="font-semibold text-ink tabular-nums">{date.getDate()}</span>
                  </div>
                  <ul className="mt-1 space-y-0.5">
                    {due.slice(0, 3).map((c) => (
                      <li key={c.id}>
                        <button type="button" onClick={() => setEditing(c)} className="w-full text-left truncate text-[10px] px-1 py-0.5 rounded bg-orangebrand-soft text-orangebrand-dark font-semibold hover:bg-orangebrand hover:text-white" title={`${c.name}: ${c.order} (${c.status})`}>
                          {c.name.split(' ')[0]}
                        </button>
                      </li>
                    ))}
                    {due.length > 3 && <li className="text-[10px] text-slateink px-1">+{due.length - 3} more</li>}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>

        {/* Board: one column per stage. */}
        <div className="grid grid-flow-col auto-cols-[minmax(15rem,1fr)] gap-3 overflow-x-auto pb-2">
          {ORDER_STAGES.map((stage, si) => {
            const all = shown
              .filter((c) => c.status === stage)
              .sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'));
            const list = stage === 'Ready for Pickup' ? all.slice(0, READY_LIMIT) : all;
            return (
              <div key={stage} className="bg-mist/60 rounded-2xl p-2.5 min-w-0">
                <h3 className="flex items-center justify-between px-1 mb-2 text-xs font-bold text-ink">
                  {stage}
                  <span className="px-2 py-0.5 rounded-full bg-white text-[10px] text-slateink tabular-nums">{all.length}</span>
                </h3>
                <ul className="space-y-2">
                  {list.map((c) => {
                    const badge = c.status === 'Ready for Pickup' ? null : dueBadge(c.due);
                    return (
                      <li key={c.id} className={`bg-white rounded-xl border border-slate-200 p-2.5 space-y-2 ${busy === c.id ? 'opacity-60' : ''}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-ink truncate">{c.name}</div>
                            <div className="text-[11px] text-slateink truncate">{c.order}</div>
                          </div>
                          <button type="button" onClick={() => setEditing(c)} className="p-1 -m-1 rounded text-slateink hover:text-ink shrink-0" aria-label={`Open ${c.name}'s order`}>
                            <Pencil className="w-3.5 h-3.5" aria-hidden />
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1 text-[10px]">
                          <span className="px-1.5 py-0.5 rounded bg-mist text-slateink">{c.id}</span>
                          {badge && <span className={`px-1.5 py-0.5 rounded font-semibold ${badge.cls}`}>{badge.text}</span>}
                          {c.weddingId && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-orangebrand-soft text-orangebrand-dark" title={weddingName(c.weddingId)}>
                              <Heart className="w-2.5 h-2.5" aria-hidden /> {c.weddingRole || 'Wedding'}
                            </span>
                          )}
                          {c.fabricCode && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-jungle-soft text-jungle" title={`${fabricName(c.fabricCode)}${c.fabricDeductedAt ? ' (taken from stock)' : ''}`}>
                              <Scissors className="w-2.5 h-2.5" aria-hidden /> {c.fabricMeters} m {c.fabricCode}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <select
                            value={c.assignedTo ?? ''}
                            onChange={(e) => void assign(c, e.target.value)}
                            aria-label={`Tailor for ${c.name}`}
                            className="flex-1 min-w-0 px-2 py-1 rounded-lg border border-slate-200 text-[11px] bg-white text-ink"
                          >
                            <option value="">No tailor</option>
                            {tailors.map((t) => (
                              <option key={t}>{t}</option>
                            ))}
                          </select>
                          <button type="button" onClick={() => void move(c, -1)} disabled={si === 0 || busy !== null} className="p-1 rounded-lg border border-slate-200 text-slateink hover:text-ink disabled:opacity-30" aria-label={`Move ${c.name} back to ${ORDER_STAGES[si - 1] ?? ''}`}>
                            <ChevronLeft className="w-3.5 h-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            onClick={() => void move(c, 1)}
                            disabled={si === ORDER_STAGES.length - 1 || busy !== null}
                            className="p-1 rounded-lg bg-jungle text-white hover:bg-jungle-dark disabled:opacity-30"
                            aria-label={`Move ${c.name} to ${ORDER_STAGES[si + 1] ?? ''}`}
                            title={ORDER_STAGES[si + 1] ? `Move to ${ORDER_STAGES[si + 1]}` : undefined}
                          >
                            <ChevronRight className="w-3.5 h-3.5" aria-hidden />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                  {all.length === 0 && <li className="text-[11px] text-slateink text-center py-6">Nothing here</li>}
                  {all.length > list.length && <li className="text-[11px] text-slateink text-center py-1">+{all.length - list.length} older, see Clients</li>}
                </ul>
              </div>
            );
          })}
        </div>
      </RemoteGate>

      <ClientFormModal open={editing !== null} client={editing} onClose={() => setEditing(null)} />
    </section>
  );
}
