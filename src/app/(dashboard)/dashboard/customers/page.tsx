import type { Metadata } from 'next';
import { CustomersManager } from '@/modules/customers';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Customers' };

export default function Page() {
  return (
    <ModuleErrorBoundary name="Customers" feature="customers">
      <CustomersManager />
    </ModuleErrorBoundary>
  );
}
