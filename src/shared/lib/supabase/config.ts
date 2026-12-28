/**
 * Supabase connection settings. Both key names are accepted: Supabase's newer
 * "publishable" / "secret" keys and the older "anon" / "service_role" keys.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_PUBLIC_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = (): boolean => Boolean(SUPABASE_URL && SUPABASE_PUBLIC_KEY);

export const NOT_CONFIGURED = 'Supabase is not connected yet. Add your project keys to .env.local (see .env.example).';
