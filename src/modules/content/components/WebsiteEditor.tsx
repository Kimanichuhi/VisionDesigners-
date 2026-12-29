'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ExternalLink, Plus, RotateCcw, X } from 'lucide-react';
import { GALLERY_CATEGORIES } from '@/modules/gallery';
import { FallbackCard } from '@/shared/components/FallbackCard';
import { showToast } from '@/shared/lib/toast';
import { loadEditableContent, resetSection, saveSection } from '../services/content.service';
import { DEFAULT_SITE_CONTENT, normalizeSection } from '../services/normalize';
import type { ContentKey, SiteContent } from '../types';
import { inputCls, ListEditor, type FieldSpec } from './ListEditor';

interface Section {
  key: ContentKey;
  label: string;
  hint: string;
  page: string;
}

const SECTIONS: Section[] = [
  { key: 'contact', label: 'Contact details', hint: 'Phone, WhatsApp, email, address, opening hours and social links. Used on every page, receipts and messages.', page: '/contact' },
  { key: 'services', label: 'Services & prices', hint: 'The priced services on the Services page and homepage. Tick “Most popular” on one.', page: '/services' },
  { key: 'collections', label: 'Collections', hint: 'Signature suits on the Collections page; the first three appear on the homepage.', page: '/collections' },
  { key: 'gallery', label: 'Gallery', hint: 'Designs in the gallery. Customers can book a design by its code.', page: '/gallery' },
  { key: 'journal', label: 'Style journal', hint: 'Articles. Separate paragraphs with an empty line.', page: '/journal' },
  { key: 'testimonials', label: 'Reviews', hint: 'Customer quotes on the FAQ page and homepage.', page: '/faq' },
  { key: 'faqs', label: 'FAQs', hint: 'Questions and answers on the FAQ page.', page: '/faq' },
  { key: 'booking', label: 'Booking times', hint: 'Appointment times customers can pick, and how many people fit in one slot.', page: '/book' },
  { key: 'workshop', label: 'Tailors', hint: 'Names the workshop board can assign orders to.', page: '/dashboard/workshop' },
];

const LIST_FIELDS: Partial<Record<ContentKey, { fields: FieldSpec[]; itemLabel: string; titleKey: string; blank: Record<string, unknown> }>> = {
  services: {
    itemLabel: 'Service',
    titleKey: 'title',
    blank: { tag: '', title: '', price: '', summary: '', bullets: [], popular: false },
    fields: [
      { key: 'title', label: 'Name', type: 'text' },
      { key: 'price', label: 'Starting price (KES)', type: 'number' },
      { key: 'tag', label: 'Small label', type: 'text', placeholder: 'e.g. Executive' },
      { key: 'popular', label: 'Highlight as most popular', type: 'checkbox' },
      { key: 'summary', label: 'One-line summary (homepage)', type: 'text', wide: true },
      { key: 'bullets', label: 'What is included (one per line)', type: 'lines' },
    ],
  },
  collections: {
    itemLabel: 'Suit',
    titleKey: 'title',
    blank: { cat: 'Executive', title: '', price: '', img: '', desc: '' },
    fields: [
      { key: 'title', label: 'Name', type: 'text' },
      { key: 'price', label: 'From price (KES)', type: 'number' },
      { key: 'cat', label: 'Category', type: 'select', options: ['Executive', 'Weddings', 'Evening'] },
      { key: 'desc', label: 'Description', type: 'textarea' },
      { key: 'img', label: 'Photo', type: 'image' },
    ],
  },
  gallery: {
    itemLabel: 'Design',
    titleKey: 'title',
    blank: { code: '', cat: GALLERY_CATEGORIES[0], title: '', price: '', fabric: '', notes: '', img: '' },
    fields: [
      { key: 'title', label: 'Name', type: 'text' },
      { key: 'code', label: 'Design code', type: 'text', placeholder: 'VD-G13', help: 'Leave empty to number it automatically.' },
      { key: 'cat', label: 'Category', type: 'select', options: GALLERY_CATEGORIES },
      { key: 'price', label: 'From price (KES)', type: 'number' },
      { key: 'fabric', label: 'Fabric', type: 'text' },
      { key: 'notes', label: 'Details', type: 'textarea' },
      { key: 'img', label: 'Photo', type: 'image' },
    ],
  },
  journal: {
    itemLabel: 'Article',
    titleKey: 'title',
    blank: { cat: '', date: '', readTime: '', title: '', excerpt: '', img: '', body: '' },
    fields: [
      { key: 'title', label: 'Title', type: 'text', wide: true },
      { key: 'cat', label: 'Topic', type: 'text', placeholder: 'Care guide' },
      { key: 'date', label: 'Date shown', type: 'text', placeholder: 'Jan 2027' },
      { key: 'readTime', label: 'Reading time', type: 'text', placeholder: '4 min read' },
      { key: 'excerpt', label: 'Short summary', type: 'textarea' },
      { key: 'body', label: 'Article text', type: 'textarea', help: 'Leave an empty line between paragraphs.' },
      { key: 'img', label: 'Photo', type: 'image' },
    ],
  },
  testimonials: {
    itemLabel: 'Review',
    titleKey: 'name',
    blank: { quote: '', name: '', place: '' },
    fields: [
      { key: 'name', label: 'Customer name', type: 'text' },
      { key: 'place', label: 'Town', type: 'text' },
      { key: 'quote', label: 'What they said', type: 'textarea' },
    ],
  },
  faqs: {
    itemLabel: 'Question',
    titleKey: 'title',
    blank: { title: '', body: '' },
    fields: [
      { key: 'title', label: 'Question', type: 'text', wide: true },
      { key: 'body', label: 'Answer', type: 'textarea' },
    ],
  },
};

