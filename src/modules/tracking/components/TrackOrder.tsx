'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ORDER_STAGES } from '@/modules/measurements';
import { whatsappUrl } from '@/modules/notifications';
import { SectionHeading } from '@/shared/components/ui/SectionHeading';
import { SITE } from '@/shared/config/site';
import { fmtKES } from '@/shared/lib/format';
import { lookupOrder, stageIndex } from '../services/tracking.service';
import type { TrackedOrder } from '../types';

type Lookup = { state: 'idle' } | { state: 'loading' } | { state: 'found'; order: TrackedOrder } | { state: 'missing'; query: string }
  | { state: 'offline' };

/** "Track My Suit": 5-stage progress and KES balance for an order ID or phone number. */
export function TrackOrder({ initialQuery = '' }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [lookup, setLookup] = useState<Lookup>({ state: 'idle' });

  const track = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setLookup({ state: 'loading' });
    const r = await lookupOrder(trimmed);
    if (r.ok) setLookup({ state: 'found', order: r.data });
    else if (r.error === 'NOT_FOUND' || r.error === 'BAD_QUERY') setLookup({ state: 'missing', query: trimmed });
    else setLookup({ state: 'offline' });
  };

  useEffect(() => {
    if (initialQuery) void track(initialQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once for ?q= links
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void track(query);
  };

  const quick = (q: string) => {
    setQuery(q);
    void track(q);
  };

  return (
    <section className="py-12 max-w-4xl mx-auto px-4 sm:px-6">
      <SectionHeading eyebrow="Live Order Status" title="Track My Suit" className="mb-8">
        Enter your Order ID (e.g., <strong>VD-101</strong>) or phone number to view your tailoring progress and balance in KES.
      </SectionHeading>

      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 soft-card-shadow">
        <form onSubmit={submit} className="flex flex-col sm:flex-row gap-3 mb-4">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="text"
            required
            aria-label="Order ID or phone number"
            placeholder="Enter Order ID (VD-101) or Phone (0712 111 222)"
            className="flex-1 px-4 py-3 rounded-full border border-slate-300 text-sm focus:border-jungle focus:outline-none"
          />
          <button type="submit" className="px-7 py-3 rounded-full bg-jungle hover:bg-jungle-dark text-white text-xs font-bold uppercase tracking-wider shrink-0">
            Track Status
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slateink mb-6">
          <span>Try demo orders:</span>
          <button type="button" onClick={() => quick('VD-101')} className="px-3 py-1 rounded-full bg-jungle-soft text-jungle font-bold hover:bg-jungle hover:text-white transition">
            VD-101 (Basted Fitting)
          </button>
          <button type="button" onClick={() => quick('VD-102')} className="px-3 py-1 rounded-full bg-orangebrand-soft text-orangebrand font-bold hover:bg-orangebrand hover:text-white transition">
            VD-102 (Ready)
          </button>
        </div>

        {lookup.state === 'loading' && <div className="p-5 rounded-2xl bg-mist text-slateink text-xs font-bold text-center">Looking up your order…</div>}
        {lookup.state === 'missing' && (
          <div className="p-5 rounded-2xl bg-coral-soft text-coral text-xs font-bold text-center">
            No order found for &quot;{lookup.query}&quot;. Try <strong>VD-101</strong> or <strong>VD-102</strong>, or contact us on WhatsApp.
          </div>
        )}
        {lookup.state === 'offline' && (
          <div className="p-5 rounded-2xl bg-orangebrand-soft text-orangebrand text-xs font-bold text-center">
            Order tracking is temporarily unavailable. Please try again shortly, or contact us on WhatsApp.
          </div>
        )}
        {lookup.state === 'found' && <OrderResult order={lookup.order} />}
      </div>
    </section>
  );
}

function OrderResult({ order }: { order: TrackedOrder }) {
  const idx = stageIndex(order.status);
  const bal = Math.max(0, order.total - order.paid);
  const waText = `Hello Vision Designers, I am inquiring about my order ${order.id} (${order.order}).`;
  return (
    <div className="border border-slate-200 rounded-2xl p-5 bg-alabaster space-y-5">
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div>
          <span className="px-3 py-1 rounded-full bg-jungle text-white text-[10px] font-bold uppercase">{order.id}</span>
          <h3 className="text-xl font-bold text-jungle mt-2">{order.firstName}</h3>
          <p className="text-xs text-slateink">{order.order}</p>
        </div>
        <div className="text-left sm:text-right">
          <div className="text-[10px] font-bold uppercase text-orangebrand">Current Stage</div>
          <div className="text-base font-bold text-ink">{order.status}</div>
          <div className="text-[11px] text-slateink">Due: {order.due || 'TBD'}</div>
        </div>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {ORDER_STAGES.map((stage, i) => (
          <div key={stage} className="text-center">
            <div className={`h-2 rounded-full mb-1.5 ${i <= idx ? 'bg-orangebrand' : 'bg-slate-200'}`} />
            <div className={`text-[10px] font-bold ${i <= idx ? 'text-jungle' : 'text-slate-400'}`}>{stage}</div>
          </div>
        ))}
      </div>
      <div className="grid sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-200">
        <div>
          <span className="text-slateink block">Deposit Paid</span>
          <strong className="text-jungle">{fmtKES(order.paid)}</strong>
        </div>
        <div>
          <span className="text-slateink block">Balance Due</span>
          <strong className={bal > 0 ? 'text-orangebrand' : 'text-jungle'}>{fmtKES(bal)}</strong>
        </div>
        <div className="sm:text-right">
          <a href={whatsappUrl(SITE.whatsappDigits, waText)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-jungle text-white text-[11px] font-bold uppercase">
            WhatsApp Atelier
          </a>
        </div>
      </div>
    </div>
  );
}
