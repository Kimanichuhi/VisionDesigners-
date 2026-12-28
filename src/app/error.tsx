'use client';

import Link from 'next/link';
import { FallbackCard } from '@/shared/components/FallbackCard';

/** Global crash fallback for any route without a closer error boundary. */
export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4">
      <FallbackCard title="Something went wrong" message="This page hit an unexpected problem. Please try again." onRetry={reset} error={error} scope="app" />
      <Link href="/" className="text-xs font-bold text-jungle hover:text-orangebrand">
        Back to Storefront
      </Link>
    </div>
  );
}
