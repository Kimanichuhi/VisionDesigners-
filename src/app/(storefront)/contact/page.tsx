import type { Metadata } from 'next';
import { ContactPage } from '@/modules/storefront';

export const metadata: Metadata = { title: 'Contact' };

export default function Page() {
  return <ContactPage />;
}
