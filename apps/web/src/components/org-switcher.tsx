'use client';

import { Link, useRouter } from '@sword/i18n';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { authClient } from '@/lib/auth-client';

/**
 * Active-organization control: shows the current org, lets the user switch between
 * the orgs they belong to, and create a new one. Rendered whenever the user has at
 * least one org (the dashboard handles the first-org creation flow).
 */
export function OrgSwitcher({
  orgs,
  activeOrgId,
}: {
  orgs: { id: string; name: string }[];
  activeOrgId: string | null;
}) {
  const t = useTranslations('app');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  if (orgs.length === 0) return null;

  const active = orgs.find((o) => o.id === activeOrgId) ?? orgs[0];

  async function switchTo(id: string) {
    setOpen(false);
    if (id === activeOrgId) return;
    setBusy(true);
    await authClient.organization.setActive({ organizationId: id });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={busy}
        aria-haspopup="menu"
        aria-expanded={open}
        className="border-input bg-background hover:bg-muted flex items-center gap-1 rounded-md border px-2 py-1 text-sm disabled:opacity-50"
      >
        <span className="max-w-[12rem] truncate">{active?.name ?? '—'}</span>
        <span aria-hidden className="text-muted-foreground text-xs">
          ▾
        </span>
      </button>
      {open ? (
        <div
          role="menu"
          className="bg-background absolute end-0 z-50 mt-1 min-w-[12rem] rounded-md border p-1 shadow-md"
        >
          {orgs.map((o) => (
            <button
              key={o.id}
              type="button"
              role="menuitem"
              onClick={() => switchTo(o.id)}
              className="hover:bg-muted flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-start text-sm"
            >
              <span className="truncate">{o.name}</span>
              {o.id === activeOrgId ? <span aria-hidden>✓</span> : null}
            </button>
          ))}
          <div className="my-1 border-t" />
          <Link
            href="/organizations/new"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="hover:bg-muted block rounded-sm px-2 py-1.5 text-start text-sm font-medium"
          >
            + {t('createOrg')}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
