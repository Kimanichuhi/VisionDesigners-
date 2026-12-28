import type { GalleryCategory, GalleryDesign } from '../types';

const img = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=700&q=80`;

export const GALLERY_DESIGNS: GalleryDesign[] = [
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

export function designsIn(category: GalleryCategory | 'All'): GalleryDesign[] {
  return category === 'All' ? GALLERY_DESIGNS : GALLERY_DESIGNS.filter((d) => d.cat === category);
}

export const findDesign = (code: string): GalleryDesign | undefined => GALLERY_DESIGNS.find((d) => d.code === code);

/** Text put into the booking form's "Service / Design" field. */
export const bookingLabel = (d: GalleryDesign): string => `${d.code} - ${d.title}`;

export const bookHref = (d: GalleryDesign): string => `/book?service=${encodeURIComponent(bookingLabel(d))}`;
