import type { Metadata } from 'next';
import { AppointmentsTable } from '@/modules/bookings';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Appointments' };

export default function Page() {
  return (
    <ModuleErrorBoundary name="Appointments" feature="bookings">
      <AppointmentsTable />
    </ModuleErrorBoundary>
  );
}
