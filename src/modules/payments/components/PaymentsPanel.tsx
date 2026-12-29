'use client';

import { Printer } from 'lucide-react';
import { useContact } from '@/modules/content';
import { balanceOf, clientsRemote } from '@/modules/measurements';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { StatTile } from '@/shared/components/ui/StatTile';
import { fmtKES } from '@/shared/lib/format';
import { useRemote } from '@/shared/lib/use-store';
import { isMpesaCode, paymentTotals, printReceipt, receivedPaymentsRemote } from '../services/payments.service';

/** Payments tab: per-order balances, M-Pesa codes and printable KES receipts. */
export function PaymentsPanel() {
  const remote = useRemote(clientsRemote);
  const contact = useContact();
  const clients = remote.data;
  const totals = paymentTotals(clients);

  return (
    <section className="space-y-4">
      <RemoteGate state={remote} name="Orders">
      <div className="grid sm:grid-cols-3 gap-4">
        <StatTile label="Collected Revenue" value={fmtKES(totals.collected)} />
        <StatTile label="Pending Balance" value={fmtKES(totals.pending)} tone="orange" />
        <StatTile label="Fully Paid Orders" value={`${totals.fullyPaid} / ${clients.length}`} tone="ink" />
      </div>
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto soft-card-shadow">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead className="bg-alabaster border-b border-slate-200 text-[11px] font-semibold text-slateink">
            <tr>
              <th className="px-5 py-3">Order</th>
              <th className="px-5 py-3">M-Pesa Code</th>
              <th className="px-5 py-3 text-right">Total</th>
              <th className="px-5 py-3 text-right">Paid</th>
              <th className="px-5 py-3 text-right">Balance</th>
              <th className="px-5 py-3 text-right">Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {clients.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slateink">
                  No orders yet. Add one under Clients &amp; Measurements.
                </td>
              </tr>
            )}
            {clients.map((c) => {
              const bal = balanceOf(c);
              return (
                <tr className="hover:bg-alabaster/70 transition-colors" key={c.id}>
                  <td className="px-5 py-3">
                    <div className="font-bold text-ink">{c.name}</div>
                    <div className="text-[10px] text-slateink">
                      {c.id} • {c.order}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    {c.mpesa ? (
                      <span className={`font-mono font-bold ${isMpesaCode(c.mpesa) ? 'text-jungle' : 'text-coral'}`} title={isMpesaCode(c.mpesa) ? undefined : 'Not a 10-character M-Pesa code'}>
                        {c.mpesa}
                      </span>
                    ) : (
                      <span className="text-slateink">Cash / none</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">{fmtKES(c.total)}</td>
                  <td className="px-5 py-3 text-right text-jungle font-bold">{fmtKES(c.paid)}</td>
                  <td className={`px-5 py-3 text-right font-bold ${bal > 0 ? 'text-orangebrand' : 'text-jungle'}`}>{fmtKES(bal)}</td>
                  <td className="px-5 py-3 text-right">
                    <button type="button" onClick={() => printReceipt(c, contact)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orangebrand-soft text-orangebrand font-bold">
                      <Printer className="w-3 h-3" /> Receipt
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      </RemoteGate>
      <ReceivedPayments />
    </section>
  );
}

/** Payments that arrived through the M-Pesa callback (/api/mpesa/callback). */
function ReceivedPayments() {
  const remote = useRemote(receivedPaymentsRemote);
  return (
    <div className="bg-white border border-slate-200 rounded-3xl soft-card-shadow overflow-x-auto">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <h3 className="text-sm font-bold text-jungle">Received M-Pesa Payments</h3>
        <button type="button" onClick={() => void remote.refresh()} className="px-3 py-1 rounded-full bg-mist text-[10px] font-semibold">
          Refresh
        </button>
      </div>
      <RemoteGate state={remote} name="M-Pesa payments">
        {remote.data.length === 0 ? (
          <p className="p-6 text-center text-xs text-slateink">No M-Pesa callbacks received yet.</p>
        ) : (
          <table className="w-full text-left border-collapse min-w-[600px] text-xs">
            <thead className="bg-alabaster border-b border-slate-200 text-[11px] font-semibold text-slateink">
              <tr>
                <th className="px-5 py-3">Received</th>
                <th className="px-5 py-3">Receipt</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {remote.data.map((p) => (
                <tr className="hover:bg-alabaster/70 transition-colors" key={p.id}>
                  <td className="px-5 py-3">{new Date(p.createdAt).toLocaleString('en-KE')}</td>
                  <td className="px-5 py-3 font-mono font-bold">{p.receiptNumber ?? '-'}</td>
                  <td className="px-5 py-3">{p.phone ?? '-'}</td>
                  <td className="px-5 py-3 text-right font-bold">{p.amount === null ? '-' : fmtKES(p.amount)}</td>
                  <td className={`px-5 py-3 text-right font-bold ${p.status === 'success' ? 'text-jungle' : 'text-coral'}`}>
                    {p.status === 'success' ? 'Paid' : p.resultDesc || 'Failed'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </RemoteGate>
    </div>
  );
}
