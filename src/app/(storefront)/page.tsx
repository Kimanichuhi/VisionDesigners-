import { telHref } from '@/modules/content';
import { getSiteContent } from '@/modules/content/server';
import { HomePage } from '@/modules/storefront';
import { SITE } from '@/shared/config/site';

export default async function Page() {
  const content = await getSiteContent();
  const c = content.contact;
  // Business details for Google (shown in search results and Maps).
  const business = {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    name: SITE.name,
    description: 'Bespoke menswear tailoring: suits, wedding and groomsmen packages, alterations.',
    url: SITE.url,
    image: `${SITE.url}/opengraph-image`,
    telephone: telHref(c.phoneDisplay).replace('tel:', ''),
    email: c.email,
    priceRange: 'KES 300 – KES 12,000',
    address: {
      '@type': 'PostalAddress',
      streetAddress: c.addressLines[0],
      addressLocality: 'Ol Kalou',
      addressRegion: 'Nyandarua County',
      addressCountry: 'KE',
    },
    areaServed: ['Ol Kalou', 'Nyandarua', 'Nyahururu', 'Nakuru', 'Naivasha', 'Gilgil', 'Nairobi'],
    openingHoursSpecification: [
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '08:30', closes: '18:30' },
    ],
    sameAs: [c.instagram, c.tiktok, c.facebook].filter(Boolean),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(business).replace(/</g, '\\u003c') }} />
      <HomePage content={content} />
    </>
  );
}
