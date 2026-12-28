import type { Metadata } from 'next';
import { TeamManager } from '@/modules/team';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Team' };

export default function Page() {
  return (
    <ModuleErrorBoundary name="Team" feature="team">
      <TeamManager />
    </ModuleErrorBoundary>
  );
}
