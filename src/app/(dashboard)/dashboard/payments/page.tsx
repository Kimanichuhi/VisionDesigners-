import type { Metadata } from 'next';
import { PaymentsPanel } from '@/modules/payments';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Payments & Receipts' };

export default function Page() {
  return (
    <ModuleErrorBoundary name="Payments" feature="payments">
      <PaymentsPanel />
    </ModuleErrorBoundary>
  );
}
