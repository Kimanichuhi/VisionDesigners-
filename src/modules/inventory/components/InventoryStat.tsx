'use client';

import { InfoTile } from '@/shared/components/ui/StatTile';
import { useRemote } from '@/shared/lib/use-store';
import { fabricsRemote, isLowStock } from '../services/inventory.service';

export function InventoryStat() {
  const { data: fabrics } = useRemote(fabricsRemote);
  const low = fabrics.filter(isLowStock).length;
  return (
    <InfoTile label="Fabric Rolls">
      {fabrics.length} tracked{low > 0 ? `, ${low} low` : ''}
    </InfoTile>
  );
}
