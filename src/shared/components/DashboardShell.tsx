'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  ClipboardList,
  Globe,
  Heart,
  Contact,
  Inbox,
  LayoutDashboard,
  Layers,
  Receipt,
  Ruler,
  Scissors,
  UsersRound,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { warmOfflinePages } from '../lib/pwa';
import { isSupabaseConfigured } from '../lib/supabase/config';
import { VdLogo } from './VdLogo';

/** Icon names the server layout can pass (components cannot cross the server/client boundary). */
const ICONS = {
  overview: LayoutDashboard,
  customers: Contact,
  clients: Ruler,
  appointments: CalendarDays,
  inventory: Layers,
  alterations: Scissors,
  payments: Wallet,
  enquiries: Inbox,
  expenses: Receipt,
  team: UsersRound,
  reports: BarChart3,
  website: Globe,
  weddings: Heart,
  workshop: ClipboardList,
} satisfies Record<string, LucideIcon>;

export interface DashboardNavItem {
  href: string;
  /** Sentence case, e.g. "Clients & measurements". */
  label: string;
  icon: keyof typeof ICONS;
  /** One line under the page title. */
  description: string;
}

interface DashboardShellProps {
  nav: DashboardNavItem[];
  user: { name: string; email: string };
  /** Top-bar buttons (export, sign out...), supplied by the modules that own them. */
  actions?: ReactNode;
  children: ReactNode;
}

/** Dashboard chrome: dark sidebar on desktop, scrolling tabs on mobile, page title bar. */
export function DashboardShell({ nav, user, actions, children }: DashboardShellProps) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === '/dashboard' ? pathname === href : pathname.startsWith(href));
  const current = nav.find((n) => isActive(n.href)) ?? nav[0];
  const connected = isSupabaseConfigured();
  const initial = (user.name || user.email).trim().charAt(0).toUpperCase() || '?';
  // Save every tab on this device so the dashboard opens offline.
  useEffect(() => warmOfflinePages(nav.map((n) => n.href)), [nav]);

  return (
    <div className="min-h-screen bg-alabaster lg:flex">
      {/* ---------- desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-jungle-dark text-white sticky top-0 h-screen">
        <Link href="/dashboard" className="flex items-center gap-3 px-6 h-20 border-b border-white/10">
          <VdLogo variant="light" className="w-9 h-9" />
          <div className="leading-tight">
            <div className="text-sm font-bold">Vision Designers</div>
            <div className="text-[11px] text-white/60">Studio admin · Ol Kalou</div>
          </div>
        </Link>

        <nav aria-label="Dashboard sections" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {nav.map((item) => {
            const Icon = ICONS[item.icon];
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
                  active ? 'bg-white/10 text-white font-semibold' : 'text-white/65 hover:text-white hover:bg-white/5'
                }`}
              >
                {active && <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-orangebrand" aria-hidden />}
                <Icon className={`w-4.5 h-4.5 ${active ? 'text-orangebrand' : 'text-white/50 group-hover:text-white/80'}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="m-3 p-3 rounded-2xl bg-white/5 border border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-orangebrand flex items-center justify-center text-sm font-bold" aria-hidden>
              {initial}
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-sm font-semibold truncate">{user.name || 'Staff'}</div>
              <div className="text-[11px] text-white/55 truncate">{user.email}</div>
            </div>
          </div>
          <ConnectionPill connected={connected} className="mt-3" />
        </div>
      </aside>

      {/* ---------- main column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-slate-200">
          <div className="px-4 sm:px-8 h-16 lg:h-20 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Link href="/dashboard" className="lg:hidden shrink-0" aria-label="Dashboard home">
                <VdLogo variant="dark" className="w-8 h-8" />
              </Link>
              <div className="min-w-0">
                <h1 className="text-lg lg:text-xl font-bold text-ink truncate">{current.label}</h1>
                <p className="hidden sm:block text-xs text-slateink truncate">{current.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-full border border-slate-200 bg-white text-xs font-semibold text-jungle hover:border-jungle hover:bg-jungle-soft transition"
                title="Go to the public website"
              >
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden />
                <span className="hidden sm:inline">View website</span>
                <span className="sm:hidden">Website</span>
              </Link>
              {actions}
            </div>
          </div>

          {/* mobile / tablet tabs */}
          <nav aria-label="Dashboard sections" className="lg:hidden overflow-x-auto px-4 sm:px-8 pb-3">
            <div className="flex gap-2 min-w-max">
              {nav.map((item) => {
                const Icon = ICONS[item.icon];
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs border transition ${
                      active ? 'bg-jungle border-jungle text-white font-semibold' : 'border-slate-200 text-slateink bg-white hover:border-jungle/40'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-8 space-y-6">
          {!connected && (
            <div role="alert" className="rounded-2xl border border-coral/30 bg-coral-soft px-4 py-3 text-xs text-coral font-semibold">
              Supabase is not connected. Add your project keys to .env.local.
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}

function ConnectionPill({ connected, className = '' }: { connected: boolean; className?: string }) {
  return (
    <div className={`flex items-center gap-2 text-[11px] text-white/70 ${className}`}>
      <span className="relative flex w-2 h-2">
        {connected && <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-60" />}
        <span className={`relative w-2 h-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-coral'}`} />
      </span>
      {connected ? 'Live · synced across shop devices' : 'Offline · not connected'}
    </div>
  );
}
