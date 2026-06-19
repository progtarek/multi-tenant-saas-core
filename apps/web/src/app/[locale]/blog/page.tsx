import { Link } from '@sword/i18n';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { listPosts } from '@/lib/blog';

export default async function BlogIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('blog');
  const localized = listPosts(locale);
  const posts = localized.length > 0 ? localized : listPosts('en');

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <h1 className="text-3xl font-bold">{t('title')}</h1>
      {posts.length === 0 ? (
        <p className="text-muted-foreground">{t('empty')}</p>
      ) : (
        <ul className="space-y-5">
          {posts.map((p) => (
            <li key={p.slug} className="space-y-1">
              <Link href={`/blog/${p.slug}`} className="text-lg font-medium hover:underline">
                {p.title}
              </Link>
              {p.date ? <div className="text-muted-foreground text-xs">{p.date}</div> : null}
              <p className="text-muted-foreground text-sm">{p.excerpt}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
