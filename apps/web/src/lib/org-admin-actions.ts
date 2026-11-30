'use server';

import { auth, hasPermission, twoFactorBlocked } from '@core/auth';
import { tenant } from '@core/db';
import { headers } from 'next/headers';

type Result = { ok?: boolean; error?: string };

async function context() {
  const h = await headers();
  const session = await auth.api.getSession({ headers: h });
  const orgId = session?.session.activeOrganizationId ?? null;
  return { h, session, orgId };
}

function fail(e: unknown): Result {
  return { error: e instanceof Error ? e.message : 'Something went wrong' };
}

async function audit(orgId: string, userId: string | null, action: string, resourceType: string, metadata?: Record<string, unknown>) {
  await tenant({ organizationId: orgId, userId }).recordAudit({ action, resourceType, metadata });
}

// --- Members & invitations (Better Auth org endpoints enforce permissions) ---

export async function inviteMemberAction(email: string, role: string): Promise<Result> {
  const { h, session, orgId } = await context();
  if (!session || !orgId) return { error: 'No active organization' };
  if (await twoFactorBlocked(h)) return { error: 'Two-factor authentication is required' };
  try {
    // The plan's seat cap and suspension are enforced in the auth hooks (@core/auth).
    await auth.api.createInvitation({ headers: h, body: { email, role: role as 'member' } });
    await audit(orgId, session.user.id, 'member.invited', 'invitation', { email, role });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function updateMemberRoleAction(memberId: string, role: string): Promise<Result> {
  const { h, session, orgId } = await context();
  if (!session || !orgId) return { error: 'No active organization' };
  if (await twoFactorBlocked(h)) return { error: 'Two-factor authentication is required' };
  try {
    await auth.api.updateMemberRole({ headers: h, body: { memberId, role: role as 'member' } });
    await audit(orgId, session.user.id, 'member.role_updated', 'member', { memberId, role });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function removeMemberAction(memberId: string): Promise<Result> {
  const { h, session, orgId } = await context();
  if (!session || !orgId) return { error: 'No active organization' };
  if (await twoFactorBlocked(h)) return { error: 'Two-factor authentication is required' };
  try {
    await auth.api.removeMember({ headers: h, body: { memberIdOrEmail: memberId } });
    await audit(orgId, session.user.id, 'member.removed', 'member', { memberId });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function cancelInvitationAction(invitationId: string): Promise<Result> {
  const { h, session, orgId } = await context();
  if (!session || !orgId) return { error: 'No active organization' };
  if (await twoFactorBlocked(h)) return { error: 'Two-factor authentication is required' };
  try {
    await auth.api.cancelInvitation({ headers: h, body: { invitationId } });
    await audit(orgId, session.user.id, 'invitation.cancelled', 'invitation', { invitationId });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// --- Custom roles (Dynamic Access Control) ---

export async function createRoleAction(roleName: string, permissions: Record<string, string[]>): Promise<Result> {
  const { h, session, orgId } = await context();
  if (!session || !orgId) return { error: 'No active organization' };
  if (await twoFactorBlocked(h)) return { error: 'Two-factor authentication is required' };
  try {
    await auth.api.createOrgRole({ headers: h, body: { role: roleName, permission: permissions } });
    await audit(orgId, session.user.id, 'role.created', 'role', { roleName, permissions });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteRoleAction(roleName: string): Promise<Result> {
  const { h, session, orgId } = await context();
  if (!session || !orgId) return { error: 'No active organization' };
  if (await twoFactorBlocked(h)) return { error: 'Two-factor authentication is required' };
  try {
    await auth.api.deleteOrgRole({ headers: h, body: { roleName } });
    await audit(orgId, session.user.id, 'role.deleted', 'role', { roleName });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// --- Org security settings (per-org 2FA enforcement; our DAL, so check perm here) ---

export async function setTwoFactorEnforcementAction(
  value: 'off' | 'optional' | 'required' | null,
): Promise<Result> {
  const { h, session, orgId } = await context();
  if (!session || !orgId) return { error: 'No active organization' };
  if (await twoFactorBlocked(h)) return { error: 'Two-factor authentication is required' };
  if (!(await hasPermission(h, { settings: ['manage'] }))) return { error: 'Forbidden' };
  try {
    await tenant({ organizationId: orgId, userId: session.user.id }).setTwoFactorEnforcement(value);
    await audit(orgId, session.user.id, 'settings.two_factor_updated', 'settings', { value });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
