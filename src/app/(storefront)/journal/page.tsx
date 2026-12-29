import type { Metadata } from 'next';
import { getSiteContent } from '@/modules/content/server';
import { JournalPage } from '@/modules/storefront';

export const metadata: Metadata = { title: 'Style Journal' };

export default async function Page() {
  const content = await getSiteContent();
  return <JournalPage articles={content.journal} />;
}
