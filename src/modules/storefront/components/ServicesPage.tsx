import Link from 'next/link';
import { SectionHeading } from '@/shared/components/ui/SectionHeading';
import { bookingHref } from '../services/storefront.service';

export function ServicesPage() {
  return (
    <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6">
      <SectionHeading eyebrow="Transparent KES Pricing" title="Services & Tailoring Rates">
        50% deposit via M-Pesa or cash starts production; balance is due upon final fitting.
      </SectionHeading>
      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-7 soft-card-shadow flex flex-col">
          <span className="text-xs font-bold uppercase tracking-wider text-orangebrand mb-2">Executive</span>
          <h3 className="text-2xl font-bold text-jungle mb-2">2-Piece Bespoke Suit</h3>
          <div className="text-3xl font-bold text-ink mb-4">KES 18,500+</div>
          <ul className="space-y-2 text-xs text-slateink mb-6 flex-1">
            <li>• Full 22+ point body measurement</li>
            <li>• Super 120s breathable wool blend</li>
            <li>• Choice of notch or peak lapel</li>
            <li>• 1 basted fitting + final press</li>
          </ul>
          <Link href={bookingHref('2-Piece Bespoke Suit')} className="w-full py-3 rounded-full bg-jungle text-white text-xs font-bold uppercase tracking-wider text-center">Book Now</Link>
        </div>
        <div className="bg-jungle text-white rounded-3xl p-7 shadow-2xl flex flex-col border-2 border-orangebrand">
          <span className="text-xs font-bold uppercase tracking-wider text-orangebrand mb-2">Most Popular</span>
          <h3 className="text-2xl font-bold mb-2">3-Piece Ceremonial Suit</h3>
          <div className="text-3xl font-bold mb-4">KES 26,000+</div>
          <ul className="space-y-2 text-xs text-white/90 mb-6 flex-1">
            <li>• Jacket, tailored waistcoat &amp; trousers</li>
            <li>• Super 150s Italian wool or velvet</li>
            <li>• Custom monogram &amp; satin lining</li>
            <li>• 2 fittings + garment travel bag</li>
          </ul>
          <Link href={bookingHref('3-Piece Ceremonial Suit')} className="w-full py-3 rounded-full bg-orangebrand hover:bg-orangebrand-dark text-white text-xs font-bold uppercase tracking-wider text-center">Book Now</Link>
        </div>
        <div className="bg-white border border-slate-200 rounded-3xl p-7 soft-card-shadow flex flex-col">
          <span className="text-xs font-bold uppercase tracking-wider text-orangebrand mb-2">Refinement</span>
          <h3 className="text-2xl font-bold text-jungle mb-2">Alterations &amp; Repairs</h3>
          <div className="text-3xl font-bold text-ink mb-4">KES 800+</div>
          <ul className="space-y-2 text-xs text-slateink mb-6 flex-1">
            <li>• Trouser hemming &amp; tapering</li>
            <li>• Jacket waist suppression</li>
            <li>• Sleeve length adjustment</li>
            <li>• Express 48-hour turnaround</li>
          </ul>
          <Link href={bookingHref('Alterations & Repairs')} className="w-full py-3 rounded-full border border-jungle text-jungle hover:bg-jungle-soft text-xs font-bold uppercase tracking-wider text-center">Book Now</Link>
        </div>
      </div>
    </section>
  );
}
