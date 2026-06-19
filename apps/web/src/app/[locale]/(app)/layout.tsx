import { auth, getActiveOrganizationId } from '@sword/auth';
import { tenant } from '@sword/db';
import { Link } from '@sword/i18n';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { OrgSwitcher } from '@/components/org-switcher';
import { SignOutButton } from '@/components/sign-out-button';

export default async function AppLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const h = await headers();
  const session = await auth.api.getSession({ headers: h });
  if (!session) {
    redirect(`/${locale}/sign-in`);
  }
  const orgs = (await auth.api.listOrganizations({ headers: h })) ?? [];
  const activeOrgId = await getActiveOrganizationId(h);
  if (activeOrgId) {
    const settings = await tenant({ organizationId: activeOrgId, userId: session.user.id }).getSettings();
    if (settings?.suspended) {
      const ts = await getTranslations('app');
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
          <h1 className="text-xl font-semibold">{ts('suspendedTitle')}</h1>
          <p className="text-muted-foreground text-sm">{ts('suspendedBody')}</p>
          <SignOutButton />
        </div>
      );
    }
  }
  const tn = await getTranslations('nav');

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b px-6 py-3">
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/dashboard" className="font-semibold">
            Sword
          </Link>
          <Link href="/members" className="text-muted-foreground hover:text-foreground">
            {tn('members')}
          </Link>
          <Link href="/roles" className="text-muted-foreground hover:text-foreground">
            {tn('roles')}
          </Link>
          <Link href="/settings/security" className="text-muted-foreground hover:text-foreground">
            {tn('settings')}
          </Link>
          <Link href="/settings/billing" className="text-muted-foreground hover:text-foreground">
            {tn('billing')}
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          <OrgSwitcher orgs={orgs.map((o) => ({ id: o.id, name: o.name }))} activeOrgId={activeOrgId} />
          <LocaleSwitcher />
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto max-w-3xl p-6">{children}</main>
    </div>
  );
}
