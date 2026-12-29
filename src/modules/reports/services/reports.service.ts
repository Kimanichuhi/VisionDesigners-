/** Pure calculations for the Reports tab. Money is whole KES. Months are "YYYY-MM". */
import type { Booking } from '@/modules/bookings';
import type { Expense } from '@/modules/expenses';
import type { ClientRecord } from '@/modules/measurements';
import type { OrderPayment } from '@/modules/payments';

export const monthOf = (iso: string | undefined): string => (iso ?? '').slice(0, 7);

/** The last `n` months ending with `end` (inclusive), oldest first. */
export function lastMonths(n: number, end: string): string[] {
  const [y, m] = end.split('-').map(Number);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(y, m - 1 - (n - 1 - i), 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
}

export const monthName = (month: string, style: 'short' | 'long' = 'short'): string =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', style === 'short' ? { month: 'short' } : { month: 'long', year: 'numeric' });

export interface MonthMoney {
  month: string;
  collected: number;
  expenses: number;
  profit: number;
  billed: number;
  orders: number;
}

/**
 * Money in per month: each recorded payment counts in the month it was paid. Amounts typed
 * straight into an order (before the payment ledger) count in the month the order was created.
 */
export function moneyByMonth(months: string[], clients: ClientRecord[], payments: OrderPayment[], expenses: Expense[]): MonthMoney[] {
  const rows = new Map(months.map((m) => [m, { month: m, collected: 0, expenses: 0, profit: 0, billed: 0, orders: 0 }]));
  const ledgerByClient = new Map<string, number>();
  for (const p of payments) {
    ledgerByClient.set(p.clientId, (ledgerByClient.get(p.clientId) ?? 0) + p.amount);
    const r = rows.get(monthOf(p.paidAt));
    if (r) r.collected += p.amount;
  }
  for (const c of clients) {
    const r = rows.get(monthOf(c.createdAt));
    if (!r) continue;
    r.billed += c.total;
    r.orders += 1;
    r.collected += Math.max(0, c.paid - (ledgerByClient.get(c.id) ?? 0));
  }
  for (const e of expenses) {
    const r = rows.get(monthOf(e.date));
    if (r) r.expenses += e.amount;
  }
  return [...rows.values()].map((r) => ({ ...r, profit: r.collected - r.expenses }));
}

export interface DesignSales {
  label: string;
  orders: number;
  revenue: number;
}

/** Group orders by what was ordered ("3-Piece Ceremonial Suit", "VD-G05 - Sovereign..."). */
export function topDesigns(clients: ClientRecord[], limit = 8): DesignSales[] {
  const groups = new Map<string, DesignSales>();
  for (const c of clients) {
    const label = c.order.trim().replace(/\s+/g, ' ');
    if (!label) continue;
    const key = label.toLowerCase();
    const g = groups.get(key) ?? { label, orders: 0, revenue: 0 };
    g.orders += 1;
    g.revenue += c.total;
    groups.set(key, g);
  }
  return [...groups.values()].sort((a, b) => b.orders - a.orders || b.revenue - a.revenue).slice(0, limit);
}

export interface MonthCount {
  month: string;
  bookings: number;
  orders: number;
}

/** Appointments (by appointment date) and new orders per month. */
export function busyMonths(months: string[], bookings: Booking[], clients: ClientRecord[]): MonthCount[] {
  const rows = new Map(months.map((m) => [m, { month: m, bookings: 0, orders: 0 }]));
  for (const b of bookings) {
    const r = rows.get(monthOf(b.date));
    if (r) r.bookings += 1;
  }
  for (const c of clients) {
    const r = rows.get(monthOf(c.createdAt));
    if (r) r.orders += 1;
  }
  return [...rows.values()];
}

/** A round axis maximum: 1, 2 or 5 × a power of ten, at or above the data. */
export function niceMax(value: number): number {
  if (value <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(value));
  const n = value / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/** "KES 12.5k", "KES 1.2M": short labels for chart axes. */
export function shortKES(n: number): string {
  const a = Math.abs(n);
  const s = a >= 1e6 ? `${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M` : a >= 1e3 ? `${(a / 1e3).toFixed(a >= 1e4 ? 0 : 1)}k` : String(a);
  return `${n < 0 ? '−' : ''}${s}`;
}

const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export function exportMonthlyCsv(rows: MonthMoney[]): void {
  const head = ['Month', 'Collected (KES)', 'Expenses (KES)', 'Profit (KES)', 'New orders', 'Billed (KES)'];
  const lines = [head, ...rows.map((r) => [monthName(r.month, 'long'), r.collected, r.expenses, r.profit, r.orders, r.billed])];
  const url = URL.createObjectURL(new Blob(['\ufeff' + lines.map((l) => l.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `vision-designers-report-${rows.at(-1)?.month ?? 'months'}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
