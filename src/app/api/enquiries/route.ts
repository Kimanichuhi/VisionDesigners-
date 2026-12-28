import { NextResponse } from 'next/server';
import { enquiryNotificationText, insertEnquiry, validateEnquiryInput } from '@/modules/enquiries';
import { notifyShop } from '@/modules/notifications';
import { logger } from '@/shared/lib/logger';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { createSupabaseServer } from '@/shared/lib/supabase/server';

/**
 * POST /api/enquiries: validate, save (submit_enquiry function), notify the shop.
 * A notification failure never fails the enquiry.
 */
export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ ok: false, error: 'Body must be JSON.' }, { status: 400 });
    }

    const valid = validateEnquiryInput(body);
    if (!valid.ok) return NextResponse.json({ ok: false, error: valid.error }, { status: 400 });

    const supabase = await createSupabaseServer();
    if (!supabase) return NextResponse.json({ ok: false, error: NOT_CONFIGURED }, { status: 503 });

    const saved = await insertEnquiry(supabase, valid.data);
    if (!saved.ok) return NextResponse.json({ ok: false, error: saved.error }, { status: 502 });

    await notifyShop(enquiryNotificationText(valid.data, saved.data));
    return NextResponse.json({ ok: true, data: { id: saved.data } }, { status: 201 });
  } catch (error) {
    logger.error('api:enquiries', error);
    return NextResponse.json({ ok: false, error: 'Messages are unavailable right now. Please WhatsApp us.' }, { status: 500 });
  }
}
