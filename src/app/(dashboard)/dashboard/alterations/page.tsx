import type { Metadata } from 'next';
import { AlterationsManager } from '@/modules/alterations';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Alterations' };

export default function Page() {
  return (
    <ModuleErrorBoundary name="Alterations" feature="alterations">
      <AlterationsManager />
    </ModuleErrorBoundary>
  );
}
