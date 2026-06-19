'use client';

import { Button } from '@sword/ui';
import { authClient } from '@/lib/auth-client';

export function AdminSignOut() {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={async () => {
        await authClient.signOut();
        window.location.href = '/sign-in';
      }}
    >
      Sign out
    </Button>
  );
}
