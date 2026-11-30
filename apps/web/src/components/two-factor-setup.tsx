'use client';

import { useRouter } from '@core/i18n';
import { Button, Input } from '@core/ui';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { authClient } from '@/lib/auth-client';

/**
 * The signed-in user's own TOTP. Off: password → secret + backup codes (shown once) →
 * confirm a code. On: password → turn off.
 */
export function TwoFactorSetup({ enabled }: { enabled: boolean }) {
  const t = useTranslations('settings');
  const ta = useTranslations('auth');
  const tc = useTranslations('common');
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [setup, setSetup] = useState<{ totpURI: string; backupCodes: string[] } | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // otpauth://totp/<issuer>:<email>?secret=<base32>&… — the secret is what a user types by hand.
  const secret = setup ? (new URL(setup.totpURI).searchParams.get('secret') ?? setup.totpURI) : '';

  function fail(e: { code?: string; message?: string }) {
    setError(
      e.code === 'INVALID_PASSWORD'
        ? ta('invalidPassword')
        : e.code === 'INVALID_CODE'
          ? ta('invalidCode')
          : (e.message ?? ta('genericError')),
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (setup) {
        const res = await authClient.twoFactor.verifyTotp({ code });
        if (res.error) return fail(res.error);
        setSetup(null);
        setCode('');
        router.refresh();
      } else if (enabled) {
        const res = await authClient.twoFactor.disable({ password });
        if (res.error) return fail(res.error);
        setPassword('');
        router.refresh();
      } else {
        const res = await authClient.twoFactor.enable({ password });
        if (res.error) return fail(res.error);
        setPassword('');
        setSetup(res.data);
      }
    } catch {
      setError(ta('genericError'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 text-start">
      {setup ? (
        <>
          <p className="text-muted-foreground text-sm">{t('totpSecretDesc')}</p>
          <div className="flex items-center gap-2">
            <code dir="ltr" className="bg-muted flex-1 rounded-md px-3 py-2 text-sm break-all">
              {secret}
            </code>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={async () => {
                await navigator.clipboard.writeText(secret);
                setCopied(true);
              }}
            >
              {copied ? t('copied') : t('copy')}
            </Button>
          </div>
          <a href={setup.totpURI} className="text-foreground block text-sm underline">
            {t('totpOpenApp')}
          </a>
          <p className="text-muted-foreground text-sm">{t('backupCodesDesc')}</p>
          <pre dir="ltr" className="bg-muted rounded-md p-3 text-sm">
            {setup.backupCodes.join('\n')}
          </pre>
          <p className="text-muted-foreground text-sm">{t('totpConfirmDesc')}</p>
          <Input
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            placeholder={ta('twoFactorCode')}
            aria-label={ta('twoFactorCode')}
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </>
      ) : (
        <>
          <p className="text-muted-foreground text-sm">
            {enabled ? t('totpOnDesc') : t('totpOffDesc')}
          </p>
          <Input
            type="password"
            required
            autoComplete="current-password"
            placeholder={tc('password')}
            aria-label={tc('password')}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </>
      )}
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        variant={enabled && !setup ? 'destructive' : 'default'}
        disabled={loading}
      >
        {loading
          ? tc('loading')
          : setup
            ? ta('verify')
            : enabled
              ? t('totpDisable')
              : t('totpEnable')}
      </Button>
    </form>
  );
}
