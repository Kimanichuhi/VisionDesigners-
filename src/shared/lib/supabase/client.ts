/**
 * Browser Supabase client (uses the public key; Row Level Security decides what it can see).
 * Returns null instead of throwing when Supabase is not configured, so pages can show a
 * friendly message. Safe to import anywhere: nothing runs until getSupabase() is called.
 */
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseConfigured, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from './config';

let browserClient: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured() || typeof window === 'undefined') return null;
  browserClient ??= createBrowserClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY);
  return browserClient;
}
