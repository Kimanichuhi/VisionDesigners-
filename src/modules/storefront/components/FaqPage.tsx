import { Accordion } from '@/shared/components/ui/Accordion';
import { SectionHeading } from '@/shared/components/ui/SectionHeading';
import { FAQS, TESTIMONIALS } from '../services/storefront.service';

export function FaqPage() {
  return (
    <section className="py-12 max-w-5xl mx-auto px-4 sm:px-6">
      <SectionHeading eyebrow="Client Voices" title="Testimonials & FAQ" />
      <div className="grid md:grid-cols-3 gap-5 mb-12">
        {TESTIMONIALS.map((t) => (
          <div key={t.name} className="bg-white border border-slate-200 rounded-2xl p-6 soft-card-shadow">
            <p className="text-xs text-slateink italic mb-4">“{t.quote}”</p>
            <div className="font-bold text-sm text-jungle">{t.name}</div>
            <div className="text-[11px] text-orangebrand uppercase">{t.place}</div>
          </div>
        ))}
      </div>
      <h3 className="text-2xl font-bold text-jungle mb-4">Frequently Asked Questions</h3>
      <Accordion items={FAQS} titleClassName="text-ink" iconClassName="text-jungle" />
    </section>
  );
}
