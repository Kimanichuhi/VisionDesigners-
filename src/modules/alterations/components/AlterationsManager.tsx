'use client';

import { useState, type FormEvent } from 'react';
import { fmtKES } from '@/shared/lib/format';
import { showToast } from '@/shared/lib/toast';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { useRemote } from '@/shared/lib/use-store';
import { addAlterationTicket, alterationsRemote, cycleAlterationStatus } from '../services/alterations.service';
import { ALTERATION_TYPES, type AlterationTicket, type AlterationType } from '../types';

const field = 'px-3 py-2 rounded-xl border border-slate-300 text-xs';
const EMPTY = { client: '', garment: '', type: 'Hemming' as AlterationType, due: '', fee: '' };

/** Alterations tab: log repair / alteration tickets and move them through their statuses. */
export function AlterationsManager() {
  const remote = useRemote(alterationsRemote);
  const tickets = remote.data;
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const cycle = async (t: AlterationTicket) => {
    const r = await cycleAlterationStatus(t);
    if (!r.ok) showToast(r.error);
  };
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const result = await addAlterationTicket({ ...form, fee: Number(form.fee || 0) });
    setSaving(false);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    setForm(EMPTY);
    showToast('Alteration ticket logged.');
  };

  return (
    <section className="space-y-4">
      <form onSubmit={submit} className="bg-white border border-slate-200 rounded-3xl p-5 grid sm:grid-cols-6 gap-3 items-end">
        <input value={form.client} onChange={set('client')} required placeholder="Client Name" aria-label="Client name" className={field} />
        <input value={form.garment} onChange={set('garment')} required placeholder="Garment" aria-label="Garment" className={field} />
        <select value={form.type} onChange={set('type')} aria-label="Alteration type" className={`${field} bg-white`}>
          {ALTERATION_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <input value={form.due} onChange={set('due')} type="date" aria-label="Due date" className={field} />
        <input value={form.fee} onChange={set('fee')} type="number" min="0" required placeholder="Fee (KES)" aria-label="Fee in KES" className={field} />
        <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-orangebrand text-white text-xs font-semibold lowercase disabled:opacity-60">
          {saving ? 'Adding…' : 'Add Ticket'}
        </button>
      </form>
      <RemoteGate state={remote} name="Alterations">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto soft-card-shadow">
        <table className="w-full text-left border-collapse min-w-[650px]">
          <thead className="bg-alabaster border-b border-slate-200 text-[11px] font-semibold lowercase text-slateink">
            <tr>
              <th className="px-5 py-3">Client / ID</th>
              <th className="px-5 py-3">Garment / Task</th>
              <th className="px-5 py-3">Due</th>
              <th className="px-5 py-3 text-right">Fee</th>
              <th className="px-5 py-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {tickets.map((a) => (
              <tr className="hover:bg-alabaster/70 transition-colors" key={a.id}>
                <td className="px-5 py-3">
                  <div className="font-bold">{a.client}</div>
                  <div className="text-[10px] text-slateink">{a.id}</div>
                </td>
                <td className="px-5 py-3">
                  {a.garment} • {a.type}
                </td>
                <td className="px-5 py-3">{a.due || 'TBD'}</td>
                <td className="px-5 py-3 text-right font-bold">{fmtKES(a.fee)}</td>
                <td className="px-5 py-3 text-right">
                  <button type="button" onClick={() => void cycle(a)} className="px-3 py-1 rounded-full bg-jungle-soft text-jungle text-[10px] font-semibold lowercase">
                    {a.status}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </RemoteGate>
    </section>
  );
}
