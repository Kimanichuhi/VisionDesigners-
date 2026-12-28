import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from './config';

/**
 * Refresh the visitor's Supabase session cookie on each request, so server components
 * always see a valid login. Never throws: if Supabase is down, the request continues.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  // Forward the request (with any refreshed cookies) plus x-pathname, which protected
  // layouts use to send visitors back to the right page after signing in.
  const forward = () => {
    const headers = new Headers(request.headers);
    headers.set('x-pathname', request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.next({ request: { headers } });
  };
  let response = forward();
  if (!isSupabaseConfigured()) return response;
  try {
    const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet, headers) => {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = forward();
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
        },
      },
    });
    // Validates the token (and refreshes it if it expired). Do not remove.
    await supabase.auth.getClaims();
  } catch {
    /* Supabase unreachable: serve the page anyway; protected pages re-check on the server. */
  }
  return response;
}
