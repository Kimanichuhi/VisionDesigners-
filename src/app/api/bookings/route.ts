import { NextResponse } from 'next/server';
import { bookingNotificationText, insertBooking, validateBookingInput } from '@/modules/bookings';
import { notifyShop } from '@/modules/notifications';
import { logger } from '@/shared/lib/logger';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { createSupabaseServer } from '@/shared/lib/supabase/server';

/**
 * POST /api/bookings: validate, save to Supabase (create_booking function), notify the shop.
 * A notification failure never fails the booking.
 */
export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ ok: false, error: 'Body must be JSON.' }, { status: 400 });
    }

    const valid = validateBookingInput(body);
    if (!valid.ok) return NextResponse.json({ ok: false, error: valid.error }, { status: 400 });

    const supabase = await createSupabaseServer();
    if (!supabase) return NextResponse.json({ ok: false, error: NOT_CONFIGURED }, { status: 503 });

    const saved = await insertBooking(supabase, valid.data);
    if (!saved.ok) return NextResponse.json({ ok: false, error: saved.error }, { status: 502 });

    await notifyShop(bookingNotificationText(valid.data, saved.data));
    return NextResponse.json({ ok: true, data: { id: saved.data } }, { status: 201 });
  } catch (error) {
    logger.error('api:bookings', error);
    return NextResponse.json({ ok: false, error: 'Booking service unavailable. Please WhatsApp us to book.' }, { status: 500 });
  }
}
