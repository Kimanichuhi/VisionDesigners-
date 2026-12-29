import type { SupabaseClient } from '@supabase/supabase-js';
import { logger } from '@/shared/lib/logger';
import { isOffline, netFail, OFFLINE_ERROR, queueOrRun } from '@/shared/lib/outbox';
import { createRemoteCollection } from '@/shared/lib/remote';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';
import { ENQUIRY_TOPICS, type Enquiry, type EnquiryInput, type EnquiryStatus, type EnquiryTopic } from '../types';

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Validate untrusted input. Shared by the contact form and the /api/enquiries route. */
export function validateEnquiryInput(raw: unknown): Result<EnquiryInput> {
  if (!raw || typeof raw !== 'object') return fail('Invalid message.');
  const r = raw as Record<string, unknown>;
  const topic = text(r.topic, 40) as EnquiryTopic;
  const input: EnquiryInput = {
    name: text(r.name, 100),
    phone: text(r.phone, 30),
    email: text(r.email, 120).toLowerCase(),
    topic: ENQUIRY_TOPICS.includes(topic) ? topic : 'General',
    message: text(r.message, 2000),
  };
  if (!input.name) return fail('Please enter your name.');
  if (!input.phone && !input.email) return fail('Please give a phone number or email so we can reply.');
  if (input.phone && input.phone.replace(/\D/g, '').length < 9) return fail('Please enter a valid phone number.');
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) return fail('Please enter a valid email address.');
  if (input.message.length < 5) return fail('Please write a short message.');
  return ok(input);
}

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

export async function submitEnquiry(raw: EnquiryInput): Promise<Result<string>> {
  const valid = validateEnquiryInput(raw);
  if (!valid.ok) return valid;
  // No connection: keep the message on this device and send it later (returns "" as the id).
  if (isOffline()) {
    const e = valid.data;
    return queueOrRun({ kind: 'enquiries.send', label: `Message from ${e.name}: ${e.topic}`, payload: e, idempotent: false }, () => sendEnquiry(e), { value: '' });
  }
  const r = await sendEnquiry(valid.data);
  return !r.ok && r.error === OFFLINE_ERROR ? fail('The connection dropped while sending. Please check your connection and try again, or WhatsApp us.') : r;
}

async function sendEnquiry(input: EnquiryInput): Promise<Result<string>> {
  try {
    const res = await fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const body = (await res.json()) as Result<{ id: string }>;
    return body.ok ? ok(body.data.id) : fail(body.error);
  } catch (error) {
    return netFail(error, 'Your message could not be sent. Please try again, or WhatsApp us.');
  }
}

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
