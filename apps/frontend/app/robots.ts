import type { MetadataRoute } from 'next';

import { ROUTES, SITE_URL } from '@/lib/config/constants';

/** Returns the rules served at `/robots.txt`, which keep crawlers off the signed-in pages. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        ROUTES.SSO_CALLBACK,
        ROUTES.ONBOARDING,
        ROUTES.RESUMES,
        ROUTES.PROJECTS,
        ROUTES.SETTINGS,
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
