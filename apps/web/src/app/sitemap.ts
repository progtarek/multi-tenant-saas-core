import { blogDb } from '@sword/db';
import { routing } from '@sword/i18n';
import type { MetadataRoute } from 'next';

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const publicPaths = ['', '/blog', '/pricing', '/sign-in', '/sign-up'];
  const entries: MetadataRoute.Sitemap = [];
  for (const locale of routing.locales) {
    for (const path of publicPaths) {
      entries.push({
        url: `${BASE}/${locale}${path}`,
        changeFrequency: 'weekly',
        priority: path === '' ? 1 : 0.7,
      });
    }
  }
  // Published blog posts only (drafts are excluded by the query). Tolerate a
  // DB hiccup at build time — ISR (revalidate) refreshes the sitemap shortly after.
  try {
    for (const { locale, slug } of await blogDb.allPublishedSlugs()) {
      entries.push({
        url: `${BASE}/${locale}/blog/${slug}`,
        changeFrequency: 'monthly',
        priority: 0.6,
      });
    }
  } catch {
    // leave blog entries out of this revalidation cycle
  }
  return entries;
}
