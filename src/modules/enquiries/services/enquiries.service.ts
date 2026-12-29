import type { SupabaseClient } from '@supabase/supabase-js';
import { logger } from '@/shared/lib/logger';
import { netFail, queueOrRun } from '@/shared/lib/outbox';
import { createRemoteCollection } from '@/shared/lib/remote';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';
import type { Enquiry, EnquiryInput, EnquiryStatus } from '../types';
import { sendEnquiry } from './enquiry-form';

export { submitEnquiry, validateEnquiryInput } from './enquiry-form';

// ---------------------------------------------------------------- server side (called by /api/enquiries)

/** Save through the submit_enquiry database function. Returns the new id ("EQ-104"). */
export async function insertEnquiry(sb: SupabaseClient, input: EnquiryInput): Promise<Result<string>> {
  const { data, error } = await sb.rpc('submit_enquiry', {
    p_name: input.name,
    p_phone: input.phone,
    p_email: input.email,
    p_topic: input.topic,
    p_message: input.message,
  });
  if (error || typeof data !== 'string') {
    logger.error('enquiries', error ?? 'submit_enquiry returned no id');
    return fail('Your message could not be sent. Please try again or WhatsApp us.');
  }
  return ok(data);
}

export function enquiryNotificationText(e: EnquiryInput, id: string): string {
  const contact = [e.phone, e.email].filter(Boolean).join(' / ');
  return `New enquiry ${id} (${e.topic}) from ${e.name} (${contact}): ${e.message.slice(0, 300)}`;
}

// ---------------------------------------------------------------- browser side

interface EnquiryRow extends Omit<Enquiry, 'createdAt'> {
  created_at: string;
}

/** Staff inbox. Row Level Security returns nothing to anyone but admins. */
async function loadEnquiries(): Promise<Result<Enquiry[]>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb
    .from('enquiries')
    .select('id, name, phone, email, topic, message, status, created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) {
    logger.error('enquiries', error);
    return fail('Could not load enquiries.');
  }
  return ok((data as EnquiryRow[]).map(({ created_at, ...e }) => ({ ...e, createdAt: created_at })));
}

export const enquiriesRemote = createRemoteCollection<Enquiry[]>([], loadEnquiries, { cache: 'enquiries' });

export const isNewEnquiry = (e: Enquiry): boolean => e.status === 'New';

export async function setEnquiryStatus(enquiry: Enquiry, status: EnquiryStatus): Promise<Result<void>> {
  const payload = { id: enquiry.id, status };
  return queueOrRun({ kind: 'enquiries.status', label: `Message ${enquiry.id} (${enquiry.name}) marked ${status}`, payload, idempotent: true }, () => sendEnquiryStatus(payload), {
    value: undefined,
    apply: () => enquiriesRemote.update((list) => list.map((e) => (e.id === enquiry.id ? { ...e, status } : e))),
  });
}

async function sendEnquiryStatus(p: { id: string; status: EnquiryStatus }): Promise<Result<void>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { error } = await sb.from('enquiries').update({ status: p.status }).eq('id', p.id);
  if (error) {
    logger.error('enquiries', error);
    return netFail(error, 'Could not update the enquiry.');
  }
  void enquiriesRemote.refresh();
  return ok(undefined);
}

export const enquiriesOutbox = { 'enquiries.send': sendEnquiry, 'enquiries.status': sendEnquiryStatus };

/** "2 h ago", "3 days ago", or a date. */
export function timeAgo(iso: string, now = Date.now()): string {
  const mins = Math.round((now - new Date(iso).getTime()) / 60_000);
  if (!Number.isFinite(mins)) return '';
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
