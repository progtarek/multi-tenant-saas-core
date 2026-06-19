import { count, desc, eq } from 'drizzle-orm';
import { db } from './client';
import { adminAuditLog, organizationSettings } from './schema/app';
import { member, organization, user } from './schema/auth';

/**
 * Cross-tenant data access for the super-admin app ONLY. This is the one
 * sanctioned place that reads/writes across organizations — the admin app
 * connects as the owner role (BYPASSRLS), so these queries see all orgs.
 * Never import this from apps/web (tenant app).
 */

export async function platformMetrics() {
  const [orgs] = await db.select({ n: count() }).from(organization);
  const [users] = await db.select({ n: count() }).from(user);
  const [members] = await db.select({ n: count() }).from(member);
  return {
    organizations: Number(orgs?.n ?? 0),
    users: Number(users?.n ?? 0),
    members: Number(members?.n ?? 0),
  };
}

export async function listOrganizationsWithStatus() {
  const orgs = await db
    .select({
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      createdAt: organization.createdAt,
      suspended: organizationSettings.suspended,
    })
    .from(organization)
    .leftJoin(organizationSettings, eq(organizationSettings.organizationId, organization.id))
    .orderBy(desc(organization.createdAt));

  const counts = await db
    .select({ organizationId: member.organizationId, n: count() })
    .from(member)
    .groupBy(member.organizationId);
  const countMap = new Map(counts.map((c) => [c.organizationId, Number(c.n)]));

  return orgs.map((o) => ({
    ...o,
    suspended: o.suspended ?? false,
    memberCount: countMap.get(o.id) ?? 0,
  }));
}

export async function setOrgSuspended(organizationId: string, suspended: boolean) {
  await db
    .insert(organizationSettings)
    .values({ organizationId, suspended })
    .onConflictDoUpdate({
      target: organizationSettings.organizationId,
      set: { suspended, updatedAt: new Date() },
    });
}

export async function recordAdminAudit(input: {
  actorUserId: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
}) {
  await db.insert(adminAuditLog).values({
    actorUserId: input.actorUserId,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    metadata: input.metadata ?? null,
  });
}

export async function listAdminAudit(limit = 50) {
  return db.select().from(adminAuditLog).orderBy(desc(adminAuditLog.createdAt)).limit(limit);
}
