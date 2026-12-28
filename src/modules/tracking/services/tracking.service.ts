import type { SupabaseClient } from '@supabase/supabase-js';
import { ORDER_STAGES, type OrderStage } from '@/modules/measurements';
import { logger } from '@/shared/lib/logger';
import { fail, ok, type Result } from '@/shared/types/result';
import type { TrackedOrder } from '../types';

/** Lookup error codes, mapped to HTTP statuses by /api/track. */
export type TrackError = 'NOT_FOUND' | 'NOT_CONFIGURED' | 'LOOKUP_FAILED' | 'BAD_QUERY';

export function stageIndex(status: string): number {
  return Math.max(0, ORDER_STAGES.findIndex((s) => s.toLowerCase() === status.toLowerCase()));
}

interface TrackRow {
  id: string;
  first_name: string;
  order_desc: string;
  status: OrderStage;
  due: string | null;
  total: number;
  paid: number;
}

/** Server side: the track_order database function matches an order id or phone number. */
export async function findOrder(sb: SupabaseClient, query: string): Promise<Result<TrackedOrder>> {
  const q = query.trim();
  if (!q || q.length > 40) return fail('BAD_QUERY');
  const { data, error } = await sb.rpc('track_order', { q });
  if (error) {
    logger.error('tracking', error);
    return fail('LOOKUP_FAILED');
  }
  const row = (data as TrackRow[] | null)?.[0];
  if (!row) return fail('NOT_FOUND');
  return ok({
    id: row.id,
    firstName: row.first_name,
    order: row.order_desc,
    status: row.status,
    due: row.due ?? '',
    total: Number(row.total),
    paid: Number(row.paid),
  });
}

/** Browser side: ask /api/track. Never throws. */
export async function lookupOrder(query: string): Promise<Result<TrackedOrder>> {
  try {
    const res = await fetch(`/api/track?q=${encodeURIComponent(query)}`, { cache: 'no-store' });
    const body = (await res.json()) as Result<TrackedOrder>;
    return body.ok ? ok(body.data) : fail(body.error ?? 'LOOKUP_FAILED');
  } catch {
    return fail('LOOKUP_FAILED');
  }
}
