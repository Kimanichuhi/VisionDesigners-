import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { parseStkCallback, recordMpesaPayment } from '@/modules/payments';
import { logger } from '@/shared/lib/logger';
import { createSupabaseAdmin } from '@/shared/lib/supabase/server';

/** Daraja expects exactly this acknowledgement once a callback is accepted. */
const ACCEPTED = { ResultCode: 0, ResultDesc: 'Accepted' };

function tokenMatches(given: string | null, expected: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * POST /api/mpesa/callback: Safaricom Daraja STK Push result.
 * Register it as https://<your-domain>/api/mpesa/callback?token=<MPESA_CALLBACK_TOKEN>.
 *
 * Validates, parses and stores the result in public.mpesa_payments (shown on the dashboard's
 * Payments tab). Needs SUPABASE_SECRET_KEY, because Safaricom has no user session.
 * Errors are isolated here: a bad callback never affects measurements or bookings.
 */
export async function POST(request: NextRequest) {
  try {
    const expected = process.env.MPESA_CALLBACK_TOKEN;
    if (expected && !tokenMatches(request.nextUrl.searchParams.get('token'), expected)) {
      logger.warn('api:mpesa', 'Rejected callback with a missing or wrong token');
      return NextResponse.json({ ResultCode: 1, ResultDesc: 'Unauthorized' }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ ResultCode: 1, ResultDesc: 'Body must be JSON' }, { status: 400 });
    }

    const parsed = parseStkCallback(body);
    if (!parsed.ok) {
      logger.warn('api:mpesa', `Unparseable callback: ${parsed.error}`);
      return NextResponse.json({ ResultCode: 1, ResultDesc: parsed.error }, { status: 400 });
    }

    const p = parsed.data;
    logger.info('api:mpesa', p.status === 'success' ? `Payment ${p.receiptNumber} of KES ${p.amount}` : `Payment failed: ${p.resultDesc}`, {
      checkoutRequestId: p.checkoutRequestId,
      resultCode: p.resultCode,
    });

    const admin = createSupabaseAdmin();
    if (!admin) {
      logger.error('api:mpesa', 'SUPABASE_SECRET_KEY is not set: payment NOT stored', { checkoutRequestId: p.checkoutRequestId });
      return NextResponse.json({ ResultCode: 1, ResultDesc: 'Storage not configured' }, { status: 503 });
    }
    const stored = await recordMpesaPayment(admin, p, body);
    if (!stored.ok) return NextResponse.json({ ResultCode: 1, ResultDesc: 'Temporary error' }, { status: 500 });

    // A "Pay now" prompt from the website: add it to the order (once, even if Safaricom repeats).
    if (p.status === 'success') {
      const { data: orderId, error } = await admin.rpc('apply_mpesa_callback', {
        p_checkout: p.checkoutRequestId,
        p_receipt: p.receiptNumber ?? '',
        p_amount: p.amount ?? null,
      });
      if (error) logger.error('api:mpesa', error);
      else if (orderId) logger.info('api:mpesa', `Added ${p.receiptNumber} to order ${orderId}`);
    }
    return NextResponse.json(ACCEPTED);
  } catch (error) {
    logger.error('api:mpesa', error);
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Temporary error' }, { status: 500 });
  }
}
