import type { Metadata } from 'next';
import { JournalPage } from '@/modules/storefront';

export const metadata: Metadata = { title: 'Style Journal' };

export default function Page() {
  return <JournalPage />;
}
