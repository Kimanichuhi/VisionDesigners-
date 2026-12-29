/**
 * Browser side of the public booking form, kept apart from the staff code so the Book page
 * does not download the database library. Sends through /api/bookings.
 */
import { isOffline, netFail, OFFLINE_ERROR, queueOrRun } from '@/shared/lib/outbox';
import { refreshLoadedRemote } from '@/shared/lib/remote';
import { fail, ok, type Result } from '@/shared/types/result';
import type { BookingInput } from '../types';

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Validate untrusted input. Shared by the booking form and the /api/bookings route. */
export function validateBookingInput(raw: unknown): Result<BookingInput> {
  if (!raw || typeof raw !== 'object') return fail('Invalid booking.');
  const r = raw as Record<string, unknown>;
  const input: BookingInput = {
    name: text(r.name, 100),
    phone: text(r.phone, 30),
    email: text(r.email, 120).toLowerCase(),
    date: text(r.date, 10),
    time: text(r.time, 5),
    service: text(r.service, 150),
    notes: text(r.notes, 1000),
  };
  if (!input.name) return fail('Please enter your full name.');
  if (input.phone.replace(/\D/g, '').length < 9) return fail('Please enter a valid phone number.');
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) return fail('Please enter a valid email address.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || Number.isNaN(Date.parse(input.date))) return fail('Please choose a preferred date.');
  if (input.time && !/^[0-2]\d:[0-5]\d$/.test(input.time)) return fail('Please choose a time from the list.');
  return ok(input);
}

/** Public form: validate here for instant feedback, then let the server save it. */
export async function createBooking(raw: BookingInput): Promise<Result<string>> {
  const valid = validateBookingInput(raw);
  if (!valid.ok) return valid;
  // No connection: keep the request on this device and send it later (returns "" as the id).
  if (isOffline()) {
    const b = valid.data;
    return queueOrRun({ kind: 'bookings.create', label: `Booking request: ${b.name}, ${b.date}${b.time ? ` at ${b.time}` : ''}`, payload: b, idempotent: false }, () => sendBooking(b), { value: '' });
  }
  const r = await sendBooking(valid.data);
  return !r.ok && r.error === OFFLINE_ERROR ? fail('The connection dropped while sending. Please check your connection and try again, or WhatsApp us to book.') : r;
}

export async function sendBooking(input: BookingInput): Promise<Result<string>> {
  try {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const body = (await res.json()) as Result<{ id: string }>;
    if (!body.ok) return fail(body.error);
    refreshLoadedRemote(); // staff/customer lists, if open
    return { ok: true, data: body.data.id };
  } catch (error) {
    return netFail(error, 'Your booking could not be sent. Please try again, or WhatsApp us to book.');
  }
}

/** Browser side: which times on this day are taken. */
export async function fetchFullSlots(date: string): Promise<string[]> {
  try {
    const res = await fetch(`/api/bookings/slots?date=${encodeURIComponent(date)}`, { cache: 'no-store' });
    const body = (await res.json()) as Result<string[]>;
    return body.ok ? body.data : [];
  } catch {
    return [];
  }
}
