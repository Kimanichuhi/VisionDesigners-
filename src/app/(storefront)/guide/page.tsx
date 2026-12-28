import type { Metadata } from 'next';
import { GuidePage } from '@/modules/storefront';

export const metadata: Metadata = { title: 'Fabric & Style Guide' };

export default function Page() {
  return <GuidePage />;
}
