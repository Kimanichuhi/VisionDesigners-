import type { SupabaseClient } from '@supabase/supabase-js';
import { logger } from '@/shared/lib/logger';
import { isOffline, netFail, OFFLINE_ERROR, queueOrRun } from '@/shared/lib/outbox';
import { createRemoteCollection } from '@/shared/lib/remote';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';
import type { Booking, BookingInput, BookingStatus } from '../types';

const DEFAULT_SERVICE = 'Bespoke Consultation';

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

// ---------------------------------------------------------------- server side (called by /api/bookings)

/** Save a booking through the create_booking database function. Returns the new id ("BK-103"). */
export async function insertBooking(sb: SupabaseClient, input: BookingInput): Promise<Result<string>> {
  const { data, error } = await sb.rpc('create_booking', {
    p_name: input.name,
    p_phone: input.phone,
    p_email: input.email ?? '',
    p_date: input.date,
    p_time: input.time || null,
    p_service: input.service ?? '',
    p_notes: input.notes ?? '',
  });
  if (error || typeof data !== 'string') {
    logger.error('bookings', error ?? 'create_booking returned no id');
    // Reasons the customer can fix themselves come straight from the database.
    if (error && /just been booked|not available|from today|within the next year/.test(error.message)) return fail(error.message + '.');
    return fail('Your booking could not be saved. Please try again or WhatsApp us.');
  }
  return ok(data);
}

export function bookingNotificationText(b: BookingInput, id: string): string {
  return `New booking ${id}: ${b.name} (${b.phone}) for ${b.service || DEFAULT_SERVICE} on ${b.date}${b.time ? ` at ${b.time}` : ''}.${b.notes ? ` Notes: ${b.notes}` : ''}`;
}

// ---------------------------------------------------------------- browser side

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

async function sendBooking(input: BookingInput): Promise<Result<string>> {
  try {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const body = (await res.json()) as Result<{ id: string }>;
    if (!body.ok) return fail(body.error);
    void bookingsRemote.refresh();
    return { ok: true, data: body.data.id };
  } catch (error) {
    return netFail(error, 'Your booking could not be sent. Please try again, or WhatsApp us to book.');
  }
}

/**
 * Bookings this visitor may see: all of them for staff, only their own for a signed-in client.
 * Row Level Security in the database does the filtering.
 */
async function loadBookings(): Promise<Result<Booking[]>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb
    .from('bookings')
    .select('id, name, phone, email, date, time, service, notes, status')
    .order('created_at', { ascending: false });
  if (error) {
    logger.error('bookings', error);
    return fail('Could not load appointments.');
  }
  return ok(data as Booking[]);
}

export const bookingsRemote = createRemoteCollection<Booking[]>([], loadBookings, { cache: 'bookings' });

const NEXT_STATUS: Record<BookingStatus, BookingStatus> = { Pending: 'Confirmed', Confirmed: 'Completed', Completed: 'Completed' };

export async function advanceBookingStatus(booking: Booking): Promise<Result<void>> {
  const payload = { id: booking.id, status: NEXT_STATUS[booking.status] };
  return queueOrRun({ kind: 'bookings.status', label: `Appointment ${booking.id} (${booking.name}) set to ${payload.status}`, payload, idempotent: true }, () => sendBookingStatus(payload), {
    value: undefined,
    apply: () => bookingsRemote.update((list) => list.map((b) => (b.id === booking.id ? { ...b, status: payload.status } : b))),
  });
}

async function sendBookingStatus(p: { id: string; status: BookingStatus }): Promise<Result<void>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { error } = await sb.from('bookings').update({ status: p.status }).eq('id', p.id);
  if (error) {
    logger.error('bookings', error);
    return netFail(error, 'Could not update the appointment.');
  }
  void bookingsRemote.refresh();
  return ok(undefined);
}

export const bookingsOutbox = { 'bookings.create': sendBooking, 'bookings.status': sendBookingStatus };

/** Server side: times already full on a day (full_slots database function). */
export async function fullSlots(sb: SupabaseClient, date: string): Promise<Result<string[]>> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail('Bad date.');
  const { data, error } = await sb.rpc('full_slots', { p_date: date });
  if (error) {
    logger.error('bookings', error);
    return fail('Could not check availability.');
  }
  return ok(((data ?? []) as unknown[]).map((x) => (typeof x === 'string' ? x : String((x as Record<string, unknown>).full_slots ?? ''))).filter(Boolean));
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
