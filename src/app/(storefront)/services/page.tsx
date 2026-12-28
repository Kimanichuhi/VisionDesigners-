import type { Metadata } from 'next';
import { ServicesPage } from '@/modules/storefront';

export const metadata: Metadata = { title: 'Services & Pricing (KES)' };

export default function Page() {
  return <ServicesPage />;
}
