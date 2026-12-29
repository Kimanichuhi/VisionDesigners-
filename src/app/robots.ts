import type { MetadataRoute } from 'next';
import { SITE } from '@/shared/config/site';

/** /robots.txt: index the shop, never the dashboard, accounts or APIs. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/dashboard', '/account', '/api/', '/login', '/reset-password', '/auth/', '/offline'] },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
