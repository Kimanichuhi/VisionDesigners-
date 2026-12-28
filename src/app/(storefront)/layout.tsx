import type { ReactNode } from 'react';
import { SiteFooter, SiteHeader } from '@/modules/storefront';

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex-1 flex flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
