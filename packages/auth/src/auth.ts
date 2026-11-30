import { canAddMember, planForTier, resolveSubscription } from '@core/billing';
import { db, firstOrganizationIdForUser, seatsUsed, tenant } from '@core/db';
import { sendInvitationEmail, sendVerificationEmail } from '@core/email';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError } from 'better-auth/api';
import { admin, organization, twoFactor } from 'better-auth/plugins';
import { adminAccess, adminRoles } from './admin-permissions';
import { ac, roles } from './permissions';

const appUrl = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000';

// Suspension and the plan's seat cap are enforced in Better Auth's organization hooks,
// not in server actions, so calls made straight to /api/auth/organization/* cannot skip them.
async function assertNotSuspended(organizationId: string): Promise<void> {
  const settings = await tenant({ organizationId, userId: null }).getSettings();
  if (settings?.suspended) {
    throw new APIError('FORBIDDEN', { message: 'This organization is suspended' });
  }
}

// Check-then-insert: two concurrent invites can overshoot the cap by one. Lock the
// org row if that ever matters.
async function assertSeatAvailable(organizationId: string): Promise<void> {
  const sub = await tenant({ organizationId, userId: null }).getSubscription();
  const { entitled } = resolveSubscription(sub);
  if (!canAddMember(entitled, await seatsUsed(organizationId))) {
    throw new APIError('FORBIDDEN', {
      message: `Your ${entitled} plan allows up to ${planForTier(entitled).memberCap} members. Upgrade your plan to add more.`,
    });
  }
}

/**
 * Better Auth server instance (self-hosted, free).
 * Plugins: organization (orgs/members/invitations/roles), admin (platform
 * super-admin), twoFactor (TOTP). Custom per-org roles via Dynamic Access
 * Control land in Phase 5. Email (verification + invitations) via @core/email.
 */
export const auth = betterAuth({
  appName: 'SaaS Core',
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    'http://localhost:3000',
    'http://localhost:3001',
  ].filter((value): value is string => Boolean(value)),
  database: drizzleAdapter(db, { provider: 'pg' }),
  emailAndPassword: {
    enabled: true,
    // Configurable: require a verified email before sign-in.
    requireEmailVerification: process.env.EMAIL_VERIFICATION_REQUIRED === 'true',
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    async sendVerificationEmail({ user, url }) {
      // Locale defaults to 'en'; per-user locale binds when stored (later enhancement).
      // A delivery failure must never break sign-up.
      try {
        const { error } = await sendVerificationEmail({ to: user.email, url });
        if (error) console.warn('[email] verification send failed:', error);
      } catch (err) {
        console.warn('[email] verification send threw:', err);
      }
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          // Better Auth leaves activeOrganizationId null on every fresh login. Default
          // it to the user's earliest org membership so org-scoped pages (members, roles,
          // settings, billing) work immediately after sign-in — not only in the session
          // where the org happened to be created. Still re-selectable via the switcher.
          const activeOrganizationId = await firstOrganizationIdForUser(session.userId);
          return { data: { ...session, activeOrganizationId } };
        },
      },
    },
  },
  plugins: [
    organization({
      ac,
      roles,
      // The user who creates an organization is its owner (explicit, not relying on the default).
      creatorRole: 'owner',
      dynamicAccessControl: { enabled: true },
      // Custom-role endpoints have no hooks, so a suspended org can still edit its roles.
      organizationHooks: {
        beforeCreateInvitation: async ({ organization }) => {
          await assertNotSuspended(organization.id);
          await assertSeatAvailable(organization.id);
        },
        beforeAcceptInvitation: ({ organization }) => assertNotSuspended(organization.id),
        beforeAddMember: ({ organization }) => assertNotSuspended(organization.id),
        beforeUpdateMemberRole: ({ organization }) => assertNotSuspended(organization.id),
      },
      async sendInvitationEmail(data) {
        try {
          const { error } = await sendInvitationEmail({
            to: data.email,
            url: `${appUrl}/en/accept-invitation/${data.id}`,
            orgName: data.organization.name,
            inviter: data.inviter.user.name,
          });
          if (error) console.warn('[email] invitation send failed:', error);
        } catch (err) {
          console.warn('[email] invitation send threw:', err);
        }
      },
    }),
    admin({ ac: adminAccess, roles: adminRoles }),
    twoFactor(),
  ],
});

export type Auth = typeof auth;
export type Session = Auth['$Infer']['Session'];

/** Read the current session from request headers (framework-agnostic). */
export async function getSession(headers: Headers) {
  return auth.api.getSession({ headers });
}
