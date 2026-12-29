'use client';

import { useState, type FormEvent } from 'react';
import { ChevronDown, MessageCircle, Plus, Printer, Trash2 } from 'lucide-react';
import { useContact } from '@/modules/content';
import { balanceOf, clientsRemote, type ClientRecord } from '@/modules/measurements';
import { whatsappUrl } from '@/modules/notifications';
import { Modal } from '@/shared/components/ui/Modal';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { StatTile } from '@/shared/components/ui/StatTile';
import { fmtKES } from '@/shared/lib/format';
import { showToast } from '@/shared/lib/toast';
import { useRemote } from '@/shared/lib/use-store';
import { deletePayment, ledgerRemote, PAYMENT_METHODS, printOrderReceipt, receiptWhatsAppText, recordPayment } from '../services/ledger.service';
import { isMpesaCode, paymentTotals, receivedPaymentsRemote } from '../services/payments.service';
import type { OrderPayment, PaymentMethod } from '../types';

const field = 'w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:border-jungle focus:outline-none';
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Payments tab: balances, recording payments, receipts (print / PDF / WhatsApp) and M-Pesa callbacks. */
export function PaymentsPanel() {
  const remote = useRemote(clientsRemote);
  const ledger = useRemote(ledgerRemote);
  const clients = remote.data;
  const totals = paymentTotals(clients);
  const [query, setQuery] = useState('');
  const [owingOnly, setOwingOnly] = useState(false);
  const [paying, setPaying] = useState<ClientRecord | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const list = clients.filter((c) => (!owingOnly || balanceOf(c) > 0) && (!q || c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q) || c.phone.replace(/\s/g, '').includes(q.replace(/\s/g, ''))));
  const paymentsFor = (id: string) => ledger.data.filter((p) => p.clientId === id);

  return (
    <section className="space-y-4">
      <RemoteGate state={remote} name="Orders">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatTile label="Collected revenue" value={fmtKES(totals.collected)} />
          <StatTile label="Pending balance" value={fmtKES(totals.pending)} tone="orange" />
          <StatTile label="Fully paid orders" value={`${totals.fullyPaid} / ${clients.length}`} tone="ink" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-ink">
            <input type="checkbox" checked={owingOnly} onChange={(e) => setOwingOnly(e.target.checked)} className="accent-jungle" /> Only orders with a balance
          </label>
          <input value={query} onChange={(e) => setQuery(e.target.value)} type="search" placeholder="Search name, order or phone…" aria-label="Search orders" className="px-4 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:border-jungle focus:outline-none w-full sm:w-64" />
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto soft-card-shadow">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead className="bg-alabaster border-b border-slate-200 text-[11px] font-semibold text-slateink">
              <tr>
                <th className="px-5 py-3">Order</th>
                <th className="px-5 py-3">Last M-Pesa code</th>
                <th className="px-5 py-3 text-right">Total</th>
                <th className="px-5 py-3 text-right">Paid</th>
                <th className="px-5 py-3 text-right">Balance</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {list.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slateink">
                    {clients.length === 0 ? 'No orders yet. Add one under Clients & measurements.' : 'No matching orders.'}
                  </td>
                </tr>
              )}
              {list.map((c) => (
                <OrderRow key={c.id} c={c} payments={paymentsFor(c.id)} open={openId === c.id} onToggle={() => setOpenId(openId === c.id ? null : c.id)} onPay={() => setPaying(c)} />
              ))}
            </tbody>
          </table>
        </div>
      </RemoteGate>
      <ReceivedPayments />
      {paying && <RecordPaymentModal order={paying} onClose={() => setPaying(null)} />}
    </section>
  );
}

