/**
 * Feature flags. Turn a broken module off instantly without a code change:
 *   NEXT_PUBLIC_DISABLED_MODULES="payments,inventory"
 * A disabled module renders a friendly "unavailable" card instead of its UI.
 */
export type FeatureName =
  | 'gallery'
  | 'tracking'
  | 'bookings'
  | 'measurements'
  | 'inventory'
  | 'alterations'
  | 'payments'
  | 'enquiries'
  | 'expenses'
  | 'team'
  | 'customers'
  | 'reports'
  | 'website'
  | 'weddings'
  | 'workshop'
  | 'notifications'
  | 'pwa';

const disabled = new Set(
  (process.env.NEXT_PUBLIC_DISABLED_MODULES ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
);

export function isEnabled(feature: FeatureName): boolean {
  return !disabled.has(feature);
}
