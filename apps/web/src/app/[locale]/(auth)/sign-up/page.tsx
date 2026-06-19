'use client';

import { Link, useRouter } from '@sword/i18n';
import { Button, Input } from '@sword/ui';
import { useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useState } from 'react';
import { authClient } from '@/lib/auth-client';

export default function SignUpPage() {
  const t = useTranslations('auth');
  const tc = useTranslations('common');
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Preserve a pending invitation through auth so the invitee returns to the accept page.
  const [invitation, setInvitation] = useState<string | null>(null);
  useEffect(() => {
    setInvitation(new URLSearchParams(window.location.search).get('invitation'));
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { error: signUpError } = await authClient.signUp.email({ name, email, password });
      if (signUpError) {
        setError(signUpError.message ?? t('genericError'));
        return;
      }
      router.push(invitation ? `/accept-invitation/${invitation}` : '/dashboard');
      router.refresh();
    } catch {
      setError(t('genericError'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm space-y-6">
      <div className="space-y-1 text-center">
        <h1 className="text-2xl font-bold">{t('signUpTitle')}</h1>
        <p className="text-muted-foreground text-sm">{t('signUpSubtitle')}</p>
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          type="text"
          required
          autoComplete="name"
          placeholder={tc('name')}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Input
          type="email"
          required
          autoComplete="email"
          placeholder={tc('email')}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Input
          type="password"
          required
          autoComplete="new-password"
          placeholder={tc('password')}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {error ? <p className="text-destructive text-sm">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? tc('loading') : tc('signUp')}
        </Button>
      </form>
      <p className="text-muted-foreground text-center text-sm">
        {t('haveAccount')}{' '}
        <Link
          href={invitation ? { pathname: '/sign-in', query: { invitation } } : '/sign-in'}
          className="text-foreground underline"
        >
          {tc('signIn')}
        </Link>
      </p>
    </div>
  );
}
