import type { MetadataRoute } from 'next';

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Authenticated app surfaces shouldn't be indexed.
      disallow: ['/en/dashboard', '/ar/dashboard', '/en/members', '/ar/members', '/en/roles', '/ar/roles', '/en/settings', '/ar/settings'],
    },
    sitemap: `${BASE}/sitemap.xml`,
  };
}
