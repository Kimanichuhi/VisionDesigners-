'use client';

import { FallbackCard } from '@/shared/components/FallbackCard';

/** Sign-in is temporarily unavailable: a crash here stays inside this section. */
export default function AuthError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <FallbackCard title="Sign-in is temporarily unavailable" message="Please try again in a moment. The storefront still works." onRetry={reset} error={error} scope="auth" />;
}
