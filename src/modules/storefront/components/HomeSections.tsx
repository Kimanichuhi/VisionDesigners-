import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, CalendarCheck, Clock, Heart, Mail, MapPin, MessageCircle, Phone, Quote, Search, Sparkles, UserRound } from 'lucide-react';
import { whatsappUrl } from '@/modules/notifications';
import type { ContactContent, ServiceOffer } from '@/modules/content';
import { mapsUrl, telHref } from '@/modules/content';
import { SafeImage } from '@/shared/components/ui/SafeImage';
import { SectionHeading } from '@/shared/components/ui/SectionHeading';
import { fmtKES } from '@/shared/lib/format';
import { bookingHref, FABRIC_SWATCHES, KEY_FACTS, PROCESS_STEPS } from '../services/storefront.service';
import type { Collection, JournalArticle, Testimonial } from '../types';

const BTN = 'inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider transition';
const BTN_ORANGE = `${BTN} bg-orangebrand hover:bg-orangebrand-dark text-white shadow-lg`;
const BTN_GREEN = `${BTN} bg-jungle hover:bg-jungle-dark text-white shadow-lg`;
const BTN_OUTLINE = `${BTN} border border-jungle text-jungle hover:bg-jungle-soft`;

function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-jungle hover:text-orangebrand transition">
      {children} <ArrowRight className="w-3.5 h-3.5" aria-hidden />
    </Link>
  );
}

