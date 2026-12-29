import type { Metadata } from 'next';
import { getSiteContent } from '@/modules/content/server';
import { ServicesPage } from '@/modules/storefront';

export const metadata: Metadata = { title: 'Services & Pricing (KES)' };

export default async function Page() {
  const content = await getSiteContent();
  return <ServicesPage services={content.services} />;
}
