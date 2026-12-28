'use client';

import { FallbackCard } from '@/shared/components/FallbackCard';

/** Fabric Inventory unavailable: a crash here stays inside this section. */
export default function InventoryError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <FallbackCard title="Fabric Inventory unavailable" message="This tab hit a problem. The other dashboard tabs still work." onRetry={reset} error={error} scope="dashboard:inventory" />;
}
