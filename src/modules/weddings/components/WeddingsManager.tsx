'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { CalendarHeart, MessageCircle, Pencil, Plus, Trash2, UserPlus, Users, X } from 'lucide-react';
import { balanceOf, ClientFormModal, clientsRemote, type ClientRecord } from '@/modules/measurements';
import { whatsappUrl } from '@/modules/notifications';
import { PAYMENT_METHODS, type PaymentMethod } from '@/modules/payments';
import { Modal } from '@/shared/components/ui/Modal';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { daysUntil, fmtKES, fmtShortDate } from '@/shared/lib/format';
import { showToast } from '@/shared/lib/toast';
import { useRemote } from '@/shared/lib/use-store';
import { deleteWedding, discounted, membersOf, recordGroupPayment, saveWedding, weddingsRemote, weddingTotals } from '../services/weddings.service';
import { WEDDING_STATUSES, type Wedding, type WeddingInput } from '../types';

const field = 'w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:border-jungle focus:outline-none';

const STATUS_STYLE: Record<Wedding['status'], string> = {
  Planning: 'bg-orangebrand-soft text-orangebrand-dark',
  'In Progress': 'bg-jungle-soft text-jungle',
  Completed: 'bg-mist text-slateink',
};

const ROLE_ORDER = ['groom', 'best man', 'father of the groom', 'groomsman'];
const roleRank = (role = '') => {
  const i = ROLE_ORDER.indexOf(role.trim().toLowerCase());
  return i === -1 ? ROLE_ORDER.length : i;
};

function countdown(date: string | null): string {
  const d = daysUntil(date);
  if (d === null) return 'No date yet';
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  return d > 0 ? `In ${d} days` : `${-d} days ago`;
}

