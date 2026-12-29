'use client';

import { FallbackCard } from '@/shared/components/FallbackCard';

/** Weddings unavailable: a crash here stays inside this section. */
export default function WeddingsError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <FallbackCard title="Weddings unavailable" message="This tab hit a problem. The other dashboard tabs still work." onRetry={reset} error={error} scope="dashboard:weddings" />;
}
