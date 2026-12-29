import type { Metadata } from 'next';
import { ReportsDashboard } from '@/modules/reports';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Reports' };

export default function Page() {
  return (
    <ModuleErrorBoundary name="Reports" feature="reports">
      <ReportsDashboard />
    </ModuleErrorBoundary>
  );
}
