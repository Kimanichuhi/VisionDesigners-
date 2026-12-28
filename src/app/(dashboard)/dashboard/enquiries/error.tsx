'use client';

import { FallbackCard } from '@/shared/components/FallbackCard';

/** Enquiries unavailable: a crash here stays inside this section. */
export default function EnquiriesError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <FallbackCard title="Enquiries unavailable" message="This tab hit a problem. The other dashboard tabs still work." onRetry={reset} error={error} scope="dashboard:enquiries" />;
}
