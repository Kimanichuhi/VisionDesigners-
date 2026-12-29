'use client';

import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Download, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { bookingsRemote } from '@/modules/bookings';
import { expensesRemote } from '@/modules/expenses';
import { clientsRemote } from '@/modules/measurements';
import { ledgerRemote } from '@/modules/payments';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { StatTile } from '@/shared/components/ui/StatTile';
import { fmtKES, todayIso } from '@/shared/lib/format';
import { useRemote } from '@/shared/lib/use-store';
import {
  busyMonths,
  exportMonthlyCsv,
  lastMonths,
  moneyByMonth,
  monthName,
  niceMax,
  shortKES,
  topDesigns,
  type DesignSales,
  type MonthCount,
  type MonthMoney,
} from '../services/reports.service';

/** Chart colours: brand green and orange, checked for colour-blind separation and contrast. */
const IN = '#008a5e';
const OUT = '#e65100';

/** Reports tab: profit per month, best-selling designs and busiest months. */
export function ReportsDashboard() {
  const clients = useRemote(clientsRemote);
  const ledger = useRemote(ledgerRemote);
  const expenses = useRemote(expensesRemote);
  const bookings = useRemote(bookingsRemote);
  const thisMonth = todayIso().slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [range, setRange] = useState<6 | 12>(6);

  const months = lastMonths(range, month);
  const money = moneyByMonth(months, clients.data, ledger.data, expenses.data);
  const current = money.at(-1)!;
  const prev = moneyByMonth(lastMonths(1, lastMonths(2, month)[0]), clients.data, ledger.data, expenses.data)[0];
  const designs = topDesigns(clients.data);
  const busy = busyMonths(lastMonths(12, month), bookings.data, clients.data);
  const rangeTotals = money.reduce((t, r) => ({ collected: t.collected + r.collected, expenses: t.expenses + r.expenses, billed: t.billed + r.billed, orders: t.orders + r.orders }), { collected: 0, expenses: 0, billed: 0, orders: 0 });
  const step = (n: number) => setMonth(lastMonths(Math.abs(n) + 1, month)[n < 0 ? 0 : Math.abs(n)] ?? month);
  const nextMonth = (() => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  })();
  const change = (a: number, b: number) => (b ? `${a >= b ? '+' : '−'}${Math.round((Math.abs(a - b) / Math.abs(b)) * 100)}% vs ${monthName(lastMonths(2, month)[0])}` : `${monthName(lastMonths(2, month)[0])}: none`);
  const partial = ledger.failed || expenses.failed;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-full p-1">
          <button type="button" onClick={() => step(-1)} className="p-1.5 rounded-full hover:bg-mist" aria-label="Previous month">
            <ChevronLeft className="w-4 h-4" aria-hidden />
          </button>
          <span className="px-2 text-sm font-semibold text-ink min-w-32 text-center">{monthName(month, 'long')}</span>
          <button type="button" onClick={() => setMonth(nextMonth)} disabled={month >= thisMonth} className="p-1.5 rounded-full hover:bg-mist disabled:opacity-30" aria-label="Next month">
            <ChevronRight className="w-4 h-4" aria-hidden />
          </button>
        </div>
        <button type="button" onClick={() => exportMonthlyCsv(money)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-ink hover:border-jungle/40">
          <Download className="w-3.5 h-3.5" aria-hidden /> Export CSV
        </button>
      </div>

      {partial && (
        <div className="rounded-2xl bg-coral-soft text-coral text-xs px-4 py-3">
          Some figures could not load ({[ledger.failed && 'payments', expenses.failed && 'expenses'].filter(Boolean).join(' and ')}), so totals may be low.{' '}
          <button type="button" className="underline font-semibold" onClick={() => { void ledger.refresh(); void expenses.refresh(); }}>Try again</button>
        </div>
      )}

      <RemoteGate state={clients} name="Reports">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatTile label="Money in" value={fmtKES(current.collected)} hint={change(current.collected, prev.collected)} icon={TrendingUp} />
          <StatTile label="Money out" value={fmtKES(current.expenses)} hint={change(current.expenses, prev.expenses)} icon={TrendingDown} tone="orange" />
          <StatTile
            label="Profit"
            value={<span className={current.profit < 0 ? 'text-coral' : undefined}>{current.profit < 0 ? '−' : ''}{fmtKES(Math.abs(current.profit))}</span>}
            hint={current.collected ? `${Math.round((current.profit / current.collected) * 100)}% of money in` : 'No money in this month'}
            icon={Wallet}
            tone="ink"
          />
          <StatTile label="Average order" value={rangeTotals.orders ? fmtKES(Math.round(rangeTotals.billed / rangeTotals.orders)) : '—'} hint={`${rangeTotals.orders} new orders in ${range} months`} tone="jungle" />
        </div>

        <Card
          title="Money in and out"
          subtitle={`Last ${range} months · profit ${fmtKES(rangeTotals.collected - rangeTotals.expenses)}`}
          actions={
            <div className="flex gap-1" role="group" aria-label="Months shown">
              {([6, 12] as const).map((n) => (
                <button key={n} type="button" onClick={() => setRange(n)} aria-pressed={range === n} className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${range === n ? 'bg-jungle text-white' : 'bg-mist text-slateink'}`}>
                  {n} months
                </button>
              ))}
            </div>
          }
          table={<MoneyTable rows={money} />}
        >
          <MoneyChart rows={money} />
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card title="Best-selling designs" subtitle="By number of orders, all time" table={<DesignsTable rows={designs} />}>
            <DesignBars rows={designs} />
          </Card>
          <Card title="Busiest months" subtitle="Appointments per month, last 12 months" table={<BusyTable rows={busy} />}>
            <BusyChart rows={busy} />
          </Card>
        </div>
      </RemoteGate>
    </section>
  );
}

/** A chart card with a "Show as table" switch (the accessible view of every chart). */
function Card({ title, subtitle, actions, table, children }: { title: string; subtitle: string; actions?: ReactNode; table: ReactNode; children: ReactNode }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <div className="bg-white border border-slate-200 rounded-2xl soft-card-shadow p-5 min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-bold text-ink">{title}</h3>
          <p className="text-[11px] text-slateink">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          {actions}
          <button type="button" onClick={() => setAsTable((v) => !v)} className="px-2.5 py-1 rounded-full border border-slate-200 text-[11px] font-semibold text-slateink hover:text-ink">
            {asTable ? 'Show chart' : 'Show as table'}
          </button>
        </div>
      </div>
      {asTable ? <div className="overflow-x-auto">{table}</div> : children}
    </div>
  );
}

function Legend({ items }: { items: [string, string][] }) {
  return (
    <div className="flex gap-4 mb-3 text-[11px] text-slateink">
      {items.map(([label, color]) => (
        <span key={label} className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: color }} aria-hidden /> {label}
        </span>
      ))}
    </div>
  );
}

/** Gridlines + axis labels behind a column chart. */
function Axis({ max, format }: { max: number; format: (n: number) => string }) {
  return (
    <div className="absolute inset-0 flex flex-col justify-between pointer-events-none" aria-hidden>
      {[max, max / 2, 0].map((v) => (
        <div key={v} className="relative border-t border-slate-100 first:border-dashed">
          <span className="absolute -top-2 left-0 text-[10px] text-slateink bg-white pr-1">{format(v)}</span>
        </div>
      ))}
    </div>
  );
}

function MoneyChart({ rows }: { rows: MonthMoney[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...rows.map((r) => Math.max(r.collected, r.expenses)), 1));
  const h = (v: number) => `${(v / max) * 100}%`;
  const empty = rows.every((r) => !r.collected && !r.expenses);
  return (
    <div>
      <Legend items={[['Money in', IN], ['Money out', OUT]]} />
      <div className="relative h-56 pl-10">
        <Axis max={max} format={(n) => (n ? shortKES(n) : '0')} />
        <div className="relative h-full flex items-end gap-1 sm:gap-3">
          {rows.map((r, i) => (
            <div
              key={r.month}
              className="relative flex-1 h-full flex items-end justify-center gap-0.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-jungle"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              tabIndex={0}
              aria-label={`${monthName(r.month, 'long')}: money in ${fmtKES(r.collected)}, money out ${fmtKES(r.expenses)}, profit ${fmtKES(r.profit)}`}
            >
              {hover === i && <span className="absolute inset-0 bg-mist/60 rounded-lg" aria-hidden />}
              <span className="relative w-1/3 max-w-5 rounded-t" style={{ height: h(r.collected), background: IN, minHeight: r.collected ? 2 : 0 }} />
              <span className="relative w-1/3 max-w-5 rounded-t" style={{ height: h(r.expenses), background: OUT, minHeight: r.expenses ? 2 : 0 }} />
              {hover === i && (
                <div className={`absolute top-1 z-10 w-44 rounded-xl bg-ink text-white text-[11px] p-3 shadow-xl pointer-events-none ${i >= rows.length / 2 ? 'right-full mr-1' : 'left-full ml-1'}`}>
                  <div className="font-semibold mb-1">{monthName(r.month, 'long')}</div>
                  <Row color={IN} label="Money in" value={fmtKES(r.collected)} />
                  <Row color={OUT} label="Money out" value={fmtKES(r.expenses)} />
                  <div className="border-t border-white/20 mt-1 pt-1 flex justify-between">
                    <span>Profit</span>
                    <strong>{r.profit < 0 ? '−' : ''}{fmtKES(Math.abs(r.profit))}</strong>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        {empty && <p className="absolute inset-0 flex items-center justify-center text-xs text-slateink">No payments or expenses in these months yet.</p>}
      </div>
      <div className="flex gap-1 sm:gap-3 pl-10 mt-1.5">
        {rows.map((r) => (
          <span key={r.month} className="flex-1 text-center text-[10px] text-slateink">{monthName(r.month)}</span>
        ))}
      </div>
    </div>
  );
}

function Row({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="inline-flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-sm" style={{ background: color }} aria-hidden /> {label}
      </span>
      <span>{value}</span>
    </div>
  );
}

function DesignBars({ rows }: { rows: DesignSales[] }) {
  if (!rows.length) return <p className="text-xs text-slateink py-8 text-center">No orders yet.</p>;
  const max = Math.max(...rows.map((r) => r.orders));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-xs" title={`${r.label}: ${r.orders} orders, ${fmtKES(r.revenue)}`}>
          <span className="truncate text-ink">{r.label}</span>
          <span className="h-3 bg-mist/60 rounded-r">
            <span className="block h-full rounded-r" style={{ width: `${(r.orders / max) * 100}%`, background: IN }} />
          </span>
          <span className="text-right tabular-nums text-ink">
            <strong>{r.orders}</strong> <span className="text-slateink">· {shortKES(r.revenue)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function BusyChart({ rows }: { rows: MonthCount[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...rows.map((r) => r.bookings), 1));
  const peak = rows.reduce((best, r) => (r.bookings > best.bookings ? r : best), rows[0]);
  return (
    <div>
      <div className="relative h-44 pl-7">
        <Axis max={max} format={(n) => String(Math.round(n))} />
        <div className="relative h-full flex items-end gap-1">
          {rows.map((r, i) => (
            <div
              key={r.month}
              className="relative flex-1 h-full flex items-end justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-jungle rounded"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              tabIndex={0}
              aria-label={`${monthName(r.month, 'long')}: ${r.bookings} appointments, ${r.orders} new orders`}
            >
              {hover === i && <span className="absolute inset-0 bg-mist/60 rounded" aria-hidden />}
              <span className="relative w-3/5 max-w-6 rounded-t" style={{ height: `${(r.bookings / max) * 100}%`, background: IN, minHeight: r.bookings ? 2 : 0 }} />
              {hover === i && (
                <div className={`absolute top-1 z-10 w-40 rounded-xl bg-ink text-white text-[11px] p-3 shadow-xl pointer-events-none ${i >= rows.length / 2 ? 'right-full mr-1' : 'left-full ml-1'}`}>
                  <div className="font-semibold mb-1">{monthName(r.month, 'long')}</div>
                  <div className="flex justify-between"><span>Appointments</span><strong>{r.bookings}</strong></div>
                  <div className="flex justify-between"><span>New orders</span><strong>{r.orders}</strong></div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="flex gap-1 pl-7 mt-1.5">
        {rows.map((r) => (
          <span key={r.month} className="flex-1 text-center text-[9px] text-slateink">{monthName(r.month).slice(0, 1)}</span>
        ))}
      </div>
      {peak?.bookings > 0 && <p className="text-[11px] text-slateink mt-3">Busiest: <strong className="text-ink">{monthName(peak.month, 'long')}</strong> with {peak.bookings} appointments.</p>}
    </div>
  );
}

const th = 'px-3 py-2 font-semibold text-slateink text-[11px]';
const td = 'px-3 py-2 tabular-nums';

function MoneyTable({ rows }: { rows: MonthMoney[] }) {
  return (
    <table className="w-full text-xs text-left min-w-[460px]">
      <thead className="bg-alabaster border-b border-slate-200">
        <tr><th className={th}>Month</th><th className={`${th} text-right`}>Money in</th><th className={`${th} text-right`}>Money out</th><th className={`${th} text-right`}>Profit</th><th className={`${th} text-right`}>New orders</th></tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map((r) => (
          <tr key={r.month}>
            <td className={td}>{monthName(r.month, 'long')}</td>
            <td className={`${td} text-right`}>{fmtKES(r.collected)}</td>
            <td className={`${td} text-right`}>{fmtKES(r.expenses)}</td>
            <td className={`${td} text-right font-semibold ${r.profit < 0 ? 'text-coral' : ''}`}>{r.profit < 0 ? '−' : ''}{fmtKES(Math.abs(r.profit))}</td>
            <td className={`${td} text-right`}>{r.orders}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function DesignsTable({ rows }: { rows: DesignSales[] }) {
  return (
    <table className="w-full text-xs text-left">
      <thead className="bg-alabaster border-b border-slate-200">
        <tr><th className={th}>Design / order</th><th className={`${th} text-right`}>Orders</th><th className={`${th} text-right`}>Value</th></tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map((r) => (
          <tr key={r.label}><td className={td}>{r.label}</td><td className={`${td} text-right`}>{r.orders}</td><td className={`${td} text-right`}>{fmtKES(r.revenue)}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

function BusyTable({ rows }: { rows: MonthCount[] }) {
  return (
    <table className="w-full text-xs text-left">
      <thead className="bg-alabaster border-b border-slate-200">
        <tr><th className={th}>Month</th><th className={`${th} text-right`}>Appointments</th><th className={`${th} text-right`}>New orders</th></tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map((r) => (
          <tr key={r.month}><td className={td}>{monthName(r.month, 'long')}</td><td className={`${td} text-right`}>{r.bookings}</td><td className={`${td} text-right`}>{r.orders}</td></tr>
        ))}
      </tbody>
    </table>
  );
}
