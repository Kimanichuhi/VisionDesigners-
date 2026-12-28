import type { Metadata } from 'next';
import { FaqPage } from '@/modules/storefront';

export const metadata: Metadata = { title: 'Testimonials & FAQ' };

export default function Page() {
  return <FaqPage />;
}
