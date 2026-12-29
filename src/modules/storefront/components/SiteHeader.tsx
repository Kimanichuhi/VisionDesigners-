'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Download, Menu, User, X } from 'lucide-react';
import { VdLogo } from '@/shared/components/VdLogo';
import { EXPLORE_NAV, MOBILE_NAV, PRIMARY_NAV } from '../services/storefront.service';
import { InstallAppButton } from './InstallAppButton';

/** Sticky storefront header with desktop nav, "Explore" dropdown and the right-hand mobile drawer. */
export function SiteHeader() {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const close = () => setDrawerOpen(false);

  // Close the drawer on Escape.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const navClass = (href: string) =>
    `px-3 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition ${pathname === href ? 'text-jungle bg-jungle-soft' : 'text-slateink hover:text-jungle hover:bg-jungle-soft'}`;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 text-left shrink-0">
            <VdLogo className="w-10 h-10" />
            <div className="leading-tight">
              <div className="text-base sm:text-lg font-bold tracking-wider uppercase text-jungle">Vision Designers</div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-orangebrand">Ol Kalou Atelier</div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Main">
            {PRIMARY_NAV.map((l) => (
              <Link key={l.href} href={l.href} className={navClass(l.href)} aria-current={pathname === l.href ? 'page' : undefined}>
                {l.label}
              </Link>
            ))}

            <div className="relative group">
              <button type="button" className="px-3 py-2 rounded-full text-xs font-bold uppercase tracking-wider text-slateink hover:text-jungle hover:bg-jungle-soft transition inline-flex items-center gap-1">
                Explore <ChevronDown className="w-3.5 h-3.5" />
              </button>
              <div className="absolute left-0 top-full pt-2 w-60 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-200 z-50">
                <div className="bg-white border border-slate-200 rounded-2xl shadow-xl p-2 flex flex-col">
                  {EXPLORE_NAV.map((l) => (
                    <Link key={l.href} href={l.href} prefetch={false} className="text-left px-3 py-2 rounded-xl text-xs font-semibold text-ink hover:bg-jungle-soft hover:text-jungle transition">
                      {l.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <Link href="/book" className="ml-1 px-4 py-2 rounded-full bg-orangebrand hover:bg-orangebrand-dark text-white text-xs font-bold uppercase tracking-wider transition">
              Book Appointment
            </Link>
            <Link href="/login" prefetch={false} className="ml-1 px-4 py-2 rounded-full border border-jungle text-jungle hover:bg-jungle hover:text-white text-xs font-bold uppercase tracking-wider transition inline-flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" /> Sign In
            </Link>
          </nav>

          <div className="flex lg:hidden items-center gap-2">
            <Link href="/login" prefetch={false} className="p-2.5 rounded-full border border-jungle text-jungle hover:bg-jungle-soft transition" aria-label="Sign In">
              <User className="w-4 h-4" />
            </Link>
            <button type="button" onClick={() => setDrawerOpen(true)} className="p-2.5 rounded-full bg-jungle text-white hover:bg-jungle-dark transition" aria-label="Open Menu" aria-expanded={drawerOpen}>
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {drawerOpen && <div onClick={close} className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-[60]" aria-hidden="true" />}
      <aside
        className={`fixed top-0 right-0 h-full w-80 max-w-[85vw] bg-white z-[70] shadow-2xl transition-transform duration-300 flex flex-col ${drawerOpen ? 'translate-x-0' : 'translate-x-full'}`}
        aria-label="Mobile menu"
        aria-hidden={!drawerOpen}
        inert={!drawerOpen}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-jungle text-white">
          <div className="flex items-center gap-2.5">
            <VdLogo variant="light" className="w-9 h-9" />
            <div>
              <div className="text-sm font-bold uppercase tracking-wider">Vision Designers</div>
              <div className="text-[10px] text-white/80 uppercase tracking-widest">Ol Kalou, Nyandarua</div>
            </div>
          </div>
          <button type="button" onClick={close} className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition" aria-label="Close Menu">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-1">
          {MOBILE_NAV.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              // Off-screen until opened: do not download every page in the background.
              prefetch={false}
              onClick={close}
              className={`text-left px-4 py-3 rounded-xl text-sm font-bold ${l.highlight ? 'text-orangebrand hover:bg-orangebrand-soft' : 'text-ink hover:bg-jungle-soft hover:text-jungle'}`}
            >
              {l.label}
            </Link>
          ))}
          <div className="my-3 border-t border-slate-200" />
          <Link href="/book" prefetch={false} onClick={close} className="w-full py-3 rounded-full bg-orangebrand text-white text-xs font-bold uppercase tracking-wider mb-2 text-center">
            Book Appointment
          </Link>
          <Link href="/login" prefetch={false} onClick={close} className="w-full py-3 rounded-full border border-jungle text-jungle text-xs font-bold uppercase tracking-wider mb-2 text-center">
            Sign In / Staff Portal
          </Link>
          <InstallAppButton onClick={close} className="w-full py-2.5 rounded-full bg-jungle-soft text-jungle text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5">
            <Download className="w-3.5 h-3.5" /> Install App
          </InstallAppButton>
        </div>
      </aside>
    </>
  );
}
