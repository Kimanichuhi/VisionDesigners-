'use client';

import { FallbackCard } from '@/shared/components/FallbackCard';

/** Website editor unavailable: a crash here stays inside this section. */
export default function WebsiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <FallbackCard title="Website editor unavailable" message="This tab hit a problem. The other dashboard tabs still work." onRetry={reset} error={error} scope="dashboard:website" />;
}
