import type { Metadata } from 'next';
import Link from 'next/link';
import { VdLogo } from '@/shared/components/VdLogo';

export const metadata: Metadata = { title: 'You are offline', robots: { index: false, follow: false } };

const PAGES = [
  ['/', 'Home'],
  ['/collections', 'Collections'],
  ['/gallery', 'Gallery'],
  ['/services', 'Services & prices'],
  ['/book', 'Book a fitting'],
  ['/contact', 'Contact & directions'],
] as const;

/** Shown by the service worker when a page is needed that was never saved on this device. */
export default function OfflinePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 soft-card-shadow text-center">
        <VdLogo variant="dark" className="w-12 h-12 mx-auto mb-4" />
        <h1 className="text-xl font-bold text-jungle">You are offline</h1>
        <p className="text-xs text-slateink mt-2 leading-relaxed">
          This page has not been saved on this device yet. These pages work without a connection. Anything you save while offline is kept and sent when you are back online.
        </p>
        <ul className="grid grid-cols-2 gap-2 mt-6">
          {PAGES.map(([href, label]) => (
            <li key={href}>
              <Link href={href} className="block px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-ink hover:border-jungle">
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/dashboard" className="inline-block mt-4 text-[11px] font-semibold text-jungle hover:underline">
          Staff: open the dashboard
        </Link>
      </div>
    </main>
  );
}
