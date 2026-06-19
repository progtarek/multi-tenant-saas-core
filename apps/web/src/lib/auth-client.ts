import { adminClient, organizationClient, twoFactorClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

/** Browser auth client. Plugin clients must mirror the server plugins in @sword/auth. */
export const authClient = createAuthClient({
  plugins: [organizationClient(), adminClient(), twoFactorClient()],
});
