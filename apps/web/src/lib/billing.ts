import { auth } from '@sword/auth';
import { canAddMember, entitledTier, planForTier, type Plan, type PlanTier } from '@sword/billing';
import { tenant } from '@sword/db';

export interface OrgPlan {
  /** Nominal tier on record (for display). */
  tier: PlanTier;
  plan: Plan;
  status: string;
  /** Tier actually entitled given `status` (canceled ⇒ free). Drives limits. */
  entitled: PlanTier;
}

/** Resolve an org's current plan. A missing subscription row ⇒ implicitly free. */
export async function getOrgPlan(orgId: string, userId: string | null): Promise<OrgPlan> {
  const sub = await tenant({ organizationId: orgId, userId }).getSubscription();
  const tier = (sub?.tier ?? 'free') as PlanTier;
  const status = sub?.status ?? 'active';
  return { tier, plan: planForTier(tier), status, entitled: entitledTier(tier, status) };
}

function memberCount(res: unknown): number {
  if (res && typeof res === 'object') {
    const obj = res as Record<string, unknown>;
    if (typeof obj.total === 'number') return obj.total;
    if (Array.isArray(obj.members)) return obj.members.length;
  }
  return Array.isArray(res) ? res.length : 0;
}

function pendingInvitations(res: unknown): number {
  const list = Array.isArray(res)
    ? res
    : res && typeof res === 'object' && Array.isArray((res as Record<string, unknown>).invitations)
      ? ((res as Record<string, unknown>).invitations as unknown[])
      : [];
  return list.filter(
    (i) => i && typeof i === 'object' && (i as Record<string, unknown>).status === 'pending',
  ).length;
}

/**
 * Seats consumed by an org = active members + pending invitations. Best-effort:
 * if the auth API shape shifts it fails open (returns 0) so invites are never
 * wrongly blocked — enforcement degrades to a no-op, never a false denial.
 */
export async function seatUsage(headers: Headers, orgId: string): Promise<number> {
  try {
    const members = await auth.api.listMembers({ headers, query: { organizationId: orgId } });
    let used = memberCount(members);
    try {
      const invs = await auth.api.listInvitations({ headers, query: { organizationId: orgId } });
      used += pendingInvitations(invs);
    } catch {
      /* pending-invite accounting is a refinement; ignore if unavailable */
    }
    return used;
  } catch {
    return 0;
  }
}

/**
 * Tier-limit seam: the single place seats are gated. Throws a user-facing error
 * when an org is at its *entitled* plan's member cap (a canceled subscription is
 * metered at free-tier limits). Called at invite time. Unlimited tiers short-circuit.
 */
export async function assertSeatAvailable(
  headers: Headers,
  orgId: string,
  userId: string | null,
): Promise<void> {
  const { entitled } = await getOrgPlan(orgId, userId);
  const plan = planForTier(entitled);
  if (plan.memberCap === null) return;
  const used = await seatUsage(headers, orgId);
  if (!canAddMember(entitled, used)) {
    throw new Error(
      `Your ${entitled} plan allows up to ${plan.memberCap} members. Upgrade your plan to add more.`,
    );
  }
}
