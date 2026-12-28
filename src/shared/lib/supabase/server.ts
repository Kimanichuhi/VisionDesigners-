/**
 * Server-side Supabase clients. Import ONLY from src/app (server components, route handlers)
 * and src/proxy.ts, never from a module: it uses next/headers, which breaks client bundles.
 * Modules receive the client as a parameter instead.
 */
import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { isSupabaseConfigured, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from './config';

/** Acts as the signed-in visitor (their cookies), so Row Level Security applies. */
export async function createSupabaseServer(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) return null;
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies are read-only. proxy.ts refreshes them instead.
        }
      },
    },
  });
}

/**
 * Full-access client with the SECRET key: bypasses Row Level Security.
 * Only for trusted server code with no user session (the M-Pesa callback).
 */
export function createSupabaseAdmin(): SupabaseClient | null {
  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !secret) return null;
  return createClient(SUPABASE_URL, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
