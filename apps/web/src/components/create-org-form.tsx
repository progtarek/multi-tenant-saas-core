'use client';

import { useRouter } from '@sword/i18n';
import { Button, Input } from '@sword/ui';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { createOrganizationAction } from '@/lib/org-actions';

export function CreateOrgForm() {
  const t = useTranslations('app');
  const tc = useTranslations('common');
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const res = await createOrganizationAction(name);
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.pending) {
      setPending(true);
      return;
    }
    router.push('/audit');
    router.refresh();
  }

  if (pending) {
    return <p className="text-sm">{t('requestSubmitted')}</p>;
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <Input
        required
        placeholder={t('orgNamePlaceholder')}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? tc('loading') : t('createOrg')}
      </Button>
    </form>
  );
}
