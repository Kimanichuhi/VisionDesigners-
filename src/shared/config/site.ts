/**
 * The shop's identity. Contact details (phone, email, address, hours, social links) are
 * edited on the dashboard's Website tab: see src/modules/content.
 */
export const SITE = {
  name: 'Vision Designers',
  tagline: 'Ol Kalou Atelier',
  locality: 'Ol Kalou, Nyandarua',
  /** Public address of the website, used for search engines and link previews. */
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
} as const;
