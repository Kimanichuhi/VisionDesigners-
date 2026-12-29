/**
 * Server-only entry point: import from '@/modules/content/server' in pages and layouts.
 * Website content is cached and refreshed when staff save on the dashboard (tag below),
 * or after 5 minutes at the latest.
 */
import { unstable_cache } from 'next/cache';
import { errorMessage, logger } from '@/shared/lib/logger';
import { getSupabasePublic } from '@/shared/lib/supabase/public';
import { buildSiteContent, DEFAULT_SITE_CONTENT } from './services/normalize';
import type { SiteContent } from './types';

export const SITE_CONTENT_TAG = 'site-content';

const loadFromDatabase = unstable_cache(
  async (): Promise<{ key: string; value: unknown }[] | null> => {
    const sb = getSupabasePublic();
    if (!sb) return null;
    const { data, error } = await sb.from('site_content').select('key, value');
    if (error) {
      // e.g. the migration has not been run yet: the built-in content keeps the site working.
      logger.warn('content', `Using built-in content: ${error.message}`);
      return null;
    }
    return data as { key: string; value: unknown }[];
  },
  ['site-content-v1'],
  { tags: [SITE_CONTENT_TAG], revalidate: 300 },
);

/** All website content (stored edits merged over the defaults). Never throws. */
export async function getSiteContent(): Promise<SiteContent> {
  try {
    const rows = await loadFromDatabase();
    return rows ? buildSiteContent(rows) : DEFAULT_SITE_CONTENT;
  } catch (error) {
    logger.warn('content', errorMessage(error));
    return DEFAULT_SITE_CONTENT;
  }
}
