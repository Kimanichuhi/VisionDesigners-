/** Payment ledger: every payment on an order, used for receipts, the Payments tab and reports. */
import type { ContactContent } from '@/modules/content';
import { balanceOf, clientsRemote } from '@/modules/measurements';
import { VD_LOGO_DARK_SVG } from '@/shared/components/VdLogo';
import { escapeHtml, fmtKES } from '@/shared/lib/format';
import { logger } from '@/shared/lib/logger';
import { printHtml } from '@/shared/lib/print';
import { NEEDS_CONNECTION, isNetworkError, netFail, newClientRef, queueOrRun } from '@/shared/lib/outbox';
import { createRemoteCollection } from '@/shared/lib/remote';
import { insertOnce } from '@/shared/lib/supabase/insert-once';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';
import type { OrderPayment, PaymentInput, PaymentMethod, ReceiptOrder } from '../types';

export const PAYMENT_METHODS: PaymentMethod[] = ['M-Pesa', 'Cash', 'Bank'];

interface PaymentRow {
  id: number;
  client_id: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  note: string;
  paid_at: string;
}

const fromRow = (r: PaymentRow): OrderPayment => ({
  id: r.id,
  clientId: r.client_id,
  amount: Number(r.amount),
  method: r.method,
  reference: r.reference,
  note: r.note,
  paidAt: r.paid_at,
});

const COLUMNS = 'id, client_id, amount, method, reference, note, paid_at';

/** Payments the visitor may see: all for staff, only their own orders' for a customer. */
export async function loadPayments(clientIds?: string[]): Promise<Result<OrderPayment[]>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  let q = sb.from('order_payments').select(COLUMNS).order('paid_at', { ascending: true });
  if (clientIds) q = q.in('client_id', clientIds.length ? clientIds : ['-']);
  const { data, error } = await q.limit(5000);
  if (error) {
    logger.error('payments', error);
    return fail('Could not load payments.');
  }
  return ok((data as PaymentRow[]).map(fromRow));
}

/** Every payment (staff), shared by the Payments tab and the reports. */
export const ledgerRemote = createRemoteCollection<OrderPayment[]>([], () => loadPayments(), { cache: 'payments' });

export async function recordPayment(input: PaymentInput): Promise<Result<void>> {
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) return fail('Enter an amount above zero.');
  if (!PAYMENT_METHODS.includes(input.method)) return fail('Choose how it was paid.');
  const reference = input.reference.trim().toUpperCase();
  if (input.method === 'M-Pesa' && reference && !/^[A-Z0-9]{10}$/.test(reference)) return fail('M-Pesa codes are 10 letters and numbers, e.g. SJL48K9M2P.');
  const row = { client_id: input.clientId, amount, method: input.method, reference: reference.slice(0, 40), note: input.note.trim().slice(0, 200) };
  const payload = { row, clientRef: newClientRef() };
  // Shown straight away; a negative id marks it as not on the server yet.
  const local: OrderPayment = { id: -Date.now(), clientId: input.clientId, amount, method: input.method, reference: row.reference, note: row.note, paidAt: new Date().toISOString() };
  return queueOrRun({ kind: 'payments.add', label: `Payment of KES ${amount.toLocaleString('en-KE')} for ${input.clientId}`, payload, idempotent: true }, () => sendPayment(payload), {
    value: undefined,
    apply: () => {
      ledgerRemote.update((list) => [...list, local]);
      clientsRemote.update((list) => list.map((c) => (c.id === input.clientId ? { ...c, paid: c.paid + amount, mpesa: input.method === 'M-Pesa' && row.reference ? row.reference : c.mpesa } : c)));
    },
  });
}

async function sendPayment(p: { row: Record<string, unknown>; clientRef: string }): Promise<Result<void>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { error } = await insertOnce<PaymentRow>(sb, 'order_payments', p.row, p.clientRef, COLUMNS);
  if (error) {
    logger.error('payments', error);
    return netFail(error, 'Could not record the payment. Has the latest database update been run?');
  }
  void ledgerRemote.refresh();
  void clientsRemote.refresh();
  return ok(undefined);
}

export const paymentsOutbox = { 'payments.add': sendPayment };

export async function deletePayment(id: number): Promise<Result<void>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  if (id < 0) return fail('This payment has not reached the server yet. Remove it from the sync list instead.');
  const { error } = await sb.from('order_payments').delete().eq('id', id);
  if (error) {
    logger.error('payments', error);
    return fail(isNetworkError(error) ? NEEDS_CONNECTION : 'Could not remove the payment.');
  }
  void ledgerRemote.refresh();
  void clientsRemote.refresh();
  return ok(undefined);
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Receipt number: order + date, e.g. "VD-118-20261229". */
export const receiptNumber = (order: Pick<ReceiptOrder, 'id'>, at = new Date()): string =>
  `${order.id}-${at.toISOString().slice(0, 10).replace(/-/g, '')}`;

