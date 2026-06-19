import { db } from '@sword/db';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { admin, organization, twoFactor } from 'better-auth/plugins';

/**
 * Better Auth server instance (self-hosted, free).
 * Plugins: organization (orgs/members/invitations/roles), admin (platform
 * super-admin), twoFactor (TOTP). Custom per-org roles via Dynamic Access
 * Control land in Phase 5; email verification (Resend) in Phase 4.
 */
export const auth = betterAuth({
  appName: 'Sword',
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: 'pg' }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  plugins: [organization(), admin(), twoFactor()],
});

export type Auth = typeof auth;
export type Session = Auth['$Infer']['Session'];

/** Read the current session from request headers (framework-agnostic). */
export async function getSession(headers: Headers) {
  return auth.api.getSession({ headers });
}
