import type { GalleryDesign } from '@/modules/gallery';
import type { Collection, GuideItem, JournalArticle, Testimonial } from '@/modules/storefront';

/** Shop contact details shown across the website, receipts and WhatsApp links. */
export interface ContactContent {
  phoneDisplay: string;
  /** The number customers WhatsApp (any Kenyan format). */
  whatsapp: string;
  email: string;
  addressLines: [string, string];
  hours: [string, string];
  instagram: string;
  tiktok: string;
  facebook: string;
  /** What Google Maps searches for, e.g. "Main Highway Plaza, Ol Kalou". */
  mapsQuery: string;
}

/** One priced service (Services page and homepage). */
export interface ServiceOffer {
  tag: string;
  title: string;
  /** KES, starting price */
  price: number;
  summary: string;
  bullets: string[];
  popular: boolean;
}

/** Bookable appointment times and how many people fit in one slot. */
export interface BookingSettings {
  slots: string[];
  capacity: number;
}

export interface WorkshopSettings {
  /** Tailors the workshop board can assign orders to. */
  tailors: string[];
}

/** Everything the website reads from site_content, merged with the built-in defaults. */
export interface SiteContent {
  contact: ContactContent;
  services: ServiceOffer[];
  collections: Collection[];
  gallery: GalleryDesign[];
  journal: JournalArticle[];
  testimonials: Testimonial[];
  faqs: GuideItem[];
  booking: BookingSettings;
  workshop: WorkshopSettings;
}

export type ContentKey = keyof SiteContent;
