import { NextResponse, type NextRequest } from 'next/server';
import { getSessionFor } from '@/modules/auth';
import { mpesaEnabled, paymentState, startOrderPayment, validatePayRequest } from '@/modules/payments/server';
import { logger } from '@/shared/lib/logger';
import { createSupabaseAdmin, createSupabaseServer } from '@/shared/lib/supabase/server';

const noStore = { 'Cache-Control': 'no-store' };

/** POST /api/mpesa/pay {orderId, phone, amount}: send an M-Pesa prompt to the customer's phone. */
export async function POST(request: Request) {
  try {
    if (!mpesaEnabled()) return NextResponse.json({ ok: false, error: 'Online payment is not switched on yet. Please pay at the shop.' }, { status: 503 });
    const admin = createSupabaseAdmin();
    if (!admin) return NextResponse.json({ ok: false, error: 'Online payment is not available right now.' }, { status: 503 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ ok: false, error: 'Body must be JSON.' }, { status: 400 });
    }
    const valid = validatePayRequest(body);
    if (!valid.ok) return NextResponse.json(valid, { status: 400 });

    const supabase = await createSupabaseServer();
    const session = supabase ? await getSessionFor(supabase) : null;
    const started = await startOrderPayment(admin, valid.data, session?.userId ?? null);
    if (!started.ok) return NextResponse.json(started, { status: 422, headers: noStore });
    return NextResponse.json({ ok: true, data: { checkoutRequestId: started.data.checkoutRequestId, message: started.data.customerMessage } }, { status: 201, headers: noStore });
  } catch (error) {
    logger.error('api:mpesa-pay', error);
    return NextResponse.json({ ok: false, error: 'Payment could not be started. Please try again.' }, { status: 500 });
  }
}

/** GET /api/mpesa/pay?checkout=ws_CO_...: pending | paid | failed. */
export async function GET(request: NextRequest) {
  try {
    const checkout = request.nextUrl.searchParams.get('checkout') ?? '';
    if (!/^[A-Za-z0-9_-]{6,80}$/.test(checkout)) return NextResponse.json({ ok: false, error: 'Bad request.' }, { status: 400, headers: noStore });
    const admin = createSupabaseAdmin();
    if (!admin) return NextResponse.json({ ok: false, error: 'Not available.' }, { status: 503, headers: noStore });
    return NextResponse.json({ ok: true, data: { state: await paymentState(admin, checkout) } }, { headers: noStore });
  } catch (error) {
    logger.error('api:mpesa-pay', error);
    return NextResponse.json({ ok: false, error: 'Could not check the payment.' }, { status: 500, headers: noStore });
  }
}
