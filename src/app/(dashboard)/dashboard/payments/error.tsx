'use client';

import { FallbackCard } from '@/shared/components/FallbackCard';

/** Payments unavailable: a crash here stays inside this section. */
export default function PaymentsError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <FallbackCard title="Payments unavailable" message="This tab hit a problem. Client measurements and the other tabs still work." onRetry={reset} error={error} scope="dashboard:payments" />;
}
