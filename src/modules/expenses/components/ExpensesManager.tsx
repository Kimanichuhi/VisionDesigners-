'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Download, Trash2 } from 'lucide-react';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { fmtKES, fmtShortDate, todayIso } from '@/shared/lib/format';
import { showToast } from '@/shared/lib/toast';
import { useRemote } from '@/shared/lib/use-store';
import {
  addExpense,
  byCategory,
  deleteExpense,
  expensesRemote,
  exportExpensesCsv,
  inMonth,
  monthKey,
  monthLabel,
  previousMonth,
  sumAmount,
} from '../services/expenses.service';
import { EXPENSE_CATEGORIES, EXPENSE_METHODS, type ExpenseCategory, type ExpenseMethod } from '../types';

const field = 'px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:border-jungle focus:outline-none';
const nextMonth = (m: string) => {
  const [y, mo] = m.split('-').map(Number);
  return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`;
};

/** Expenses tab: record money going out and see where it goes, month by month. */
export function ExpensesManager() {
  const remote = useRemote(expensesRemote);
  const thisMonth = monthKey(todayIso());
  const [month, setMonth] = useState(thisMonth);
  const empty = { date: todayIso(), category: 'Fabric & materials' as ExpenseCategory, description: '', amount: '', method: 'M-Pesa' as ExpenseMethod };
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const list = useMemo(() => inMonth(remote.data, month), [remote.data, month]);
  const total = sumAmount(list);
  const prevTotal = sumAmount(inMonth(remote.data, previousMonth(month)));
  const cats = byCategory(list);
  const max = Math.max(1, ...cats.map((c) => c.total));
  const change = prevTotal > 0 ? Math.round(((total - prevTotal) / prevTotal) * 100) : null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const r = await addExpense({ ...form, amount: Number(form.amount) });
    setSaving(false);
    if (!r.ok) return showToast(r.error);
    setForm({ ...empty, date: form.date, category: form.category, method: form.method });
    setMonth(monthKey(r.data.date));
    showToast(`Expense ${r.data.id} recorded.`);
  };

  const remove = async (id: string, description: string) => {
    if (!window.confirm(`Delete "${description}"? This cannot be undone.`)) return;
    const r = await deleteExpense(id);
    showToast(r.ok ? 'Expense deleted.' : r.error);
  };

  return (
    <section className="space-y-4">
      <form onSubmit={submit} className="bg-white border border-slate-200 rounded-2xl p-5 soft-card-shadow grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <label className="text-[11px] font-semibold text-slateink space-y-1">
          <span>Date</span>
          <input value={form.date} onChange={set('date')} type="date" required className={`${field} w-full`} />
        </label>
        <label className="text-[11px] font-semibold text-slateink space-y-1">
          <span>Category</span>
          <select value={form.category} onChange={set('category')} className={`${field} w-full`}>
            {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="text-[11px] font-semibold text-slateink space-y-1 lg:col-span-2">
          <span>Description</span>
          <input value={form.description} onChange={set('description')} required maxLength={200} placeholder="e.g. 10 m navy wool from Nairobi" className={`${field} w-full`} />
        </label>
        <label className="text-[11px] font-semibold text-slateink space-y-1">
          <span>Amount (KES)</span>
          <input value={form.amount} onChange={set('amount')} type="number" min="1" required placeholder="0" className={`${field} w-full`} />
        </label>
        <div className="flex gap-2">
          <label className="text-[11px] font-semibold text-slateink space-y-1 flex-1">
            <span>Paid via</span>
            <select value={form.method} onChange={set('method')} className={`${field} w-full`}>
              {EXPENSE_METHODS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
          <button type="submit" disabled={saving} className="self-end px-4 py-2 rounded-xl bg-orangebrand hover:bg-orangebrand-dark text-white text-xs font-semibold transition disabled:opacity-60">
            {saving ? 'Saving…' : 'Add'}
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1">
          <button type="button" onClick={() => setMonth(previousMonth(month))} aria-label="Previous month" className="p-1.5 rounded-lg hover:bg-mist">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2 text-sm font-semibold text-ink min-w-36 text-center">{monthLabel(month)}</span>
          <button type="button" onClick={() => setMonth(nextMonth(month))} disabled={month >= thisMonth} aria-label="Next month" className="p-1.5 rounded-lg hover:bg-mist disabled:opacity-30">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            const r = exportExpensesCsv(list, `vision-designers-expenses-${month}.csv`);
            if (!r.ok) showToast(r.error);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:border-jungle/40 text-xs font-semibold text-slateink"
        >
          <Download className="w-3.5 h-3.5" /> Export month
        </button>
      </div>

      <RemoteGate state={remote} name="Expenses">
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 soft-card-shadow space-y-4">
            <div>
              <div className="text-xs font-medium text-slateink">Spent in {monthLabel(month)}</div>
              <div className="text-[1.7rem] font-bold text-ink tabular-nums tracking-tight">{fmtKES(total)}</div>
              <div className="text-[11px] text-slateink">
                {list.length} expense{list.length === 1 ? '' : 's'}
                {change !== null && ` · ${change > 0 ? '+' : ''}${change}% vs ${monthLabel(previousMonth(month)).split(' ')[0]}`}
              </div>
            </div>
            {cats.length > 0 && (
              <ul className="space-y-2.5" aria-label="Spending by category">
                {cats.map((c) => (
                  <li key={c.category} className="text-xs" title={`${c.category}: ${fmtKES(c.total)}`}>
                    <div className="flex justify-between gap-2 mb-1">
                      <span className="text-slateink">{c.category}</span>
                      <span className="font-semibold text-ink tabular-nums">{fmtKES(c.total)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-mist overflow-hidden" aria-hidden>
                      <div className="h-full rounded-full bg-orangebrand" style={{ width: `${(c.total / max) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl overflow-x-auto soft-card-shadow">
            <table className="w-full text-left border-collapse min-w-[560px]">
              <thead className="bg-alabaster border-b border-slate-200 text-[11px] font-semibold text-slateink">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Paid via</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-3 py-3"><span className="sr-only">Delete</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {list.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slateink">No expenses recorded for {monthLabel(month)}.</td>
                  </tr>
                )}
                {list.map((e) => (
                  <tr key={e.id} className="hover:bg-alabaster/70 transition-colors">
                    <td className="px-5 py-3 whitespace-nowrap">{fmtShortDate(e.date)}</td>
                    <td className="px-5 py-3">
                      <div className="font-semibold text-ink">{e.description}</div>
                      <div className="text-[11px] text-slateink">{e.category} · {e.id}</div>
                    </td>
                    <td className="px-5 py-3">{e.method}</td>
                    <td className="px-5 py-3 text-right font-bold tabular-nums">{fmtKES(e.amount)}</td>
                    <td className="px-3 py-3 text-right">
                      <button type="button" onClick={() => void remove(e.id, e.description)} aria-label={`Delete ${e.description}`} className="p-1.5 rounded-lg text-slateink hover:text-coral hover:bg-coral-soft">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </RemoteGate>
    </section>
  );
}
