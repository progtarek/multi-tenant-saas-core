import { auth, getActiveOrganizationId } from '@sword/auth';
import { tenant } from '@sword/db';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { SidebarNav } from '@/components/sidebar-nav';
import { ThemeToggle } from '@/components/theme-toggle';
import { SignOutButton } from '@/components/sign-out-button';
import { WorkspaceMenu } from '@/components/workspace-menu';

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
  const navItems = [
    { href: '/dashboard', label: tn('dashboard') },
    { href: '/members', label: tn('members') },
    { href: '/roles', label: tn('roles') },
    { href: '/settings/billing', label: tn('billing') },
  ];

  return (
    <div className="flex min-h-screen">
      <aside className="bg-card flex w-64 shrink-0 flex-col border-e">
        <div className="p-3">
          <WorkspaceMenu
            orgs={orgs.map((o) => ({ id: o.id, name: o.name }))}
            activeOrgId={activeOrgId}
            user={{
              name: session.user.name,
              email: session.user.email,
              image: session.user.image ?? null,
            }}
          />
        </div>
        <nav className="flex-1 px-3 pb-3">
          <p className="text-muted-foreground px-2 pt-2 pb-1 text-xs font-medium">
            {tn('application')}
          </p>
          <SidebarNav items={navItems} />
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-end gap-3 border-b px-6">
          <ThemeToggle />
          <LocaleSwitcher />
        </header>
        <main className="flex-1 p-6">
          <div className="mx-auto max-w-4xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
