import type { Metadata } from 'next';
import { getSiteContent } from '@/modules/content/server';
import { GalleryBrowser } from '@/modules/gallery';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';

export const metadata: Metadata = { title: 'Gallery: Signature Designs' };

export default async function Page() {
  const { gallery } = await getSiteContent();
  return (
    <ModuleErrorBoundary name="Gallery" feature="gallery">
      <GalleryBrowser designs={gallery} />
    </ModuleErrorBoundary>
  );
}
