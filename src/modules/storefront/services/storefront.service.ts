/** Storefront content and navigation. Edit text here, not in the page components. */
import type { FabricSwatch, GuideItem, NavLink } from '../types';

/** Link to the booking form with the "Service / Design" field pre-filled. */
export const bookingHref = (service?: string): string => (service ? `/book?service=${encodeURIComponent(service)}` : '/book');

export const PRIMARY_NAV: NavLink[] = [
  { href: '/', label: 'Home' },
  { href: '/collections', label: 'Collections' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/track', label: 'Track Order' },
];

export const EXPLORE_NAV: NavLink[] = [
  { href: '/services', label: 'Services & Pricing (KES)' },
  { href: '/process', label: 'Process & Measurement Guide' },
  { href: '/weddings', label: 'Weddings & Groomsmen' },
  { href: '/guide', label: 'Fabric & Style Guide' },
  { href: '/faq', label: 'Testimonials & FAQ' },
  { href: '/journal', label: 'Style Journal' },
  { href: '/about', label: 'About Us' },
  { href: '/contact', label: 'Contact' },
];

export const MOBILE_NAV: (NavLink & { highlight?: boolean })[] = [
  { href: '/', label: 'Home' },
  { href: '/collections', label: 'Collections & Fabrics' },
  { href: '/gallery', label: 'Gallery (12 Designs)' },
  { href: '/track', label: 'Track My Suit', highlight: true },
  { href: '/services', label: 'Services & Pricing' },
  { href: '/process', label: 'Process & Measure Guide' },
  { href: '/weddings', label: 'Weddings & Groomsmen' },
  { href: '/guide', label: 'Fabric & Style Guide' },
  { href: '/faq', label: 'Testimonials & FAQ' },
  { href: '/journal', label: 'Style Journal' },
  { href: '/about', label: 'About Us' },
  { href: '/contact', label: 'Contact' },
];

export const COLLECTION_CATEGORIES = ['All', 'Executive', 'Weddings', 'Evening'] as const;

export const FABRIC_SWATCHES: FabricSwatch[] = [
  { name: 'Midnight Navy', hex: '#14213D', type: 'Super 150s Wool' },
  { name: 'Jungle Green', hex: '#0F4C3A', type: 'Worsted Wool' },
  { name: 'Burnt Sienna', hex: '#E65100', type: 'Silk Blend' },
  { name: 'Charcoal Slate', hex: '#374151', type: 'Super 120s Wool' },
  { name: 'Warm Sand', hex: '#D6C7B2', type: 'Irish Linen' },
  { name: 'Burgundy Wine', hex: '#5C1A24', type: 'Cotton Velvet' },
];

export const MEASURE_GUIDE: GuideItem[] = [
  { title: 'Chest & Shoulder', body: 'Wrap the tape snugly under the arms across the fullest part of the chest. Measure shoulder seam to seam across the upper back.' },
  { title: 'Sleeve & Jacket Length', body: 'Measure from shoulder tip down to the wrist bone with a relaxed bend. Jacket length runs from base of neck to mid-knuckle.' },
  { title: 'Trouser Waist, Hip & Inseam', body: 'Measure waist where your belt sits, hip at the fullest seat point, and inseam from crotch seam straight to your shoe break.' },
];

/** The four steps of a bespoke order (Process page and homepage). */
export const PROCESS_STEPS = [
  { n: '01', title: 'Consultation', text: 'Select fabric, lapel, buttons & silhouette.' },
  { n: '02', title: 'Measuring', text: '22+ exact points recorded in cm or inches.' },
  { n: '03', title: 'Basted Fitting', text: 'Try the raw shell so we sculpt the drape.' },
  { n: '04', title: 'Final Delivery', text: 'Hand-pressed, bagged & ready to wear.' },
];


/** "Good to know" facts on the homepage (taken from the FAQ and Services pages). */
export const KEY_FACTS = [
  { title: '14-day turnaround', text: 'Including one basted fitting. Express 7-day service on request.' },
  { title: '50% deposit to start', text: 'Pay by M-Pesa or cash to secure your fabric. Balance at pickup.' },
  { title: '90-day fit guarantee', text: 'Free minor adjustments for 90 days after collection.' },
  { title: 'We travel for weddings', text: 'Groomsmen dressed in Nakuru, Gilgil, Naivasha, Nyahururu and Nairobi.' },
];
