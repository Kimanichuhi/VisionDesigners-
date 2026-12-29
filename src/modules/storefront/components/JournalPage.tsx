'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { Modal } from '@/shared/components/ui/Modal';
import { SafeImage } from '@/shared/components/ui/SafeImage';
import { SectionHeading } from '@/shared/components/ui/SectionHeading';
import type { JournalArticle } from '../types';

export function JournalPage({ articles }: { articles: JournalArticle[] }) {
  const [article, setArticle] = useState<JournalArticle | null>(null);

  return (
    <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6">
      <SectionHeading eyebrow="Atelier Notes" title="Style Journal">
        Practical guides on caring for your bespoke suit, pairing colors, and building a timeless wardrobe.
      </SectionHeading>
      <div className="grid md:grid-cols-3 gap-6">
        {articles.map((a) => (
          <article key={a.id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden soft-card-shadow flex flex-col">
            <div className="h-48 bg-jungle overflow-hidden">
              <SafeImage src={a.img} alt={a.title} fallbackLabel="Journal" sizes="(min-width: 768px) 33vw, 100vw" className="w-full h-full object-cover object-top" />
            </div>
            <div className="p-6 flex-1 flex flex-col">
              <div className="text-[10px] font-bold uppercase text-orangebrand mb-1">
                {a.cat} • {a.readTime}
              </div>
              <h3 className="text-lg font-bold text-jungle mb-2">{a.title}</h3>
              <p className="text-xs text-slateink flex-1 mb-4">{a.excerpt}</p>
              <button type="button" onClick={() => setArticle(a)} className="self-start px-4 py-2 rounded-full bg-jungle text-white text-xs font-bold uppercase">
                Read Article
              </button>
            </div>
          </article>
        ))}
      </div>

      <Modal open={article !== null} onClose={() => setArticle(null)} label={article?.title ?? 'Article'} className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl">
        {article && (
          <>
            <div className="flex justify-between items-start gap-2 mb-3">
              <span className="px-3 py-1 rounded-full bg-jungle-soft text-jungle text-[10px] font-bold uppercase">{article.cat}</span>
              <button type="button" onClick={() => setArticle(null)} className="p-1.5 rounded-full hover:bg-mist" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            <h3 className="text-2xl font-bold text-ink mb-1">{article.title}</h3>
            <div className="text-xs text-orangebrand font-semibold mb-5">
              {article.date} • {article.readTime}
            </div>
            <div className="space-y-3 text-sm text-slateink leading-relaxed">
              {article.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </>
        )}
      </Modal>
    </section>
  );
}
