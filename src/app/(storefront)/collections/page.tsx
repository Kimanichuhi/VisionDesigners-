import type { Metadata } from 'next';
import { getSiteContent } from '@/modules/content/server';
import { CollectionsPage } from '@/modules/storefront';

export const metadata: Metadata = { title: 'Collections & Fabric Lookbook' };

export default async function Page() {
  const content = await getSiteContent();
  return <CollectionsPage collections={content.collections} />;
}
