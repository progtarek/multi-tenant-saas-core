import { Link } from '@sword/i18n';
import { Button } from '@sword/ui';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LocaleSwitcher } from '@/components/locale-switcher';

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('home');
  const tb = await getTranslations('blog');
  const tp = await getTranslations('pricing');

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <div className="absolute end-4 top-4">
        <LocaleSwitcher />
      </div>
      <h1 className="text-3xl font-bold">{t('title')}</h1>
      <p className="text-muted-foreground max-w-md text-center">{t('subtitle')}</p>
      <Button asChild>
        <Link href="/sign-in">{t('getStarted')}</Link>
      </Button>
      <div className="text-muted-foreground flex gap-4 text-sm">
        <Link href="/blog" className="hover:text-foreground">
          {tb('title')}
        </Link>
        <Link href="/pricing" className="hover:text-foreground">
          {tp('title')}
        </Link>
      </div>
    </main>
  );
}
