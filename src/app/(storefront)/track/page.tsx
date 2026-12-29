import type { Metadata } from 'next';
import { mpesaEnabled } from '@/modules/payments/server';
import { TrackOrder } from '@/modules/tracking';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Track My Suit' };

/** /track?q=VD-101 opens straight to that order. */
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  return (
    <ModuleErrorBoundary name="Order tracking" feature="tracking">
      <TrackOrder initialQuery={typeof q === 'string' ? q : ''} payEnabled={mpesaEnabled()} />
    </ModuleErrorBoundary>
  );
}
