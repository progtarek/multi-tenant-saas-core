import { auth, getActiveOrganizationId, hasPermission, twoFactorBlocked } from '@core/auth';
import { headers } from 'next/headers';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { MembersManager } from '@/components/members-manager';
import { RefreshRoute } from '@/components/refresh-route';

export default async function MembersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('members');
  const h = await headers();
  if (await twoFactorBlocked(h)) return <RefreshRoute />;
  const orgId = await getActiveOrganizationId(h);
  if (!orgId) {
    return <p className="text-muted-foreground text-sm">{t('noOrg')}</p>;
  }

  const [org, customRoles, canManageMembers, canInvite, canCancel] = await Promise.all([
    auth.api.getFullOrganization({ headers: h }),
    auth.api.listOrgRoles({ headers: h }).catch(() => [] as unknown[]),
    hasPermission(h, { member: ['update'] }),
    hasPermission(h, { invitation: ['create'] }),
    hasPermission(h, { invitation: ['cancel'] }),
  ]);

  const members = (org?.members ?? []).map((m) => ({
    id: m.id,
    role: String(m.role),
    name: m.user?.name ?? '',
    email: m.user?.email ?? '',
  }));
  const invitations = (org?.invitations ?? [])
    .filter((i) => i.status === 'pending')
    .map((i) => ({ id: i.id, email: i.email, role: String(i.role) }));

  const custom = (Array.isArray(customRoles) ? customRoles : [])
    .map((r) => (r as { role?: string }).role)
    .filter((r): r is string => Boolean(r));
  const roleOptions = [...new Set(['owner', 'admin', 'member', ...custom])];

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      <MembersManager
        members={members}
        invitations={invitations}
        roleOptions={roleOptions}
        canManageMembers={canManageMembers}
        canInvite={canInvite}
        canCancel={canCancel}
      />
    </div>
  );
}
