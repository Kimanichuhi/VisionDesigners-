'use client';

import { CalendarDays, Clock } from 'lucide-react';
import { Panel, PanelEmpty } from '@/shared/components/ui/Panel';
import { StatTile } from '@/shared/components/ui/StatTile';
import { daysUntil, fmtShortDate, todayIso } from '@/shared/lib/format';
import { useRemote } from '@/shared/lib/use-store';
import { bookingsRemote } from '../services/bookings.service';
import type { Booking } from '../types';
import { BookingStatusBadge } from './BookingStatusBadge';

const upcoming = (list: Booking[]) => {
  const today = todayIso();
  return list.filter((b) => b.status !== 'Completed' && b.date >= today).sort((a, b) => a.date.localeCompare(b.date));
};

export function AppointmentsStat() {
  const { data, loading, failed } = useRemote(bookingsRemote);
  const pending = data.filter((b) => b.status === 'Pending').length;
  return (
    <StatTile
      label="Upcoming appointments"
      icon={CalendarDays}
      tone="ink"
      value={upcoming(data).length}
      hint={pending > 0 ? `${pending} waiting for confirmation` : 'All confirmed'}
      loading={loading}
      failed={failed}
    />
  );
}

const when = (iso: string) => {
  const d = daysUntil(iso);
  return d === 0 ? 'today' : d === 1 ? 'tomorrow' : d !== null && d < 7 ? `in ${d} days` : fmtShortDate(iso);
};

/** The next five fittings and consultations. */
export function UpcomingAppointments() {
  const { data, loading, failed, refresh } = useRemote(bookingsRemote);
  const next = upcoming(data).slice(0, 5);
  return (
    <Panel failed={failed} onRetry={() => void refresh()} title="next appointments" subtitle="Coming up at the studio" href="/dashboard/appointments">
      {loading ? (
        <div className="space-y-2" role="status" aria-label="Loading appointments">
          {[0, 1, 2].map((i) => <div key={i} className="h-11 rounded-lg bg-mist animate-pulse" />)}
        </div>
      ) : next.length === 0 ? (
        <PanelEmpty>No upcoming appointments.</PanelEmpty>
      ) : (
        <ul className="space-y-2">
          {next.map((b) => (
            <li key={b.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-alabaster border border-slate-100 text-xs">
              <span className="w-11 shrink-0 text-center rounded-lg bg-white border border-slate-200 py-1 leading-tight">
                <span className="block text-[10px] text-slateink lowercase">{fmtShortDate(b.date).split(' ')[2] ?? ''}</span>
                <span className="block text-sm font-bold text-ink">{fmtShortDate(b.date).split(' ')[1] ?? ''}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink truncate">{b.name}</span>
                <span className="flex items-center gap-1 text-[11px] text-slateink truncate">
                  <Clock className="w-3 h-3 shrink-0" aria-hidden /> {when(b.date)} · {b.service}
                </span>
              </span>
              <BookingStatusBadge status={b.status} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
