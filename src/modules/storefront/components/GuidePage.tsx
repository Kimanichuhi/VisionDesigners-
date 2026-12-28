import { SectionHeading } from '@/shared/components/ui/SectionHeading';

const FABRICS = [
  ['Super 120s–150s Wool', 'All-season hero. Holds a sharp crease and breathes comfortably from Ol Kalou to Nairobi.'],
  ['Irish Linen', 'Lightweight and airy for garden weddings, coastal trips, and smart-casual blazers.'],
  ['Mohair Blends', 'Subtle sheen with superior wrinkle resistance for travel and evening galas.'],
  ['Cotton Velvet', 'Rich, regal drape in jungle green or burgundy for black-tie receptions.'],
];

const DETAILS = [
  ['Notch Lapel', 'Timeless business and everyday smart silhouette.'],
  ['Peak Lapel', 'Bold, broad-shouldered presence ideal for weddings & double-breasted jackets.'],
  ['Shawl Lapel', 'Sleek rounded curve reserved for tuxedos and formal dinners.'],
  ['Double Vents', 'Freedom of movement and clean trouser pocket access when seated.'],
];

function GuideCard({ title, rows }: { title: string; rows: string[][] }) {
  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 soft-card-shadow">
      <h3 className="text-xl font-bold text-jungle mb-4">{title}</h3>
      <ul className="space-y-3 text-xs text-slateink">
        {rows.map(([term, text]) => (
          <li key={term}>
            <strong className="text-ink">{term}:</strong> {text}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function GuidePage() {
  return (
    <section className="py-12 max-w-6xl mx-auto px-4 sm:px-6">
      <SectionHeading eyebrow="Tailor’s Education" title="Fabric & Style Guide">
        Choosing the right weave, lapel, and vent for Nyandarua’s crisp mornings and warm coastal events.
      </SectionHeading>
      <div className="grid md:grid-cols-2 gap-6">
        <GuideCard title="Recommended Fabrics" rows={FABRICS} />
        <GuideCard title="Lapels, Vents & Linings" rows={DETAILS} />
      </div>
    </section>
  );
}
