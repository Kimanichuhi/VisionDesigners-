'use client';

import { useState } from 'react';
import Link from 'next/link';
import { SafeImage } from '@/shared/components/ui/SafeImage';
import { SectionHeading } from '@/shared/components/ui/SectionHeading';
import { fmtKES } from '@/shared/lib/format';
import { bookHref, designsIn } from '../services/gallery.service';
import { GALLERY_CATEGORIES, type GalleryCategory, type GalleryDesign } from '../types';
import { DesignLightbox } from './DesignLightbox';

/** The 12-design lookbook: category filters, cards and a details lightbox. */
export function GalleryBrowser({ designs }: { designs: GalleryDesign[] }) {
  const [category, setCategory] = useState<GalleryCategory | 'All'>('All');
  const [selected, setSelected] = useState<GalleryDesign | null>(null);

  return (
    <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6">
      <SectionHeading eyebrow="Bespoke Lookbook" title="12 Signature Gallery Designs" className="mb-8">
        Explore our archive of African bespoke silhouettes across 6 tailored categories. Click any design for full specs.
      </SectionHeading>

      <div className="flex flex-wrap justify-center gap-2 mb-8">
        {(['All', ...GALLERY_CATEGORIES] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            aria-pressed={c === category}
            className={`px-3.5 py-2 rounded-full text-[11px] font-bold uppercase ${c === category ? 'bg-orangebrand text-white' : 'bg-white border border-slate-200 text-slateink'}`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {designsIn(designs, category).map((d, i) => (
          <div key={d.code} className="bg-white border border-slate-200 rounded-3xl overflow-hidden soft-card-shadow flex flex-col">
            <button type="button" onClick={() => setSelected(d)} className="h-64 bg-jungle relative overflow-hidden" aria-label={`View ${d.title} details`}>
              <SafeImage src={d.img} alt={d.title} fallbackLabel={d.code} sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" priority={i === 0} className="w-full h-full object-cover object-top" />
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-jungle text-white text-[10px] font-bold">{d.code}</span>
            </button>
            <div className="p-4 flex-1 flex flex-col">
              <div className="text-[10px] font-bold uppercase text-orangebrand">{d.fabric}</div>
              <h3 className="text-base font-bold text-jungle mb-1">{d.title}</h3>
              <div className="text-xs font-bold text-ink mb-3">From {fmtKES(d.price)}</div>
              <div className="mt-auto flex gap-2">
                <button type="button" onClick={() => setSelected(d)} className="flex-1 py-2 rounded-full border border-jungle text-jungle text-[11px] font-bold uppercase">
                  Details
                </button>
                <Link href={bookHref(d)} className="flex-1 py-2 rounded-full bg-orangebrand text-white text-[11px] font-bold uppercase text-center">
                  Book
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      <DesignLightbox design={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
