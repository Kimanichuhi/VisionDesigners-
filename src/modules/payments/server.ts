/**
 * Server-only M-Pesa (Safaricom Daraja) STK Push: "Pay now" sends a payment prompt to the
 * customer's phone. Import from '@/modules/payments/server' in route handlers only.
 *
 * Needs (server env): MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY,
 * NEXT_PUBLIC_SITE_URL; optional MPESA_ENV=production (default sandbox), MPESA_TILL_NUMBER for a
 * Buy Goods till, MPESA_CALLBACK_TOKEN to protect the callback.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { SITE } from '@/shared/config/site';
import { errorMessage, logger } from '@/shared/lib/logger';
import { fail, ok, type Result } from '@/shared/types/result';

export function mpesaEnabled(): boolean {
  const e = process.env;
  return !!(e.MPESA_CONSUMER_KEY && e.MPESA_CONSUMER_SECRET && e.MPESA_SHORTCODE && e.MPESA_PASSKEY && e.NEXT_PUBLIC_SITE_URL);
}

const baseUrl = () => (process.env.MPESA_ENV === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke');

/** "0712 345 678" / "+254712345678" -> "254712345678"; null if not a Kenyan mobile number. */
export function toMpesaPhone(phone: string): string | null {
  const d = phone.replace(/\D/g, '').replace(/^0/, '254').replace(/^(?=[17]\d{8}$)/, '254');
  return /^254[17]\d{8}$/.test(d) ? d : null;
}

/** Daraja wants Kenyan time as YYYYMMDDHHmmss. */
function timestamp(now = new Date()): string {
  const eat = new Date(now.getTime() + 3 * 3600_000);
  return eat.toISOString().replace(/[-:T]/g, '').slice(0, 14);
}

async function accessToken(): Promise<string> {
  const key = process.env.MPESA_CONSUMER_KEY!;
  const secret = process.env.MPESA_CONSUMER_SECRET!;
  const res = await fetch(`${baseUrl()}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}` },
    signal: AbortSignal.timeout(10_000),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Daraja token HTTP ${res.status}`);
  const body = (await res.json()) as { access_token?: string };
  if (!body.access_token) throw new Error('Daraja returned no access token');
  return body.access_token;
}

interface StkResult {
  checkoutRequestId: string;
  merchantRequestId: string;
  customerMessage: string;
}

async function stkPush(phone: string, amount: number, reference: string): Promise<Result<StkResult>> {
  const shortcode = process.env.MPESA_SHORTCODE!;
  const till = process.env.MPESA_TILL_NUMBER;
  const ts = timestamp();
  const token = process.env.MPESA_CALLBACK_TOKEN;
  const callback = `${SITE.url}/api/mpesa/callback${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  try {
    const res = await fetch(`${baseUrl()}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: Buffer.from(`${shortcode}${process.env.MPESA_PASSKEY}${ts}`).toString('base64'),
        Timestamp: ts,
        TransactionType: till ? 'CustomerBuyGoodsOnline' : 'CustomerPayBillOnline',
        Amount: amount,
        PartyA: phone,
        PartyB: till || shortcode,
        PhoneNumber: phone,
        CallBackURL: callback,
        AccountReference: reference.slice(0, 12),
        TransactionDesc: `Order ${reference}`.slice(0, 13),
      }),
      signal: AbortSignal.timeout(15_000),
      cache: 'no-store',
    });
    const body = (await res.json().catch(() => ({}))) as Record<string, string>;
    if (!res.ok || body.ResponseCode !== '0' || !body.CheckoutRequestID) {
      logger.warn('mpesa', `STK push refused: HTTP ${res.status} ${body.errorMessage ?? body.ResponseDescription ?? ''}`);
      return fail('M-Pesa could not send the payment prompt. Please try again in a moment.');
    }
    return ok({ checkoutRequestId: body.CheckoutRequestID, merchantRequestId: body.MerchantRequestID ?? '', customerMessage: body.CustomerMessage ?? '' });
  } catch (error) {
    logger.error('mpesa', `STK push failed: ${errorMessage(error)}`);
    return fail('M-Pesa is not reachable right now. Please try again shortly, or pay at the shop.');
  }
}

export interface PayRequest {
  orderId: string;
  phone: string;
  amount: number;
}

export function validatePayRequest(raw: unknown): Result<PayRequest> {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const orderId = typeof r.orderId === 'string' ? r.orderId.trim().toUpperCase().slice(0, 20) : '';
  const phone = typeof r.phone === 'string' ? toMpesaPhone(r.phone) : null;
  const amount = Math.round(Number(r.amount));
  if (!/^VD-\d+$/.test(orderId)) return fail('Unknown order number.');
  if (!phone) return fail('Please enter a Safaricom number, e.g. 0712 345 678.');
  if (!Number.isFinite(amount) || amount < 1) return fail('Please enter an amount of at least KES 1.');
  if (amount > 250_000) return fail('M-Pesa allows at most KES 250,000 in one payment.');
  return ok({ orderId, phone, amount });
}

/**
 * Start a payment: checks the balance, stops repeated taps, sends the prompt and remembers
 * the request so the callback can add it to the right order. `admin` is the secret-key client.
 */
export async function startOrderPayment(admin: SupabaseClient, req: PayRequest, userId: string | null): Promise<Result<StkResult>> {
  const { data: order, error } = await admin.from('clients').select('id, total, paid').eq('id', req.orderId).maybeSingle();
  if (error) {
    logger.error('mpesa', error);
    return fail('Could not check the order. Please try again.');
  }
  if (!order) return fail('Unknown order number.');
  const balance = Math.max(0, Number(order.total) - Number(order.paid));
  if (balance === 0) return fail('This order is already fully paid. Thank you!');
  if (req.amount > balance) return fail(`The balance on this order is KES ${balance.toLocaleString('en-KE')}. Please enter that amount or less.`);

  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await admin.from('mpesa_requests').select('checkout_request_id', { count: 'exact', head: true }).eq('client_id', req.orderId).gte('created_at', since);
  if ((count ?? 0) > 0) return fail('A payment prompt was just sent for this order. Please check your phone, or wait a minute and try again.');

  const stk = await stkPush(req.phone, req.amount, req.orderId);
  if (!stk.ok) return stk;
  const { error: saveError } = await admin.from('mpesa_requests').insert({
    checkout_request_id: stk.data.checkoutRequestId,
    merchant_request_id: stk.data.merchantRequestId,
    client_id: req.orderId,
    amount: req.amount,
    phone: req.phone,
    user_id: userId,
  });
  if (saveError) logger.error('mpesa', saveError); // the prompt is already on the phone; staff can still match it by code
  return stk;
}

export type PayState = 'pending' | 'paid' | 'failed';

/** Has Safaricom confirmed this request yet? */
export async function paymentState(admin: SupabaseClient, checkoutRequestId: string): Promise<PayState> {
  const [{ data: req }, { data: cb }] = await Promise.all([
    admin.from('mpesa_requests').select('applied_at').eq('checkout_request_id', checkoutRequestId).maybeSingle(),
    admin.from('mpesa_payments').select('status').eq('checkout_request_id', checkoutRequestId).maybeSingle(),
  ]);
  if (req?.applied_at) return 'paid';
  if (cb?.status === 'failed') return 'failed';
  return 'pending';
}
