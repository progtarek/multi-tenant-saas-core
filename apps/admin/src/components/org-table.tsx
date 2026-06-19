'use client';

import { Button } from '@sword/ui';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { setSuspendedAction } from '@/lib/admin-actions';

type Org = { id: string; name: string; slug: string; memberCount: number; suspended: boolean };

export function OrgTable({ orgs }: { orgs: Org[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggle(id: string, suspend: boolean) {
    setError(null);
    startTransition(async () => {
      const res = await setSuspendedAction(id, suspend);
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }

  if (orgs.length === 0) {
    return <p className="text-muted-foreground text-sm">No organizations yet.</p>;
  }

  return (
    <div className="space-y-2">
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      <ul className="divide-y rounded-md border text-sm">
        {orgs.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <div>
              <div className="font-medium">
                {o.name}{' '}
                {o.suspended ? <span className="text-destructive text-xs">(suspended)</span> : null}
              </div>
              <div className="text-muted-foreground text-xs">
                {o.slug} · {o.memberCount} members
              </div>
            </div>
            <Button
              variant={o.suspended ? 'outline' : 'destructive'}
              size="sm"
              disabled={pending}
              onClick={() => toggle(o.id, !o.suspended)}
            >
              {o.suspended ? 'Reactivate' : 'Suspend'}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
