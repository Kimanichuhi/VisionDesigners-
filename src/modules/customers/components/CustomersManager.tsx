'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { CalendarCheck, ChevronDown, Download, Mail, MessageCircle, Phone, UserPlus, UsersRound } from 'lucide-react';
import { BookingStatusBadge } from '@/modules/bookings';
import { EnquiryStatusBadge, timeAgo } from '@/modules/enquiries';
import { balanceOf } from '@/modules/measurements';
import { whatsappUrl } from '@/modules/notifications';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { StatTile } from '@/shared/components/ui/StatTile';
import { fmtKES, fmtShortDate } from '@/shared/lib/format';
import { showToast } from '@/shared/lib/toast';
import { useRemote } from '@/shared/lib/use-store';
import type { Result } from '@/shared/types/result';
import {
  customersRemote,
  displayName,
  exportCustomersCsv,
  filterCustomers,
  fmtDateTime,
  isNewCustomer,
  linkOrder,
  loadCustomerDetail,
} from '../services/customers.service';
import type { CustomerAccount, CustomerDetail } from '../types';

type Filter = 'customers' | 'staff' | 'all';

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Customers tab: everyone who has signed up on the website, with their history at the shop. */
export function CustomersManager() {
  const remote = useRemote(customersRemote);
  const [filter, setFilter] = useState<Filter>('customers');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const all = remote.data;
  const customers = all.filter((c) => c.role === 'client');
  const staff = all.filter((c) => c.role === 'admin');
  const base = filter === 'customers' ? customers : filter === 'staff' ? staff : all;
  const list = filterCustomers(base, query);
  const newThisWeek = customers.filter((c) => isNewCustomer(c)).length;
  const booked = customers.filter((c) => c.bookingsCount > 0).length;

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatTile label="Customer accounts" value={customers.length} hint={`${staff.length} staff account${staff.length === 1 ? '' : 's'}`} icon={UsersRound} loading={remote.loading} failed={remote.failed} />
        <StatTile label="New this week" value={newThisWeek} hint="Signed up in the last 7 days" icon={UserPlus} tone="orange" loading={remote.loading} failed={remote.failed} />
        <StatTile
          label="Have booked"
          value={booked}
          hint={customers.length ? `${Math.round((booked / customers.length) * 100)}% of customers` : 'No customers yet'}
          icon={CalendarCheck}
          tone="ink"
          loading={remote.loading}
          failed={remote.failed}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" role="tablist" aria-label="Account type">
          {(
            [
              ['customers', 'Customers', customers.length],
              ['staff', 'Staff', staff.length],
              ['all', 'All', all.length],
            ] as const
          ).map(([key, label, n]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${filter === key ? 'bg-jungle border-jungle text-white' : 'bg-white border-slate-200 text-slateink hover:border-jungle/40'}`}
            >
              {label} <span className="ml-1 tabular-nums opacity-75">{n}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            placeholder="Search name, email or phone…"
            aria-label="Search customers"
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:border-jungle focus:outline-none flex-1 sm:w-64"
          />
          <button
            type="button"
            onClick={() => exportCustomersCsv(list)}
            disabled={list.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-ink hover:border-jungle/40 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" aria-hidden /> Export CSV
          </button>
        </div>
      </div>

      <RemoteGate state={remote} name="Customer accounts">
        <div className="bg-white border border-slate-200 rounded-2xl soft-card-shadow overflow-hidden">
          <div className="hidden md:grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_2rem] gap-3 px-4 py-2.5 bg-alabaster border-b border-slate-200 text-[11px] font-semibold text-slateink">
            <span>Name</span>
            <span>Phone</span>
            <span>Joined</span>
            <span>Last sign-in</span>
            <span>Activity</span>
            <span className="sr-only">Details</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {list.length === 0 && (
              <li className="p-8 text-center text-xs text-slateink">{query ? 'No matching accounts.' : filter === 'staff' ? 'No staff accounts.' : 'Nobody has signed up yet.'}</li>
            )}
            {list.map((c) => (
              <CustomerRow key={c.id} c={c} open={openId === c.id} onToggle={() => setOpenId(openId === c.id ? null : c.id)} />
            ))}
          </ul>
        </div>
      </RemoteGate>
      <p className="text-[11px] text-slateink">
        Phone numbers come from sign-up or the customer’s latest booking. Orders with a matching phone are listed under each customer: choose “Link to this account” so they can follow it, see their balance and pay online.
      </p>
    </section>
  );
}

function CustomerRow({ c, open, onToggle }: { c: CustomerAccount; open: boolean; onToggle: () => void }) {
  const name = displayName(c);
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`w-full text-left px-4 py-3 grid grid-cols-[minmax(0,1fr)_2rem] md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_2rem] gap-3 items-center transition ${open ? 'bg-alabaster' : 'hover:bg-alabaster/60'}`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-sm font-semibold ${c.role === 'admin' ? 'bg-jungle text-white' : 'bg-mist text-ink'}`} aria-hidden>
            {name.charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-2 text-sm font-semibold text-ink">
              <span className="truncate">{name}</span>
              {c.role === 'admin' && <span className="px-2 py-0.5 rounded-full bg-jungle-soft text-jungle text-[10px] font-semibold shrink-0">Staff</span>}
              {c.role === 'client' && isNewCustomer(c) && <span className="px-2 py-0.5 rounded-full bg-orangebrand-soft text-orangebrand text-[10px] font-semibold shrink-0">New</span>}
            </span>
            <span className="block text-[11px] text-slateink truncate">{c.email}</span>
            <span className="block md:hidden text-[11px] text-slateink truncate">
              Joined {fmtDate(c.joinedAt)}
              {c.phone && ` · ${c.phone}`}
            </span>
          </span>
        </span>
        <span className="hidden md:block text-xs text-ink truncate">{c.phone || <span className="text-slateink">—</span>}</span>
        <span className="hidden md:block text-xs text-ink">{fmtDate(c.joinedAt)}</span>
        <span className="hidden md:block text-xs text-ink">{c.lastSignInAt ? timeAgo(c.lastSignInAt) : <span className="text-slateink">Never</span>}</span>
        <span className="hidden md:flex flex-wrap gap-1.5 text-[11px] text-slateink">
          <Count n={c.bookingsCount} label="booking" />
          <Count n={c.enquiriesCount} label="message" />
          <Count n={c.ordersCount} label="order" />
        </span>
        <ChevronDown className={`w-4 h-4 text-slateink justify-self-end transition ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && <CustomerDetailPanel c={c} />}
    </li>
  );
}

function Count({ n, label }: { n: number; label: string }) {
  if (!n) return null;
  return (
    <span className="px-2 py-0.5 rounded-full bg-mist text-ink tabular-nums">
      {n} {label}
      {n === 1 ? '' : 's'}
    </span>
  );
}

function CustomerDetailPanel({ c }: { c: CustomerAccount }) {
  const [state, setState] = useState<Result<CustomerDetail> | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    void loadCustomerDetail(c.id).then((r) => live && setState(r));
    return () => {
      live = false;
    };
  }, [c.id, attempt]);

  const name = displayName(c);
  const firstName = name.split(' ')[0];

  return (
    <div className="px-4 pb-5 pt-1 bg-alabaster border-t border-slate-100 space-y-4">
      <div className="flex flex-wrap gap-2 pt-3">
        {c.phone && (
          <>
            <a href={whatsappUrl(c.phone, `Hello ${firstName}, this is Vision Designers.`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-jungle hover:bg-jungle-dark text-white text-xs font-semibold">
              <MessageCircle className="w-3.5 h-3.5" aria-hidden /> WhatsApp
            </a>
            <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-ink hover:border-jungle/40">
              <Phone className="w-3.5 h-3.5" aria-hidden /> Call
            </a>
          </>
        )}
        <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-ink hover:border-jungle/40">
          <Mail className="w-3.5 h-3.5" aria-hidden /> Email
        </a>
      </div>

      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Fact label="Full name" value={c.name || 'Not given'} />
        <Fact label="Email" value={c.email} />
        <Fact label="Phone" value={c.phone || 'Not known yet'} />
        <Fact label="Account type" value={c.role === 'admin' ? 'Staff' : 'Customer'} />
        <Fact label="Joined" value={fmtDateTime(c.joinedAt)} />
        <Fact label="Last sign-in" value={fmtDateTime(c.lastSignInAt)} />
        <Fact label="Email confirmed" value={c.emailConfirmedAt ? fmtDateTime(c.emailConfirmedAt) : 'Not confirmed'} />
        <Fact label="Last booking" value={c.lastBookingDate ? fmtShortDate(c.lastBookingDate) : 'None'} />
      </dl>

      {state === null && <div className="text-xs text-slateink">Loading history…</div>}
      {state && !state.ok && (
        <div className="text-xs text-coral">
          {state.error}{' '}
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="underline font-semibold">
            Try again
          </button>
        </div>
      )}
      {state?.ok && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <HistoryList title="Bookings" empty="No bookings yet.">
            {state.data.bookings.map((b) => (
              <li key={b.id} className="py-2.5 flex items-start justify-between gap-2">
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-ink truncate">{b.service}</span>
                  <span className="block text-[11px] text-slateink">
                    {b.id} · {fmtShortDate(b.date)}
                    {b.time && ` ${b.time}`}
                  </span>
                  {b.notes && <span className="block text-[11px] text-slateink truncate">“{b.notes}”</span>}
                </span>
                <BookingStatusBadge status={b.status} />
              </li>
            ))}
          </HistoryList>
          <HistoryList title="Tailoring orders" empty="No orders with this customer’s phone number yet.">
            {state.data.orders.map((o) => {
              const owing = balanceOf(o);
              return (
                <li key={o.id} className="py-2.5">
                  <span className="flex items-start justify-between gap-2">
                    <span className="block text-xs font-semibold text-ink truncate">{o.orderDesc}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-jungle-soft text-jungle shrink-0">{o.status}</span>
                  </span>
                  <span className="block text-[11px] text-slateink">
                    {o.id} · {fmtKES(o.total)} · {owing ? <span className="text-orangebrand font-semibold">{fmtKES(owing)} owing</span> : 'Fully paid'}
                    {o.due && ` · due ${fmtShortDate(o.due)}`}
                  </span>
                  <span className="flex items-center justify-between gap-2 mt-1.5">
                    <span className={`text-[10px] font-semibold ${o.linked ? 'text-jungle' : 'text-slateink'}`}>{o.linked ? 'Shown in their account' : 'Not in their account yet'}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await linkOrder(o.id, o.linked ? null : c.id);
                        showToast(r.ok ? (o.linked ? `${o.id} removed from ${firstName}’s account.` : `${o.id} now shows in ${firstName}’s account.`) : r.error);
                        if (r.ok) setAttempt((n) => n + 1);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${o.linked ? 'border border-slate-200 text-slateink hover:text-coral hover:border-coral' : 'bg-jungle text-white hover:bg-jungle-dark'}`}
                    >
                      {o.linked ? 'Unlink' : 'Link to this account'}
                    </button>
                  </span>
                </li>
              );
            })}
          </HistoryList>
          <HistoryList title="Messages" empty="No messages sent.">
            {state.data.enquiries.map((e) => (
              <li key={e.id} className="py-2.5">
                <span className="flex items-start justify-between gap-2">
                  <span className="block text-xs font-semibold text-ink truncate">{e.topic}</span>
                  <EnquiryStatusBadge status={e.status} />
                </span>
                <span className="block text-[11px] text-slateink line-clamp-2">{e.message}</span>
                <span className="block text-[10px] text-slateink mt-0.5">
                  {e.id} · {timeAgo(e.createdAt)}
                </span>
              </li>
            ))}
          </HistoryList>
        </div>
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 min-w-0">
      <dt className="text-[10px] font-semibold text-slateink">{label}</dt>
      <dd className="text-xs text-ink truncate" title={value}>
        {value}
      </dd>
    </div>
  );
}

function HistoryList({ title, empty, children }: { title: string; empty: string; children: ReactNode[] }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 min-w-0">
      <div className="text-xs font-semibold text-ink py-1.5 border-b border-slate-100">
        {title} <span className="text-slateink font-normal tabular-nums">{children.length}</span>
      </div>
      {children.length === 0 ? <p className="py-3 text-[11px] text-slateink">{empty}</p> : <ul className="divide-y divide-slate-100">{children}</ul>}
    </div>
  );
}
