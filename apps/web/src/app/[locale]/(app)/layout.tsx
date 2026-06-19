import { auth, getActiveOrganizationId } from '@sword/auth';
import { Link } from '@sword/i18n';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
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

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b px-6 py-3">
        <Link href="/dashboard" className="font-semibold">
          Sword
        </Link>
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
