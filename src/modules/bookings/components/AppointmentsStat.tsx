'use client';

import { StatTile } from '@/shared/components/ui/StatTile';
import { useRemote } from '@/shared/lib/use-store';
import { bookingsRemote } from '../services/bookings.service';

export function AppointmentsStat() {
  const { data, status } = useRemote(bookingsRemote);
  return <StatTile label="Appointments" value={status === 'ready' ? data.length : '…'} tone="ink" />;
}
