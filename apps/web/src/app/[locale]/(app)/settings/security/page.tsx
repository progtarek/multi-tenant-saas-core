import { auth, deploymentTwoFactorPolicy, hasPermission } from '@core/auth';
import { tenant } from '@core/db';
import { headers } from 'next/headers';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SecuritySettings } from '@/components/security-settings';
import { TwoFactorSetup } from '@/components/two-factor-setup';

export default async function SecurityPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('settings');
  const h = await headers();
  const session = await auth.api.getSession({ headers: h });
  const orgId = session?.session.activeOrganizationId ?? null;
  // The org policy is for settings managers; every user manages their own TOTP.
  const canManage = orgId ? await hasPermission(h, { settings: ['manage'] }) : false;
  const settings =
    orgId && canManage ? await tenant({ organizationId: orgId, userId: null }).getSettings() : null;
  const current = (settings?.twoFactorEnforcement ?? null) as 'off' | 'optional' | 'required' | null;

  return (
    <div className="max-w-md space-y-8">
      <section className="space-y-3">
        <h1 className="text-xl font-semibold">{t('totpTitle')}</h1>
        <TwoFactorSetup enabled={Boolean(session?.user.twoFactorEnabled)} />
      </section>
      {canManage ? (
        <SecuritySettings current={current} deploymentDefault={deploymentTwoFactorPolicy()} />
      ) : null}
    </div>
  );
}
