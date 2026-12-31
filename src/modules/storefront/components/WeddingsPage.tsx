import Link from 'next/link';
import { SectionHeading } from '@/shared/components/ui/SectionHeading';
import { bookingHref } from '../services/storefront.service';

const TIMELINE = [
  { when: '12 Weeks Out', what: 'Choose theme colors, fabrics & pay deposit.' },
  { when: '8 Weeks Out', what: 'All groomsmen measured & cutting begins.' },
  { when: '4 Weeks Out', what: 'First basted fitting for final silhouette tweaks.' },
  { when: '1 Week Out', what: 'Final pickup, steaming & accessory check.' },
];

export function WeddingsPage() {
  return (
    <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6">
      <SectionHeading eyebrow="Ceremonial Excellence" title="Weddings & Groomsmen Hub">
        Coordinated bespoke suits for grooms, best men, and full bridal parties across Nyandarua, Nakuru, and beyond.
      </SectionHeading>
      <div className="grid md:grid-cols-3 gap-6 mb-10">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 soft-card-shadow">
          <div className="text-xs font-bold uppercase text-orangebrand">Classic Groom</div>
          <h3 className="text-xl font-bold text-jungle mt-1 mb-2">KES 10,000</h3>
          <p className="text-xs text-slateink mb-4">3-piece tuxedo or peak-lapel suit, custom white shirt, bow tie/necktie &amp; pocket square.</p>
          <Link href={bookingHref('Classic Groom Package')} className="inline-block px-5 py-2.5 rounded-full bg-jungle text-white text-xs font-bold uppercase">Reserve Groom</Link>
        </div>
        <div className="bg-white border-2 border-orangebrand rounded-3xl p-6 soft-card-shadow">
          <div className="text-xs font-bold uppercase text-orangebrand">Groomsmen Squad (4+)</div>
          <h3 className="text-xl font-bold text-jungle mt-1 mb-2">15% Group Discount</h3>
          <p className="text-xs text-slateink mb-4">Matched fabric dye-lot for all groomsmen, coordinated ties &amp; dedicated group fitting day.</p>
          <Link href={bookingHref('Groomsmen Squad Package')} className="inline-block px-5 py-2.5 rounded-full bg-orangebrand text-white text-xs font-bold uppercase">Book Squad</Link>
        </div>
        <div className="bg-white border border-slate-200 rounded-3xl p-6 soft-card-shadow">
          <div className="text-xs font-bold uppercase text-orangebrand">Full Bridal Party (8+)</div>
          <h3 className="text-xl font-bold text-jungle mt-1 mb-2">Custom Quote</h3>
          <p className="text-xs text-slateink mb-4">Includes fathers of bride &amp; groom, page boys, and on-site wedding morning pressing option.</p>
          <Link href={bookingHref('Full Bridal Party')} className="inline-block px-5 py-2.5 rounded-full bg-jungle text-white text-xs font-bold uppercase">Inquire Now</Link>
        </div>
      </div>
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8">
        <h3 className="text-xl font-bold text-jungle mb-5">12-Week Wedding Tailoring Timeline</h3>
        <div className="grid sm:grid-cols-4 gap-4 text-xs">
          {TIMELINE.map((t) => (
            <div key={t.when} className="p-4 rounded-2xl bg-alabaster border border-slate-200">
              <div className="font-bold text-orangebrand mb-1">{t.when}</div>
              {t.what}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
