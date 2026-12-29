'use client';

import Link from 'next/link';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { fmtShortDate } from '@/shared/lib/format';
import { useRemote } from '@/shared/lib/use-store';
import { bookingsRemote } from '../services/bookings.service';
import { BookingStatusBadge } from './BookingStatusBadge';

/** A signed-in customer's own appointments (the database only returns bookings made on their account). */
export function MyBookings() {
  const remote = useRemote(bookingsRemote);
  const list = remote.data;
  return (
    <RemoteGate state={remote} name="Appointments">
      {list.length === 0 ? (
        <p className="text-xs text-slateink">
          No appointments booked from this account yet.{' '}
          <Link href="/book" className="text-jungle font-bold underline">Book a fitting</Link>
          {' '}while signed in and it will appear here.
        </p>
      ) : (
        <div className="space-y-3 text-sm">
          {list.map((b) => (
            <div key={b.id} className="p-4 rounded-2xl bg-alabaster border border-slate-200 flex justify-between gap-3">
              <div>
                <div className="font-bold text-jungle">{b.service}</div>
                <div className="text-xs text-slateink">
                  {fmtShortDate(b.date)}
                  {b.time && ` at ${b.time}`} · {b.id}
                </div>
              </div>
              <span className="self-center">
                <BookingStatusBadge status={b.status} />
              </span>
            </div>
          ))}
        </div>
      )}
    </RemoteGate>
  );
}
