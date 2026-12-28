import type { Metadata } from 'next';
import { InventoryManager } from '@/modules/inventory';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Fabric Inventory' };

export default function Page() {
  return (
    <ModuleErrorBoundary name="Fabric Inventory" feature="inventory">
      <InventoryManager />
    </ModuleErrorBoundary>
  );
}
