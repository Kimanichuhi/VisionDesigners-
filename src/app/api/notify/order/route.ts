import { NextResponse } from 'next/server';
import { getSessionFor } from '@/modules/auth';
import { notificationsConfigured, orderStageMessage, sendSms } from '@/modules/notifications';
import { logger } from '@/shared/lib/logger';
import { createSupabaseServer } from '@/shared/lib/supabase/server';

/**
 * POST /api/notify/order {orderId}: text the customer about their order's new stage.
 * Staff only. Sends once per stage (clients.notified_status), so saving twice never double-texts.
 */
export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServer();
    const session = supabase ? await getSessionFor(supabase) : null;
    if (!supabase || session?.role !== 'admin') return NextResponse.json({ ok: false, error: 'Staff only.' }, { status: 403 });
    const { orderId } = ((await request.json().catch(() => ({}))) ?? {}) as { orderId?: unknown };
    if (typeof orderId !== 'string' || !/^VD-\d+$/.test(orderId)) return NextResponse.json({ ok: false, error: 'Unknown order.' }, { status: 400 });

    const { data: o, error } = await supabase.from('clients').select('id, name, phone, status, total, paid, notified_status').eq('id', orderId).maybeSingle();
    if (error || !o) return NextResponse.json({ ok: false, error: 'Unknown order.' }, { status: 404 });

    const text = orderStageMessage({ ...o, total: Number(o.total), paid: Number(o.paid) });
    if (!text) return NextResponse.json({ ok: true, data: { sent: false, message: 'No message for this stage.' } });
    if (o.notified_status === o.status) return NextResponse.json({ ok: true, data: { sent: false, message: 'Already told about this stage.' } });
    if (!notificationsConfigured()) return NextResponse.json({ ok: true, data: { sent: false, message: 'Automatic SMS is not set up yet.' } });

    const sent = await sendSms(o.phone, text);
    if (!sent.ok) return NextResponse.json({ ok: true, data: { sent: false, message: sent.error } });
    await supabase.from('clients').update({ notified_status: o.status }).eq('id', o.id);
    return NextResponse.json({ ok: true, data: { sent: true, message: `SMS sent to ${o.name.split(' ')[0]}.` } });
  } catch (error) {
    logger.error('api:notify-order', error);
    return NextResponse.json({ ok: false, error: 'Could not send the message.' }, { status: 500 });
  }
}
