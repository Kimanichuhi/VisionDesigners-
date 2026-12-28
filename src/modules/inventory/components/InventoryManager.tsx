'use client';

import { useState, type FormEvent } from 'react';
import { fmtKES } from '@/shared/lib/format';
import { showToast } from '@/shared/lib/toast';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { useRemote } from '@/shared/lib/use-store';
import { addFabricRoll, adjustFabricStock, fabricsRemote, isLowStock } from '../services/inventory.service';
import { FABRIC_TYPES, type FabricType } from '../types';

const field = 'px-3 py-2 rounded-xl border border-slate-300 text-xs';
const EMPTY = { code: '', name: '', type: 'Wool' as FabricType, color: '', meters: '', price: '' };

/** Fabric Inventory tab: add rolls, adjust stock, low-stock alerts. */
export function InventoryManager() {
  const remote = useRemote(fabricsRemote);
  const fabrics = remote.data;
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const adjust = async (code: string, delta: number) => {
    const r = await adjustFabricStock(code, delta);
    if (!r.ok) showToast(r.error);
  };
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const result = await addFabricRoll({ ...form, meters: Number(form.meters || 0), price: Number(form.price || 0) });
    setSaving(false);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    setForm(EMPTY);
    showToast('Fabric roll added.');
  };

  const lowCount = fabrics.filter(isLowStock).length;

  return (
    <section className="space-y-4">
      {lowCount > 0 && (
        <div role="status" className="px-4 py-3 rounded-2xl bg-orangebrand-soft text-orangebrand text-xs font-bold">
          {lowCount} fabric roll{lowCount === 1 ? ' is' : 's are'} running low. Reorder before the next cutting day.
        </div>
      )}
      <form onSubmit={submit} className="bg-white border border-slate-200 rounded-3xl p-5 grid sm:grid-cols-6 gap-3 items-end">
        <input value={form.code} onChange={set('code')} required placeholder="Code (FAB-005)" aria-label="Fabric code" className={field} />
        <input value={form.name} onChange={set('name')} required placeholder="Fabric Name" aria-label="Fabric name" className={field} />
        <select value={form.type} onChange={set('type')} aria-label="Fabric type" className={`${field} bg-white`}>
          {FABRIC_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <input value={form.color} onChange={set('color')} required placeholder="Color" aria-label="Color" className={field} />
        <input value={form.meters} onChange={set('meters')} type="number" step="0.5" min="0" required placeholder="Meters" aria-label="Meters" className={field} />
        <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-jungle text-white text-xs font-semibold lowercase disabled:opacity-60">
          {saving ? 'Adding…' : 'Add Roll'}
        </button>
        <input value={form.price} onChange={set('price')} type="number" min="0" required placeholder="KES / Meter" aria-label="KES per meter" className={`${field} sm:col-span-2`} />
      </form>
      <RemoteGate state={remote} name="Fabric inventory">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto soft-card-shadow">
        <table className="w-full text-left border-collapse min-w-[650px]">
          <thead className="bg-alabaster border-b border-slate-200 text-[11px] font-semibold lowercase text-slateink">
            <tr>
              <th className="px-5 py-3">Roll</th>
              <th className="px-5 py-3">Type / Color</th>
              <th className="px-5 py-3">Stock</th>
              <th className="px-5 py-3 text-right">KES/m</th>
              <th className="px-5 py-3 text-right">Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {fabrics.map((f) => (
              <tr className="hover:bg-alabaster/70 transition-colors" key={f.code}>
                <td className="px-5 py-3">
                  <div className="font-bold">{f.name}</div>
                  <div className="text-[10px] text-slateink">{f.code}</div>
                </td>
                <td className="px-5 py-3">
                  {f.type} • {f.color}
                </td>
                <td className="px-5 py-3 font-bold">
                  {f.meters} m
                  {isLowStock(f) && <span className="ml-2 px-2 py-0.5 rounded-full bg-orangebrand-soft text-orangebrand text-[10px] lowercase">Low</span>}
                </td>
                <td className="px-5 py-3 text-right">{fmtKES(f.price)}</td>
                <td className="px-5 py-3 text-right whitespace-nowrap space-x-1">
                  <button type="button" onClick={() => void adjust(f.code, -1)} className="px-2 py-1 rounded bg-mist font-bold">
                    -1m
                  </button>
                  <button type="button" onClick={() => void adjust(f.code, 2)} className="px-2 py-1 rounded bg-jungle-soft text-jungle font-bold">
                    +2m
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
