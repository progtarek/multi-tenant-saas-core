'use client';

import { Button } from '@sword/ui';
import { useState } from 'react';
import { acceptInvitationAction, rejectInvitationAction } from '@/lib/invitation-actions';

export function InvitationActions({
  invitationId,
  organizationId,
  locale,
  acceptLabel,
  declineLabel,
}: {
  invitationId: string;
  organizationId: string;
  locale: string;
  acceptLabel: string;
  declineLabel: string;
}) {
  const [busy, setBusy] = useState<null | 'accept' | 'decline'>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(kind: 'accept' | 'decline') {
    setBusy(kind);
    setError(null);
    const res =
      kind === 'accept'
        ? await acceptInvitationAction(invitationId, organizationId, locale)
        : await rejectInvitationAction(invitationId, locale);
    // Only reached on failure — success redirects server-side.
    if (res?.error) setError(res.error);
    setBusy(null);
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <Button onClick={() => run('accept')} disabled={busy !== null} className="flex-1">
          {busy === 'accept' ? '…' : acceptLabel}
        </Button>
        <Button
          variant="outline"
          onClick={() => run('decline')}
          disabled={busy !== null}
          className="flex-1"
        >
          {busy === 'decline' ? '…' : declineLabel}
        </Button>
      </div>
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
    </div>
  );
}
