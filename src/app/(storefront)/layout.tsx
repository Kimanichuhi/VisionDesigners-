import type { ReactNode } from 'react';
import { getSiteContent } from '@/modules/content/server';
import { SiteFooter, SiteHeader } from '@/modules/storefront';

export default async function StorefrontLayout({ children }: { children: ReactNode }) {
  const { contact } = await getSiteContent();
  return (
    <div className="flex-1 flex flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter contact={contact} />
    </div>
  );
}
