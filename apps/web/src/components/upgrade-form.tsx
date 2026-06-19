'use client';

import { useActionState } from 'react';
import { startCheckoutAction, type CheckoutState } from '@/lib/billing-actions';

export function UpgradeForm({
  tier,
  locale,
  label,
}: {
  tier: string;
  locale: string;
  label: string;
}) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(startCheckoutAction, {});
  return (
    <form action={action} className="mt-3">
      <input type="hidden" name="tier" value={tier} />
      <input type="hidden" name="locale" value={locale} />
      <button
        type="submit"
        disabled={pending}
        className="hover:bg-muted w-full rounded-md border px-3 py-1.5 text-xs disabled:opacity-50"
      >
        {pending ? '…' : label}
      </button>
      {state.error && <p className="text-destructive mt-1 text-xs">{state.error}</p>}
    </form>
  );
}
