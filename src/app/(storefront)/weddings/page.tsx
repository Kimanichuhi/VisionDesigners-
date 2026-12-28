import type { Metadata } from 'next';
import { WeddingsPage } from '@/modules/storefront';

export const metadata: Metadata = { title: 'Weddings & Groomsmen' };

export default function Page() {
  return <WeddingsPage />;
}
