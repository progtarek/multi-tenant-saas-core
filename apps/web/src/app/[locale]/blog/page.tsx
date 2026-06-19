import { blogDb } from '@sword/db';
import { Link } from '@sword/i18n';
import { getTranslations, setRequestLocale } from 'next-intl/server';

export const revalidate = 60;

export default async function BlogIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('blog');
  const posts = await blogDb.listPublishedPosts(locale);
  const dateFmt = new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', { dateStyle: 'medium' });

  return (
    <main className="mx-auto max-w-5xl p-8">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">{t('title')}</h1>
      {posts.length === 0 ? (
        <p className="text-muted-foreground">{t('empty')}</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <Link
              key={p.slug}
              href={`/blog/${p.slug}`}
              className="group bg-card hover:border-foreground/30 flex flex-col overflow-hidden rounded-xl border transition-colors"
            >
              <div className="bg-muted aspect-video overflow-hidden">
                {p.coverImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.coverImageUrl}
                    alt=""
                    className="h-full w-full object-cover transition-transform group-hover:scale-105"
                  />
                ) : null}
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4">
                {p.publishedAt ? (
                  <time className="text-muted-foreground text-xs">{dateFmt.format(p.publishedAt)}</time>
                ) : null}
                <h2 className="font-semibold leading-snug group-hover:underline">{p.title}</h2>
                <p className="text-muted-foreground line-clamp-3 text-sm">{p.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
