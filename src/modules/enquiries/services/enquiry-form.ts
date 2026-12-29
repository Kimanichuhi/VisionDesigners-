/**
 * Browser side of the public contact form, kept apart from the staff inbox code so the Contact
 * page does not download the database library. Sends through /api/enquiries.
 */
import { isOffline, netFail, OFFLINE_ERROR, queueOrRun } from '@/shared/lib/outbox';
import { fail, ok, type Result } from '@/shared/types/result';
import { ENQUIRY_TOPICS, type EnquiryInput, type EnquiryTopic } from '../types';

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

export async function sendEnquiry(input: EnquiryInput): Promise<Result<string>> {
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
