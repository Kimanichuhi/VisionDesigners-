'use client';

import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { showToast } from '@/shared/lib/toast';
import { useRemote } from '@/shared/lib/use-store';
import { advanceBookingStatus, bookingsRemote } from '../services/bookings.service';
import type { Booking } from '../types';

const advance = async (b: Booking) => {
  const r = await advanceBookingStatus(b);
  if (!r.ok) showToast(r.error);
};

/** Dashboard Appointments tab. */
export function AppointmentsTable() {
  const remote = useRemote(bookingsRemote);
  const bookings = remote.data;
  return (
    <RemoteGate state={remote} name="Appointments">
    <section className="bg-white border border-slate-200 rounded-3xl overflow-x-auto soft-card-shadow">
      <table className="w-full text-left border-collapse min-w-[650px]">
        <thead className="bg-mist text-[11px] uppercase tracking-wider text-slateink">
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
            <tr key={b.id}>
              <td className="px-5 py-3">
                <div className="font-bold">{b.name}</div>
                <div className="text-[10px] text-slateink">{b.phone}</div>
              </td>
              <td className="px-5 py-3">{b.service}</td>
              <td className="px-5 py-3">{b.date}</td>
              <td className="px-5 py-3">
                <span className="px-2.5 py-1 rounded-full bg-orangebrand-soft text-orangebrand text-[10px] font-bold uppercase">{b.status}</span>
              </td>
              <td className="px-5 py-3 text-right">
                <button type="button" onClick={() => void advance(b)} className="px-3 py-1 rounded-full bg-jungle text-white text-[10px] font-bold uppercase">
                  Toggle Status
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
    </RemoteGate>
  );
}
