import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { accessRedirect, getSessionFor, SignOutButton } from '@/modules/auth';
import { ExportClientsCsvButton } from '@/modules/measurements';
import { DashboardShell, type DashboardNavItem } from '@/shared/components/DashboardShell';
import { FallbackCard } from '@/shared/components/FallbackCard';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { createSupabaseServer } from '@/shared/lib/supabase/server';

export const metadata: Metadata = {
  title: { default: 'Operations Dashboard', template: '%s | Vision Designers Dashboard' },
  robots: { index: false, follow: false },
};

const NAV: DashboardNavItem[] = [
  { href: '/dashboard', label: 'overview', icon: 'overview', description: 'How the studio is doing today.' },
  { href: '/dashboard/clients', label: 'clients & measurements', icon: 'clients', description: 'Client records, orders and body measurements.' },
  { href: '/dashboard/appointments', label: 'appointments', icon: 'appointments', description: 'Fittings and consultations booked online.' },
  { href: '/dashboard/inventory', label: 'fabric inventory', icon: 'inventory', description: 'Fabric rolls in stock, by the meter.' },
  { href: '/dashboard/alterations', label: 'alterations', icon: 'alterations', description: 'Repair and adjustment tickets.' },
  { href: '/dashboard/payments', label: 'payments', icon: 'payments', description: 'Balances, receipts and M-Pesa payments.' },
];

/** Staff only, checked on the server. The database (RLS) enforces the same rule for every query. */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  await connection(); // always check per request, never serve a pre-rendered copy
  const supabase = await createSupabaseServer();
  if (!supabase) {
    return (
      <main className="min-h-screen flex items-center p-4 w-full">
        <FallbackCard title="Dashboard not connected" message={NOT_CONFIGURED} />
      </main>
    );
  }
  const session = await getSessionFor(supabase);
  const path = (await headers()).get('x-pathname') ?? '/dashboard';
  const target = accessRedirect(session, 'admin', path);
  if (target) redirect(target);

  return (
    <DashboardShell
      nav={NAV}
      user={{ name: session?.name ?? '', email: session?.email ?? '' }}
      actions={
        <>
          <ModuleErrorBoundary name="CSV export" feature="measurements" silent>
            <ExportClientsCsvButton />
          </ModuleErrorBoundary>
          <SignOutButton />
        </>
      }
    >
      {children}
    </DashboardShell>
  );
}
