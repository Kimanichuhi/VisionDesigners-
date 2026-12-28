'use client';

import { useEffect } from 'react';
import { logger } from '@/shared/lib/logger';
import './globals.css';

/**
 * Catastrophic fallback: replaces the root layout itself when it crashes,
 * so it renders its own <html> and <body> and depends on nothing else.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    logger.error('root', error, { digest: error.digest });
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-alabaster text-ink p-4 font-sans">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 max-w-md text-center shadow-xl">
          <h1 className="text-xl font-bold text-jungle mb-2">Vision Designers is temporarily unavailable</h1>
          <p className="text-xs text-slateink mb-5">
            Please try again in a moment. You can still reach us on WhatsApp or call <a href="tel:+254700000000" className="font-bold">+254 700 000 000</a>.
          </p>
          <button type="button" onClick={reset} className="px-6 py-2.5 rounded-full bg-jungle text-white text-xs font-bold uppercase tracking-wider">
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
