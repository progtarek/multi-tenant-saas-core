'use client';

import { useRouter } from '@sword/i18n';
import { Button } from '@sword/ui';
import { useState } from 'react';
import { acceptInvitationAction, rejectInvitationAction } from '@/lib/invitation-actions';

export function InvitationActions({
  invitationId,
  organizationId,
  acceptLabel,
  declineLabel,
}: {
  invitationId: string;
  organizationId: string;
  acceptLabel: string;
  declineLabel: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<null | 'accept' | 'decline'>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(kind: 'accept' | 'decline') {
    setBusy(kind);
    setError(null);
    const res =
      kind === 'accept'
        ? await acceptInvitationAction(invitationId, organizationId)
        : await rejectInvitationAction(invitationId);
    if (res.error) {
      setError(res.error);
      setBusy(null);
      return;
    }
    router.push('/dashboard');
    router.refresh();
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
