'use client';

import { FallbackCard } from '@/shared/components/FallbackCard';

/** This page is unavailable: a crash here stays inside this section. */
export default function StorefrontError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <FallbackCard title="This page is unavailable" message="Something went wrong loading this page. The rest of the site still works." onRetry={reset} error={error} scope="storefront" />;
}
