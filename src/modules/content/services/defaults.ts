/**
 * Built-in website content. The dashboard's Website tab can override any section; whatever
 * staff have not changed (or a section that fails to load) falls back to these values.
 */
import type { GalleryDesign } from '@/modules/gallery';
import type { Collection, GuideItem, JournalArticle, Testimonial } from '@/modules/storefront';
import type { BookingSettings, ContactContent, ServiceOffer, WorkshopSettings } from '../types';

const img = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=700&q=80`;

export const DEFAULT_CONTACT: ContactContent = {
  phoneDisplay: '+254 700 000 000',
  whatsapp: '+254 700 000 000',
  email: 'hello@visiondesigners.co.ke',
  addressLines: ['Main Highway Plaza, 1st Floor', 'Ol Kalou Town, Nyandarua County, Kenya'],
  hours: ['Mon – Sat: 8:30 AM – 6:30 PM', 'Sun: By Appointment Only'],
  instagram: 'https://instagram.com',
  tiktok: 'https://tiktok.com',
  facebook: 'https://facebook.com',
  mapsQuery: 'Ol Kalou, Nyandarua, Kenya',
};

export const DEFAULT_SERVICES: ServiceOffer[] = [
  { tag: 'Executive', title: '2-Piece Bespoke Suit', price: 18500, summary: 'Super 120s wool, notch or peak lapel, 1 basted fitting.', bullets: ['Full 22+ point body measurement', 'Super 120s breathable wool blend', 'Choice of notch or peak lapel', '1 basted fitting + final press'], popular: false },
  { tag: 'Most Popular', title: '3-Piece Ceremonial Suit', price: 26000, summary: 'Jacket, waistcoat & trousers in Super 150s wool or velvet, 2 fittings.', bullets: ['Jacket, tailored waistcoat & trousers', 'Super 150s Italian wool or velvet', 'Custom monogram & satin lining', '2 fittings + garment travel bag'], popular: true },
  { tag: 'Refinement', title: 'Alterations & Repairs', price: 800, summary: 'Hemming, tapering, sleeve and waist adjustments. Express 48 hours.', bullets: ['Trouser hemming & tapering', 'Jacket waist suppression', 'Sleeve length adjustment', 'Express 48-hour turnaround'], popular: false },
];

export const DEFAULT_BOOKING: BookingSettings = {
  slots: ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'],
  capacity: 1,
};

export const DEFAULT_WORKSHOP: WorkshopSettings = { tailors: [] };

export const DEFAULT_COLLECTIONS: Collection[] = [
  { id: 'c1', cat: 'Executive', title: 'Highland Boardroom', price: 18500, img: img('1507679799987-c73779587ccf'), desc: 'Sharp two-piece Super 120s worsted wool tailored for authority.' },
  { id: 'c2', cat: 'Weddings', title: 'Nyandarua Royal Groom', price: 28000, img: img('1594938298603-c8148c4dae35'), desc: 'Three-piece peak-lapel silhouette crafted for unforgettable vows.' },
  { id: 'c3', cat: 'Evening', title: 'Emerald Velvet Tuxedo', price: 32000, img: img('1500648767791-00dcc994a43e'), desc: 'Shawl-lapel velvet dinner jacket finished with satin trim.' },
];

export const DEFAULT_JOURNAL: JournalArticle[] = [
  { id: 'j1', cat: 'Care Guide', date: 'Dec 2026', readTime: '4 min read', title: '5 Ways to Make Your Bespoke Suit Last a Decade', excerpt: 'Simple brushing, resting, and wooden-hanger habits that preserve wool drape.', img: img('1594938298603-c8148c4dae35'), body: ['Always rest your suit for 24 hours between wears so the wool fibers recover their natural shape.', 'Use a soft horsehair brush rather than frequent dry cleaning, which strips natural oils from fine wool.', 'Hang jackets on wide contoured wooden hangers to protect the hand-padded shoulders.'] },
  { id: 'j2', cat: 'Weddings', date: 'Nov 2026', readTime: '5 min read', title: 'Choosing the Right Suit Color for Highland Weddings', excerpt: 'From jungle green to midnight navy, colors that photograph beautifully outdoors.', img: img('1507679799987-c73779587ccf'), body: ['Outdoor Nyandarua landscapes pair effortlessly with deep jungle green, warm ivory, and charcoal tones.', 'Always swatch fabrics in natural daylight before finalizing your dye lot.'] },
  { id: 'j3', cat: 'Wardrobe', date: 'Oct 2026', readTime: '3 min read', title: 'The 3-Suit Executive Starter Rotation', excerpt: 'Cover 95% of business and formal events with just three versatile bespoke pieces.', img: img('1560250097-0b93528c311a'), body: ['Start with Midnight Navy, follow with Charcoal Grey, and finish with a bold Double-Breasted or textured Blazer.'] },
];

export const DEFAULT_TESTIMONIALS: Testimonial[] = [
  { quote: 'My wedding suit and five groomsmen suits arrived right on schedule in Ol Kalou. The fit on the shoulders was unmatched.', name: 'Brian Kamau', place: 'Ol Kalou, Nyandarua' },
  { quote: 'I ordered a Super 150s navy double-breasted suit from Nakuru. One fitting and it draped like a London bespoke piece.', name: 'Kevin Ochieng', place: 'Nakuru City' },
  { quote: 'Having all my measurements stored digitally means I can order a new blazer over WhatsApp with total confidence.', name: 'Daniel Wambua', place: 'Westlands, Nairobi' },
];

export const DEFAULT_FAQS: GuideItem[] = [
  { title: 'How long does a bespoke suit take in Ol Kalou?', body: 'Standard turnaround is 14 days including one basted fitting. Express 7-day service is available on request.' },
  { title: 'What deposit is required to begin?', body: 'A 50% deposit via M-Pesa or cash secures your fabric roll and begins pattern drafting. Balance is paid at pickup.' },
  { title: 'Do you handle weddings outside Nyandarua?', body: 'Yes! We regularly dress groomsmen in Nakuru, Gilgil, Naivasha, Nyahururu, and Nairobi.' },
  { title: 'Are minor alterations included?', body: 'Complimentary adjustments are included for 90 days after collection.' },
];

export const DEFAULT_GALLERY: GalleryDesign[] = [
  { code: 'VD-G01', cat: 'Weddings & Grooms', title: 'Ivory Peak Groom', price: 29500, fabric: 'Super 150s Wool', notes: 'Satin peak lapel, double vent, contrast jetted pockets.', img: img('1507679799987-c73779587ccf') },
  { code: 'VD-G02', cat: 'Weddings & Grooms', title: 'Forest Emerald Trio', price: 27500, fabric: 'Highland Worsted', notes: 'Jungle green 3-piece with double-breasted waistcoat.', img: img('1594938298603-c8148c4dae35') },
  { code: 'VD-G03', cat: 'Executive & Boardroom', title: 'Obsidian Director', price: 19500, fabric: 'Super 120s Wool', notes: 'Clean notch lapel with structured shoulder drape.', img: img('1560250097-0b93528c311a') },
  { code: 'VD-G04', cat: 'Executive & Boardroom', title: 'Charcoal Pinstripe', price: 21000, fabric: 'Chalkstripe Wool', notes: 'Classic banker stripe for boardroom presence.', img: img('1519085360753-af0119f7cbe7') },
  { code: 'VD-G05', cat: 'Double-Breasted', title: 'Sovereign 6x2 Navy', price: 24500, fabric: 'Mohair Blend', notes: 'Bold 6-button front with sweeping peak lapels.', img: img('1507003211169-0a1dd7228f2d') },
  { code: 'VD-G06', cat: 'Double-Breasted', title: 'Espresso Heritage DB', price: 25000, fabric: 'Italian Flannel', notes: 'Warm brown flannel ideal for Ol Kalou evenings.', img: img('1506794778202-cad84cf45f1d') },
  { code: 'VD-G07', cat: 'Tuxedos & Black Tie', title: 'Midnight Shawl Tux', price: 31000, fabric: 'Barathea Wool', notes: 'Silk shawl collar with satin-striped trousers.', img: img('1500648767791-00dcc994a43e') },
  { code: 'VD-G08', cat: 'Tuxedos & Black Tie', title: 'Ruby Velvet Gala', price: 33500, fabric: 'Cotton Velvet', notes: 'Statement dinner jacket paired with black wool trousers.', img: img('1531384441138-2736e62e0919') },
  { code: 'VD-G09', cat: 'Modern Casual & Linen', title: 'Savannah Sand Linen', price: 17500, fabric: 'Pure Irish Linen', notes: 'Unstructured half-lined blazer for garden events.', img: img('1522529599102-193c0d76b5b6') },
  { code: 'VD-G10', cat: 'Modern Casual & Linen', title: 'Olive Weekend Blazer', price: 16500, fabric: 'Cotton-Linen', notes: 'Patch pockets and horn buttons for smart casual wear.', img: img('1504257432389-52343af06ae3') },
  { code: 'VD-G11', cat: 'African Fusion / Nehru', title: 'Mandarin Heritage', price: 22500, fabric: 'Wool & Ankara Trim', notes: 'Stand-up Nehru collar with subtle inner kitenge lining.', img: img('1501196354995-cbb51c65aaea') },
  { code: 'VD-G12', cat: 'African Fusion / Nehru', title: 'Rift Valley Kaunda', price: 20500, fabric: 'Premium Gabardine', notes: 'Modern tailored East African ceremonial silhouette.', img: img('1539571696357-5a69c17a67c6') },
];
