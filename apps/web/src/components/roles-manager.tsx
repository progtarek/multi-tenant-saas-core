'use client';

import { useRouter } from '@sword/i18n';
import { Button, Input } from '@sword/ui';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState, useTransition } from 'react';
import { createRoleAction, deleteRoleAction } from '@/lib/org-admin-actions';

type CustomRole = { name: string; permission: Record<string, string[]> };
type Result = { ok?: boolean; error?: string };

export function RolesManager({
  builtIn,
  custom,
  resources,
  canCreate,
  canDelete,
}: {
  builtIn: string[];
  custom: CustomRole[];
  resources: Record<string, string[]>;
  canCreate: boolean;
  canDelete: boolean;
}) {
  const t = useTranslations('roles');
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<Record<string, Set<string>>>({});

  function run(fn: () => Promise<Result>) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }

  function toggle(resource: string, action: string) {
    setSelected((prev) => {
      const next = { ...prev };
      const set = new Set(next[resource]);
      if (set.has(action)) set.delete(action);
      else set.add(action);
      next[resource] = set;
      return next;
    });
  }

  function onCreate(e: FormEvent) {
    e.preventDefault();
    const permission: Record<string, string[]> = {};
    for (const [resource, set] of Object.entries(selected)) {
      if (set.size > 0) permission[resource] = [...set];
    }
    const roleName = name;
    setName('');
    setSelected({});
    run(() => createRoleAction(roleName, permission));
  }

  return (
    <div className="space-y-8">
      {error ? <p className="text-destructive text-sm">{error}</p> : null}

      <section className="space-y-2">
        <h2 className="text-muted-foreground text-sm font-medium">{t('builtInHeading')}</h2>
        <ul className="flex flex-wrap gap-2 text-sm">
          {builtIn.map((r) => (
            <li key={r} className="rounded-md border px-2 py-1">
              {r}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-muted-foreground text-sm font-medium">{t('customHeading')}</h2>
        {custom.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t('noCustom')}</p>
        ) : (
          <ul className="divide-y rounded-md border text-sm">
            {custom.map((r) => (
              <li key={r.name} className="flex items-center justify-between gap-2 px-3 py-2">
                <span className="font-medium">{r.name}</span>
                {canDelete ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => run(() => deleteRoleAction(r.name))}
                  >
                    {t('delete')}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {canCreate ? (
        <form onSubmit={onCreate} className="space-y-3">
          <h2 className="text-muted-foreground text-sm font-medium">{t('create')}</h2>
          <Input
            required
            placeholder={t('roleName')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="max-w-xs"
          />
          <div className="space-y-2 rounded-md border p-3">
            {Object.entries(resources).map(([resource, actions]) => (
              <div key={resource} className="flex flex-wrap items-center gap-3">
                <span className="w-28 text-sm font-medium">{resource}</span>
                {actions.map((action) => (
                  <label key={action} className="flex items-center gap-1 text-sm">
                    <input
                      type="checkbox"
                      checked={selected[resource]?.has(action) ?? false}
                      onChange={() => toggle(resource, action)}
                    />
                    {action}
                  </label>
                ))}
              </div>
            ))}
          </div>
          <Button type="submit" disabled={pending}>
            {t('create')}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
