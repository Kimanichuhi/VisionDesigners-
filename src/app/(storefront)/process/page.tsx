import type { Metadata } from 'next';
import { ProcessPage } from '@/modules/storefront';

export const metadata: Metadata = { title: 'Process & Measurement Guide' };

export default function Page() {
  return <ProcessPage />;
}
