/**
 * Two-factor enforcement policy — CONFIGURABLE, not hard-coded.
 *
 * Deployment-level default comes from env (`TWO_FACTOR_ENFORCEMENT`).
 * A per-organization override will layer on top in Phase 5 (orgs + RBAC),
 * surfaced as a toggle in the member-management UI (Phase 7).
 */
export type TwoFactorEnforcement = 'off' | 'optional' | 'required';

const VALID: readonly TwoFactorEnforcement[] = ['off', 'optional', 'required'];

/** Deployment default, from `TWO_FACTOR_ENFORCEMENT` (defaults to `optional`). */
export function deploymentTwoFactorPolicy(): TwoFactorEnforcement {
  const v = process.env.TWO_FACTOR_ENFORCEMENT as TwoFactorEnforcement | undefined;
  return v && VALID.includes(v) ? v : 'optional';
}

/**
 * Resolve the effective policy. Phase 5 will pass a per-org override here;
 * for now it returns the deployment default.
 */
export function resolveTwoFactorPolicy(
  orgOverride?: TwoFactorEnforcement | null,
): TwoFactorEnforcement {
  return orgOverride ?? deploymentTwoFactorPolicy();
}
