'use client';

import { clientsRemote } from '@/modules/measurements';
import { StatTile } from '@/shared/components/ui/StatTile';
import { fmtKES } from '@/shared/lib/format';
import { useRemote } from '@/shared/lib/use-store';
import { paymentTotals } from '../services/payments.service';

export function CollectedRevenueStat() {
  const { data, status } = useRemote(clientsRemote);
  return <StatTile label="Collected Revenue" value={status === 'ready' ? fmtKES(paymentTotals(data).collected) : '…'} />;
}

export function PendingBalanceStat() {
  const { data, status } = useRemote(clientsRemote);
  return <StatTile label="Pending Balance" value={status === 'ready' ? fmtKES(paymentTotals(data).pending) : '…'} tone="orange" />;
}
