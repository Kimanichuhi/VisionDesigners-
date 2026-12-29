'use client';

import { notifyBookingConfirmed } from '@/modules/notifications';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { fmtShortDate } from '@/shared/lib/format';
import { showToast } from '@/shared/lib/toast';
import { useRemote } from '@/shared/lib/use-store';
import { advanceBookingStatus, bookingsRemote } from '../services/bookings.service';
import type { Booking } from '../types';
import { BookingStatusBadge } from './BookingStatusBadge';

const advance = async (b: Booking) => {
  const r = await advanceBookingStatus(b);
  if (!r.ok) return showToast(r.error);
  if (b.status === 'Pending') {
    // Just confirmed: let the customer know by SMS (if messages are set up).
    const n = await notifyBookingConfirmed(b.id);
    showToast(n.sent ? n.message : `${b.id} confirmed. Customer not texted: ${n.message}`);
  }
};

/** Dashboard Appointments tab. */
export function AppointmentsTable() {
  const remote = useRemote(bookingsRemote);
  const bookings = remote.data;
  return (
    <RemoteGate state={remote} name="Appointments">
    <section className="bg-white border border-slate-200 rounded-2xl overflow-x-auto soft-card-shadow">
      <table className="w-full text-left border-collapse min-w-[650px]">
        <thead className="bg-alabaster border-b border-slate-200 text-[11px] font-semibold text-slateink">
          <tr>
            <th className="px-5 py-3">Client</th>
            <th className="px-5 py-3">Service</th>
            <th className="px-5 py-3">Date</th>
            <th className="px-5 py-3">Status</th>
            <th className="px-5 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-xs">
          {bookings.length === 0 && (
            <tr>
              <td colSpan={5} className="p-6 text-center text-slateink">
                No appointments yet.
              </td>
            </tr>
          )}
          {bookings.map((b) => (
            <tr className="hover:bg-alabaster/70 transition-colors" key={b.id}>
              <td className="px-5 py-3">
                <div className="font-bold">{b.name}</div>
                <div className="text-[10px] text-slateink">{b.phone}</div>
              </td>
              <td className="px-5 py-3">{b.service}</td>
              <td className="px-5 py-3 whitespace-nowrap">
                {fmtShortDate(b.date)}
                {b.time && <span className="block text-[11px] text-slateink">{b.time}</span>}
              </td>
              <td className="px-5 py-3">
                <BookingStatusBadge status={b.status} />
              </td>
              <td className="px-5 py-3 text-right">
                {b.status === 'Completed' ? (
                  <span className="text-[11px] text-slateink">Done</span>
                ) : (
                  <button type="button" onClick={() => void advance(b)} className="px-3 py-1.5 rounded-lg bg-jungle hover:bg-jungle-dark text-white text-[11px] font-semibold transition">
                    {b.status === 'Pending' ? 'Confirm' : 'Mark done'}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
    </RemoteGate>
  );
}
