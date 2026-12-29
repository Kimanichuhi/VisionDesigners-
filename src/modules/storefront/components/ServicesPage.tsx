import Link from 'next/link';
import type { ServiceOffer } from '@/modules/content';
import { SectionHeading } from '@/shared/components/ui/SectionHeading';
import { fmtKES } from '@/shared/lib/format';
import { bookingHref } from '../services/storefront.service';

/** Services & pricing. Edit the offers on the dashboard's Website tab. */
export function ServicesPage({ services }: { services: ServiceOffer[] }) {
  return (
    <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6">
      <SectionHeading eyebrow="Transparent KES Pricing" title="Services & Tailoring Rates">
        50% deposit via M-Pesa or cash starts production; balance is due upon final fitting.
      </SectionHeading>
      <div className="grid md:grid-cols-3 gap-6">
        {services.map((s) =>
          s.popular ? (
            <div key={s.title} className="bg-jungle text-white rounded-3xl p-7 shadow-2xl flex flex-col border-2 border-orangebrand">
              <span className="text-xs font-bold uppercase tracking-wider text-orangebrand mb-2">{s.tag || 'Most Popular'}</span>
              <h3 className="text-2xl font-bold mb-2">{s.title}</h3>
              <div className="text-3xl font-bold mb-4">{fmtKES(s.price)}+</div>
              <ul className="space-y-2 text-xs text-white/90 mb-6 flex-1">
                {s.bullets.map((b) => (
                  <li key={b}>• {b}</li>
                ))}
              </ul>
              <Link href={bookingHref(s.title)} className="w-full py-3 rounded-full bg-orangebrand hover:bg-orangebrand-dark text-white text-xs font-bold uppercase tracking-wider text-center">Book Now</Link>
            </div>
          ) : (
            <div key={s.title} className="bg-white border border-slate-200 rounded-3xl p-7 soft-card-shadow flex flex-col">
              {s.tag && <span className="text-xs font-bold uppercase tracking-wider text-orangebrand mb-2">{s.tag}</span>}
              <h3 className="text-2xl font-bold text-jungle mb-2">{s.title}</h3>
              <div className="text-3xl font-bold text-ink mb-4">{fmtKES(s.price)}+</div>
              <ul className="space-y-2 text-xs text-slateink mb-6 flex-1">
                {s.bullets.map((b) => (
                  <li key={b}>• {b}</li>
                ))}
              </ul>
              <Link href={bookingHref(s.title)} className="w-full py-3 rounded-full bg-jungle text-white text-xs font-bold uppercase tracking-wider text-center">Book Now</Link>
            </div>
          ),
        )}
      </div>
    </section>
  );
}
