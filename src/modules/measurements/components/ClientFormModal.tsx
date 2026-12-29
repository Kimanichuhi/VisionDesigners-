'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import { fabricsRemote } from '@/modules/inventory';
import { Modal } from '@/shared/components/ui/Modal';
import { fmtShortDate } from '@/shared/lib/format';
import { showToast } from '@/shared/lib/toast';
import { useRemote } from '@/shared/lib/use-store';
import { loadOrderOptions, type OrderOptions } from '../services/options.service';
import { DeleteOrderDialog } from './DeleteOrderDialog';
import { announceStageChange, saveClient } from '../services/measurements.service';
import { MEASUREMENT_FIELDS, ORDER_STAGES, type ClientRecord, type Measurements, type OrderStage } from '../types';

interface ClientFormModalProps {
  open: boolean;
  /** Record to edit; null to add a new client. */
  client: ClientRecord | null;
  onClose: () => void;
  /** Starting values for a new record, e.g. the wedding a new member belongs to. */
  preset?: Partial<ClientRecord>;
}

/** undefined (leave the column alone) when the value is empty and was empty before. */
function keep<T>(value: T, before: T | undefined, empty: T): T | undefined {
  return value === empty && (before ?? empty) === empty ? undefined : value;
}

const input = 'px-3 py-2 rounded-xl border border-slate-300 text-xs';

export function ClientFormModal({ open, client, onClose, preset }: ClientFormModalProps) {
  return (
    <Modal open={open} onClose={onClose} label="Client and tailoring measurements" dismissOnBackdrop={false} className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
      {/* Keyed so the form state resets whenever a different client is opened. */}
      {open && <ClientForm key={client?.id ?? 'new'} client={client} preset={preset} onClose={onClose} />}
    </Modal>
  );
}

