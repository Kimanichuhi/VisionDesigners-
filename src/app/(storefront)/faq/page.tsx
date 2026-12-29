import type { Metadata } from 'next';
import { getSiteContent } from '@/modules/content/server';
import { FaqPage } from '@/modules/storefront';

export const metadata: Metadata = { title: 'Testimonials & FAQ' };

export default async function Page() {
  const content = await getSiteContent();
  return <FaqPage testimonials={content.testimonials} faqs={content.faqs} />;
}
