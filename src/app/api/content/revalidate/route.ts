import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { getSessionFor } from '@/modules/auth';
import { SITE_CONTENT_TAG } from '@/modules/content/server';
import { logger } from '@/shared/lib/logger';
import { createSupabaseServer } from '@/shared/lib/supabase/server';

/** POST /api/content/revalidate: staff saved website content, so show it immediately. */
export async function POST() {
  try {
    const supabase = await createSupabaseServer();
    const session = supabase ? await getSessionFor(supabase) : null;
    if (session?.role !== 'admin') return NextResponse.json({ ok: false, error: 'Staff only.' }, { status: 403 });
    revalidateTag(SITE_CONTENT_TAG, { expire: 0 });
    return NextResponse.json({ ok: true, data: null });
  } catch (error) {
    logger.error('api:content', error);
    return NextResponse.json({ ok: false, error: 'Could not refresh the website.' }, { status: 500 });
  }
}
