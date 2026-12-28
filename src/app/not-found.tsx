import Link from 'next/link';
import { VdLogo } from '@/shared/components/VdLogo';

export default function NotFound() {
  return (
    <main className="flex-1 flex items-center justify-center p-4 min-h-screen">
      <div className="bg-white border border-slate-200 rounded-3xl p-8 max-w-md w-full text-center soft-card-shadow">
        <VdLogo className="w-14 h-14 mx-auto mb-3" />
        <div className="text-xs font-bold uppercase tracking-[0.2em] text-orangebrand mb-2">404</div>
        <h1 className="text-2xl font-bold text-jungle mb-2">This page could not be found</h1>
        <p className="text-xs text-slateink mb-6">The link may be old, or the page has moved.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href="/" className="px-5 py-2.5 rounded-full bg-jungle text-white text-xs font-bold uppercase tracking-wider">
            Storefront
          </Link>
          <Link href="/gallery" className="px-5 py-2.5 rounded-full border border-jungle text-jungle text-xs font-bold uppercase tracking-wider">
            Gallery
          </Link>
          <Link href="/track" className="px-5 py-2.5 rounded-full bg-orangebrand text-white text-xs font-bold uppercase tracking-wider">
            Track My Suit
          </Link>
        </div>
      </div>
    </main>
  );
}
