'use client';

import { FallbackCard } from '@/shared/components/FallbackCard';

/** Clients & Measurements unavailable: a crash here stays inside this section. */
export default function ClientsError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <FallbackCard title="Clients & Measurements unavailable" message="This tab hit a problem. Appointments, inventory and payments still work." onRetry={reset} error={error} scope="dashboard:clients" />;
}
