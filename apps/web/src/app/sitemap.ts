import { routing } from '@sword/i18n';
import type { MetadataRoute } from 'next';
import { allSlugs } from '@/lib/blog';

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

export default function sitemap(): MetadataRoute.Sitemap {
  const publicPaths = ['', '/blog', '/pricing', '/sign-in', '/sign-up'];
  const entries: MetadataRoute.Sitemap = [];
  for (const locale of routing.locales) {
    for (const path of publicPaths) {
      entries.push({ url: `${BASE}/${locale}${path}`, changeFrequency: 'weekly', priority: path === '' ? 1 : 0.7 });
    }
  }
  for (const { locale, slug } of allSlugs()) {
    entries.push({ url: `${BASE}/${locale}/blog/${slug}`, changeFrequency: 'monthly', priority: 0.6 });
  }
  return entries;
}
