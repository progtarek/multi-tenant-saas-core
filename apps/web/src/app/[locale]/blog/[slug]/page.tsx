import { blogDb } from '@sword/db';
import { Link, type Locale } from '@sword/i18n';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';

export const revalidate = 60;

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
const LOCALE_NAMES: Record<string, string> = { en: 'English', ar: 'العربية' };

export async function generateStaticParams() {
  // Don't couple the build to DB availability — slugs render on-demand
  // (dynamicParams defaults to true) and ISR fills the cache.
  try {
    return await blogDb.allPublishedSlugs();
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = await blogDb.getPublishedPost(locale, slug);
  if (!post) return { title: 'Blog' };

  const url = `${BASE}/${locale}/blog/${slug}`;
  const languages: Record<string, string> = {};
  for (const a of post.alternates) languages[a.locale] = `${BASE}/${a.locale}/blog/${a.slug}`;
  const enAlt = post.alternates.find((a) => a.locale === 'en');
  if (enAlt) languages['x-default'] = `${BASE}/en/blog/${enAlt.slug}`;

  const title = post.metaTitle ?? post.title;
  const description = post.metaDescription ?? post.excerpt;
  const images = post.coverImageUrl ? [post.coverImageUrl] : undefined;

  return {
    title,
    description,
    alternates: { canonical: url, languages },
    openGraph: {
      title,
      description,
      type: 'article',
      url,
      locale,
      publishedTime: post.publishedAt?.toISOString(),
      images,
    },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export default async function BlogPost({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('blog');
  const post = await blogDb.getPublishedPost(locale, slug);
  if (!post) notFound();

  const dateFmt = new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', { dateStyle: 'long' });
  const other = post.alternates.find((a) => a.locale !== locale);
  const url = `${BASE}/${locale}/blog/${slug}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.metaDescription ?? post.excerpt,
    image: post.coverImageUrl ? [post.coverImageUrl] : undefined,
    datePublished: post.publishedAt?.toISOString(),
    inLanguage: locale,
    mainEntityOfPage: url,
  };

  return (
    <main className="mx-auto max-w-2xl p-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link href="/blog" className="text-muted-foreground hover:text-foreground text-sm">
          {t('allPosts')}
        </Link>
        {other ? (
          <Link
            href={`/blog/${other.slug}`}
            locale={other.locale as Locale}
            className="text-sm underline"
          >
            {LOCALE_NAMES[other.locale] ?? other.locale}
          </Link>
        ) : null}
      </div>

      {post.coverImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.coverImageUrl}
          alt=""
          className="mb-6 aspect-video w-full rounded-xl border object-cover"
        />
      ) : null}

      <article>
        <h1 className="text-3xl font-bold tracking-tight">{post.title}</h1>
        {post.publishedAt ? (
          <time className="text-muted-foreground mt-2 block text-sm">
            {dateFmt.format(post.publishedAt)}
          </time>
        ) : null}
        <div
          className="prose dark:prose-invert mt-6 max-w-none"
          dangerouslySetInnerHTML={{ __html: post.bodyHtml }}
        />
      </article>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </main>
  );
}
