export const GALLERY_CATEGORIES = [
  'Weddings & Grooms',
  'Executive & Boardroom',
  'Double-Breasted',
  'Tuxedos & Black Tie',
  'Modern Casual & Linen',
  'African Fusion / Nehru',
] as const;
export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export interface GalleryDesign {
  code: string;
  cat: GalleryCategory;
  title: string;
  /** KES, starting price */
  price: number;
  fabric: string;
  notes: string;
  img: string;
}
