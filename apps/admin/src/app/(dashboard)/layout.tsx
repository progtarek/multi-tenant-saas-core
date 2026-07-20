import { auth } from '@core/auth';
import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AdminSignOut } from '@/components/admin-sign-out';
import { ThemeToggle } from '@/components/theme-toggle';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect('/sign-in');
  }

  // Platform super-admin gate (Better Auth admin-plugin role).
  if (session.user.role !== 'admin') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="text-xl font-semibold">Not authorized</h1>
        <p className="text-muted-foreground text-sm">
          This area is restricted to platform administrators.
        </p>
        <AdminSignOut />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b px-6 py-3">
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/" className="font-semibold">
            SaaS Core Admin
          </Link>
          <Link href="/blog" className="text-muted-foreground hover:text-foreground">
            Blog
          </Link>
        </nav>
        <div className="flex items-center gap-3 text-sm">
          <ThemeToggle />
          <span className="text-muted-foreground">{session.user.email}</span>
          <AdminSignOut />
        </div>
      </header>
      <main className="mx-auto max-w-4xl p-6">{children}</main>
    </div>
  );
}