/** Weddings tab: a groom and his party as one group order, with one shared balance. */
export function WeddingsManager() {
  const weddings = useRemote(weddingsRemote);
  const clients = useRemote(clientsRemote);
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<Wedding | 'new' | null>(null);
  const [showDone, setShowDone] = useState(false);

  const visible = weddings.data.filter((w) => showDone || w.status !== 'Completed');
  const current = weddings.data.find((w) => w.id === selected) ?? visible[0] ?? null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-xs text-slateink">
          <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} className="accent-jungle" /> Show completed weddings
        </label>
        <button type="button" onClick={() => setEditing('new')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-jungle hover:bg-jungle-dark text-white text-xs font-bold">
          <Plus className="w-3.5 h-3.5" aria-hidden /> New wedding
        </button>
      </div>

      <RemoteGate state={weddings} name="Weddings">
        {visible.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center">
            <CalendarHeart className="w-8 h-8 mx-auto text-orangebrand mb-2" aria-hidden />
            <p className="text-sm font-semibold text-ink">No weddings yet</p>
            <p className="text-xs text-slateink mt-1 max-w-sm mx-auto">Create one for a groom and his party. Each person keeps their own measurements and order, and you see one shared balance.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[18rem_minmax(0,1fr)] gap-4">
            <ul className="space-y-2" aria-label="Weddings">
              {visible.map((w) => {
                const t = weddingTotals(membersOf(clients.data, w.id));
                const active = current?.id === w.id;
                return (
                  <li key={w.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(w.id)}
                      aria-current={active ? 'true' : undefined}
                      className={`w-full text-left p-3 rounded-2xl border transition ${active ? 'border-jungle bg-white soft-card-shadow' : 'border-slate-200 bg-white/60 hover:bg-white'}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-bold text-ink">{w.title}</span>
                        <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold ${STATUS_STYLE[w.status]}`}>{w.status}</span>
                      </div>
                      <div className="text-[11px] text-slateink mt-1">
                        {w.weddingDate ? fmtShortDate(w.weddingDate) : 'Date not set'} · {countdown(w.weddingDate)}
                      </div>
                      <div className="flex justify-between text-[11px] mt-2">
                        <span className="text-slateink">
                          {t.members} {t.members === 1 ? 'person' : 'people'} · {t.ready} ready
                        </span>
                        <span className={`font-semibold tabular-nums ${t.balance > 0 ? 'text-coral' : 'text-jungle'}`}>{t.members === 0 ? 'No one added' : t.balance > 0 ? `${fmtKES(t.balance)} owed` : 'Paid up'}</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
            {current && <WeddingDetail wedding={current} members={membersOf(clients.data, current.id)} onEdit={() => setEditing(current)} />}
          </div>
        )}
      </RemoteGate>

      <Modal open={editing !== null} onClose={() => setEditing(null)} label="Wedding details" dismissOnBackdrop={false} className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
        {editing !== null && (
          <WeddingForm
            key={editing === 'new' ? 'new' : editing.id}
            wedding={editing === 'new' ? null : editing}
            onClose={() => setEditing(null)}
            onSaved={(w) => {
              setSelected(w.id);
              setEditing(null);
            }}
          />
        )}
      </Modal>
    </section>
  );
}

function WeddingDetail({ wedding, members, onEdit }: { wedding: Wedding; members: ClientRecord[]; onEdit: () => void }) {
  const t = weddingTotals(members);
  const [member, setMember] = useState<ClientRecord | 'new' | null>(null);
  const [pay, setPay] = useState({ amount: '', method: 'M-Pesa' as PaymentMethod, reference: '' });
  const [paying, setPaying] = useState(false);
  const sorted = useMemo(() => [...members].sort((a, b) => roleRank(a.weddingRole) - roleRank(b.weddingRole) || a.name.localeCompare(b.name)), [members]);

  const submitPay = async (e: FormEvent) => {
    e.preventDefault();
    if (paying) return;
    setPaying(true);
    const r = await recordGroupPayment(wedding.id, Number(pay.amount), pay.method, pay.reference);
    setPaying(false);
    if (!r.ok) return showToast(r.error);
    setPay({ amount: '', method: pay.method, reference: '' });
    showToast(`Payment shared across ${r.data} ${r.data === 1 ? 'order' : 'orders'}.`);
  };

  const remove = async () => {
    if (!window.confirm(`Delete “${wedding.title}”? The ${t.members} orders stay in Clients, they just stop being grouped.`)) return;
    const r = await deleteWedding(wedding.id);
    showToast(r.ok ? 'Wedding deleted.' : r.error);
  };

  const groupText = `Hello ${wedding.contactName || ''}, an update from Vision Designers on ${wedding.title}: ${t.ready} of ${t.members} suits are ready. Balance remaining: ${fmtKES(t.balance)}.`;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl soft-card-shadow p-5 space-y-5 min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-slateink">{wedding.id}</div>
          <h2 className="text-lg font-bold text-ink">{wedding.title}</h2>
          <p className="text-xs text-slateink">
            {wedding.weddingDate ? fmtShortDate(wedding.weddingDate) : 'Date not set'} · {countdown(wedding.weddingDate)}
            {wedding.package && ` · ${wedding.package}`}
            {wedding.discountPct > 0 && ` · ${wedding.discountPct}% group discount`}
          </p>
          {(wedding.contactName || wedding.contactPhone) && (
            <p className="text-xs text-ink mt-1">
              Contact: {wedding.contactName} {wedding.contactPhone && <span className="text-slateink">({wedding.contactPhone})</span>}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          {wedding.contactPhone && (
            <a href={whatsappUrl(wedding.contactPhone, groupText)} target="_blank" rel="noopener noreferrer" className="p-2 rounded-full hover:bg-mist text-jungle" aria-label="Send an update on WhatsApp" title="Send an update on WhatsApp">
              <MessageCircle className="w-4 h-4" aria-hidden />
            </a>
          )}
          <button type="button" onClick={onEdit} className="p-2 rounded-full hover:bg-mist text-ink" aria-label="Edit wedding" title="Edit wedding">
            <Pencil className="w-4 h-4" aria-hidden />
          </button>
          <button type="button" onClick={() => void remove()} className="p-2 rounded-full hover:bg-coral-soft text-slateink hover:text-coral" aria-label="Delete wedding" title="Delete wedding">
            <Trash2 className="w-4 h-4" aria-hidden />
          </button>
        </div>
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ['People', `${t.members}`, `${t.ready} ready for pickup`],
          ['Group total', fmtKES(t.total), wedding.discountPct > 0 ? `after ${wedding.discountPct}% off` : 'all orders'],
          ['Paid', fmtKES(t.paid), t.total > 0 ? `${Math.round((t.paid / t.total) * 100)}% of total` : '—'],
          ['Balance', fmtKES(t.balance), t.balance > 0 ? 'still owed' : 'paid up'],
        ].map(([label, value, sub]) => (
          <div key={label} className="rounded-xl bg-alabaster border border-slate-100 p-3">
            <dt className="text-[11px] text-slateink">{label}</dt>
            <dd className="text-base font-bold text-ink tabular-nums">{value}</dd>
            <dd className="text-[10px] text-slateink">{sub}</dd>
          </div>
        ))}
      </dl>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-ink inline-flex items-center gap-1.5">
            <Users className="w-4 h-4 text-orangebrand" aria-hidden /> The party
          </h3>
          <button type="button" onClick={() => setMember('new')} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 text-[11px] font-semibold text-jungle hover:border-jungle">
            <UserPlus className="w-3.5 h-3.5" aria-hidden /> Add person
          </button>
        </div>
        {sorted.length === 0 ? (
          <p className="text-xs text-slateink py-4">No one added yet. Add the groom first, then the best man and groomsmen. Existing clients can be added by opening their record and choosing this wedding.</p>
        ) : (
          <div className="overflow-x-auto -mx-1">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[11px] text-slateink border-b border-slate-100">
                  <th className="py-2 px-1 font-semibold">Name</th>
                  <th className="py-2 px-1 font-semibold">Role</th>
                  <th className="py-2 px-1 font-semibold">Stage</th>
                  <th className="py-2 px-1 font-semibold">Tailor</th>
                  <th className="py-2 px-1 font-semibold text-right">Total</th>
                  <th className="py-2 px-1 font-semibold text-right">Balance</th>
                  <th className="py-2 px-1" />
                </tr>
              </thead>
              <tbody>
                {sorted.map((m) => (
                  <tr key={m.id} className="border-b border-slate-50 last:border-0">
                    <td className="py-2 px-1">
                      <div className="font-semibold text-ink">{m.name}</div>
                      <div className="text-[10px] text-slateink">
                        {m.id} · {Object.keys(m.measurements).length} measurements
                      </div>
                    </td>
                    <td className="py-2 px-1 text-ink">{m.weddingRole || '—'}</td>
                    <td className="py-2 px-1">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${m.status === 'Ready for Pickup' ? 'bg-jungle-soft text-jungle' : 'bg-mist text-ink'}`}>{m.status}</span>
                    </td>
                    <td className="py-2 px-1 text-slateink">{m.assignedTo || '—'}</td>
                    <td className="py-2 px-1 text-right tabular-nums">{fmtKES(m.total)}</td>
                    <td className={`py-2 px-1 text-right tabular-nums font-semibold ${balanceOf(m) > 0 ? 'text-coral' : 'text-jungle'}`}>{fmtKES(balanceOf(m))}</td>
                    <td className="py-2 px-1 text-right">
                      <button type="button" onClick={() => setMember(m)} className="p-1.5 rounded-full hover:bg-mist text-slateink hover:text-ink" aria-label={`Edit ${m.name}`}>
                        <Pencil className="w-3.5 h-3.5" aria-hidden />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <form onSubmit={submitPay} className="rounded-2xl border border-slate-200 p-4 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-ink">Record a group payment</h3>
          <p className="text-[11px] text-slateink">One payment for everyone. It is shared across the balances, oldest order first, and each person gets their own receipt line.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_8rem_1fr_auto] gap-2">
          <input value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value.replace(/[^\d]/g, '') })} inputMode="numeric" placeholder={`Amount (max ${fmtKES(t.balance)})`} aria-label="Amount in KES" required className={field} />
          <select value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value as PaymentMethod })} aria-label="Paid via" className={field}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <input value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} placeholder={pay.method === 'M-Pesa' ? 'M-Pesa code' : 'Reference (optional)'} aria-label="Reference" className={field} />
          <button type="submit" disabled={paying || t.balance === 0} className="px-4 py-2 rounded-full bg-jungle hover:bg-jungle-dark text-white text-xs font-bold disabled:opacity-50">
            {paying ? 'Saving…' : 'Record'}
          </button>
        </div>
      </form>

      {wedding.notes && <p className="text-xs text-slateink whitespace-pre-line border-t border-slate-100 pt-3">{wedding.notes}</p>}

      <ClientFormModal
        open={member !== null}
        client={member === 'new' ? null : member}
        preset={{ weddingId: wedding.id, weddingRole: members.length === 0 ? 'Groom' : 'Groomsman', total: wedding.discountPct > 0 ? discounted(10000, wedding.discountPct) : undefined }}
        onClose={() => setMember(null)}
      />
    </div>
  );
}

function WeddingForm({ wedding, onClose, onSaved }: { wedding: Wedding | null; onClose: () => void; onSaved: (w: Wedding) => void }) {
  const [form, setForm] = useState<WeddingInput>(
    wedding ?? { title: '', weddingDate: '', contactName: '', contactPhone: '', package: '', discountPct: 0, notes: '', status: 'Planning' },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof WeddingInput) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const r = await saveWedding({ ...form, id: wedding?.id, discountPct: Number(form.discountPct) || 0 });
    setSaving(false);
    if (!r.ok) return setError(r.error);
    showToast(wedding ? 'Wedding updated.' : `Wedding ${r.data.id} created. Now add the party.`);
    onSaved(r.data);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold text-jungle">{wedding ? 'Edit wedding' : 'New wedding'}</h3>
        <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-mist" aria-label="Close">
          <X className="w-4 h-4" />
        </button>
      </div>
      {error && <div className="px-4 py-2.5 rounded-xl bg-coral-soft text-coral text-xs font-bold">{error}</div>}
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="sm:col-span-2 text-[11px] font-semibold text-slateink">
          Name
          <input value={form.title} onChange={set('title')} required placeholder="Kamau & Wanjiru wedding" className={`${field} mt-1`} />
        </label>
        <label className="text-[11px] font-semibold text-slateink">
          Wedding date
          <input type="date" value={form.weddingDate ?? ''} onChange={set('weddingDate')} className={`${field} mt-1`} />
        </label>
        <label className="text-[11px] font-semibold text-slateink">
          Status
          <select value={form.status} onChange={set('status')} className={`${field} mt-1`}>
            {WEDDING_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="text-[11px] font-semibold text-slateink">
          Contact person
          <input value={form.contactName} onChange={set('contactName')} placeholder="Usually the groom" className={`${field} mt-1`} />
        </label>
        <label className="text-[11px] font-semibold text-slateink">
          Contact phone
          <input value={form.contactPhone} onChange={set('contactPhone')} placeholder="07…" className={`${field} mt-1`} />
        </label>
        <label className="text-[11px] font-semibold text-slateink">
          Package
          <input value={form.package} onChange={set('package')} placeholder="3-piece, navy, gold ties" className={`${field} mt-1`} />
        </label>
        <label className="text-[11px] font-semibold text-slateink">
          Group discount (%)
          <input type="number" min={0} max={50} value={form.discountPct} onChange={set('discountPct')} className={`${field} mt-1`} />
        </label>
        <label className="sm:col-span-2 text-[11px] font-semibold text-slateink">
          Notes
          <textarea value={form.notes} onChange={set('notes')} rows={3} placeholder="Colours, fitting dates, who pays…" className={`${field} mt-1`} />
        </label>
      </div>
      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-full border border-slate-300 text-xs font-bold">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="px-6 py-2 rounded-full bg-jungle text-white text-xs font-semibold disabled:opacity-60">
          {saving ? 'Saving…' : 'Save wedding'}
        </button>
      </div>
    </form>
  );
}
