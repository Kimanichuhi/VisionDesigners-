'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Cloud } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase/config';
import { VdLogo } from './VdLogo';

export interface DashboardNavItem {
  href: string;
  label: string;
}

interface DashboardShellProps {
  nav: DashboardNavItem[];
  /** Header buttons (export, sign out...), supplied by the modules that own them. */
  actions?: ReactNode;
  children: ReactNode;
}

/** Dashboard chrome: header, sidebar (top tab bar on small screens) and the cloud status banner. */
export function DashboardShell({ nav, actions, children }: DashboardShellProps) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === '/dashboard' ? pathname === href : pathname.startsWith(href));

  return (
    <div className="min-h-screen bg-alabaster flex flex-col">
      <header className="bg-jungle text-white px-4 sm:px-6 h-16 flex items-center justify-between sticky top-0 z-30">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <VdLogo variant="light" className="w-9 h-9" />
          <div>
            <div className="text-sm font-bold uppercase tracking-wider">Operations Dashboard</div>
            <div className="text-[10px] text-white/75 uppercase tracking-widest">Vision Designers • Ol Kalou Admin</div>
          </div>
        </Link>
        <div className="flex items-center gap-2">{actions}</div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        <nav aria-label="Dashboard sections" className="bg-white border-b lg:border-b-0 lg:border-r border-slate-200 px-4 sm:px-6 lg:px-4 py-2.5 lg:py-6 overflow-x-auto lg:w-64 lg:shrink-0">
          <div className="flex lg:flex-col gap-2 min-w-max lg:min-w-0 lg:sticky lg:top-22">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? 'page' : undefined}
                className={`px-4 py-2 rounded-full text-xs font-bold uppercase transition ${isActive(item.href) ? 'bg-jungle text-white' : 'text-slateink hover:bg-mist'}`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>

        <main className="flex-1 min-w-0 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
          <div className="bg-jungle-soft border border-jungle/20 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-jungle font-semibold">
              <Cloud className="w-4 h-4 text-orangebrand" />
              {isSupabaseConfigured() ? (
                <span>
                  Connected to <strong>Supabase</strong>: records are shared across all shop devices.
                </span>
              ) : (
                <span>Supabase is not connected. Add your project keys to .env.local.</span>
              )}
            </div>
            <span className="px-3 py-1 rounded-full bg-white text-jungle text-[10px] font-bold uppercase tracking-wider">M-Pesa Receipts Ready</span>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
