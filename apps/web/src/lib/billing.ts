import { planForTier, resolveSubscription, type Plan, type PlanTier } from '@core/billing';
import { tenant } from '@core/db';

export interface OrgPlan {
  /** Nominal tier on record (for display). */
  tier: PlanTier;
  plan: Plan;
  status: string;
  /** Tier actually entitled given `status` (canceled/expired ⇒ free). Drives limits. */
  entitled: PlanTier;
}

/** Resolve an org's current plan. A missing subscription row ⇒ implicitly free. */
export async function getOrgPlan(orgId: string, userId: string | null): Promise<OrgPlan> {
  const sub = await tenant({ organizationId: orgId, userId }).getSubscription();
  const resolved = resolveSubscription(sub);
  return { ...resolved, plan: planForTier(resolved.tier) };
}
