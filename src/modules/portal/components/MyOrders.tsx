'use client';

import { useState } from 'react';
import { ChevronDown, MessageCircle, Printer } from 'lucide-react';
import { useContact } from '@/modules/content';
import { balanceOf, MEASUREMENT_FIELDS, ORDER_STAGES } from '@/modules/measurements';
import { whatsappUrl } from '@/modules/notifications';
import { PayNowButton, printOrderReceipt } from '@/modules/payments';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { fmtKES, fmtShortDate } from '@/shared/lib/format';
import { formatMeasurement, type Unit } from '@/shared/lib/units';
import { useRemote } from '@/shared/lib/use-store';
import { myOrdersRemote, type MyOrder } from '../services/portal.service';

/** "My suits": stage, balance, payments, measurements, receipt and Pay now for each order. */
export function MyOrders({ payEnabled, phone }: { payEnabled: boolean; phone: string }) {
  const remote = useRemote(myOrdersRemote);
  const contact = useContact();
  return (
    <RemoteGate state={remote} name="Your orders">
      {remote.data.length === 0 ? (
        <div className="text-xs text-slateink space-y-2">
          <p>No suit orders are linked to your account yet.</p>
          <p>
            Once we take your measurements, the shop links your order here so you can follow every stage, see your balance and pay by M-Pesa. Already ordered?{' '}
            <a href={whatsappUrl(contact.whatsapp, 'Hello Vision Designers, please link my order to my website account.')} target="_blank" rel="noopener noreferrer" className="text-jungle font-bold underline">
              Ask us on WhatsApp
            </a>
            .
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {remote.data.map((o) => (
            <OrderCard key={o.id} order={o} payEnabled={payEnabled} phone={phone} />
          ))}
        </ul>
      )}
    </RemoteGate>
  );
}

function OrderCard({ order, payEnabled, phone }: { order: MyOrder; payEnabled: boolean; phone: string }) {
  const contact = useContact();
  const [showSizes, setShowSizes] = useState(false);
  const [unit, setUnit] = useState<Unit>('in');
  const idx = Math.max(0, ORDER_STAGES.indexOf(order.status));
  const bal = balanceOf(order);
  const sizes = MEASUREMENT_FIELDS.filter((f) => order.measurements[f] !== undefined);
  return (
    <li className="rounded-2xl border border-slate-200 bg-alabaster p-5 space-y-4">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <span className="px-3 py-1 rounded-full bg-jungle text-white text-[10px] font-bold">{order.id}</span>
          <h3 className="text-base font-bold text-ink mt-2">{order.order}</h3>
          <p className="text-[11px] text-slateink">{order.due ? `Due ${fmtShortDate(order.due)}` : 'Due date to be confirmed'}</p>
        </div>
        <div className="text-right">
          <div className="text-[10px] font-bold text-orangebrand">Current stage</div>
          <div className="text-sm font-bold text-ink">{order.status}</div>
        </div>
      </div>

      <ol className="grid grid-cols-5 gap-1.5" aria-label={`Progress: ${order.status}`}>
        {ORDER_STAGES.map((stage, i) => (
          <li key={stage} className="text-center">
            <div className={`h-2 rounded-full mb-1 ${i <= idx ? 'bg-orangebrand' : 'bg-slate-200'}`} />
            <div className={`text-[9px] sm:text-[10px] font-semibold ${i <= idx ? 'text-jungle' : 'text-slate-400'}`}>{stage}</div>
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-3 gap-3 text-xs border-t border-slate-200 pt-3">
        <div>
          <span className="block text-slateink">Total</span>
          <strong className="text-ink">{fmtKES(order.total)}</strong>
        </div>
        <div>
          <span className="block text-slateink">Paid</span>
          <strong className="text-jungle">{fmtKES(order.paid)}</strong>
        </div>
        <div>
          <span className="block text-slateink">Balance</span>
          <strong className={bal ? 'text-orangebrand' : 'text-jungle'}>{bal ? fmtKES(bal) : 'Fully paid'}</strong>
        </div>
      </div>

      {order.payments.length > 0 && (
        <ul className="text-[11px] text-slateink space-y-1">
          {order.payments.map((p) => (
            <li key={p.id} className="flex justify-between gap-2">
              <span>
                {new Date(p.paidAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · {p.method}
                {p.reference && ` · ${p.reference}`}
              </span>
              <span className="font-semibold text-ink">{fmtKES(p.amount)}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        {payEnabled && <PayNowButton orderId={order.id} balance={bal} defaultPhone={phone || order.phone} onPaid={() => void myOrdersRemote.refresh()} />}
        <button type="button" onClick={() => printOrderReceipt(order, order.payments, contact)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-300 bg-white text-ink text-[11px] font-bold uppercase tracking-wider">
          <Printer className="w-3.5 h-3.5" aria-hidden /> Receipt
        </button>
        <a href={whatsappUrl(contact.whatsapp, `Hello Vision Designers, I have a question about my order ${order.id} (${order.order}).`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-300 bg-white text-ink text-[11px] font-bold uppercase tracking-wider">
          <MessageCircle className="w-3.5 h-3.5" aria-hidden /> Ask about it
        </a>
        {sizes.length > 0 && (
          <button type="button" onClick={() => setShowSizes((v) => !v)} aria-expanded={showSizes} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-300 bg-white text-ink text-[11px] font-bold uppercase tracking-wider">
            My measurements <ChevronDown className={`w-3.5 h-3.5 transition ${showSizes ? 'rotate-180' : ''}`} aria-hidden />
          </button>
        )}
      </div>

      {showSizes && (
        <div className="space-y-2">
          <div className="flex gap-1.5" role="group" aria-label="Units">
            {(['in', 'cm'] as const).map((u) => (
              <button key={u} type="button" onClick={() => setUnit(u)} aria-pressed={unit === u} className={`px-3 py-1 rounded-full text-[10px] font-bold ${unit === u ? 'bg-jungle text-white' : 'bg-white border border-slate-200 text-slateink'}`}>
                {u === 'in' ? 'Inches' : 'Centimetres'}
              </button>
            ))}
          </div>
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {sizes.map((f) => (
              <div key={f} className="bg-white border border-slate-200 rounded-lg px-3 py-1.5">
                <dt className="text-[10px] text-slateink">{f}</dt>
                <dd className="text-xs font-semibold text-ink">{formatMeasurement(order.measurements[f], unit)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </li>
  );
}
