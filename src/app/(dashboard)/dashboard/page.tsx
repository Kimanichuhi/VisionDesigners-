import type { ReactNode } from 'react';
import { OpenAlterationsStat } from '@/modules/alterations';
import { AppointmentsStat } from '@/modules/bookings';
import { InventoryStat } from '@/modules/inventory';
import { ActiveClientsStat, SuitsReadyStat } from '@/modules/measurements';
import { CollectedRevenueStat, PendingBalanceStat } from '@/modules/payments';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';
import type { FeatureName } from '@/shared/config/features';

/** Each tile comes from its own module and fails on its own: a payments crash leaves the other tiles up. */
function Widget({ name, feature, children }: { name: string; feature: FeatureName; children: ReactNode }) {
  return (
    <ModuleErrorBoundary name={name} feature={feature} silent>
      {children}
    </ModuleErrorBoundary>
  );
}

export default function Page() {
  return (
    <section className="space-y-6">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Widget name="Clients" feature="measurements"><ActiveClientsStat /></Widget>
        <Widget name="Revenue" feature="payments"><CollectedRevenueStat /></Widget>
        <Widget name="Balances" feature="payments"><PendingBalanceStat /></Widget>
        <Widget name="Appointments" feature="bookings"><AppointmentsStat /></Widget>
      </div>
      <div className="bg-white border border-slate-200 rounded-3xl p-6 soft-card-shadow">
        <h3 className="text-lg font-bold text-jungle mb-3">Quick Analytics Summary</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <Widget name="Inventory" feature="inventory"><InventoryStat /></Widget>
          <Widget name="Alterations" feature="alterations"><OpenAlterationsStat /></Widget>
          <Widget name="Orders" feature="measurements"><SuitsReadyStat /></Widget>
        </div>
      </div>
    </section>
  );
}
