import {
  auth,
  getActiveOrganizationId,
  hasPermission,
  statement,
  twoFactorBlocked,
} from '@core/auth';
import { headers } from 'next/headers';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { RefreshRoute } from '@/components/refresh-route';
import { RolesManager } from '@/components/roles-manager';

export default async function RolesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('roles');
  const h = await headers();
  if (await twoFactorBlocked(h)) return <RefreshRoute />;
  const orgId = await getActiveOrganizationId(h);
  const canRead = await hasPermission(h, { ac: ['read'] });
  if (!orgId || !canRead) {
    return <p className="text-muted-foreground text-sm">{t('forbidden')}</p>;
  }

  const [customRoles, canCreate, canDelete] = await Promise.all([
    auth.api.listOrgRoles({ headers: h }).catch(() => [] as unknown[]),
    hasPermission(h, { ac: ['create'] }),
    hasPermission(h, { ac: ['delete'] }),
  ]);

  const custom = (Array.isArray(customRoles) ? customRoles : []).map((r) => ({
    name: String((r as { role?: string }).role ?? ''),
    permission: ((r as { permission?: Record<string, string[]> }).permission ?? {}) as Record<
      string,
      string[]
    >,
  }));

  // Permission matrix sourced from the access-control statement.
  const resources: Record<string, string[]> = Object.fromEntries(
    Object.entries(statement).map(([k, v]) => [k, [...(v as readonly string[])]]),
  );

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      <RolesManager
        builtIn={['owner', 'admin', 'member']}
        custom={custom}
        resources={resources}
        canCreate={canCreate}
        canDelete={canDelete}
      />
    </div>
  );
}
