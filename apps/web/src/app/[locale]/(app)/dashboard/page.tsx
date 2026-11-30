import { auth, getActiveOrganizationId, twoFactorBlocked } from '@core/auth';
import { Link } from '@core/i18n';
import { Button } from '@core/ui';
import { headers } from 'next/headers';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CreateOrgForm } from '@/components/create-org-form';
import { RefreshRoute } from '@/components/refresh-route';

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('app');
  const h = await headers();
  if (await twoFactorBlocked(h)) return <RefreshRoute />;
  const orgs = (await auth.api.listOrganizations({ headers: h })) ?? [];

  if (orgs.length === 0) {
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

  const activeOrgId = await getActiveOrganizationId(h);
  const active = orgs.find((o) => o.id === activeOrgId) ?? orgs[0]!;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{t('dashboardTitle')}</h1>
      <p className="text-muted-foreground">{t('activeOrg', { name: active.name })}</p>
      <Button asChild>
        <Link href="/audit">{t('viewAudit')}</Link>
      </Button>
    </div>
  );
}
