import { logger } from '@/shared/lib/logger';
import { NEEDS_CONNECTION, isNetworkError, netFail, newClientRef, newTempId, queueOrRun } from '@/shared/lib/outbox';
import { createRemoteCollection } from '@/shared/lib/remote';
import { insertOnce } from '@/shared/lib/supabase/insert-once';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';
import { EXPENSE_CATEGORIES, EXPENSE_METHODS, type Expense, type ExpenseCategory, type ExpenseInput } from '../types';

const COLUMNS = 'id, date, category, description, amount, method';

async function loadExpenses(): Promise<Result<Expense[]>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb.from('expenses').select(COLUMNS).order('date', { ascending: false }).order('created_at', { ascending: false });
  if (error) {
    logger.error('expenses', error);
    return fail('Could not load expenses.');
  }
  return ok((data as Expense[]).map((e) => ({ ...e, amount: Number(e.amount) })));
}

export const expensesRemote = createRemoteCollection<Expense[]>([], loadExpenses, { cache: 'expenses' });

export async function addExpense(input: ExpenseInput): Promise<Result<Expense>> {
  const description = input.description.trim();
  const amount = Math.round(Number(input.amount));
  if (!description) return fail('Please describe the expense.');
  if (!Number.isFinite(amount) || amount <= 0) return fail('Amount must be more than zero.');
  if (!EXPENSE_CATEGORIES.includes(input.category)) return fail('Unknown category.');
  if (!EXPENSE_METHODS.includes(input.method)) return fail('Unknown payment method.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return fail('Please choose a date.');
  const row = { date: input.date, category: input.category, description: description.slice(0, 200), amount, method: input.method };
  const payload = { row, clientRef: newClientRef() };
  const tempId = newTempId();
  const local: Expense = { id: tempId, ...row };
  return queueOrRun({ kind: 'expenses.add', label: `Expense: ${row.description} (KES ${amount.toLocaleString('en-KE')})`, payload, tempId, idempotent: true }, () => sendAddExpense(payload), {
    value: local,
    apply: () => expensesRemote.update((list) => [local, ...list]),
  });
}

async function sendAddExpense(p: { row: Record<string, unknown>; clientRef: string }): Promise<Result<Expense>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await insertOnce<Expense>(sb, 'expenses', p.row, p.clientRef, COLUMNS);
  if (error || !data) {
    logger.error('expenses', error ?? 'no row returned');
    return netFail(error, 'Could not save the expense.');
  }
  void expensesRemote.refresh();
  return ok({ ...data, amount: Number(data.amount) });
}

export const expensesOutbox = { 'expenses.add': sendAddExpense };

export async function deleteExpense(id: string): Promise<Result<void>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { error } = await sb.from('expenses').delete().eq('id', id);
  if (error) {
    logger.error('expenses', error);
    return fail(isNetworkError(error) ? NEEDS_CONNECTION : 'Could not delete the expense.');
  }
  void expensesRemote.refresh();
  return ok(undefined);
}

/** "2026-12" for the month an expense falls in. */
export const monthKey = (iso: string): string => iso.slice(0, 7);

export const inMonth = (list: Expense[], month: string): Expense[] => list.filter((e) => monthKey(e.date) === month);

export const sumAmount = (list: Expense[]): number => list.reduce((s, e) => s + e.amount, 0);

/** Category totals for one set of expenses, biggest first, empty categories left out. */
export function byCategory(list: Expense[]): { category: ExpenseCategory; total: number }[] {
  return EXPENSE_CATEGORIES.map((category) => ({ category, total: sumAmount(list.filter((e) => e.category === category)) }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);
}

/** "2026-12" -> "December 2026" */
export function monthLabel(month: string): string {
  const d = new Date(`${month}-01T00:00:00`);
  return Number.isNaN(d.getTime()) ? month : d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

/** The month before "2026-12" is "2026-11". */
export function previousMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

export function exportExpensesCsv(list: Expense[], filename = 'vision-designers-expenses.csv'): Result<void> {
  if (list.length === 0) return fail('No expenses to export.');
  const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['ID', 'Date', 'Category', 'Description', 'Amount (KES)', 'Paid via'], ...list.map((e) => [e.id, e.date, e.category, e.description, e.amount, e.method])];
  const blob = new Blob([rows.map((r) => r.map(q).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
  return ok(undefined);
}
