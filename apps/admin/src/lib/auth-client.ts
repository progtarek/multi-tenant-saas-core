import { adminClient, organizationClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

/** Admin-app browser auth client (platform admin + org plugins). */
export const authClient = createAuthClient({
  plugins: [organizationClient(), adminClient()],
});
