import { auth } from '@sword/auth';
import { Link } from '@sword/i18n';
import { headers } from 'next/headers';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { InvitationActions } from '@/components/invitation-actions';
import { LocaleSwitcher } from '@/components/locale-switcher';

export default async function AcceptInvitationPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('invitation');
  const h = await headers();
  const session = await auth.api.getSession({ headers: h });

  let body: ReactNode;
  if (!session) {
    // getInvitation requires a session (and an email match), so authenticate first.
    body = (
      <>
        <h1 className="text-xl font-semibold">{t('title')}</h1>
        <p className="text-muted-foreground text-sm">{t('signedOut')}</p>
        <div className="flex justify-center gap-4 text-sm">
          <Link href={{ pathname: '/sign-in', query: { invitation: id } }} className="underline">
            {t('signIn')}
          </Link>
          <Link href={{ pathname: '/sign-up', query: { invitation: id } }} className="underline">
            {t('signUp')}
          </Link>
        </div>
      </>
    );
  } else {
    try {
      const inv = await auth.api.getInvitation({ headers: h, query: { id } });
      body = (
        <>
          <h1 className="text-xl font-semibold">{t('title')}</h1>
          <p className="text-muted-foreground text-sm">
            {t('body', { org: inv.organizationName, role: inv.role, inviter: inv.inviterEmail })}
          </p>
          <InvitationActions
            invitationId={inv.id}
            organizationId={inv.organizationId}
            locale={locale}
            acceptLabel={t('accept')}
            declineLabel={t('decline')}
          />
        </>
      );
    } catch {
      // Not found / expired / wrong recipient — Better Auth throws for all three.
      body = (
        <>
          <h1 className="text-xl font-semibold">{t('invalidTitle')}</h1>
          <p className="text-muted-foreground text-sm">
            {t('invalid', { email: session.user.email })}
          </p>
          <Link href="/dashboard" className="underline text-sm">
            {t('goDashboard')}
          </Link>
        </>
      );
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center p-6">
      <div className="absolute end-4 top-4">
        <LocaleSwitcher />
      </div>
      <div className="w-full max-w-md space-y-4 text-center">{body}</div>
    </div>
  );
}
