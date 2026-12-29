import type { Metadata } from 'next';
import { WorkshopBoard } from '@/modules/measurements';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Workshop' };

export default function Page() {
  return (
    <ModuleErrorBoundary name="Workshop" feature="workshop">
      <WorkshopBoard />
    </ModuleErrorBoundary>
  );
}