function ClientForm({ client, onClose, preset }: { client: ClientRecord | null; onClose: () => void; preset?: Partial<ClientRecord> }) {
  const base = client ?? preset;
  const fabrics = useRemote(fabricsRemote);
  const [options, setOptions] = useState<OrderOptions>({ weddings: [], tailors: [] });
  useEffect(() => {
    void loadOrderOptions().then(setOptions);
  }, []);
  const [form, setForm] = useState({
    name: client?.name ?? '',
    phone: client?.phone ?? '',
    order: client?.order ?? '',
    total: String(base?.total ?? 18500),
    paid: String(client?.paid ?? 0),
    status: (client?.status ?? 'Measured') as OrderStage,
    mpesa: client?.mpesa ?? '',
    due: client?.due ?? '',
    weddingId: base?.weddingId ?? '',
    weddingRole: base?.weddingRole ?? '',
    assignedTo: base?.assignedTo ?? '',
    fabricCode: base?.fabricCode ?? '',
    fabricMeters: base?.fabricMeters ? String(base.fabricMeters) : '',
  });
  const [measurements, setMeasurements] = useState<Record<string, string>>(() =>
    Object.fromEntries(MEASUREMENT_FIELDS.map((f) => [f, client?.measurements?.[f] !== undefined ? String(client.measurements[f]) : ''])),
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const m: Measurements = {};
    for (const f of MEASUREMENT_FIELDS) {
      if (measurements[f] !== '') m[f] = Number(measurements[f]);
    }
    setSaving(true);
    const result = await saveClient({
      id: client?.id,
      name: form.name,
      phone: form.phone,
      order: form.order,
      total: Number(form.total || 0),
      paid: Number(form.paid || 0),
      status: form.status,
      mpesa: form.mpesa,
      due: form.due,
      measurements: m,
      // Only send the workshop/wedding fields when used, so plain edits work on databases without them.
      weddingId: keep(form.weddingId || null, client?.weddingId ?? null, null),
      weddingRole: keep(form.weddingId ? form.weddingRole : '', client?.weddingRole, ''),
      assignedTo: keep(form.assignedTo, client?.assignedTo, ''),
      fabricCode: keep(form.fabricCode || null, client?.fabricCode ?? null, null),
      fabricMeters: keep(form.fabricCode ? Number(form.fabricMeters || 0) : 0, client?.fabricMeters, 0),
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    showToast(`Saved ${result.data.name}'s record.`);
    if (result.data.fabricDeductedAt && !client?.fabricDeductedAt) void fabricsRemote.refresh();
    void announceStageChange(result.data.id, client?.status, result.data.status);
    onClose();
  };

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold text-jungle">Client &amp; Tailoring Measurements</h3>
        <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-mist" aria-label="Close">
          <X className="w-4 h-4" />
        </button>
      </div>
      <form onSubmit={submit} className="space-y-4">
        {error && <div className="px-4 py-2.5 rounded-xl bg-coral-soft text-coral text-xs font-bold">{error}</div>}
        <div className="grid sm:grid-cols-3 gap-3">
          <input value={form.name} onChange={set('name')} required placeholder="Full Name *" aria-label="Full name" className={input} />
          <input value={form.phone} onChange={set('phone')} required placeholder="Phone *" aria-label="Phone" className={input} />
          <input value={form.order} onChange={set('order')} required placeholder="Suit / Order Description *" aria-label="Order description" className={input} />
          <input value={form.total} onChange={set('total')} type="number" min="0" required placeholder="Total KES" aria-label="Total KES" className={input} />
          <input value={form.paid} onChange={set('paid')} type="number" min="0" required placeholder="Paid KES" aria-label="Paid KES" className={input} />
          <select value={form.status} onChange={set('status')} aria-label="Order status" className={`${input} bg-white`}>
            {ORDER_STAGES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <input value={form.mpesa} onChange={set('mpesa')} placeholder="M-Pesa Code (e.g. SJL48K9M2P)" aria-label="M-Pesa code" className={`${input} sm:col-span-2`} />
          <input value={form.due} onChange={set('due')} type="date" title="Expected Due Date" aria-label="Expected due date" className={input} />
        </div>
        <div className="border-t border-slate-200 pt-3">
          <div className="text-xs font-semibold text-orangebrand mb-2">Workshop and group order</div>
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="text-[10px] font-semibold text-slateink">
              Tailor
              <select value={form.assignedTo} onChange={set('assignedTo')} className={`${input} w-full mt-0.5 bg-white text-ink`}>
                <option value="">Not assigned</option>
                {[...new Set([...options.tailors, form.assignedTo].filter(Boolean))].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              {options.tailors.length === 0 && <span className="block font-normal mt-1">Add tailor names in the Website tab.</span>}
            </label>
            <label className="text-[10px] font-semibold text-slateink">
              Fabric roll
              <select value={form.fabricCode} onChange={set('fabricCode')} disabled={!!client?.fabricDeductedAt} className={`${input} w-full mt-0.5 bg-white text-ink disabled:bg-mist`}>
                <option value="">None chosen</option>
                {fabrics.data.map((f) => (
                  <option key={f.code} value={f.code}>
                    {f.code} · {f.name} ({f.meters} m left)
                  </option>
                ))}
                {form.fabricCode && !fabrics.data.some((f) => f.code === form.fabricCode) && <option value={form.fabricCode}>{form.fabricCode}</option>}
              </select>
            </label>
            <label className="text-[10px] font-semibold text-slateink">
              Metres needed
              <input value={form.fabricMeters} onChange={set('fabricMeters')} type="number" step="0.25" min="0" max="50" disabled={!form.fabricCode || !!client?.fabricDeductedAt} placeholder="e.g. 3.5" className={`${input} w-full mt-0.5 text-ink disabled:bg-mist`} />
            </label>
            <p className="sm:col-span-3 text-[10px] text-slateink -mt-1">
              {client?.fabricDeductedAt
                ? `${client.fabricMeters} m of ${client.fabricCode} was taken off the stock on ${fmtShortDate(client.fabricDeductedAt.slice(0, 10))}.`
                : 'The metres come off the fabric stock automatically when the order moves past “Measured”.'}
            </p>
            <label className="text-[10px] font-semibold text-slateink">
              Wedding group
              <select value={form.weddingId} onChange={set('weddingId')} className={`${input} w-full mt-0.5 bg-white text-ink`}>
                <option value="">Not part of a wedding</option>
                {options.weddings.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.id} · {w.title}
                  </option>
                ))}
                {form.weddingId && !options.weddings.some((w) => w.id === form.weddingId) && <option value={form.weddingId}>{form.weddingId}</option>}
              </select>
            </label>
            <label className="text-[10px] font-semibold text-slateink">
              Role in the wedding
              <input value={form.weddingRole} onChange={set('weddingRole')} list="wedding-roles" disabled={!form.weddingId} placeholder="Groom, Best man…" className={`${input} w-full mt-0.5 text-ink disabled:bg-mist`} />
              <datalist id="wedding-roles">
                {['Groom', 'Best man', 'Groomsman', 'Father of the groom', 'Page boy'].map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </label>
          </div>
        </div>
        <div className="border-t border-slate-200 pt-3">
          <div className="text-xs font-semibold text-orangebrand mb-2">22 tailoring measurements (stored in inches)</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {MEASUREMENT_FIELDS.map((f) => (
              <label key={f} className="text-[10px] font-semibold text-slateink">
                {f}
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  value={measurements[f]}
                  onChange={(e) => setMeasurements((m) => ({ ...m, [f]: e.target.value }))}
                  className="w-full mt-0.5 px-2 py-1.5 rounded-lg border border-slate-300 text-xs text-ink"
                />
              </label>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
          {client && (
            <button type="button" onClick={() => setDeleting(true)} className="mr-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-coral hover:bg-coral-soft">
              <Trash2 className="w-3.5 h-3.5" aria-hidden /> Delete order
            </button>
          )}
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-full border border-slate-300 text-xs font-bold">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="px-6 py-2 rounded-full bg-jungle text-white text-xs font-semibold disabled:opacity-60">
            {saving ? 'Saving…' : 'Save record'}
          </button>
        </div>
      </form>
      <DeleteOrderDialog order={deleting ? client : null} onClose={() => setDeleting(false)} onDeleted={onClose} />
    </>
  );
}
