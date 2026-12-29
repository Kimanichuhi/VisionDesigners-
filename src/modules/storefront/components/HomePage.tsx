import Link from 'next/link';
import { Layers, MapPin, Ruler, Scissors, ShieldCheck } from 'lucide-react';
import type { SiteContent } from '@/modules/content';
import { SafeImage } from '@/shared/components/ui/SafeImage';
import { bookingHref } from '../services/storefront.service';
import {
  AboutAndVisit,
  CollectionsPreview,
  FabricsPreview,
  FinalCta,
  JournalPreview,
  ProcessPreview,
  ServicesPreview,
  TrackBand,
  TrustAndFacts,
  WeddingsBand,
} from './HomeSections';

const HIGHLIGHTS = [
  { Icon: Scissors, tone: 'text-jungle', title: 'Patterned From Scratch', text: 'Individual paper patterns drafted uniquely for your posture and shoulder slope.' },
  { Icon: Layers, tone: 'text-orangebrand', title: 'Curated Fabrics', text: 'Super 120s–150s wool, Irish linen, mohair blends, and emerald cotton velvets.' },
  { Icon: Ruler, tone: 'text-jungle', title: 'Digital Measurements', text: 'Every fitting saved in inches or cm for effortless future orders and alterations.' },
  { Icon: ShieldCheck, tone: 'text-orangebrand', title: 'Lifetime Fit Guarantee', text: 'Complimentary minor adjustments within 90 days of collection in Ol Kalou.' },
];

/** Homepage. Prices and photos come from the editable website content. */
export function HomePage({ content }: { content: SiteContent }) {
  return (
    <section>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16 grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-6">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-jungle-soft text-jungle text-[11px] font-bold uppercase tracking-[0.16em]">
            <MapPin className="w-3.5 h-3.5 text-orangebrand" /> Ol Kalou Town, Nyandarua County
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] text-ink">
            Tailored Precision for the Modern <span className="text-jungle">African</span> <span className="text-orangebrand">Gentleman.</span>
          </h1>
          <p className="text-base sm:text-lg text-slateink leading-relaxed max-w-xl">
            At Vision Designers, every suit is hand-drafted from your exact body measurements using breathable Italian wools, Irish linens, and heritage finishes crafted for Kenya’s highlands and occasions.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/book" className="px-6 py-3.5 rounded-full bg-orangebrand hover:bg-orangebrand-dark text-white text-xs font-bold uppercase tracking-wider shadow-lg transition">Book Fitting</Link>
            <Link href="/gallery" className="px-6 py-3.5 rounded-full bg-jungle hover:bg-jungle-dark text-white text-xs font-bold uppercase tracking-wider shadow-lg transition">Explore 12 Designs</Link>
            <Link href="/track" className="px-6 py-3.5 rounded-full border border-jungle text-jungle hover:bg-jungle-soft text-xs font-bold uppercase tracking-wider transition">Track My Suit</Link>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200 max-w-md">
            <div><div className="text-2xl font-bold text-jungle">22+</div><div className="text-[11px] uppercase tracking-wider text-slateink">Body Metrics</div></div>
            <div><div className="text-2xl font-bold text-orangebrand">1,200+</div><div className="text-[11px] uppercase tracking-wider text-slateink">Suits Crafted</div></div>
            <div><div className="text-2xl font-bold text-jungle">14 Days</div><div className="text-[11px] uppercase tracking-wider text-slateink">Avg. Turnaround</div></div>
          </div>
        </div>
        <div className="lg:col-span-6">
          <div data-shop-photo="hero-main" className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-jungle aspect-[4/5] max-h-[560px] w-full">
            <SafeImage
              src="https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=80"
              alt="African gentleman in bespoke tailored suit"
              fallbackLabel="Signature Bespoke"
              priority
              sizes="(min-width: 1024px) 560px, 100vw"
              className="w-full h-full object-cover object-top"
            />
            <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-black/50 text-white/90 text-[10px] font-semibold backdrop-blur">Ol Kalou Atelier Lookbook</span>
            <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur rounded-2xl p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-orangebrand">Ol Kalou Flagship</div>
                <div className="text-sm font-bold text-jungle">Full Canvas Bespoke • From KES 18,500</div>
              </div>
              <Link href={bookingHref('Bespoke Executive Suit')} className="px-4 py-2 rounded-full bg-jungle text-white text-[11px] font-bold uppercase tracking-wider shrink-0">Reserve</Link>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border-y border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {HIGHLIGHTS.map(({ Icon, tone, title, text }) => (
            <div key={title} className="p-6 rounded-2xl bg-alabaster border border-slate-200 soft-card-shadow">
              <Icon className={`w-7 h-7 mb-3 ${tone}`} />
              <h3 className="text-base font-bold text-ink mb-1">{title}</h3>
              <p className="text-xs text-slateink leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </div>

      <CollectionsPreview collections={content.collections} />
      <ServicesPreview services={content.services} />
      <ProcessPreview />
      <WeddingsBand />
      <FabricsPreview />
      <TrackBand />
      <TrustAndFacts testimonials={content.testimonials} />
      <JournalPreview articles={content.journal} />
      <AboutAndVisit contact={content.contact} />
      <FinalCta />
    </section>
  );
}
