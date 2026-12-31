import Link from 'next/link';
import { SafeImage } from '@/shared/components/ui/SafeImage';

export function AboutPage() {
  return (
    <section className="py-12 max-w-6xl mx-auto px-4 sm:px-6">
      <div className="grid lg:grid-cols-2 gap-10 items-center">
        <div data-shop-photo="about-atelier" className="relative rounded-3xl overflow-hidden shadow-xl border-4 border-white bg-jungle aspect-[4/3]">
          <SafeImage
            src="https://images.unsplash.com/photo-1580657018950-c7f7d6a6d990?auto=format&fit=crop&w=900&q=80"
            alt="Tailored jackets on dummies in the shop"
            fallbackLabel="Ol Kalou Atelier"
            sizes="(min-width: 1024px) 50vw, 100vw"
            priority
            className="w-full h-full object-cover object-top"
          />
          <span className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-black/55 text-white text-[10px] font-semibold backdrop-blur">Replace with real Ol Kalou shop photo</span>
        </div>
        <div className="space-y-4">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-orangebrand">Our Story</div>
          <h2 className="text-3xl sm:text-4xl font-bold text-jungle">About Vision Designers</h2>
          {/* TODO: replace with the shop's real story */}
          <p className="text-sm text-slateink leading-relaxed">
            Vision Designers is a bespoke menswear atelier in Ol Kalou Town, Nyandarua County. Every suit is cut from a pattern drafted for one client, from his own measurements.
          </p>
          <p className="text-sm text-slateink leading-relaxed">
            We dress grooms, groomsmen, professionals and anyone who wants a suit that fits properly, and we keep every client&apos;s measurements on file for future orders and alterations.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/book" className="px-6 py-3 rounded-full bg-orangebrand hover:bg-orangebrand-dark text-white text-xs font-bold uppercase tracking-wider transition">Book Fitting</Link>
            <Link href="/contact" className="px-6 py-3 rounded-full border border-jungle text-jungle hover:bg-jungle-soft text-xs font-bold uppercase tracking-wider transition">Visit Us</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
