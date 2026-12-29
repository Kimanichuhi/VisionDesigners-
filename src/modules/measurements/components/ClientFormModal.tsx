'use client';

import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { Modal } from '@/shared/components/ui/Modal';
import { showToast } from '@/shared/lib/toast';
import { announceStageChange, saveClient } from '../services/measurements.service';
import { MEASUREMENT_FIELDS, ORDER_STAGES, type ClientRecord, type Measurements, type OrderStage } from '../types';

interface ClientFormModalProps {
  open: boolean;
  /** Record to edit; null to add a new client. */
  client: ClientRecord | null;
  onClose: () => void;
}

const input = 'px-3 py-2 rounded-xl border border-slate-300 text-xs';

export function ClientFormModal({ open, client, onClose }: ClientFormModalProps) {
  return (
    <Modal open={open} onClose={onClose} label="Client and tailoring measurements" dismissOnBackdrop={false} className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
      {/* Keyed so the form state resets whenever a different client is opened. */}
      {open && <ClientForm key={client?.id ?? 'new'} client={client} onClose={onClose} />}
    </Modal>
  );
}

function ClientForm({ client, onClose }: { client: ClientRecord | null; onClose: () => void }) {
  const [form, setForm] = useState({
    name: client?.name ?? '',
    phone: client?.phone ?? '',
    order: client?.order ?? '',
    total: String(client?.total ?? 18500),
    paid: String(client?.paid ?? 0),
    status: (client?.status ?? 'Measured') as OrderStage,
    mpesa: client?.mpesa ?? '',
    due: client?.due ?? '',
  });
  const [measurements, setMeasurements] = useState<Record<string, string>>(() =>
    Object.fromEntries(MEASUREMENT_FIELDS.map((f) => [f, client?.measurements?.[f] !== undefined ? String(client.measurements[f]) : ''])),
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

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
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    showToast(`Saved ${result.data.name}'s record.`);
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
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-full border border-slate-300 text-xs font-bold">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="px-6 py-2 rounded-full bg-jungle text-white text-xs font-semibold disabled:opacity-60">
            {saving ? 'Saving…' : 'Save record'}
          </button>
        </div>
      </form>
    </>
  );
}
