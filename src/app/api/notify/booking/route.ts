import { NextResponse } from 'next/server';
import { getSessionFor } from '@/modules/auth';
import { bookingConfirmedMessage, notificationsConfigured, sendSms } from '@/modules/notifications';
import { logger } from '@/shared/lib/logger';
import { createSupabaseServer } from '@/shared/lib/supabase/server';

/** POST /api/notify/booking {bookingId}: text the customer that their appointment is confirmed. Staff only. */
export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServer();
    const session = supabase ? await getSessionFor(supabase) : null;
    if (!supabase || session?.role !== 'admin') return NextResponse.json({ ok: false, error: 'Staff only.' }, { status: 403 });
    const { bookingId } = ((await request.json().catch(() => ({}))) ?? {}) as { bookingId?: unknown };
    if (typeof bookingId !== 'string' || !/^BK-\d+$/.test(bookingId)) return NextResponse.json({ ok: false, error: 'Unknown appointment.' }, { status: 400 });

    const { data: b, error } = await supabase.from('bookings').select('id, name, phone, date, time, status').eq('id', bookingId).maybeSingle();
    if (error || !b) return NextResponse.json({ ok: false, error: 'Unknown appointment.' }, { status: 404 });
    if (b.status !== 'Confirmed') return NextResponse.json({ ok: true, data: { sent: false, message: 'Not confirmed.' } });
    if (!notificationsConfigured()) return NextResponse.json({ ok: true, data: { sent: false, message: 'Automatic SMS is not set up yet.' } });

    const sent = await sendSms(b.phone, bookingConfirmedMessage(b));
    return NextResponse.json({ ok: true, data: sent.ok ? { sent: true, message: `Confirmation sent to ${b.name.split(' ')[0]}.` } : { sent: false, message: sent.error } });
  } catch (error) {
    logger.error('api:notify-booking', error);
    return NextResponse.json({ ok: false, error: 'Could not send the message.' }, { status: 500 });
  }
}
