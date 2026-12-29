import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { bookingReminderMessage, notificationsConfigured, sendSms } from '@/modules/notifications';
import { logger } from '@/shared/lib/logger';
import { createSupabaseAdmin } from '@/shared/lib/supabase/server';

function authorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get('authorization') ?? '';
  const expected = `Bearer ${secret}`;
  return !!secret && given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

/** Tomorrow's date in Kenya (UTC+3), as YYYY-MM-DD. */
const tomorrowInKenya = () => new Date(Date.now() + 3 * 3600_000 + 86_400_000).toISOString().slice(0, 10);

/**
 * GET /api/cron/reminders: run once a day by Vercel Cron (vercel.json). Texts everyone with an
 * appointment tomorrow, once (bookings.reminder_sent_at). Protected by CRON_SECRET.
 */
export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  try {
    if (!notificationsConfigured()) return NextResponse.json({ ok: true, data: { sent: 0, skipped: 'SMS not set up' } });
    const admin = createSupabaseAdmin();
    if (!admin) return NextResponse.json({ ok: false, error: 'SUPABASE_SECRET_KEY is not set' }, { status: 503 });

    const { data, error } = await admin
      .from('bookings')
      .select('id, name, phone, date, time')
      .eq('date', tomorrowInKenya())
      .in('status', ['Pending', 'Confirmed'])
      .is('reminder_sent_at', null)
      .limit(200);
    if (error) throw error;

    let sent = 0;
    for (const b of data ?? []) {
      const r = await sendSms(b.phone, bookingReminderMessage(b));
      if (!r.ok) continue;
      sent += 1;
      await admin.from('bookings').update({ reminder_sent_at: new Date().toISOString() }).eq('id', b.id);
    }
    logger.info('cron:reminders', `Sent ${sent} of ${data?.length ?? 0} reminders`);
    return NextResponse.json({ ok: true, data: { sent, due: data?.length ?? 0 } });
  } catch (error) {
    logger.error('cron:reminders', error);
    return NextResponse.json({ ok: false, error: 'Reminder run failed' }, { status: 500 });
  }
}
