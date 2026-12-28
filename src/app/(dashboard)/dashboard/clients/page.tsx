import type { Metadata } from 'next';
import { ClientsManager } from '@/modules/measurements';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Clients & Measurements' };

export default function Page() {
  return (
    <ModuleErrorBoundary name="Clients & Measurements" feature="measurements">
      <ClientsManager />
    </ModuleErrorBoundary>
  );
}
