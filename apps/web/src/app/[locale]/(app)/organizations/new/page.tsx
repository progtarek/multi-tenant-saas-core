import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CreateOrgForm } from '@/components/create-org-form';

export default async function NewOrganizationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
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
