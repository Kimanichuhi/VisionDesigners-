import type { SupabaseClient } from '@supabase/supabase-js';
import { logger } from '@/shared/lib/logger';
import { netFail, queueOrRun } from '@/shared/lib/outbox';
import { createRemoteCollection } from '@/shared/lib/remote';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';
import type { Booking, BookingInput, BookingStatus } from '../types';
import { sendBooking } from './booking-form';

export { createBooking, fetchFullSlots, validateBookingInput } from './booking-form';

const DEFAULT_SERVICE = 'Bespoke Consultation';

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

