import type { Metadata } from 'next';
import { WeddingsManager } from '@/modules/weddings';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Weddings' };

export default function Page() {
  return (
    <ModuleErrorBoundary name="Weddings" feature="weddings">
      <WeddingsManager />
    </ModuleErrorBoundary>
  );
}
