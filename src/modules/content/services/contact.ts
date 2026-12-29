import type { ContactContent } from '../types';

/** "0712 345 678" or "+254 712..." -> "+254712345678" for tel: links. */
export function telHref(phone: string): string {
  const digits = phone.replace(/\D/g, '').replace(/^0/, '254');
  return `tel:+${digits}`;
}

export const mapsUrl = (c: Pick<ContactContent, 'mapsQuery'>): string =>
  `https://maps.google.com/?q=${encodeURIComponent(c.mapsQuery)}`;

export const mapsEmbedUrl = (c: Pick<ContactContent, 'mapsQuery'>): string =>
  `https://maps.google.com/maps?q=${encodeURIComponent(c.mapsQuery)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
