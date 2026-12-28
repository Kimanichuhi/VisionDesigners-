'use client';

import { AlertTriangle } from 'lucide-react';
import { Panel, PanelEmpty } from '@/shared/components/ui/Panel';
import { useRemote } from '@/shared/lib/use-store';
import { fabricsRemote, isLowStock, LOW_STOCK_METERS } from '../services/inventory.service';

/** Fabric rolls that are running out (under LOW_STOCK_METERS). */
export function InventoryStat() {
  const { data: fabrics, loading, failed, refresh } = useRemote(fabricsRemote);
  const low = fabrics.filter(isLowStock).sort((a, b) => a.meters - b.meters);
  return (
    <Panel failed={failed} onRetry={() => void refresh()}
      title="Low fabric stock"
      subtitle={!loading ? `${fabrics.length} roll${fabrics.length === 1 ? "" : "s"} tracked · ${low.length} under ${LOW_STOCK_METERS} m` : 'Loading…'}
      href="/dashboard/inventory"
    >
      {!loading && low.length === 0 ? (
        <PanelEmpty>Every roll is well stocked.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-slate-100">
          {low.slice(0, 5).map((f) => (
            <li key={f.code} className="py-2.5 flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2.5 min-w-0">
                <AlertTriangle className="w-4 h-4 text-orangebrand shrink-0" aria-hidden />
                <span className="min-w-0">
                  <span className="block font-semibold text-ink truncate">{f.name}</span>
                  <span className="block text-[11px] text-slateink truncate">{f.code} · {f.type} · {f.color}</span>
                </span>
              </span>
              <span className="font-bold text-ink tabular-nums shrink-0">{f.meters} m</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
