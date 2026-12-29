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
  { href: '/dashboard', label: 'Overview', icon: 'overview', description: 'How the studio is doing today.' },
  { href: '/dashboard/customers', label: 'Customers', icon: 'customers', description: 'Everyone who has signed up on the website.' },
  { href: '/dashboard/clients', label: 'Clients & measurements', icon: 'clients', description: 'Client records, orders and body measurements.' },
  { href: '/dashboard/appointments', label: 'Appointments', icon: 'appointments', description: 'Fittings and consultations booked online.' },
  { href: '/dashboard/enquiries', label: 'Enquiries', icon: 'enquiries', description: 'Messages sent from the Contact page.' },
  { href: '/dashboard/workshop', label: 'Workshop', icon: 'workshop', description: 'Who is sewing what, and what is due this week.' },
  { href: '/dashboard/weddings', label: 'Weddings', icon: 'weddings', description: 'Group orders for a groom and his party.' },
  { href: '/dashboard/alterations', label: 'Alterations', icon: 'alterations', description: 'Repair and adjustment tickets.' },
  { href: '/dashboard/inventory', label: 'Fabric inventory', icon: 'inventory', description: 'Fabric rolls in stock, by the meter.' },
  { href: '/dashboard/payments', label: 'Payments', icon: 'payments', description: 'Balances, receipts and M-Pesa payments.' },
  { href: '/dashboard/reports', label: 'Reports', icon: 'reports', description: 'Profit, best sellers and busiest months.' },
  { href: '/dashboard/expenses', label: 'Expenses', icon: 'expenses', description: 'Money going out: fabric, rent, wages and more.' },
  { href: '/dashboard/website', label: 'Website', icon: 'website', description: 'Contact details, prices, photos and articles on the public site.' },
  { href: '/dashboard/team', label: 'Team', icon: 'team', description: 'Who can open this dashboard.' },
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
