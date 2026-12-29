/**
 * Turn whatever is stored in site_content into exactly the shape the website expects.
 * A missing, empty or malformed section falls back to the built-in default, so a bad edit
 * can never break a page.
 */
import { GALLERY_CATEGORIES, type GalleryCategory, type GalleryDesign } from '@/modules/gallery';
import type { Collection, GuideItem, JournalArticle, Testimonial } from '@/modules/storefront';
import type { BookingSettings, ContactContent, ContentKey, ServiceOffer, SiteContent, WorkshopSettings } from '../types';
import {
  DEFAULT_BOOKING,
  DEFAULT_COLLECTIONS,
  DEFAULT_CONTACT,
  DEFAULT_FAQS,
  DEFAULT_GALLERY,
  DEFAULT_JOURNAL,
  DEFAULT_SERVICES,
  DEFAULT_TESTIMONIALS,
  DEFAULT_WORKSHOP,
} from './defaults';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, max: number, fallback = ''): string => (typeof v === 'string' ? v.trim().slice(0, max) : fallback);
const num = (v: unknown, fallback = 0): number => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
};
const strList = (v: unknown, max: number, limit = 20): string[] =>
  Array.isArray(v) ? v.map((x) => str(x, max)).filter(Boolean).slice(0, limit) : [];
/** Safe link: only http(s) URLs (blocks javascript: and similar). */
const url = (v: unknown, fallback = ''): string => {
  const s = str(v, 500);
  return /^https?:\/\//i.test(s) ? s : fallback;
};

/** A list section: keep valid items; an empty result means "use the defaults". */
function list<T>(v: unknown, item: (o: Obj, i: number) => T | null, fallback: T[], limit = 60): T[] {
  if (!Array.isArray(v)) return fallback;
  const out = v.slice(0, limit).flatMap((o, i) => {
    const x = isObj(o) ? item(o, i) : null;
    return x ? [x] : [];
  });
  return out.length ? out : fallback;
}

export function normalizeContact(v: unknown): ContactContent {
  if (!isObj(v)) return DEFAULT_CONTACT;
  const d = DEFAULT_CONTACT;
  const lines = Array.isArray(v.addressLines) ? v.addressLines : [];
  const hours = Array.isArray(v.hours) ? v.hours : [];
  return {
    phoneDisplay: str(v.phoneDisplay, 30) || d.phoneDisplay,
    whatsapp: str(v.whatsapp, 30) || str(v.phoneDisplay, 30) || d.whatsapp,
    email: str(v.email, 120) || d.email,
    addressLines: [str(lines[0], 100) || d.addressLines[0], str(lines[1], 100)],
    hours: [str(hours[0], 80) || d.hours[0], str(hours[1], 80)],
    instagram: url(v.instagram),
    tiktok: url(v.tiktok),
    facebook: url(v.facebook),
    mapsQuery: str(v.mapsQuery, 150) || d.mapsQuery,
  };
}

export const normalizeServices = (v: unknown): ServiceOffer[] =>
  list(
    v,
    (o) => {
      const title = str(o.title, 80);
      if (!title) return null;
      return { tag: str(o.tag, 30), title, price: num(o.price), summary: str(o.summary, 200), bullets: strList(o.bullets, 120, 8), popular: o.popular === true };
    },
    DEFAULT_SERVICES,
    6,
  );

const COLLECTION_CATS = ['Executive', 'Weddings', 'Evening'] as const;
export const normalizeCollections = (v: unknown): Collection[] =>
  list(
    v,
    (o, i) => {
      const title = str(o.title, 80);
      if (!title) return null;
      const cat = COLLECTION_CATS.find((c) => c === o.cat) ?? 'Executive';
      return { id: str(o.id, 20) || `c${i + 1}`, cat, title, price: num(o.price), img: url(o.img), desc: str(o.desc, 300) };
    },
    DEFAULT_COLLECTIONS,
    24,
  );

export const normalizeGallery = (v: unknown): GalleryDesign[] =>
  list(
    v,
    (o, i) => {
      const title = str(o.title, 80);
      if (!title) return null;
      const cat = (GALLERY_CATEGORIES as readonly string[]).includes(o.cat as string) ? (o.cat as GalleryCategory) : GALLERY_CATEGORIES[0];
      return {
        code: str(o.code, 20) || `VD-G${String(i + 1).padStart(2, '0')}`,
        cat,
        title,
        price: num(o.price),
        fabric: str(o.fabric, 60),
        notes: str(o.notes, 300),
        img: url(o.img),
      };
    },
    DEFAULT_GALLERY,
    60,
  );

export const normalizeJournal = (v: unknown): JournalArticle[] =>
  list(
    v,
    (o, i) => {
      const title = str(o.title, 120);
      if (!title) return null;
      const body = Array.isArray(o.body) ? strList(o.body, 2000, 30) : str(o.body, 8000).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
      return {
        id: str(o.id, 20) || `j${i + 1}`,
        cat: str(o.cat, 40),
        date: str(o.date, 20),
        readTime: str(o.readTime, 20),
        title,
        excerpt: str(o.excerpt, 300),
        img: url(o.img),
        body,
      };
    },
    DEFAULT_JOURNAL,
    40,
  );

export const normalizeTestimonials = (v: unknown): Testimonial[] =>
  list(
    v,
    (o) => {
      const quote = str(o.quote, 500);
      const name = str(o.name, 80);
      return quote && name ? { quote, name, place: str(o.place, 80) } : null;
    },
    DEFAULT_TESTIMONIALS,
    24,
  );

export const normalizeFaqs = (v: unknown): GuideItem[] =>
  list(
    v,
    (o) => {
      const title = str(o.title, 200);
      const body = str(o.body, 1500);
      return title && body ? { title, body } : null;
    },
    DEFAULT_FAQS,
    40,
  );

export function normalizeBooking(v: unknown): BookingSettings {
  if (!isObj(v)) return DEFAULT_BOOKING;
  const slots = strList(v.slots, 5, 24).filter((s) => /^[0-2]\d:[0-5]\d$/.test(s)).sort();
  const capacity = Math.min(20, Math.max(1, num(v.capacity, DEFAULT_BOOKING.capacity)));
  return { slots: slots.length ? [...new Set(slots)] : DEFAULT_BOOKING.slots, capacity };
}

export function normalizeWorkshop(v: unknown): WorkshopSettings {
  if (!isObj(v)) return DEFAULT_WORKSHOP;
  return { tailors: [...new Set(strList(v.tailors, 60, 30))] };
}

const NORMALIZERS: { [K in ContentKey]: (v: unknown) => SiteContent[K] } = {
  contact: normalizeContact,
  services: normalizeServices,
  collections: normalizeCollections,
  gallery: normalizeGallery,
  journal: normalizeJournal,
  testimonials: normalizeTestimonials,
  faqs: normalizeFaqs,
  booking: normalizeBooking,
  workshop: normalizeWorkshop,
};

export const CONTENT_KEYS = Object.keys(NORMALIZERS) as ContentKey[];

export function normalizeSection<K extends ContentKey>(key: K, value: unknown): SiteContent[K] {
  return NORMALIZERS[key](value);
}

/** Merge stored rows over the defaults. */
export function buildSiteContent(rows: { key: string; value: unknown }[]): SiteContent {
  const stored = new Map(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(CONTENT_KEYS.map((k) => [k, normalizeSection(k, stored.get(k))])) as unknown as SiteContent;
}

export const DEFAULT_SITE_CONTENT: SiteContent = buildSiteContent([]);
