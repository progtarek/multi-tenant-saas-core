'use client';

import { useRouter } from '@sword/i18n';
import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';
import { setTwoFactorEnforcementAction } from '@/lib/org-admin-actions';

export function SecuritySettings({
  current,
  deploymentDefault,
}: {
  current: 'off' | 'optional' | 'required' | null;
  deploymentDefault: string;
}) {
  const t = useTranslations('settings');
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onChange(v: string) {
    setError(null);
    const next = v === '' ? null : (v as 'off' | 'optional' | 'required');
    startTransition(async () => {
      const res = await setTwoFactorEnforcementAction(next);
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <div className="max-w-md space-y-3">
      <h1 className="text-xl font-semibold">{t('twoFactorTitle')}</h1>
      <p className="text-muted-foreground text-sm">{t('twoFactorDesc')}</p>
      <select
        className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm"
        value={current ?? ''}
        disabled={pending}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{t('inherit', { value: deploymentDefault })}</option>
        <option value="off">{t('off')}</option>
        <option value="optional">{t('optional')}</option>
        <option value="required">{t('required')}</option>
      </select>
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
    </div>
  );
}
