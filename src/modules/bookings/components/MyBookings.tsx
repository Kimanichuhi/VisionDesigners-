'use client';

import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { useRemote } from '@/shared/lib/use-store';
import { bookingsRemote } from '../services/bookings.service';

/** A signed-in client's own appointments (the database only returns theirs). */
export function MyBookings() {
  const remote = useRemote(bookingsRemote);
  const list = remote.data;
  return (
    <RemoteGate state={remote} name="Appointments">
      {list.length === 0 ? (
        <p className="text-xs text-slateink">No appointments yet. Book a fitting to track your order here!</p>
      ) : (
        <div className="space-y-3 text-sm">
          {list.map((b) => (
            <div key={b.id} className="p-4 rounded-2xl bg-alabaster border border-slate-200 flex justify-between gap-3">
              <div>
                <div className="font-bold text-jungle">{b.service}</div>
                <div className="text-xs text-slateink">
                  {b.date} • {b.id}
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-orangebrand-soft text-orangebrand text-[10px] font-bold uppercase self-center">{b.status}</span>
            </div>
          ))}
        </div>
      )}
    </RemoteGate>
  );
}
