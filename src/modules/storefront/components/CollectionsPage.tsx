'use client';

import { useState } from 'react';
import Link from 'next/link';
import { SafeImage } from '@/shared/components/ui/SafeImage';
import { SectionHeading } from '@/shared/components/ui/SectionHeading';
import { fmtKES } from '@/shared/lib/format';
import { bookingHref, COLLECTION_CATEGORIES, FABRIC_SWATCHES } from '../services/storefront.service';
import type { Collection } from '../types';

export function CollectionsPage({ collections }: { collections: Collection[] }) {
  const [cat, setCat] = useState<(typeof COLLECTION_CATEGORIES)[number]>('All');
  const list = cat === 'All' ? collections : collections.filter((c) => c.cat === cat);

  return (
    <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6">
      <SectionHeading eyebrow="Curated Menswear" title="Collections & Fabric Lookbook" className="mb-8">
        Filter by occasion and preview signature fabric swatches available in our Ol Kalou atelier.
      </SectionHeading>

      <div className="flex flex-wrap justify-center gap-2 mb-8">
        {COLLECTION_CATEGORIES.map((c) => (
          <button key={c} type="button" onClick={() => setCat(c)} aria-pressed={c === cat} className={`px-4 py-2 rounded-full text-xs font-bold uppercase ${c === cat ? 'bg-jungle text-white' : 'bg-white border border-slate-200 text-slateink'}`}>
            {c}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-14">
        {list.map((item, i) => (
          <div key={item.id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden soft-card-shadow flex flex-col">
            <div className="h-64 bg-jungle overflow-hidden">
              <SafeImage src={item.img} alt={item.title} fallbackLabel={item.title} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" priority={i === 0} className="w-full h-full object-cover object-top" />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <span className="text-[10px] font-bold uppercase text-orangebrand">{item.cat}</span>
              <h3 className="text-xl font-bold text-jungle mb-1">{item.title}</h3>
              <p className="text-xs text-slateink flex-1 mb-4">{item.desc}</p>
              <div className="flex items-center justify-between">
                <span className="font-bold text-ink text-sm">From {fmtKES(item.price)}</span>
                <Link href={bookingHref(item.title)} className="px-4 py-2 rounded-full bg-jungle text-white text-[11px] font-bold uppercase">Book</Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 soft-card-shadow">
        <h3 className="text-2xl font-bold text-jungle mb-2">Signature Fabric Swatches</h3>
        <p className="text-xs text-slateink mb-6">Click any swatch to request it in your fitting appointment.</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {FABRIC_SWATCHES.map((s) => (
            <Link key={s.name} href={bookingHref(`Fabric: ${s.name} (${s.type})`)} className="text-left group">
              <div className="h-20 rounded-2xl border border-slate-200 shadow-inner mb-2 group-hover:scale-[1.03] transition" style={{ background: s.hex }} />
              <div className="text-xs font-bold text-ink">{s.name}</div>
              <div className="text-[10px] text-slateink">{s.type}</div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
