import type { Metadata } from 'next';
import { CollectionsPage } from '@/modules/storefront';

export const metadata: Metadata = { title: 'Collections & Fabric Lookbook' };

export default function Page() {
  return <CollectionsPage />;
}
