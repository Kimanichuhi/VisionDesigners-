'use client';

import { InfoTile } from '@/shared/components/ui/StatTile';
import { useRemote } from '@/shared/lib/use-store';
import { alterationsRemote, isOpenTicket } from '../services/alterations.service';

export function OpenAlterationsStat() {
  const { data: tickets } = useRemote(alterationsRemote);
  return <InfoTile label="Open Alterations">{tickets.filter(isOpenTicket).length} tickets</InfoTile>;
}
