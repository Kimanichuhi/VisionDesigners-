import { Accordion } from '@/shared/components/ui/Accordion';
import { SectionHeading } from '@/shared/components/ui/SectionHeading';
import { MEASURE_GUIDE, PROCESS_STEPS as STEPS } from '../services/storefront.service';

export function ProcessPage() {
  return (
    <section className="py-12 max-w-5xl mx-auto px-4 sm:px-6">
      <SectionHeading eyebrow="How We Craft" title="Process & Self-Measurement Guide">
        Visit us in Ol Kalou or use our guide below to share preliminary measurements from Nakuru, Nairobi, or diaspora.
      </SectionHeading>
      <div className="grid sm:grid-cols-4 gap-4 mb-10">
        {STEPS.map((s) => (
          <div key={s.n} className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="text-xl font-bold text-orangebrand mb-1">{s.n}</div>
            <h4 className="font-bold text-jungle text-sm">{s.title}</h4>
            <p className="text-xs text-slateink mt-1">{s.text}</p>
          </div>
        ))}
      </div>
      <Accordion items={MEASURE_GUIDE} />
    </section>
  );
}
