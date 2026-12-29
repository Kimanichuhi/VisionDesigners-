import type { Metadata } from 'next';
import { BookingForm } from '@/modules/bookings';
import { getSiteContent } from '@/modules/content/server';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Book a Fitting Appointment' };

/** /book?service=VD-G01%20-%20Ivory%20Peak%20Groom pre-fills the "Service / Design" field. */
export default async function Page({ searchParams }: { searchParams: Promise<{ service?: string | string[] }> }) {
  const [{ service }, content] = await Promise.all([searchParams, getSiteContent()]);
  return (
    <ModuleErrorBoundary name="Bookings" feature="bookings">
      <BookingForm initialService={typeof service === 'string' ? service.slice(0, 150) : ''} slots={content.booking.slots} />
    </ModuleErrorBoundary>
  );
}
