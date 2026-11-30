import { pool, tenant } from '@core/db';
import { afterAll, describe, expect, it } from 'vitest';
import { auth } from '../src/auth';

const HAS_DB = Boolean(process.env.DATABASE_URL);
if (!HAS_DB && process.env.CI) throw new Error('DATABASE_URL must be set in CI');

// The seat cap and suspension must hold for calls made straight to the Better Auth
// organization API, not only for the app's own server actions.
describe.skipIf(!HAS_DB)('organization guards (auth hooks)', () => {
  const suffix = Date.now().toString(36);
  const email = `guards-${suffix}@example.test`;
  let headers = new Headers();
  let orgId = '';

  const invite = (n: number) =>
    auth.api.createInvitation({
      headers,
      body: { email: `invitee-${n}-${suffix}@example.test`, role: 'member', organizationId: orgId },
    });

  afterAll(async () => {
    await pool.query('delete from organization where id = $1', [orgId]);
    await pool.query('delete from "user" where email = $1', [email]);
    await pool.end();
  });

  it('stops invitations at the free plan seat cap', async () => {
    const signUp = await auth.api.signUpEmail({
      body: { email, password: 'correct-horse-battery', name: 'Guards' },
      returnHeaders: true,
    });
    const cookie = signUp.headers
      .getSetCookie()
      .map((c) => c.split(';')[0])
      .join('; ');
    headers = new Headers({ cookie });
    const org = await auth.api.createOrganization({
      headers,
      body: { name: `Guards ${suffix}`, slug: `guards-${suffix}` },
    });
    orgId = org?.id ?? '';

    await invite(1);
    await invite(2); // owner + 2 pending = 3 seats = the free cap
    await expect(invite(3)).rejects.toThrow(/allows up to 3 members/);
  });

  it('blocks invitations for a suspended organization', async () => {
    const client = await pool.connect();
    try {
      await client.query('begin');
      await client.query("select set_config('app.current_org_id', $1, true)", [orgId]);
      await client.query(
        'insert into organization_settings (organization_id, suspended) values ($1, true)',
        [orgId],
      );
      await client.query('commit');
    } finally {
      client.release();
    }
    await expect(invite(4)).rejects.toThrow(/suspended/);
  });

  it('refuses the organization API under a required 2FA policy until the user enrols', async () => {
    const needsTwoFactor = /Two-factor authentication is required/;
    await tenant({ organizationId: orgId, userId: null }).setTwoFactorEnforcement('required');
    await expect(auth.api.listMembers({ headers })).rejects.toThrow(needsTwoFactor);

    // With another (here: no) active organization, naming this one must not get around it.
    await auth.api.setActiveOrganization({ headers, body: { organizationId: null } });
    await expect(
      auth.api.listMembers({ headers, query: { organizationId: orgId } }),
    ).rejects.toThrow(needsTwoFactor);
    await expect(
      auth.api.getFullOrganization({ headers, query: { organizationSlug: `guards-${suffix}` } }),
    ).rejects.toThrow(needsTwoFactor);
    const { rows } = await pool.query('select id from invitation where organization_id = $1', [
      orgId,
    ]);
    await expect(
      auth.api.cancelInvitation({ headers, body: { invitationId: rows[0].id } }),
    ).rejects.toThrow(needsTwoFactor);

    // Still open: the user's own organization list, and switching back to the organization.
    await expect(auth.api.listOrganizations({ headers })).resolves.toHaveLength(1);
    await auth.api.setActiveOrganization({ headers, body: { organizationId: orgId } });
  });
});
