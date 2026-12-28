'use client';

import { InfoTile, StatTile } from '@/shared/components/ui/StatTile';
import { useRemote } from '@/shared/lib/use-store';
import { clientsRemote } from '../services/measurements.service';

export function ActiveClientsStat() {
  const { data: clients, status } = useRemote(clientsRemote);
  return <StatTile label="Active Clients" value={status === 'ready' ? clients.length : '…'} />;
}

export function SuitsReadyStat() {
  const { data: clients } = useRemote(clientsRemote);
  return <InfoTile label="Suits Ready">{clients.filter((c) => c.status === 'Ready for Pickup').length} orders</InfoTile>;
}
