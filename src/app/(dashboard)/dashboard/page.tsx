import type { ReactNode } from 'react';
import { OpenAlterationsStat } from '@/modules/alterations';
import { AppointmentsStat, UpcomingAppointments } from '@/modules/bookings';
import { NewEnquiriesPanel } from '@/modules/enquiries';
import { ExpensesStat } from '@/modules/expenses';
import { InventoryStat } from '@/modules/inventory';
import { ActiveClientsStat, OrderPipeline, SuitsReadyStat } from '@/modules/measurements';
import { CollectedRevenueStat, PendingBalanceStat } from '@/modules/payments';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';
import type { FeatureName } from '@/shared/config/features';
import { Greeting } from './Greeting';

/** Each widget comes from its own module and fails on its own: a payments crash leaves the rest up. */
function Widget({ name, feature, children }: { name: string; feature: FeatureName; children: ReactNode }) {
  return (
    <ModuleErrorBoundary name={name} feature={feature} silent>
      {children}
    </ModuleErrorBoundary>
  );
}

export default function Page() {
  return (
    <div className="space-y-6">
      <Greeting />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <Widget name="Clients" feature="measurements"><ActiveClientsStat /></Widget>
        <Widget name="Revenue" feature="payments"><CollectedRevenueStat /></Widget>
        <Widget name="Balances" feature="payments"><PendingBalanceStat /></Widget>
        <Widget name="Expenses" feature="expenses"><ExpensesStat /></Widget>
        <Widget name="Appointments" feature="bookings"><AppointmentsStat /></Widget>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Widget name="Order pipeline" feature="measurements"><OrderPipeline /></Widget>
        <Widget name="Upcoming appointments" feature="bookings"><UpcomingAppointments /></Widget>
      </div>

      <div>
        <h2 className="text-xs font-semibold text-slateink mb-3">Needs attention</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Widget name="Enquiries" feature="enquiries"><NewEnquiriesPanel /></Widget>
          <Widget name="Ready for pickup" feature="measurements"><SuitsReadyStat /></Widget>
          <Widget name="Alterations" feature="alterations"><OpenAlterationsStat /></Widget>
          <Widget name="Inventory" feature="inventory"><InventoryStat /></Widget>
        </div>
      </div>
    </div>
  );
}
