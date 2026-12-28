'use client';

import { useEffect, useState } from 'react';
import { ShieldCheck, UserRound } from 'lucide-react';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { showToast } from '@/shared/lib/toast';
import { useRemote } from '@/shared/lib/use-store';
import { accountsRemote, currentUserId, setRole } from '../services/team.service';
import type { Account, StaffRole } from '../types';

type Filter = 'staff' | 'customers';

/** Team tab: who can open this dashboard. Customers sign up on the website; staff are promoted here. */
export function TeamManager() {
  const remote = useRemote(accountsRemote);
  const [me, setMe] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('staff');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    void currentUserId().then(setMe);
  }, []);

  const staff = remote.data.filter((a) => a.role === 'admin');
  const customers = remote.data.filter((a) => a.role === 'client');
  const q = query.trim().toLowerCase();
  const list = (filter === 'staff' ? staff : customers).filter((a) => !q || a.email.toLowerCase().includes(q) || a.name.toLowerCase().includes(q));

  const change = async (a: Account, role: StaffRole) => {
    const label = a.name || a.email;
    const question =
      role === 'admin'
        ? `Give ${label} staff access? They will be able to see and change every client, payment and booking.`
        : `Remove staff access from ${label}? They will keep a normal customer account.`;
    if (!window.confirm(question)) return;
    setBusy(a.id);
    const r = await setRole(a, role);
    setBusy(null);
    showToast(r.ok ? (role === 'admin' ? `${label} is now staff.` : `${label} is no longer staff.`) : r.error);
  };

  return (
    <section className="space-y-4">
      <div className="bg-jungle-soft border border-jungle/15 rounded-2xl px-4 py-3 text-xs text-jungle">
        To add a team member: ask them to create an account on the website first, then find them under <strong>Customers</strong> and choose <strong>Make staff</strong>.
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" role="tablist" aria-label="Account type">
          {(
            [
              ['staff', `Staff`, staff.length],
              ['customers', `Customers`, customers.length],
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
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          type="search"
          placeholder="Search name or email…"
          aria-label="Search accounts"
          className="px-4 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:border-jungle focus:outline-none w-full sm:w-64"
        />
      </div>

      <RemoteGate state={remote} name="Accounts">
        <ul className="bg-white border border-slate-200 rounded-2xl soft-card-shadow divide-y divide-slate-100">
          {list.length === 0 && <li className="p-8 text-center text-xs text-slateink">{q ? 'No matching accounts.' : filter === 'staff' ? 'No staff yet.' : 'No customer accounts yet.'}</li>}
          {list.map((a) => {
            const isMe = a.id === me;
            const Icon = a.role === 'admin' ? ShieldCheck : UserRound;
            return (
              <li key={a.id} className="p-4 flex flex-wrap items-center gap-3">
                <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${a.role === 'admin' ? 'bg-jungle text-white' : 'bg-mist text-slateink'}`} aria-hidden>
                  <Icon className="w-4.5 h-4.5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold text-ink truncate">
                    {a.name || a.email.split('@')[0]}
                    {isMe && <span className="ml-2 px-2 py-0.5 rounded-full bg-orangebrand-soft text-orangebrand text-[10px] font-semibold align-middle">You</span>}
                  </span>
                  <span className="block text-[11px] text-slateink truncate">
                    {a.email} · joined {new Date(a.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </span>
                {isMe ? (
                  <span className="text-[11px] text-slateink">Another staff member can change your access</span>
                ) : a.role === 'admin' ? (
                  <button type="button" disabled={busy === a.id} onClick={() => void change(a, 'client')} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slateink hover:border-coral hover:text-coral disabled:opacity-50">
                    {busy === a.id ? 'Saving…' : 'Remove staff access'}
                  </button>
                ) : (
                  <button type="button" disabled={busy === a.id} onClick={() => void change(a, 'admin')} className="px-3 py-1.5 rounded-lg bg-jungle hover:bg-jungle-dark text-white text-xs font-semibold disabled:opacity-50">
                    {busy === a.id ? 'Saving…' : 'Make staff'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </RemoteGate>
    </section>
  );
}
