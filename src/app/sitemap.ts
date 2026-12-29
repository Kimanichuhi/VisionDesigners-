import type { MetadataRoute } from 'next';
import { SITE } from '@/shared/config/site';

/** /sitemap.xml: every public page, so Google can find them all. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: [string, number, 'weekly' | 'monthly'][] = [
    ['', 1, 'weekly'],
    ['/book', 0.9, 'monthly'],
    ['/collections', 0.8, 'weekly'],
    ['/gallery', 0.8, 'weekly'],
    ['/services', 0.8, 'monthly'],
    ['/weddings', 0.8, 'monthly'],
    ['/process', 0.6, 'monthly'],
    ['/guide', 0.6, 'monthly'],
    ['/faq', 0.6, 'monthly'],
    ['/journal', 0.6, 'weekly'],
    ['/about', 0.5, 'monthly'],
    ['/contact', 0.7, 'monthly'],
    ['/track', 0.5, 'monthly'],
  ];
  return pages.map(([path, priority, changeFrequency]) => ({
    url: `${SITE.url}${path}`,
    lastModified: new Date(),
    changeFrequency,
    priority,
  }));
}
