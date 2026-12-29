/** Dashboard side: load and save website sections (staff only; the database checks). */
import { logger } from '@/shared/lib/logger';
import { isNetworkError, NEEDS_CONNECTION } from '@/shared/lib/outbox';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';
import type { ContentKey, SiteContent } from '../types';
import { buildSiteContent, normalizeSection } from './normalize';

export async function loadEditableContent(): Promise<Result<{ content: SiteContent; saved: ContentKey[] }>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb.from('site_content').select('key, value');
  if (error) {
    logger.error('content', error);
    return fail('Could not load the website content. Has the latest database update been run?');
  }
  const rows = data as { key: ContentKey; value: unknown }[];
  return ok({ content: buildSiteContent(rows), saved: rows.map((r) => r.key) });
}

/** Ask the server to show the new content on the website straight away. */
async function refreshWebsite(): Promise<void> {
  try {
    await fetch('/api/content/revalidate', { method: 'POST' });
  } catch {
    // Not fatal: the website refreshes itself within 5 minutes anyway.
  }
}

export async function saveSection<K extends ContentKey>(key: K, value: SiteContent[K]): Promise<Result<SiteContent[K]>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const clean = normalizeSection(key, value);
  const { error } = await sb.from('site_content').upsert({ key, value: clean }, { onConflict: 'key' });
  if (error) {
    logger.error('content', error);
    return fail(isNetworkError(error) ? NEEDS_CONNECTION : 'Could not save. Check your connection and try again.');
  }
  await refreshWebsite();
  return ok(clean);
}

/** Go back to the built-in content for one section. */
export async function resetSection(key: ContentKey): Promise<Result<void>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { error } = await sb.from('site_content').delete().eq('key', key);
  if (error) {
    logger.error('content', error);
    return fail(isNetworkError(error) ? NEEDS_CONNECTION : 'Could not reset this section.');
  }
  await refreshWebsite();
  return ok(undefined);
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Upload a photo to the public site-images bucket and return its URL. */
export async function uploadSiteImage(file: File): Promise<Result<string>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  if (!IMAGE_TYPES.includes(file.type)) return fail('Please choose a JPG, PNG or WebP photo.');
  if (file.size > 5 * 1024 * 1024) return fail('That photo is over 5 MB. Please choose a smaller one.');
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
  const { error } = await sb.storage.from('site-images').upload(path, file, { contentType: file.type, upsert: false });
  if (error) {
    logger.error('content', error);
    return fail(isNetworkError(error) ? NEEDS_CONNECTION : 'Could not upload the photo. Please try again.');
  }
  return ok(sb.storage.from('site-images').getPublicUrl(path).data.publicUrl);
}
