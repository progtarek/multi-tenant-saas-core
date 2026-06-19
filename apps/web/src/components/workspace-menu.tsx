'use client';

import { Link, useRouter } from '@sword/i18n';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { authClient } from '@/lib/auth-client';

type Org = { id: string; name: string };
type User = { name: string; email: string; image: string | null };

function initial(value: string): string {
  return (value.trim()[0] ?? '?').toUpperCase();
}

/**
 * Sidebar workspace + account control. The trigger shows the active workspace; the
 * menu holds the profile, the workspace switcher (with "create"), settings, and
 * sign out — mirroring the reference shell.
 */
export function WorkspaceMenu({
  orgs,
  activeOrgId,
  user,
}: {
  orgs: Org[];
  activeOrgId: string | null;
  user: User;
}) {
  const tn = useTranslations('nav');
  const ta = useTranslations('app');
  const tc = useTranslations('common');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const active = orgs.find((o) => o.id === activeOrgId) ?? orgs[0] ?? null;

  async function switchTo(id: string) {
    setOpen(false);
    if (id === active?.id) return;
    setBusy(true);
    await authClient.organization.setActive({ organizationId: id });
    setBusy(false);
    router.refresh();
  }

  async function signOut() {
    await authClient.signOut();
    router.push('/sign-in');
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={busy}
        aria-haspopup="menu"
        aria-expanded={open}
        className="hover:bg-accent flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-start text-sm disabled:opacity-50"
      >
        <span className="bg-primary text-primary-foreground flex size-7 shrink-0 items-center justify-center rounded-md text-xs font-semibold">
          {initial(active?.name ?? user.name ?? '?')}
        </span>
        <span className="flex-1 truncate font-medium">{active?.name ?? user.name}</span>
        <span aria-hidden className="text-muted-foreground text-xs">
          ⇅
        </span>
      </button>

      {open ? (
        <div
          role="menu"
          className="bg-popover text-popover-foreground absolute inset-x-0 top-full z-50 mt-1 rounded-md border p-1 shadow-md"
        >
          <div className="flex items-center gap-2 px-2 py-2">
            <span className="bg-muted flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
              {initial(user.name || user.email)}
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">{user.name}</div>
              <div className="text-muted-foreground truncate text-xs">{user.email}</div>
            </div>
          </div>

          <div className="my-1 border-t" />

          {orgs.length > 0 ? (
            <>
              <p className="text-muted-foreground px-2 py-1 text-xs">{tn('switchWorkspace')}</p>
              {orgs.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  role="menuitem"
                  onClick={() => switchTo(o.id)}
                  className="hover:bg-accent flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-start text-sm"
                >
                  <span className="truncate">{o.name}</span>
                  {o.id === active?.id ? <span aria-hidden>✓</span> : null}
                </button>
              ))}
            </>
          ) : null}
          <Link
            href="/organizations/new"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="hover:bg-accent block rounded-sm px-2 py-1.5 text-start text-sm font-medium"
          >
            + {ta('createOrg')}
          </Link>

          <div className="my-1 border-t" />

          <Link
            href="/settings/security"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="hover:bg-accent block rounded-sm px-2 py-1.5 text-start text-sm"
          >
            {tn('settings')}
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={signOut}
            className="hover:bg-accent block w-full rounded-sm px-2 py-1.5 text-start text-sm"
          >
            {tc('signOut')}
          </button>
        </div>
      ) : null}
    </div>
  );
}
