'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from '@/shared/components/ui/Modal';
import { fmtKES } from '@/shared/lib/format';
import { showToast } from '@/shared/lib/toast';
import { deleteOrder, orderDeletionImpact, type DeletionImpact } from '../services/measurements.service';
import type { ClientRecord } from '../types';

/** "Delete this order?" with what goes with it (payments, measurements) and the fabric choice. */
export function DeleteOrderDialog({ order, onClose, onDeleted }: { order: ClientRecord | null; onClose: () => void; onDeleted?: () => void }) {
  return (
    <Modal open={order !== null} onClose={onClose} label="Delete order" className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl">
      {order && <Confirm key={order.id} order={order} onClose={onClose} onDeleted={onDeleted} />}
    </Modal>
  );
}

function Confirm({ order, onClose, onDeleted }: { order: ClientRecord; onClose: () => void; onDeleted?: () => void }) {
  const [impact, setImpact] = useState<DeletionImpact | null>(null);
  const [error, setError] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [returnFabric, setReturnFabric] = useState(false);
  const [busy, setBusy] = useState(false);
  const fabricTaken = !!order.fabricDeductedAt && !!order.fabricCode && (order.fabricMeters ?? 0) > 0;

  useEffect(() => {
    void orderDeletionImpact(order.id).then((r) => (r.ok ? setImpact(r.data) : setError(r.error)));
  }, [order.id]);

  const hasPayments = (impact?.payments ?? 0) > 0;
  const canDelete = !!impact && (!hasPayments || understood) && !busy;

  const confirm = async () => {
    setBusy(true);
    const r = await deleteOrder(order, { returnFabric: fabricTaken && returnFabric });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    const fabricNote = fabricTaken && returnFabric ? (r.data.fabricReturned ? ` ${order.fabricMeters} m of ${order.fabricCode} put back in stock.` : ' The fabric could not be put back; adjust it in Fabric inventory.') : '';
    showToast(`Order ${order.id} deleted.${fabricNote}`);
    onClose();
    onDeleted?.();
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <div className="w-10 h-10 shrink-0 rounded-full bg-coral-soft text-coral flex items-center justify-center">
          <AlertTriangle className="w-5 h-5" aria-hidden />
        </div>
        <div>
          <h3 className="text-lg font-bold text-ink">Delete this order?</h3>
          <p className="text-xs text-slateink">
            {order.id} · {order.name} · {order.order}
          </p>
        </div>
      </div>

      <ul className="text-xs text-ink space-y-1.5 list-disc pl-5">
        <li>The order and its {Object.keys(order.measurements ?? {}).length} measurements are removed for good.</li>
        {impact === null && !error && <li className="text-slateink">Checking payments…</li>}
        {impact && hasPayments && (
          <li>
            Its <strong>{impact.payments} {impact.payments === 1 ? 'payment' : 'payments'} ({fmtKES(impact.paidTotal)})</strong> are deleted too, so they leave the Payments tab and the Reports totals.
          </li>
        )}
        {impact && !hasPayments && <li>No payments were recorded on it.</li>}
        {order.weddingId && <li>It is taken out of wedding {order.weddingId}.</li>}
      </ul>

      {fabricTaken && (
        <label className="flex items-start gap-2 text-xs text-ink rounded-xl bg-mist p-3">
          <input type="checkbox" checked={returnFabric} onChange={(e) => setReturnFabric(e.target.checked)} className="mt-0.5 accent-jungle" />
          <span>
            Put the {order.fabricMeters} m of {order.fabricCode} back in stock
            <span className="block text-[10px] text-slateink">Leave unticked if the fabric has already been cut.</span>
          </span>
        </label>
      )}

      {hasPayments && (
        <label className="flex items-start gap-2 text-xs text-ink">
          <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="mt-0.5 accent-coral" />
          I understand the payment history for this order will be deleted.
        </label>
      )}

      {error && <div className="px-4 py-2.5 rounded-xl bg-coral-soft text-coral text-xs font-bold">{error}</div>}

      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-full border border-slate-300 text-xs font-bold">
          Keep order
        </button>
        <button type="button" onClick={() => void confirm()} disabled={!canDelete} className="px-5 py-2 rounded-full bg-coral text-white text-xs font-bold disabled:opacity-50">
          {busy ? 'Deleting…' : 'Delete order'}
        </button>
      </div>
    </div>
  );
}
