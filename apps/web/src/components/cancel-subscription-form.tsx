'use client';

import { useActionState } from 'react';
import { cancelSubscriptionAction, type CancelState } from '@/lib/billing-actions';

export function CancelSubscriptionForm({ label, done }: { label: string; done: string }) {
  const [state, action, pending] = useActionState<CancelState, FormData>(
    cancelSubscriptionAction,
    {},
  );
  if (state.ok) return <p className="text-muted-foreground mt-3 text-xs">{done}</p>;
  return (
    <form action={action} className="mt-3">
      <button
        type="submit"
        disabled={pending}
        className="text-destructive text-xs underline disabled:opacity-50"
      >
        {pending ? '…' : label}
      </button>
      {state.error && <p className="text-destructive mt-1 text-xs">{state.error}</p>}
    </form>
  );
}