/** Collections page preview: the three signature designs. */
export function CollectionsPreview({ collections }: { collections: Collection[] }) {
  return (
    <section className="defer-render py-16 max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="home-collections">
      <SectionHeading eyebrow="Signature Collections" title={<span id="home-collections">Executive, Wedding & Evening Suits</span>}>
        Three silhouettes to start from. Every one is cut to your measurements in the fabric you choose.
      </SectionHeading>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {collections.slice(0, 3).map((c) => (
          <article key={c.id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden soft-card-shadow flex flex-col">
            <div className="h-64 bg-jungle relative overflow-hidden">
              <SafeImage src={c.img} alt={c.title} fallbackLabel={c.title} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="w-full h-full object-cover object-top" />
              <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/90 text-jungle text-[10px] font-bold uppercase tracking-wider">{c.cat}</span>
            </div>
            <div className="p-5 flex flex-col flex-1">
              <h3 className="text-lg font-bold text-ink">{c.title}</h3>
              <p className="text-xs text-slateink leading-relaxed mt-1 flex-1">{c.desc}</p>
              <div className="flex items-center justify-between gap-3 mt-4">
                <span className="text-sm font-bold text-jungle">From {fmtKES(c.price)}</span>
                <Link href={bookingHref(c.title)} className="px-4 py-2 rounded-full bg-orangebrand hover:bg-orangebrand-dark text-white text-[11px] font-bold uppercase tracking-wider">
                  Reserve
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-3 mt-10">
        <Link href="/collections" className={BTN_GREEN}>View All Collections</Link>
        <Link href="/gallery" className={BTN_OUTLINE}>See 12 Designs in the Gallery</Link>
      </div>
    </section>
  );
}

/** Services page preview: starting prices. */
export function ServicesPreview({ services }: { services: ServiceOffer[] }) {
  return (
    <section className="defer-render py-16 bg-white border-y border-slate-200" aria-labelledby="home-services">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <SectionHeading eyebrow="Transparent KES Pricing" title={<span id="home-services">Services & Starting Prices</span>}>
          No surprises: you see the price before we cut a single thread.
        </SectionHeading>
        <div className="grid md:grid-cols-3 gap-6">
          {services.slice(0, 3).map((s) => (
            <div key={s.title} className={`relative rounded-3xl p-6 flex flex-col border ${s.popular ? 'bg-jungle text-white border-jungle shadow-xl' : 'bg-alabaster border-slate-200 soft-card-shadow'}`}>
              {s.popular && <span className="absolute -top-3 left-6 px-3 py-1 rounded-full bg-orangebrand text-white text-[10px] font-bold uppercase tracking-wider">Most Popular</span>}
              <h3 className={`text-base font-bold ${s.popular ? 'text-white' : 'text-ink'}`}>{s.title}</h3>
              <div className={`text-3xl font-bold my-3 ${s.popular ? 'text-white' : 'text-jungle'}`}>{fmtKES(s.price)}+</div>
              <p className={`text-xs leading-relaxed flex-1 ${s.popular ? 'text-white/80' : 'text-slateink'}`}>{s.summary}</p>
              <Link
                href={bookingHref(s.title)}
                className={`mt-5 text-center px-4 py-2.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${s.popular ? 'bg-orangebrand hover:bg-orangebrand-dark text-white' : 'bg-jungle hover:bg-jungle-dark text-white'}`}
              >
                Book This Service
              </Link>
            </div>
          ))}
        </div>
        <div className="text-center mt-8">
          <MoreLink href="/services">Full Services & Pricing</MoreLink>
        </div>
      </div>
    </section>
  );
}

/** Process page preview: the four steps, plus the measurement guide. */
export function ProcessPreview() {
  return (
    <section className="defer-render py-16 max-w-6xl mx-auto px-4 sm:px-6" aria-labelledby="home-process">
      <SectionHeading eyebrow="How We Craft" title={<span id="home-process">From Consultation to Collection</span>}>
        Four steps, about 14 days, and a suit that fits only you.
      </SectionHeading>
      <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {PROCESS_STEPS.map((s) => (
          <li key={s.n} className="bg-white border border-slate-200 rounded-2xl p-5 soft-card-shadow">
            <div className="text-3xl font-bold text-orangebrand/80">{s.n}</div>
            <h3 className="font-bold text-jungle text-sm mt-2">{s.title}</h3>
            <p className="text-xs text-slateink mt-1 leading-relaxed">{s.text}</p>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap justify-center gap-3 mt-10">
        <Link href="/process" className={BTN_GREEN}>See the Process & Measure Yourself</Link>
        <Link href="/book" className={BTN_OUTLINE}>Start With a Consultation</Link>
      </div>
    </section>
  );
}

/** Weddings page call to action. */
export function WeddingsBand() {
  return (
    <section className="defer-render bg-jungle-dark text-white" aria-labelledby="home-weddings">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid lg:grid-cols-2 gap-10 items-center">
        <div className="space-y-5">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-[11px] font-bold uppercase tracking-[0.16em]">
            <Heart className="w-3.5 h-3.5 text-orangebrand" aria-hidden /> Weddings & Groomsmen
          </span>
          <h2 id="home-weddings" className="text-3xl sm:text-4xl font-bold leading-tight">
            Getting married? Dress the whole <span className="text-orangebrand">squad</span> in one matched fabric.
          </h2>
          <p className="text-sm text-white/80 leading-relaxed max-w-xl">
            Classic groom packages from KES 28,000, a 15% group discount for 4 or more groomsmen, and custom quotes for the full bridal party. We plan it with you on a 12-week timeline.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href={bookingHref('Groomsmen Squad Package')} className={BTN_ORANGE}>Book a Wedding Consultation</Link>
            <Link href="/weddings" className={`${BTN} border border-white/40 text-white hover:bg-white/10`}>View Wedding Packages</Link>
          </div>
        </div>
        <ul className="grid sm:grid-cols-3 gap-4">
          {[
            ['Classic Groom', 'KES 28,000', 'Suit, custom shirt, tie & pocket square'],
            ['Groomsmen (4+)', '15% off', 'Matched dye-lot & a group fitting day'],
            ['Bridal Party (8+)', 'Custom quote', 'Fathers, page boys & wedding-morning pressing'],
          ].map(([t, p, d]) => (
            <li key={t} className="bg-white/5 border border-white/15 rounded-2xl p-5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-white/70">{t}</div>
              <div className="text-xl font-bold text-orangebrand mt-1">{p}</div>
              <p className="text-xs text-white/75 mt-2 leading-relaxed">{d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Fabric & style guide preview. */
export function FabricsPreview() {
  return (
    <section className="defer-render py-16 max-w-6xl mx-auto px-4 sm:px-6" aria-labelledby="home-fabrics">
      <div className="grid lg:grid-cols-5 gap-10 items-center">
        <div className="lg:col-span-2 space-y-4">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-orangebrand">Fabric & Style Guide</div>
          <h2 id="home-fabrics" className="text-3xl font-bold text-jungle">Choose your cloth with confidence</h2>
          <p className="text-sm text-slateink leading-relaxed">
            Super 120s–150s wools, Irish linen, silk blends and cotton velvet, in colours chosen for Kenya’s highlands and occasions. Our guide explains which fabric suits which event.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/guide" className={BTN_GREEN}>Read the Style Guide</Link>
            <Link href="/collections" className={BTN_OUTLINE}>Browse Fabrics</Link>
          </div>
        </div>
        <ul className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-4">
          {FABRIC_SWATCHES.map((f) => (
            <li key={f.name} className="bg-white border border-slate-200 rounded-2xl p-3 soft-card-shadow">
              <span className="block h-16 rounded-xl border border-black/5" style={{ backgroundColor: f.hex }} aria-hidden />
              <span className="block text-xs font-bold text-ink mt-2">{f.name}</span>
              <span className="block text-[11px] text-slateink">{f.type}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Track page call to action: a plain form, so it works before any script loads. */
export function TrackBand() {
  return (
    <section className="defer-render bg-orangebrand-soft border-y border-orangebrand/20" aria-labelledby="home-track">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid md:grid-cols-2 gap-6 items-center">
        <div>
          <h2 id="home-track" className="text-2xl sm:text-3xl font-bold text-ink">Already ordered? Track your suit.</h2>
          <p className="text-sm text-slateink mt-2">Enter your order number (like VD-101) or the phone number you gave us, and see which stage your suit is at.</p>
        </div>
        <form action="/track" method="get" className="flex flex-col sm:flex-row gap-3">
          <label htmlFor="home-track-q" className="sr-only">Order number or phone</label>
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slateink absolute left-4 top-1/2 -translate-y-1/2" aria-hidden />
            <input
              id="home-track-q"
              name="q"
              required
              placeholder="VD-101 or 0712 345 678"
              className="w-full pl-11 pr-4 py-3.5 rounded-full border border-slate-300 bg-white text-sm focus:border-jungle focus:outline-none"
            />
          </div>
          <button type="submit" className={BTN_GREEN}>Track My Suit</button>
        </form>
      </div>
    </section>
  );
}

/** Testimonials + the important facts every customer asks about (FAQ page). */
export function TrustAndFacts({ testimonials }: { testimonials: Testimonial[] }) {
  return (
    <section className="defer-render py-16 bg-white border-y border-slate-200" aria-labelledby="home-faq">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeading eyebrow="Testimonials & FAQ" title={<span id="home-faq">Trusted Across the Highlands</span>} />
        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.slice(0, 3).map((t) => (
            <figure key={t.name} className="bg-alabaster border border-slate-200 rounded-3xl p-6 soft-card-shadow flex flex-col">
              <Quote className="w-6 h-6 text-orangebrand mb-3" aria-hidden />
              <blockquote className="text-sm text-ink leading-relaxed flex-1">“{t.quote}”</blockquote>
              <figcaption className="mt-4 text-xs">
                <span className="font-bold text-jungle">{t.name}</span> <span className="text-slateink">· {t.place}</span>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="mt-14">
          <h3 className="text-center text-xl font-bold text-ink mb-6">Good to know before you order</h3>
          <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {KEY_FACTS.map((f) => (
              <div key={f.title} className="rounded-2xl border border-jungle/15 bg-jungle-soft p-5">
                <dt className="text-sm font-bold text-jungle">{f.title}</dt>
                <dd className="text-xs text-slateink mt-1 leading-relaxed">{f.text}</dd>
              </div>
            ))}
          </dl>
          <div className="text-center mt-8">
            <MoreLink href="/faq">Read All Reviews & Questions</MoreLink>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Style journal preview. */
export function JournalPreview({ articles }: { articles: JournalArticle[] }) {
  return (
    <section className="defer-render py-16 max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="home-journal">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-orangebrand mb-2">Style Journal</div>
          <h2 id="home-journal" className="text-3xl font-bold text-jungle">Tips from the cutting table</h2>
        </div>
        <MoreLink href="/journal">All Articles</MoreLink>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        {articles.slice(0, 3).map((a) => (
          <Link key={a.id} href="/journal" className="group bg-white border border-slate-200 rounded-3xl overflow-hidden soft-card-shadow flex flex-col hover:border-jungle/30 transition">
            <div className="h-48 bg-jungle overflow-hidden">
              <SafeImage src={a.img} alt={a.title} fallbackLabel={a.cat} sizes="(min-width: 768px) 33vw, 100vw" className="w-full h-full object-cover" />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <div className="text-[10px] font-bold uppercase tracking-wider text-orangebrand">
                {a.cat} · {a.readTime}
              </div>
              <h3 className="text-base font-bold text-ink mt-1 group-hover:text-jungle">{a.title}</h3>
              <p className="text-xs text-slateink mt-1 leading-relaxed flex-1">{a.excerpt}</p>
              <span className="inline-flex items-center gap-1.5 mt-3 text-[11px] font-bold uppercase tracking-wider text-jungle">
                <BookOpen className="w-3.5 h-3.5" aria-hidden /> Read
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** About + visit us: who we are, where we are, when we are open. */
export function AboutAndVisit({ contact }: { contact: ContactContent }) {
  return (
    <section className="defer-render pb-16 max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="home-visit">
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-white border border-slate-200 p-8 soft-card-shadow flex flex-col">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-orangebrand mb-2">About Us</div>
          <h2 className="text-2xl font-bold text-jungle">A tailoring atelier in the heart of Ol Kalou</h2>
          <p className="text-sm text-slateink leading-relaxed mt-3 flex-1">
            Vision Designers drafts every pattern by hand from your own measurements. Over 1,200 suits later, we still treat each fitting like the first: careful, unhurried and exact.
          </p>
          <div className="mt-6">
            <MoreLink href="/about">Our Story</MoreLink>
          </div>
        </div>

        <div className="rounded-3xl bg-jungle text-white p-8 shadow-xl">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-orangebrand mb-2">Visit the Atelier</div>
          <h2 id="home-visit" className="text-2xl font-bold">Come in for a fitting</h2>
          <ul className="mt-5 space-y-4 text-sm">
            <li className="flex gap-3">
              <MapPin className="w-5 h-5 text-orangebrand shrink-0" aria-hidden />
              <span>
                {contact.addressLines[0]}
                <br />
                <span className="text-white/75">{contact.addressLines[1]}</span>
              </span>
            </li>
            <li className="flex gap-3">
              <Clock className="w-5 h-5 text-orangebrand shrink-0" aria-hidden />
              <span>
                {contact.hours[0]}
                <br />
                <span className="text-white/75">{contact.hours[1]}</span>
              </span>
            </li>
            <li className="flex gap-3">
              <Phone className="w-5 h-5 text-orangebrand shrink-0" aria-hidden />
              <a href={telHref(contact.phoneDisplay)} className="hover:underline font-semibold">{contact.phoneDisplay}</a>
            </li>
            <li className="flex gap-3">
              <Mail className="w-5 h-5 text-orangebrand shrink-0" aria-hidden />
              <a href={`mailto:${contact.email}`} className="hover:underline">{contact.email}</a>
            </li>
          </ul>
          <div className="flex flex-wrap gap-3 mt-6">
            <a href={whatsappUrl(contact.whatsapp, 'Hello Vision Designers, I would like to book a fitting.')} target="_blank" rel="noopener noreferrer" className={BTN_ORANGE}>
              <MessageCircle className="w-4 h-4" aria-hidden /> WhatsApp Us
            </a>
            <a href={mapsUrl(contact)} target="_blank" rel="noopener noreferrer" className={`${BTN} border border-white/40 text-white hover:bg-white/10`}>
              Get Directions
            </a>
            <Link href="/contact" className={`${BTN} border border-white/40 text-white hover:bg-white/10`}>Contact Page</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Final call to action at the bottom of the homepage. */
export function FinalCta() {
  return (
    <section className="defer-render bg-white border-t border-slate-200" aria-labelledby="home-final">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
        <Sparkles className="w-8 h-8 text-orangebrand mx-auto mb-3" aria-hidden />
        <h2 id="home-final" className="text-3xl sm:text-4xl font-bold text-jungle">Ready for a suit made only for you?</h2>
        <p className="text-sm text-slateink mt-3 max-w-xl mx-auto">
          Book a consultation, ask us a question, or create an account to see your bookings in one place.
        </p>
        <div className="flex flex-wrap justify-center gap-3 mt-8">
          <Link href="/book" className={BTN_ORANGE}>
            <CalendarCheck className="w-4 h-4" aria-hidden /> Book Fitting
          </Link>
          <Link href="/contact" className={BTN_GREEN}>
            <MessageCircle className="w-4 h-4" aria-hidden /> Send a Message
          </Link>
          <Link href="/login?tab=signup" className={BTN_OUTLINE}>
            <UserRound className="w-4 h-4" aria-hidden /> Create an Account
          </Link>
        </div>
      </div>
    </section>
  );
}