/** Money paid before the ledger existed (or typed straight into the order). */
export function earlierPayments(order: ReceiptOrder, payments: OrderPayment[]): number {
  const ledger = payments.reduce((s, p) => s + p.amount, 0);
  return Math.max(0, order.paid - ledger);
}

export function orderReceiptHtml(order: ReceiptOrder, payments: OrderPayment[], contact: Pick<ContactContent, 'phoneDisplay' | 'email' | 'addressLines'>): string {
  const earlier = earlierPayments(order, payments);
  const rows = [
    ...(earlier ? [`<tr><td>Earlier payments</td><td></td><td style="text-align:right;">${fmtKES(earlier)}</td></tr>`] : []),
    ...payments.map(
      (p) =>
        `<tr><td>${fmtDate(p.paidAt)}</td><td>${escapeHtml(p.method)}${p.reference ? ` · ${escapeHtml(p.reference)}` : ''}</td><td style="text-align:right;">${fmtKES(p.amount)}</td></tr>`,
    ),
  ].join('');
  const bal = balanceOf(order);
  return `
    <div style="max-width:560px;margin:0 auto;border:2px solid #0F4C3A;border-radius:16px;padding:24px;font-family:Arial,sans-serif;color:#0f172a;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:2px solid #E65100;padding-bottom:12px;margin-bottom:16px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <div style="width:44px;height:44px;">${VD_LOGO_DARK_SVG}</div>
          <div>
            <h2 style="margin:0;color:#0F4C3A;">VISION DESIGNERS</h2>
            <div style="font-size:12px;">${escapeHtml(contact.addressLines.filter(Boolean).join(', '))}</div>
          </div>
        </div>
        <div style="text-align:right;font-size:11px;">
          <strong style="font-size:13px;">RECEIPT</strong><br>No. ${escapeHtml(receiptNumber(order))}<br>${fmtDate(new Date().toISOString())}
        </div>
      </div>
      <p style="font-size:13px;line-height:1.6;margin:0 0 12px;">
        <strong>Order:</strong> ${escapeHtml(order.id)} · ${escapeHtml(order.order)}<br>
        <strong>Client:</strong> ${escapeHtml(order.name)}${order.phone ? ` (${escapeHtml(order.phone)})` : ''}<br>
        <strong>Status:</strong> ${escapeHtml(order.status)}${order.due ? ` · due ${fmtDate(order.due)}` : ''}
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:12px;">
        <thead><tr style="border-bottom:1px solid #cbd5e1;text-align:left;"><th style="padding:6px 0;">Date</th><th>Method</th><th style="text-align:right;">Amount</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="3" style="padding:6px 0;color:#64748b;">No payments yet</td></tr>'}</tbody>
      </table>
      <div style="border-top:1px dashed #cbd5e1;margin-top:10px;padding-top:10px;font-size:13px;">
        <div style="display:flex;justify-content:space-between;"><span>Order total</span><strong>${fmtKES(order.total)}</strong></div>
        <div style="display:flex;justify-content:space-between;color:#0F4C3A;"><span>Paid</span><strong>${fmtKES(order.paid)}</strong></div>
        <div style="display:flex;justify-content:space-between;color:${bal ? '#E65100' : '#0F4C3A'};margin-top:4px;font-size:15px;"><span>Balance</span><strong>${bal ? fmtKES(bal) : 'Fully paid'}</strong></div>
      </div>
      <p style="font-size:11px;text-align:center;color:#475569;margin-top:16px;">Thank you for choosing Vision Designers · ${escapeHtml(contact.phoneDisplay)} · ${escapeHtml(contact.email)}</p>
    </div>`;
}

/** Opens the print dialog: print it, or choose "Save as PDF" to send it. */
export function printOrderReceipt(order: ReceiptOrder, payments: OrderPayment[], contact: Pick<ContactContent, 'phoneDisplay' | 'email' | 'addressLines'>): void {
  printHtml(orderReceiptHtml(order, payments, contact));
}

/** Short text receipt for WhatsApp. */
export function receiptWhatsAppText(order: ReceiptOrder, payments: OrderPayment[]): string {
  const bal = balanceOf(order);
  const last = payments.at(-1);
  return [
    `Vision Designers receipt ${receiptNumber(order)}`,
    `Order ${order.id}: ${order.order}`,
    last ? `Received ${fmtKES(last.amount)} by ${last.method}${last.reference ? ` (${last.reference})` : ''} on ${fmtDate(last.paidAt)}.` : '',
    `Total ${fmtKES(order.total)} · Paid ${fmtKES(order.paid)} · ${bal ? `Balance ${fmtKES(bal)}` : 'Fully paid'}.`,
    'Thank you!',
  ]
    .filter(Boolean)
    .join('\n');
}
