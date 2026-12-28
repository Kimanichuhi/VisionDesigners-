import { NextResponse, type NextRequest } from 'next/server';
import { safeNext } from '@/modules/auth';
import { logger } from '@/shared/lib/logger';
import { createSupabaseServer } from '@/shared/lib/supabase/server';

/**
 * GET /auth/callback?code=...&next=/account
 * Landing point for Supabase email links (sign-up confirmation, password reset):
 * swaps the one-time code for a session cookie, then continues to `next`.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get('code');
  const next = safeNext(url.searchParams.get('next')) ?? '/account';
  try {
    const supabase = await createSupabaseServer();
    if (code && supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next, url.origin));
      logger.warn('auth', `Email link rejected: ${error.message}`);
    }
  } catch (error) {
    logger.error('auth', error);
  }
  return NextResponse.redirect(new URL('/login?error=link', url.origin));
}
