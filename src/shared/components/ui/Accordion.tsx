'use client';

import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface AccordionItem {
  title: string;
  body: ReactNode;
}

interface AccordionProps {
  items: AccordionItem[];
  titleClassName?: string;
  iconClassName?: string;
}

/** Independent expandable panels; the first starts open. */
export function Accordion({ items, titleClassName = 'text-jungle', iconClassName = 'text-orangebrand' }: AccordionProps) {
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]));

  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={item.title} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <button type="button" onClick={() => toggle(i)} aria-expanded={open.has(i)} className="w-full px-5 py-4 flex justify-between items-center text-left">
            <span className={`text-sm font-bold ${titleClassName}`}>{item.title}</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${iconClassName} ${open.has(i) ? 'rotate-180' : ''}`} />
          </button>
          {open.has(i) && <div className="px-5 pb-4 text-xs text-slateink border-t border-slate-100 pt-3">{item.body}</div>}
        </div>
      ))}
    </div>
  );
}
