import type { SupabaseClient } from '@supabase/supabase-js';
import { balanceOf, type ClientRecord } from '@/modules/measurements';
import { VD_LOGO_DARK_SVG } from '@/shared/components/VdLogo';
import type { ContactContent } from '@/modules/content';
import { escapeHtml, fmtKES } from '@/shared/lib/format';
import { logger } from '@/shared/lib/logger';
import { printHtml } from '@/shared/lib/print';
import { createRemoteCollection } from '@/shared/lib/remote';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';
import type { MpesaPayment, PaymentTotals, ReceivedPayment } from '../types';

export function paymentTotals(clients: ClientRecord[]): PaymentTotals {
  return clients.reduce<PaymentTotals>(
    (t, c) => ({
      collected: t.collected + Number(c.paid || 0),
      pending: t.pending + balanceOf(c),
      fullyPaid: t.fullyPaid + (balanceOf(c) === 0 ? 1 : 0),
    }),
    { collected: 0, pending: 0, fullyPaid: 0 },
  );
}

/** M-Pesa transaction codes are 10 letters/digits, e.g. SJL48K9M2P. */
export const isMpesaCode = (code: string): boolean => /^[A-Z0-9]{10}$/.test(code.trim().toUpperCase());

export function receiptHtml(c: ClientRecord, contact: Pick<ContactContent, 'phoneDisplay'>): string {
  const bal = balanceOf(c);
  return `
    <div style="max-width:520px;margin:0 auto;border:2px solid #0F4C3A;border-radius:16px;padding:24px;">
      <div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #E65100;padding-bottom:12px;margin-bottom:16px;">
        <div style="width:44px;height:44px;">${VD_LOGO_DARK_SVG}</div>
        <div>
          <h2 style="margin:0;color:#0F4C3A;">VISION DESIGNERS</h2>
          <div style="font-size:12px;">Official Payment Receipt • Ol Kalou, Nyandarua</div>
        </div>
      </div>
      <p style="font-size:13px;"><strong>Order ID:</strong> ${escapeHtml(c.id)}<br><strong>Client:</strong> ${escapeHtml(c.name)} (${escapeHtml(c.phone)})<br><strong>Garment:</strong> ${escapeHtml(c.order)}<br><strong>Status:</strong> ${escapeHtml(c.status)}</p>
      <div style="border-top:1px dashed #cbd5e1;border-bottom:1px dashed #cbd5e1;padding:12px 0;margin:12px 0;font-size:13px;">
        <div style="display:flex;justify-content:space-between;"><span>Total Amount:</span><strong>${fmtKES(c.total)}</strong></div>
        <div style="display:flex;justify-content:space-between;color:#0F4C3A;"><span>Deposit / Paid:</span><strong>${fmtKES(c.paid)}</strong></div>
        <div style="display:flex;justify-content:space-between;color:#E65100;margin-top:6px;"><span>Balance Due:</span><strong>${fmtKES(bal)}</strong></div>
        ${c.mpesa ? `<div style="margin-top:8px;font-size:12px;"><strong>M-Pesa Code:</strong> ${escapeHtml(c.mpesa)}</div>` : ''}
      </div>
      <p style="font-size:11px;text-align:center;color:#475569;">Thank you for choosing Vision Designers • ${escapeHtml(contact.phoneDisplay)}</p>
    </div>`;
}

export function printReceipt(c: ClientRecord, contact: Pick<ContactContent, 'phoneDisplay'>): void {
  printHtml(receiptHtml(c, contact));
}

/**
 * Parse a Daraja STK Push callback:
 * { Body: { stkCallback: { MerchantRequestID, CheckoutRequestID, ResultCode, ResultDesc, CallbackMetadata: { Item: [{Name, Value}] } } } }
 */
export function parseStkCallback(body: unknown): Result<MpesaPayment> {
  const cb = (body as { Body?: { stkCallback?: Record<string, unknown> } } | null)?.Body?.stkCallback;
  if (!cb || typeof cb !== 'object') return fail('Not an STK callback.');

  const resultCode = Number(cb.ResultCode);
  if (!Number.isFinite(resultCode)) return fail('Missing ResultCode.');

  const base = {
    merchantRequestId: String(cb.MerchantRequestID ?? ''),
    checkoutRequestId: String(cb.CheckoutRequestID ?? ''),
    resultCode,
    resultDesc: String(cb.ResultDesc ?? ''),
  };
  if (resultCode !== 0) return ok({ ...base, status: 'failed' });

  const items = (cb.CallbackMetadata as { Item?: { Name?: string; Value?: unknown }[] } | undefined)?.Item ?? [];
  const value = (name: string) => items.find((i) => i?.Name === name)?.Value;
  const receipt = value('MpesaReceiptNumber');
  if (!receipt) return fail('Successful callback without MpesaReceiptNumber.');

  return ok({
    ...base,
    status: 'success',
    receiptNumber: String(receipt),
    amount: Number(value('Amount') ?? 0),
    phone: value('PhoneNumber') !== undefined ? String(value('PhoneNumber')) : undefined,
    transactionDate: value('TransactionDate') !== undefined ? String(value('TransactionDate')) : undefined,
  });
}

/**
 * Server side (M-Pesa callback): store one callback. Needs the admin (secret-key) client.
 * Upsert on CheckoutRequestID, so a repeated callback from Safaricom is stored only once.
 */
export async function recordMpesaPayment(admin: SupabaseClient, p: MpesaPayment, raw: unknown): Promise<Result<void>> {
  const { error } = await admin.from('mpesa_payments').upsert(
    {
      checkout_request_id: p.checkoutRequestId,
      merchant_request_id: p.merchantRequestId,
      status: p.status,
      result_code: p.resultCode,
      result_desc: p.resultDesc,
      receipt_number: p.receiptNumber ?? null,
      amount: p.amount ?? null,
      phone: p.phone ?? null,
      transaction_date: p.transactionDate ?? null,
      raw,
    },
    { onConflict: 'checkout_request_id' },
  );
  if (error) {
    logger.error('payments', error);
    return fail('Could not store the payment.');
  }
  return ok(undefined);
}

interface PaymentRow {
  id: number;
  status: 'success' | 'failed';
  receipt_number: string | null;
  amount: number | null;
  phone: string | null;
  result_desc: string;
  created_at: string;
}

async function loadReceivedPayments(): Promise<Result<ReceivedPayment[]>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb
    .from('mpesa_payments')
    .select('id, status, receipt_number, amount, phone, result_desc, created_at')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) {
    logger.error('payments', error);
    return fail('Could not load M-Pesa payments.');
  }
  return ok(
    (data as PaymentRow[]).map((r) => ({
      id: r.id,
      status: r.status,
      receiptNumber: r.receipt_number,
      amount: r.amount === null ? null : Number(r.amount),
      phone: r.phone,
      resultDesc: r.result_desc,
      createdAt: r.created_at,
    })),
  );
}

/** The 50 most recent M-Pesa callbacks (staff only). */
export const receivedPaymentsRemote = createRemoteCollection<ReceivedPayment[]>([], loadReceivedPayments);
