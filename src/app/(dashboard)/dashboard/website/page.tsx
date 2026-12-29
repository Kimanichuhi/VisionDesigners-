import type { Metadata } from 'next';
import { WebsiteEditor } from '@/modules/content';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Website' };

export default function Page() {
  return (
    <ModuleErrorBoundary name="Website" feature="website">
      <WebsiteEditor />
    </ModuleErrorBoundary>
  );
}
