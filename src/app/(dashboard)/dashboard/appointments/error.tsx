'use client';

import { FallbackCard } from '@/shared/components/FallbackCard';

/** Appointments unavailable: a crash here stays inside this section. */
export default function AppointmentsError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <FallbackCard title="Appointments unavailable" message="This tab hit a problem. The other dashboard tabs still work." onRetry={reset} error={error} scope="dashboard:appointments" />;
}
