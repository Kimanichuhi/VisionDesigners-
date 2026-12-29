/**
 * A Supabase client with no user session (public key only), for server code that reads
 * public data such as website content. No cookies, so it is safe inside cached functions.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseConfigured, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from './config';

let client: SupabaseClient | null = null;

export function getSupabasePublic(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  client ??= createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
