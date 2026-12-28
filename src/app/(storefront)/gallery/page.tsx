import type { Metadata } from 'next';
import { GalleryBrowser } from '@/modules/gallery';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Gallery: 12 Signature Designs' };

export default function Page() {
  return (
    <ModuleErrorBoundary name="Gallery" feature="gallery">
      <GalleryBrowser />
    </ModuleErrorBoundary>
  );
}
