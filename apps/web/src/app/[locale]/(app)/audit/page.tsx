import { getActiveOrganizationId, hasPermission, twoFactorBlocked } from '@core/auth';
import { tenant } from '@core/db';
import { headers } from 'next/headers';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { RefreshRoute } from '@/components/refresh-route';

export default async function AuditPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('app');
  const h = await headers();
  if (await twoFactorBlocked(h)) return <RefreshRoute />;

  // Fine-grained, server-side permission check against the ACTIVE org.
  const orgId = await getActiveOrganizationId(h);
  const allowed = await hasPermission(h, { audit: ['read'] });
  if (!orgId || !allowed) {
    return (
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">{t('forbiddenTitle')}</h1>
        <p className="text-muted-foreground text-sm">{t('forbiddenBody')}</p>
      </div>
    );
  }

  const entries = await tenant({ organizationId: orgId, userId: null }).listAudit();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{t('auditTitle')}</h1>
      {entries.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t('auditEmpty')}</p>
      ) : (
        <ul className="divide-y rounded-md border text-sm">
          {entries.map((e) => (
            <li key={e.id} className="flex flex-wrap justify-between gap-2 px-3 py-2">
              <span className="font-medium">{e.action}</span>
              <span className="text-muted-foreground">{e.resourceType}</span>
              <span className="text-muted-foreground">{e.createdAt.toISOString()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
