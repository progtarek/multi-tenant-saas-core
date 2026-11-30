import { canAddMember, planForTier, resolveSubscription } from '@core/billing';
import { db, firstOrganizationIdForUser, seatsUsed, tenant } from '@core/db';
import { sendInvitationEmail, sendVerificationEmail } from '@core/email';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError, createAuthMiddleware, getSessionFromCtx } from 'better-auth/api';
import { admin, organization, twoFactor } from 'better-auth/plugins';
import { adminAccess, adminRoles } from './admin-permissions';
import { ac, roles } from './permissions';
import { twoFactorPending } from './policy';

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

// The 2FA policy is enforced here too: under `required`, a user who has not enrolled in
// TOTP gets nothing from the organization API, whether called over HTTP or as `auth.api.*`.
async function assertTwoFactor(
  user: { twoFactorEnabled?: boolean | null },
  organizationId: string | null,
): Promise<void> {
  const settings = organizationId
    ? await tenant({ organizationId, userId: null }).getSettings()
    : null;
  if (twoFactorPending(user, settings?.twoFactorEnforcement)) {
    throw new APIError('FORBIDDEN', { message: 'Two-factor authentication is required' });
  }
}

// Still open before enrolment: the user's own organization list, switching organization
// (the way to a `required` org's enrolment screen) and answering their own invitations.
const TWO_FACTOR_EXEMPT = new Set([
  '/organization/list',
  '/organization/set-active',
  '/organization/get-invitation',
  '/organization/accept-invitation',
  '/organization/reject-invitation',
  '/organization/list-user-invitations',
]);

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
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (!ctx.path?.startsWith('/organization/') || TWO_FACTOR_EXEMPT.has(ctx.path)) return;
      const session = await getSessionFromCtx<
        { twoFactorEnabled?: boolean | null },
        { activeOrganizationId?: string | null }
      >(ctx);
      // No session: the endpoint answers that itself (and trusted server calls have none).
      if (!session || session.user.twoFactorEnabled) return;
      // Every organization the request can reach: the active one and any it names.
      // An invitation id names one as well; `beforeCancelInvitation` covers that.
      const orgIds = new Set([session.session.activeOrganizationId ?? null]);
      for (const input of [ctx.body, ctx.query]) {
        if (typeof input?.organizationId === 'string') orgIds.add(input.organizationId);
        if (typeof input?.organizationSlug === 'string') {
          const org = await ctx.context.adapter.findOne<{ id: string }>({
            model: 'organization',
            where: [{ field: 'slug', value: input.organizationSlug }],
          });
          if (org) orgIds.add(org.id);
        }
      }
      for (const orgId of orgIds) await assertTwoFactor(session.user, orgId);
    }),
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
        beforeCancelInvitation: ({ cancelledBy, organization }) =>
          assertTwoFactor({ twoFactorEnabled: cancelledBy.twoFactorEnabled }, organization.id),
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
