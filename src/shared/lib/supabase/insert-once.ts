import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';

/**
 * Insert a row that may be sent more than once (offline outbox). The database ignores a
 * repeat with the same client_ref, and this returns the row that was saved the first time.
 * Falls back to a plain insert on databases without the client_ref column yet.
 */
export async function insertOnce<Row>(
  sb: SupabaseClient,
  table: string,
  row: Record<string, unknown>,
  clientRef: string | undefined,
  columns = '*',
): Promise<{ data: Row | null; error: PostgrestError | null }> {
  if (clientRef) {
    const { data, error } = await sb.from(table).upsert({ ...row, client_ref: clientRef }, { onConflict: 'client_ref', ignoreDuplicates: true }).select(columns);
    const missingColumn = error && (error.code === 'PGRST204' || error.code === '42703' || error.code === '42P10' || /client_ref/.test(error.message));
    if (!missingColumn) {
      if (error) return { data: null, error };
      if (Array.isArray(data) && data.length > 0) return { data: data[0] as Row, error: null };
      // Already saved by an earlier attempt: return that row.
      const again = await sb.from(table).select(columns).eq('client_ref', clientRef).maybeSingle();
      return { data: (again.data as Row | null) ?? null, error: again.error };
    }
  }
  const { data, error } = await sb.from(table).insert(row).select(columns).single();
  return { data: (data as Row | null) ?? null, error };
}
