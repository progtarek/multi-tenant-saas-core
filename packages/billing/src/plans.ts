/** Flat/tiered per-organization plans (the locked seat model). Prices in fils (KWD). */
export type PlanTier = 'free' | 'team' | 'business';

export interface Plan {
  tier: PlanTier;
  /** Monthly price in integer fils. */
  priceFils: number;
  /** Member cap — the seat-count source of truth. null = unlimited. */
  memberCap: number | null;
}

export const PLANS: Record<PlanTier, Plan> = {
  free: { tier: 'free', priceFils: 0, memberCap: 3 },
  team: { tier: 'team', priceFils: 9000, memberCap: 15 },
  business: { tier: 'business', priceFils: 29000, memberCap: null },
};

export const PLAN_TIERS: PlanTier[] = ['free', 'team', 'business'];

export function planForTier(tier: string): Plan {
  return PLANS[(tier as PlanTier) in PLANS ? (tier as PlanTier) : 'free'];
}

/**
 * The tier an org is actually *entitled* to, given its subscription status.
 * A canceled or expired subscription loses paid entitlements (falls back to free);
 * `past_due` keeps them during the grace window. This is the metering tie-in to billing state.
 */
export function entitledTier(tier: string, status: string): PlanTier {
  if (status === 'canceled' || status === 'expired') return 'free';
  return planForTier(tier).tier;
}

/**
 * Resolve a subscription row (none = free) to what the org has right now. Invoices are
 * one-off, so a paid period that has ended reads as `expired` until the org pays again.
 */
export function resolveSubscription(
  sub: { tier: string; status: string; currentPeriodEnd: Date | null } | null | undefined,
  now = new Date(),
): { tier: PlanTier; status: string; entitled: PlanTier } {
  const tier = planForTier(sub?.tier ?? 'free').tier;
  const expired = Boolean(sub?.currentPeriodEnd && sub.currentPeriodEnd < now);
  const status = expired ? 'expired' : (sub?.status ?? 'active');
  return { tier, status, entitled: entitledTier(tier, status) };
}

/**
 * Tier-limit seam: can an org on `tier` add another member given `currentMembers`?
 * The single place to gate seats; called at invite time (Phase 7).
 */
export function canAddMember(tier: string, currentMembers: number): boolean {
  const cap = planForTier(tier).memberCap;
  return cap === null || currentMembers < cap;
}
