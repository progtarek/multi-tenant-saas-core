import { Link } from '@sword/i18n';
import { Button } from '@sword/ui';
import { getTranslations, setRequestLocale } from 'next-intl/server';

const TIERS = ['free', 'team', 'business'] as const;

export default async function PricingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('pricing');

  return (
    <main className="mx-auto max-w-3xl space-y-8 p-8">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">{t('subtitle')}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {TIERS.map((tier) => (
          <div key={tier} className="flex flex-col gap-3 rounded-lg border p-5">
            <h2 className="text-lg font-semibold">{t(`${tier}.name`)}</h2>
            <div className="text-2xl font-bold">{t(`${tier}.price`)}</div>
            <p className="text-muted-foreground text-sm">{t(`${tier}.desc`)}</p>
            <Button asChild variant={tier === 'team' ? 'default' : 'outline'} className="mt-auto">
              <Link href="/sign-up">{t('cta')}</Link>
            </Button>
          </div>
        ))}
      </div>
      <p className="text-muted-foreground text-center text-xs">{t('note')}</p>
    </main>
  );
}
