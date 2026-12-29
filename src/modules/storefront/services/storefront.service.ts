/** Storefront content and navigation. Edit text here, not in the page components. */
import type { Collection, FabricSwatch, GuideItem, JournalArticle, NavLink, Testimonial } from '../types';

const img = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=700&q=80`;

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

export const COLLECTIONS: Collection[] = [
  { id: 'c1', cat: 'Executive', title: 'Highland Boardroom', price: 18500, img: img('1507679799987-c73779587ccf'), desc: 'Sharp two-piece Super 120s worsted wool tailored for authority.' },
  { id: 'c2', cat: 'Weddings', title: 'Nyandarua Royal Groom', price: 28000, img: img('1594938298603-c8148c4dae35'), desc: 'Three-piece peak-lapel silhouette crafted for unforgettable vows.' },
  { id: 'c3', cat: 'Evening', title: 'Emerald Velvet Tuxedo', price: 32000, img: img('1500648767791-00dcc994a43e'), desc: 'Shawl-lapel velvet dinner jacket finished with satin trim.' },
];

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

export const FAQS: GuideItem[] = [
  { title: 'How long does a bespoke suit take in Ol Kalou?', body: 'Standard turnaround is 14 days including one basted fitting. Express 7-day service is available on request.' },
  { title: 'What deposit is required to begin?', body: 'A 50% deposit via M-Pesa or cash secures your fabric roll and begins pattern drafting. Balance is paid at pickup.' },
  { title: 'Do you handle weddings outside Nyandarua?', body: 'Yes! We regularly dress groomsmen in Nakuru, Gilgil, Naivasha, Nyahururu, and Nairobi.' },
  { title: 'Are minor alterations included?', body: 'Complimentary adjustments are included for 90 days after collection.' },
];

export const TESTIMONIALS: Testimonial[] = [
  { quote: 'My wedding suit and five groomsmen suits arrived right on schedule in Ol Kalou. The fit on the shoulders was unmatched.', name: 'Brian Kamau', place: 'Ol Kalou, Nyandarua' },
  { quote: 'I ordered a Super 150s navy double-breasted suit from Nakuru. One fitting and it draped like a London bespoke piece.', name: 'Kevin Ochieng', place: 'Nakuru City' },
  { quote: 'Having all my measurements stored digitally means I can order a new blazer over WhatsApp with total confidence.', name: 'Daniel Wambua', place: 'Westlands, Nairobi' },
];

export const JOURNAL_ARTICLES: JournalArticle[] = [
  { id: 'j1', cat: 'Care Guide', date: 'Dec 2026', readTime: '4 min read', title: '5 Ways to Make Your Bespoke Suit Last a Decade', excerpt: 'Simple brushing, resting, and wooden-hanger habits that preserve wool drape.', img: img('1594938298603-c8148c4dae35'), body: ['Always rest your suit for 24 hours between wears so the wool fibers recover their natural shape.', 'Use a soft horsehair brush rather than frequent dry cleaning, which strips natural oils from fine wool.', 'Hang jackets on wide contoured wooden hangers to protect the hand-padded shoulders.'] },
  { id: 'j2', cat: 'Weddings', date: 'Nov 2026', readTime: '5 min read', title: 'Choosing the Right Suit Color for Highland Weddings', excerpt: 'From jungle green to midnight navy, colors that photograph beautifully outdoors.', img: img('1507679799987-c73779587ccf'), body: ['Outdoor Nyandarua landscapes pair effortlessly with deep jungle green, warm ivory, and charcoal tones.', 'Always swatch fabrics in natural daylight before finalizing your dye lot.'] },
  { id: 'j3', cat: 'Wardrobe', date: 'Oct 2026', readTime: '3 min read', title: 'The 3-Suit Executive Starter Rotation', excerpt: 'Cover 95% of business and formal events with just three versatile bespoke pieces.', img: img('1560250097-0b93528c311a'), body: ['Start with Midnight Navy, follow with Charcoal Grey, and finish with a bold Double-Breasted or textured Blazer.'] },
];

/** The four steps of a bespoke order (Process page and homepage). */
export const PROCESS_STEPS = [
  { n: '01', title: 'Consultation', text: 'Select fabric, lapel, buttons & silhouette.' },
  { n: '02', title: 'Measuring', text: '22+ exact points recorded in cm or inches.' },
  { n: '03', title: 'Basted Fitting', text: 'Try the raw shell so we sculpt the drape.' },
  { n: '04', title: 'Final Delivery', text: 'Hand-pressed, bagged & ready to wear.' },
];

/** Starting prices shown on the homepage. Keep in step with the Services page. */
export const SERVICE_SUMMARIES = [
  { title: '2-Piece Bespoke Suit', from: 'KES 18,500+', text: 'Super 120s wool, notch or peak lapel, 1 basted fitting.', service: '2-Piece Bespoke Suit' },
  { title: '3-Piece Ceremonial Suit', from: 'KES 26,000+', text: 'Jacket, waistcoat & trousers in Super 150s wool or velvet, 2 fittings.', service: '3-Piece Ceremonial Suit', popular: true },
  { title: 'Alterations & Repairs', from: 'KES 800+', text: 'Hemming, tapering, sleeve and waist adjustments. Express 48 hours.', service: 'Alterations & Repairs' },
];

/** "Good to know" facts on the homepage (taken from the FAQ and Services pages). */
export const KEY_FACTS = [
  { title: '14-day turnaround', text: 'Including one basted fitting. Express 7-day service on request.' },
  { title: '50% deposit to start', text: 'Pay by M-Pesa or cash to secure your fabric. Balance at pickup.' },
  { title: '90-day fit guarantee', text: 'Free minor adjustments for 90 days after collection.' },
  { title: 'We travel for weddings', text: 'Groomsmen dressed in Nakuru, Gilgil, Naivasha, Nyahururu and Nairobi.' },
];
