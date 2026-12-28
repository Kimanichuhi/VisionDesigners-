'use client';

import { FallbackCard } from '@/shared/components/FallbackCard';

/** Dashboard section unavailable: a crash here stays inside this section. */
export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <FallbackCard title="Dashboard section unavailable" message="This section hit a problem. Other dashboard tabs still work." onRetry={reset} error={error} scope="dashboard" />;
}
