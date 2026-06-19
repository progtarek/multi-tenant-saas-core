'use client';

import { useRouter } from '@sword/i18n';
import { Button } from '@sword/ui';
import { useTranslations } from 'next-intl';
import { authClient } from '@/lib/auth-client';

export function SignOutButton() {
  const router = useRouter();
  const tc = useTranslations('common');
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={async () => {
        await authClient.signOut();
        router.push('/sign-in');
      }}
    >
      {tc('signOut')}
    </Button>
  );
}
