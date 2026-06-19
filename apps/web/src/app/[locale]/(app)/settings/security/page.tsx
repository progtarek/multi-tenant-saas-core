import { deploymentTwoFactorPolicy, getActiveOrganizationId, hasPermission } from '@sword/auth';
import { tenant } from '@sword/db';
import { headers } from 'next/headers';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SecuritySettings } from '@/components/security-settings';

export default async function SecurityPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('settings');
  const h = await headers();
  const orgId = await getActiveOrganizationId(h);
  const canManage = await hasPermission(h, { settings: ['manage'] });
  if (!orgId || !canManage) {
    return <p className="text-muted-foreground text-sm">{t('forbidden')}</p>;
  }

  const settings = await tenant({ organizationId: orgId, userId: null }).getSettings();
  const current = (settings?.twoFactorEnforcement ?? null) as 'off' | 'optional' | 'required' | null;

  return (
    <SecuritySettings current={current} deploymentDefault={deploymentTwoFactorPolicy()} />
  );
}
