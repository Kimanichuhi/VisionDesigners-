import type { Metadata } from 'next';
import { BookingForm } from '@/modules/bookings';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Book a Fitting Appointment' };

/** /book?service=VD-G01%20-%20Ivory%20Peak%20Groom pre-fills the "Service / Design" field. */
export default async function Page({ searchParams }: { searchParams: Promise<{ service?: string | string[] }> }) {
  const { service } = await searchParams;
  return (
    <ModuleErrorBoundary name="Bookings" feature="bookings">
      <BookingForm initialService={typeof service === 'string' ? service.slice(0, 150) : ''} />
    </ModuleErrorBoundary>
  );
}
