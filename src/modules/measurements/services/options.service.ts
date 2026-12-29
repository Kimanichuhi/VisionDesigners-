import { normalizeSection } from '@/modules/content';
import { logger } from '@/shared/lib/logger';
import { getSupabase } from '@/shared/lib/supabase/client';

export interface WeddingOption {
  id: string;
  title: string;
}

export interface OrderOptions {
  weddings: WeddingOption[];
  tailors: string[];
}

/** Choices for the order form and workshop board: open wedding groups and the tailors set in the Website tab. */
export async function loadOrderOptions(): Promise<OrderOptions> {
  const sb = getSupabase();
  if (!sb) return { weddings: [], tailors: [] };
  const [w, t] = await Promise.all([
    sb.from('weddings').select('id, title, status').order('created_at', { ascending: false }),
    sb.from('site_content').select('value').eq('key', 'workshop').maybeSingle(),
  ]);
  if (w.error) logger.warn('order-options', w.error.message);
  if (t.error) logger.warn('order-options', t.error.message);
  return {
    weddings: ((w.data ?? []) as { id: string; title: string; status: string }[]).filter((x) => x.status !== 'Completed').map(({ id, title }) => ({ id, title })),
    tailors: normalizeSection('workshop', t.data?.value ?? {}).tailors,
  };
}
