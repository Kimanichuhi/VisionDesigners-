'use client';

import { Banknote, Hourglass } from 'lucide-react';
import { balanceOf, clientsRemote } from '@/modules/measurements';
import { StatTile } from '@/shared/components/ui/StatTile';
import { fmtKES } from '@/shared/lib/format';
import { useRemote } from '@/shared/lib/use-store';
import { paymentTotals } from '../services/payments.service';

export function CollectedRevenueStat() {
  const { data, loading, failed } = useRemote(clientsRemote);
  const t = paymentTotals(data);
  const billed = t.collected + t.pending;
  const pct = billed > 0 ? Math.round((t.collected / billed) * 100) : 0;
  return (
    <StatTile
      label="Collected revenue"
      icon={Banknote}
      value={fmtKES(t.collected)}
      hint={billed > 0 ? `${pct}% of ${fmtKES(billed)} billed` : 'No orders billed yet'}
      loading={loading}
      failed={failed}
    />
  );
}

export function PendingBalanceStat() {
  const { data, loading, failed } = useRemote(clientsRemote);
  const owing = data.filter((c) => balanceOf(c) > 0).length;
  return (
    <StatTile
      label="Pending balance"
      icon={Hourglass}
      tone="orange"
      value={fmtKES(paymentTotals(data).pending)}
      hint={`${owing} order${owing === 1 ? '' : 's'} still owing`}
      loading={loading}
      failed={failed}
    />
  );
}
