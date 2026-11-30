import { twoFactorBlocked } from '@core/auth';
import { headers } from 'next/headers';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CreateOrgForm } from '@/components/create-org-form';
import { RefreshRoute } from '@/components/refresh-route';

export default async function NewOrganizationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (await twoFactorBlocked(await headers())) return <RefreshRoute />;
  const t = await getTranslations('app');
  return (
    <div className="mx-auto max-w-sm space-y-4">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">{t('noOrgTitle')}</h1>
        <p className="text-muted-foreground text-sm">{t('noOrgSubtitle')}</p>
      </div>
      <CreateOrgForm />
    </div>
  );
}