function OrderRow({ c, payments, open, onToggle, onPay }: { c: ClientRecord; payments: OrderPayment[]; open: boolean; onToggle: () => void; onPay: () => void }) {
  const contact = useContact();
  const bal = balanceOf(c);
  return (
    <>
      <tr className="hover:bg-alabaster/70 transition-colors">
        <td className="px-5 py-3">
          <button type="button" onClick={onToggle} aria-expanded={open} className="text-left inline-flex items-start gap-1.5">
            <ChevronDown className={`w-3.5 h-3.5 mt-0.5 text-slateink transition ${open ? 'rotate-180' : ''}`} aria-hidden />
            <span>
              <span className="block font-bold text-ink">{c.name}</span>
              <span className="block text-[10px] text-slateink">
                {c.id} · {c.order} · {payments.length} payment{payments.length === 1 ? '' : 's'}
              </span>
            </span>
          </button>
        </td>
        <td className="px-5 py-3">
          {c.mpesa ? (
            <span className={`font-mono font-bold ${isMpesaCode(c.mpesa) ? 'text-jungle' : 'text-coral'}`} title={isMpesaCode(c.mpesa) ? undefined : 'Not a 10-character M-Pesa code'}>
              {c.mpesa}
            </span>
          ) : (
            <span className="text-slateink">—</span>
          )}
        </td>
        <td className="px-5 py-3 text-right">{fmtKES(c.total)}</td>
        <td className="px-5 py-3 text-right text-jungle font-bold">{fmtKES(c.paid)}</td>
        <td className={`px-5 py-3 text-right font-bold ${bal > 0 ? 'text-orangebrand' : 'text-jungle'}`}>{bal ? fmtKES(bal) : 'Paid'}</td>
        <td className="px-5 py-3">
          <div className="flex justify-end gap-1.5">
            {bal > 0 && (
              <button type="button" onClick={onPay} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-jungle text-white font-bold">
                <Plus className="w-3 h-3" aria-hidden /> Record payment
              </button>
            )}
            <button type="button" onClick={() => printOrderReceipt(c, payments, contact)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orangebrand-soft text-orangebrand font-bold" title="Print, or choose Save as PDF">
              <Printer className="w-3 h-3" aria-hidden /> Receipt
            </button>
            <a href={whatsappUrl(c.phone, receiptWhatsAppText(c, payments))} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-ink font-bold" title="Send the receipt on WhatsApp">
              <MessageCircle className="w-3 h-3" aria-hidden /> Send
            </a>
          </div>
        </td>
      </tr>
      {open && (
        <tr className="bg-alabaster">
          <td colSpan={6} className="px-10 py-3">
            {payments.length === 0 ? (
              <p className="text-[11px] text-slateink">No payments recorded here yet{c.paid ? ` (KES ${c.paid.toLocaleString('en-KE')} was entered on the order itself)` : ''}.</p>
            ) : (
              <ul className="divide-y divide-slate-200 text-[11px]">
                {payments.map((p) => (
                  <li key={p.id} className="py-1.5 flex items-center justify-between gap-3">
                    <span>
                      {fmtDate(p.paidAt)} · {p.method}
                      {p.reference && <span className="font-mono"> · {p.reference}</span>}
                      {p.note && <span className="text-slateink"> · {p.note}</span>}
                    </span>
                    <span className="flex items-center gap-3">
                      <strong className="text-ink">{fmtKES(p.amount)}</strong>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Remove this ${fmtKES(p.amount)} payment from ${c.id}? The order's paid total goes down by the same amount.`)) return;
                          const r = await deletePayment(p.id);
                          showToast(r.ok ? 'Payment removed.' : r.error);
                        }}
                        className="p-1 rounded text-slateink hover:text-coral"
                        aria-label={`Remove payment of ${fmtKES(p.amount)}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden />
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

function RecordPaymentModal({ order, onClose }: { order: ClientRecord; onClose: () => void }) {
  const bal = balanceOf(order);
  const [form, setForm] = useState({ amount: String(bal), method: 'M-Pesa' as PaymentMethod, reference: '', note: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (Number(form.amount) > bal) return setError(`That is more than the balance of ${fmtKES(bal)}.`);
    setBusy(true);
    const r = await recordPayment({ clientId: order.id, amount: Number(form.amount), method: form.method, reference: form.reference, note: form.note });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    showToast(`${fmtKES(Number(form.amount))} recorded on ${order.id}.`);
    onClose();
  };
  return (
    <Modal open onClose={onClose} label="Record payment" dismissOnBackdrop={false} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl">
      <h2 className="text-lg font-bold text-jungle">Record payment</h2>
      <p className="text-xs text-slateink">
        {order.name} · {order.id} · balance {fmtKES(bal)}
      </p>
      <form onSubmit={submit} className="space-y-3 mt-4">
        {error && <div className="px-3 py-2 rounded-xl bg-coral-soft text-coral text-xs font-bold">{error}</div>}
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-xs font-bold text-ink mb-1">Amount (KES)</span>
            <input value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} type="number" min={1} max={bal} required className={field} />
          </label>
          <label className="block">
            <span className="block text-xs font-bold text-ink mb-1">Paid by</span>
            <select value={form.method} onChange={(e) => setForm((f) => ({ ...f, method: e.target.value as PaymentMethod }))} className={field}>
              {PAYMENT_METHODS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block">
          <span className="block text-xs font-bold text-ink mb-1">{form.method === 'M-Pesa' ? 'M-Pesa code' : 'Reference (optional)'}</span>
          <input value={form.reference} onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value.toUpperCase() }))} placeholder={form.method === 'M-Pesa' ? 'e.g. SJL48K9M2P' : ''} maxLength={40} className={`${field} font-mono`} />
        </label>
        <label className="block">
          <span className="block text-xs font-bold text-ink mb-1">Note (optional)</span>
          <input value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} maxLength={200} placeholder="e.g. Deposit, final balance" className={field} />
        </label>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slateink">Cancel</button>
          <button type="submit" disabled={busy} className="px-5 py-2 rounded-full bg-jungle text-white text-xs font-bold disabled:opacity-60">{busy ? 'Saving…' : 'Save payment'}</button>
        </div>
      </form>
    </Modal>
  );
}

/** Payments that arrived through the M-Pesa callback (/api/mpesa/callback). */
function ReceivedPayments() {
  const remote = useRemote(receivedPaymentsRemote);
  return (
    <div className="bg-white border border-slate-200 rounded-3xl soft-card-shadow overflow-x-auto">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <h3 className="text-sm font-bold text-jungle">M-Pesa confirmations from Safaricom</h3>
        <button type="button" onClick={() => void remote.refresh()} className="px-3 py-1 rounded-full bg-mist text-[10px] font-semibold">
          Refresh
        </button>
      </div>
      <RemoteGate state={remote} name="M-Pesa payments">
        {remote.data.length === 0 ? (
          <p className="p-6 text-center text-xs text-slateink">No M-Pesa confirmations yet. They appear here when customers use Pay with M-Pesa.</p>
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
