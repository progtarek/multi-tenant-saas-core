'use client';

import { Link, useRouter } from '@core/i18n';
import { Button, Input } from '@core/ui';
import { useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useState } from 'react';
import { authClient } from '@/lib/auth-client';

export default function SignInPage() {
  const t = useTranslations('auth');
  const tc = useTranslations('common');
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Set once the password is accepted for a user with 2FA on: the session waits for a code.
  const [challenge, setChallenge] = useState(false);
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [code, setCode] = useState('');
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
      if (challenge) {
        const { error: verifyError } = useBackupCode
          ? await authClient.twoFactor.verifyBackupCode({ code: code.trim() })
          : await authClient.twoFactor.verifyTotp({ code: code.trim() });
        if (verifyError) {
          setError(
            verifyError.code === 'INVALID_CODE' || verifyError.code === 'INVALID_BACKUP_CODE'
              ? t('invalidCode')
              : (verifyError.message ?? t('genericError')),
          );
          return;
        }
      } else {
        const { data, error: signInError } = await authClient.signIn.email({ email, password });
        if (signInError) {
          setError(signInError.message ?? t('genericError'));
          return;
        }
        if (data && 'twoFactorRedirect' in data && data.twoFactorRedirect) {
          setChallenge(true);
          return;
        }
      }
      router.push(invitation ? `/accept-invitation/${invitation}` : '/dashboard');
      router.refresh();
    } catch {
      setError(t('genericError'));
    } finally {
      setLoading(false);
    }
  }

  if (challenge) {
    return (
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-bold">{t('twoFactorTitle')}</h1>
          <p className="text-muted-foreground text-sm">
            {useBackupCode ? t('backupCodeSubtitle') : t('twoFactorSubtitle')}
          </p>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          {useBackupCode ? (
            <Input
              key="backup"
              required
              autoFocus
              autoComplete="off"
              // ltr: in an RTL input, bidi reorders a code such as 12345-abcde.
              dir="ltr"
              placeholder={t('backupCode')}
              aria-label={t('backupCode')}
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          ) : (
            <Input
              key="totp"
              required
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              placeholder={t('twoFactorCode')}
              aria-label={t('twoFactorCode')}
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          )}
          {error ? (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? tc('loading') : t('verify')}
          </Button>
        </form>
        <div className="flex flex-col items-center gap-2 text-sm">
          <button
            type="button"
            className="text-foreground underline"
            onClick={() => {
              setUseBackupCode(!useBackupCode);
              setCode('');
              setError(null);
            }}
          >
            {useBackupCode ? t('useAuthenticatorCode') : t('useBackupCode')}
          </button>
          <button
            type="button"
            className="text-muted-foreground underline"
            onClick={() => {
              setChallenge(false);
              setUseBackupCode(false);
              setCode('');
              setPassword('');
              setError(null);
            }}
          >
            {t('backToSignIn')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm space-y-6">
      <div className="space-y-1 text-center">
        <h1 className="text-2xl font-bold">{t('signInTitle')}</h1>
        <p className="text-muted-foreground text-sm">{t('signInSubtitle')}</p>
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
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
          autoComplete="current-password"
          placeholder={tc('password')}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {error ? <p className="text-destructive text-sm">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? tc('loading') : tc('signIn')}
        </Button>
      </form>
      <p className="text-muted-foreground text-center text-sm">
        {t('noAccount')}{' '}
        <Link
          href={invitation ? { pathname: '/sign-up', query: { invitation } } : '/sign-up'}
          className="text-foreground underline"
        >
          {tc('signUp')}
        </Link>
      </p>
    </div>
  );
}
