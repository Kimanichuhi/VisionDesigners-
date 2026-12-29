'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { whatsappUrl } from '@/modules/notifications';
import { fmtKES } from '@/shared/lib/format';
import { formatMeasurement, unitLabel, type Unit } from '@/shared/lib/units';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { useRemote } from '@/shared/lib/use-store';
import { balanceOf, clientsRemote, filterClients, printMeasurementSheet } from '../services/measurements.service';
import type { ClientRecord } from '../types';
import { ClientFormModal } from './ClientFormModal';
import { DeleteOrderDialog } from './DeleteOrderDialog';

/** Clients & Measurements tab: search, inch/cm toggle, table, add/edit modal, print sheet, WhatsApp. */
export function ClientsManager() {
  const remote = useRemote(clientsRemote);
  const clients = remote.data;
  const [query, setQuery] = useState('');
  const [unit, setUnit] = useState<Unit>('in');
  const [editing, setEditing] = useState<ClientRecord | null>(null);
  const [deleting, setDeleting] = useState<ClientRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const list = filterClients(clients, query);

  const openModal = (client: ClientRecord | null) => {
    setEditing(client);
    setModalOpen(true);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            placeholder="Search clients..."
            aria-label="Search clients"
            className="px-4 py-2 rounded-full border border-slate-300 text-xs bg-white focus:border-jungle focus:outline-none"
          />
          <button type="button" onClick={() => setUnit((u) => (u === 'in' ? 'cm' : 'in'))} className="px-4 py-2 rounded-full border border-jungle text-jungle text-xs font-semibold">
            Unit: {unitLabel(unit)}
          </button>
        </div>
        <button type="button" onClick={() => openModal(null)} className="px-5 py-2.5 rounded-full bg-orangebrand text-white text-xs font-semibold inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Add client / order
        </button>
      </div>

      <RemoteGate state={remote} name="Clients">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto soft-card-shadow">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead className="bg-alabaster border-b border-slate-200 text-[11px] font-semibold text-slateink">
            <tr>
              <th className="px-5 py-3">Client</th>
              <th className="px-5 py-3">Order</th>
              <th className="px-5 py-3">Chest / Waist</th>
              <th className="px-5 py-3 text-right">Balance (KES)</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {list.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slateink">
                  No matching clients.
                </td>
              </tr>
            )}
            {list.map((c) => {
              const bal = balanceOf(c);
              const waText = `Hello ${c.name}, this is Vision Designers Ol Kalou regarding your order ${c.id} (${c.order}). Status: ${c.status}. Balance due: ${fmtKES(bal)}.`;
              return (
                <tr className="hover:bg-alabaster/70 transition-colors" key={c.id}>
                  <td className="px-5 py-3">
                    <div className="font-bold text-ink">{c.name}</div>
                    <div className="text-[10px] text-slateink">
                      {c.phone} • {c.id}
                      {c.mpesa ? ` • ${c.mpesa}` : ''}
                    </div>
                  </td>
                  <td className="px-5 py-3">{c.order}</td>
                  <td className="px-5 py-3">
                    {formatMeasurement(c.measurements?.Chest, unit)} / {formatMeasurement(c.measurements?.Waist, unit)}
                  </td>
                  <td className={`px-5 py-3 text-right font-bold ${bal > 0 ? 'text-orangebrand' : 'text-jungle'}`}>{fmtKES(bal)}</td>
                  <td className="px-5 py-3">
                    <span className="px-2.5 py-1 rounded-full bg-jungle-soft text-jungle text-[10px] font-semibold">{c.status}</span>
                  </td>
                  <td className="px-5 py-3 text-right whitespace-nowrap space-x-1">
                    <button type="button" onClick={() => openModal(c)} className="px-2.5 py-1 rounded-lg bg-mist font-bold">
                      Edit
                    </button>
                    <button type="button" onClick={() => printMeasurementSheet(c, unit)} className="px-2.5 py-1 rounded-lg bg-jungle-soft text-jungle font-bold">
                      Measure
                    </button>
                    <a href={whatsappUrl(c.phone, waText)} target="_blank" rel="noopener noreferrer" className="inline-block px-2.5 py-1 rounded-lg bg-jungle text-white font-bold">
                      WA
                    </a>
                    <button type="button" onClick={() => setDeleting(c)} className="inline-flex align-middle p-1.5 rounded-lg text-slateink hover:bg-coral-soft hover:text-coral" aria-label={`Delete ${c.name}'s order`} title="Delete order">
                      <Trash2 className="w-3.5 h-3.5" aria-hidden />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      </RemoteGate>

      <ClientFormModal open={modalOpen} client={editing} onClose={() => setModalOpen(false)} />
      <DeleteOrderDialog order={deleting} onClose={() => setDeleting(null)} />
    </section>
  );
}
