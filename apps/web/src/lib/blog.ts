import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import matter from 'gray-matter';

const BLOG_DIR = join(process.cwd(), 'content', 'blog');
const LOCALES = ['en', 'ar'] as const;

export interface PostMeta {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
}

function parse(file: string, slug: string): { meta: PostMeta; content: string } {
  const { data, content } = matter(readFileSync(file, 'utf8'));
  return {
    meta: {
      slug,
      title: typeof data.title === 'string' ? data.title : slug,
      date: typeof data.date === 'string' ? data.date : String(data.date ?? ''),
      excerpt: typeof data.excerpt === 'string' ? data.excerpt : '',
    },
    content,
  };
}

export function listPosts(locale: string): PostMeta[] {
  const dir = join(BLOG_DIR, locale);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.mdx'))
    .map((f) => parse(join(dir, f), f.replace(/\.mdx$/, '')).meta)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

/** Get a post in the requested locale, falling back to English. */
export function getPost(locale: string, slug: string): { meta: PostMeta; content: string } | null {
  const file = join(BLOG_DIR, locale, `${slug}.mdx`);
  if (existsSync(file)) return parse(file, slug);
  const fallback = join(BLOG_DIR, 'en', `${slug}.mdx`);
  if (existsSync(fallback)) return parse(fallback, slug);
  return null;
}

export function allSlugs(): { locale: string; slug: string }[] {
  const out: { locale: string; slug: string }[] = [];
  for (const locale of LOCALES) {
    for (const p of listPosts(locale)) out.push({ locale, slug: p.slug });
  }
  return out;
}
