'use client';

import Link from 'next/link';
import { X } from 'lucide-react';
import { Modal } from '@/shared/components/ui/Modal';
import { SafeImage } from '@/shared/components/ui/SafeImage';
import { fmtKES } from '@/shared/lib/format';
import { bookHref } from '../services/gallery.service';
import type { GalleryDesign } from '../types';

export function DesignLightbox({ design, onClose }: { design: GalleryDesign | null; onClose: () => void }) {
  return (
    <Modal open={design !== null} onClose={onClose} label={design?.title ?? 'Design details'} className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl grid md:grid-cols-2">
      {design && (
        <>
          <div className="bg-jungle h-72 md:h-auto">
            <SafeImage src={design.img} alt={design.title} fallbackLabel={design.code} loading="eager" sizes="(min-width: 768px) 384px, 100vw" className="w-full h-full object-cover object-top" />
          </div>
          <div className="p-6 flex flex-col">
            <div className="flex justify-between items-start gap-2 mb-2">
              <span className="px-3 py-1 rounded-full bg-orangebrand-soft text-orangebrand text-[10px] font-bold uppercase">
                {design.code} • {design.cat}
              </span>
              <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:bg-mist" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            <h3 className="text-2xl font-bold text-jungle mb-1">{design.title}</h3>
            <div className="text-base font-bold text-orangebrand mb-3">Starting from {fmtKES(design.price)}</div>
            <p className="text-xs text-slateink leading-relaxed mb-3">Crafted in {design.fabric} at our Ol Kalou atelier.</p>
            <div className="text-[11px] bg-alabaster border border-slate-200 rounded-xl p-3 mb-5">Tailor&apos;s Notes: {design.notes}</div>
            <Link href={bookHref(design)} onClick={onClose} className="mt-auto w-full py-3 rounded-full bg-jungle hover:bg-jungle-dark text-white text-xs font-bold uppercase tracking-wider text-center">
              Book This Design
            </Link>
          </div>
        </>
      )}
    </Modal>
  );
}