/** Website tab: staff edit the public website's content without touching code. */
export function WebsiteEditor() {
  const [state, setState] = useState<{ content: SiteContent; saved: ContentKey[] } | null>(null);
  const [failed, setFailed] = useState('');
  const [active, setActive] = useState<ContentKey>('contact');
  const [draft, setDraft] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  const load = () => {
    setFailed('');
    void loadEditableContent().then((r) => {
      if (!r.ok) return setFailed(r.error);
      setState(r.data);
      setDraft(editable('contact', r.data.content.contact));
    });
  };
  useEffect(load, []);

  // Journal bodies are edited as one text with blank lines between paragraphs.
  function editable(key: ContentKey, value: unknown): unknown {
    if (key === 'journal') return (value as SiteContent['journal']).map((a) => ({ ...a, body: a.body.join('\n\n') }));
    return structuredClone(value);
  }

  const pick = (key: ContentKey) => {
    if (dirty && !window.confirm('You have unsaved changes in this section. Leave without saving?')) return;
    if (!state) return;
    setActive(key);
    setDraft(editable(key, state.content[key]));
    setDirty(false);
  };
  const change = (v: unknown) => {
    setDraft(v);
    setDirty(true);
  };

  const save = async () => {
    if (!state) return;
    setBusy(true);
    const r = await saveSection(active, normalizeSection(active, draft) as never);
    setBusy(false);
    if (!r.ok) return showToast(r.error);
    setState({ content: { ...state.content, [active]: r.data }, saved: [...new Set([...state.saved, active])] });
    setDraft(editable(active, r.data));
    setDirty(false);
    showToast('Saved. The website now shows your changes.');
  };

  const reset = async () => {
    if (!state || !window.confirm('Go back to the original built-in content for this section? Your edits here will be removed.')) return;
    setBusy(true);
    const r = await resetSection(active);
    setBusy(false);
    if (!r.ok) return showToast(r.error);
    const value = DEFAULT_SITE_CONTENT[active];
    setState({ content: { ...state.content, [active]: value }, saved: state.saved.filter((k) => k !== active) });
    setDraft(editable(active, value));
    setDirty(false);
    showToast('Back to the original content.');
  };

  if (failed) return <FallbackCard title="Website content unavailable" message={failed} onRetry={load} />;
  if (!state || draft === null) return <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" aria-label="Loading" />;

  const section = SECTIONS.find((s) => s.key === active)!;
  const list = LIST_FIELDS[active];

  return (
    <section className="grid grid-cols-1 lg:grid-cols-[14rem_minmax(0,1fr)] gap-5">
      <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible" aria-label="Website sections">
        {SECTIONS.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => pick(s.key)}
            aria-current={active === s.key ? 'page' : undefined}
            className={`shrink-0 text-left px-3 py-2 rounded-xl text-xs font-semibold transition ${active === s.key ? 'bg-jungle text-white' : 'text-ink hover:bg-white'}`}
          >
            {s.label}
            {state.saved.includes(s.key) && <span className={`ml-1.5 text-[10px] font-normal ${active === s.key ? 'text-white/70' : 'text-slateink'}`}>· edited</span>}
          </button>
        ))}
      </nav>

      <div className="bg-white border border-slate-200 rounded-2xl soft-card-shadow p-5 space-y-4 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-ink">{section.label}</h2>
            <p className="text-xs text-slateink max-w-xl">{section.hint}</p>
          </div>
          <a href={section.page} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-jungle hover:underline">
            View page <ExternalLink className="w-3 h-3" aria-hidden />
          </a>
        </div>

        {active === 'contact' && <ContactEditor value={draft as SiteContent['contact']} onChange={change} />}
        {active === 'booking' && <BookingEditor value={draft as SiteContent['booking']} onChange={change} />}
        {active === 'workshop' && <TailorsEditor value={draft as SiteContent['workshop']} onChange={change} />}
        {list && <ListEditor items={draft as Record<string, unknown>[]} onChange={change} {...list} />}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button type="button" onClick={() => void reset()} disabled={busy || !state.saved.includes(active)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slateink hover:text-coral disabled:opacity-40">
            <RotateCcw className="w-3.5 h-3.5" aria-hidden /> Use original content
          </button>
          <div className="flex items-center gap-3">
            {dirty && <span className="text-[11px] text-orangebrand font-semibold">Unsaved changes</span>}
            <button type="button" onClick={() => void save()} disabled={busy || !dirty} className="px-5 py-2 rounded-full bg-jungle hover:bg-jungle-dark text-white text-xs font-bold disabled:opacity-50">
              {busy ? 'Saving…' : 'Save and publish'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Labeled({ label, help, children, wide }: { label: string; help?: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`block ${wide ? 'sm:col-span-2' : ''}`}>
      <span className="block text-[11px] font-semibold text-slateink mb-1">{label}</span>
      {children}
      {help && <span className="block text-[10px] text-slateink mt-1">{help}</span>}
    </label>
  );
}

function ContactEditor({ value, onChange }: { value: SiteContent['contact']; onChange: (v: SiteContent['contact']) => void }) {
  const set = <K extends keyof SiteContent['contact']>(k: K, v: SiteContent['contact'][K]) => onChange({ ...value, [k]: v });
  const text = (k: 'phoneDisplay' | 'whatsapp' | 'email' | 'instagram' | 'tiktok' | 'facebook' | 'mapsQuery', label: string, help?: string, placeholder?: string) => (
    <Labeled label={label} help={help}>
      <input value={value[k]} onChange={(e) => set(k, e.target.value)} placeholder={placeholder} className={inputCls} />
    </Labeled>
  );
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {text('phoneDisplay', 'Phone number', 'Shown on the website and receipts.', '+254 712 345 678')}
      {text('whatsapp', 'WhatsApp number', 'Where WhatsApp buttons send customers.', '+254 712 345 678')}
      {text('email', 'Email', undefined, 'hello@…')}
      {text('mapsQuery', 'Google Maps search', 'What the map looks up, e.g. “Main Highway Plaza, Ol Kalou”.')}
      <Labeled label="Address line 1">
        <input value={value.addressLines[0]} onChange={(e) => set('addressLines', [e.target.value, value.addressLines[1]])} className={inputCls} />
      </Labeled>
      <Labeled label="Address line 2">
        <input value={value.addressLines[1]} onChange={(e) => set('addressLines', [value.addressLines[0], e.target.value])} className={inputCls} />
      </Labeled>
      <Labeled label="Opening hours (line 1)">
        <input value={value.hours[0]} onChange={(e) => set('hours', [e.target.value, value.hours[1]])} placeholder="Mon – Sat: 8:30 AM – 6:30 PM" className={inputCls} />
      </Labeled>
      <Labeled label="Opening hours (line 2)">
        <input value={value.hours[1]} onChange={(e) => set('hours', [value.hours[0], e.target.value])} placeholder="Sun: By Appointment Only" className={inputCls} />
      </Labeled>
      {text('instagram', 'Instagram link', 'Leave empty to hide the button.', 'https://instagram.com/…')}
      {text('tiktok', 'TikTok link', undefined, 'https://tiktok.com/@…')}
      {text('facebook', 'Facebook link', undefined, 'https://facebook.com/…')}
    </div>
  );
}

