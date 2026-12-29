import { NextResponse, type NextRequest } from 'next/server';
import { fullSlots } from '@/modules/bookings';
import { logger } from '@/shared/lib/logger';
import { createSupabaseServer } from '@/shared/lib/supabase/server';

/** GET /api/bookings/slots?date=2027-01-15: the times already full that day (no names). */
export async function GET(request: NextRequest) {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    const supabase = await createSupabaseServer();
    if (!supabase) return NextResponse.json({ ok: true, data: [] }, { headers });
    const r = await fullSlots(supabase, request.nextUrl.searchParams.get('date') ?? '');
    return NextResponse.json(r, { status: r.ok ? 200 : 400, headers });
  } catch (error) {
    logger.error('api:slots', error);
    return NextResponse.json({ ok: false, error: 'Could not check availability.' }, { status: 500, headers });
  }
}
