import type { GalleryCategory, GalleryDesign } from '../types';


export function designsIn(designs: GalleryDesign[], category: GalleryCategory | 'All'): GalleryDesign[] {
  return category === 'All' ? designs : designs.filter((d) => d.cat === category);
}

export const findDesign = (designs: GalleryDesign[], code: string): GalleryDesign | undefined => designs.find((d) => d.code === code);

/** Text put into the booking form's "Service / Design" field. */
export const bookingLabel = (d: GalleryDesign): string => `${d.code} - ${d.title}`;

export const bookHref = (d: GalleryDesign): string => `/book?service=${encodeURIComponent(bookingLabel(d))}`;