function BookingEditor({ value, onChange }: { value: SiteContent['booking']; onChange: (v: SiteContent['booking']) => void }) {
  const [time, setTime] = useState('');
  const add = () => {
    if (!/^[0-2]\d:[0-5]\d$/.test(time) || value.slots.includes(time)) return;
    onChange({ ...value, slots: [...value.slots, time].sort() });
    setTime('');
  };
  return (
    <div className="space-y-4">
      <div>
        <span className="block text-[11px] font-semibold text-slateink mb-2">Times customers can choose (Monday to Saturday)</span>
        <div className="flex flex-wrap gap-2">
          {value.slots.map((s) => (
            <span key={s} className="inline-flex items-center gap-1 pl-3 pr-1 py-1 rounded-full bg-jungle-soft text-jungle text-xs font-semibold">
              {s}
              <button type="button" onClick={() => onChange({ ...value, slots: value.slots.filter((x) => x !== s) })} className="p-0.5 rounded-full hover:bg-jungle hover:text-white" aria-label={`Remove ${s}`}>
                <X className="w-3 h-3" aria-hidden />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2 mt-3">
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={`${inputCls} w-36`} aria-label="New time" />
          <button type="button" onClick={add} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-jungle">
            <Plus className="w-3.5 h-3.5" aria-hidden /> Add time
          </button>
        </div>
      </div>
      <Labeled label="People per time slot" help="How many customers the shop can see at the same time.">
        <input type="number" min={1} max={20} value={value.capacity} onChange={(e) => onChange({ ...value, capacity: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })} className={`${inputCls} w-28`} />
      </Labeled>
      <p className="text-[11px] text-slateink">Sundays stay “by appointment”: customers send a request and you call them with a time.</p>
    </div>
  );
}

function TailorsEditor({ value, onChange }: { value: SiteContent['workshop']; onChange: (v: SiteContent['workshop']) => void }) {
  return (
    <Labeled label="Tailors (one name per line)" help="These names appear in the “Tailor” box on orders and on the workshop board.">
      <textarea value={value.tailors.join('\n')} onChange={(e) => onChange({ tailors: e.target.value.split('\n') })} rows={6} className={inputCls} placeholder={'Peter\nMary'} />
    </Labeled>
  );
}
