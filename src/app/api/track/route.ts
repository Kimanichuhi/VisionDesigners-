import { NextResponse, type NextRequest } from 'next/server';
import { findOrder, type TrackError } from '@/modules/tracking';
import { logger } from '@/shared/lib/logger';
import { createSupabaseServer } from '@/shared/lib/supabase/server';

const STATUS: Record<TrackError, number> = {
  BAD_QUERY: 400,
  NOT_FOUND: 404,
  NOT_CONFIGURED: 503,
  LOOKUP_FAILED: 502,
};

/**
 * GET /api/track?q=VD-101 (or a phone number): public order lookup through the
 * track_order database function. Returns first name and progress only.
 */
export async function GET(request: NextRequest) {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    const q = request.nextUrl.searchParams.get('q') ?? '';
    const supabase = await createSupabaseServer();
    if (!supabase) return NextResponse.json({ ok: false, error: 'NOT_CONFIGURED' }, { status: 503, headers });

    const result = await findOrder(supabase, q);
    if (result.ok) return NextResponse.json(result, { headers });
    return NextResponse.json(result, { status: STATUS[result.error as TrackError] ?? 500, headers });
  } catch (error) {
    logger.error('api:track', error);
    return NextResponse.json({ ok: false, error: 'LOOKUP_FAILED' }, { status: 500, headers });
  }
}
