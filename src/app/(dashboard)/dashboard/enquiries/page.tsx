import type { Metadata } from 'next';
import { EnquiriesInbox } from '@/modules/enquiries';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Enquiries' };

export default function Page() {
  return (
    <ModuleErrorBoundary name="Enquiries" feature="enquiries">
      <EnquiriesInbox />
    </ModuleErrorBoundary>
  );
}
