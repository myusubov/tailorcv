import type { MetadataRoute } from 'next';

import { ROUTES, SITE_URL } from '@/lib/config/constants';

/** Returns the public pages listed at `/sitemap.xml`. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', ROUTES.PRIVACY, ROUTES.TERMS].map((path) => ({
    url: `${SITE_URL}${path}`,
  }));
}
