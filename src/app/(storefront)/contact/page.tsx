import type { Metadata } from 'next';
import { getSiteContent } from '@/modules/content/server';
import { ContactPage } from '@/modules/storefront';

export const metadata: Metadata = { title: 'Contact' };

export default async function Page() {
  const content = await getSiteContent();
  return <ContactPage contact={content.contact} />;
}
