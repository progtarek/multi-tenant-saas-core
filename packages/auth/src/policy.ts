/**
 * Two-factor enforcement policy — CONFIGURABLE, not hard-coded.
 *
 * Deployment-level default comes from env (`TWO_FACTOR_ENFORCEMENT`); a per-organization
 * override (`organization_settings.two_factor_enforcement`) layers on top.
 */
export type TwoFactorEnforcement = 'off' | 'optional' | 'required';

const VALID: readonly TwoFactorEnforcement[] = ['off', 'optional', 'required'];

/** Deployment default, from `TWO_FACTOR_ENFORCEMENT` (defaults to `optional`). */
export function deploymentTwoFactorPolicy(): TwoFactorEnforcement {
  const v = process.env.TWO_FACTOR_ENFORCEMENT as TwoFactorEnforcement | undefined;
  return v && VALID.includes(v) ? v : 'optional';
}

/** Effective policy: the per-org override when set, else the deployment default. */
export function resolveTwoFactorPolicy(
  orgOverride?: TwoFactorEnforcement | null,
): TwoFactorEnforcement {
  return orgOverride ?? deploymentTwoFactorPolicy();
}

/**
 * True when the effective policy is `required` and the user has not verified TOTP.
 * `orgOverride` is the raw `organization_settings.two_factor_enforcement` value; an
 * unknown value falls back to the deployment default instead of switching the policy off.
 */
export function twoFactorPending(
  user: { twoFactorEnabled?: boolean | null },
  orgOverride?: string | null,
): boolean {
  const override = VALID.find((v) => v === orgOverride);
  return !user.twoFactorEnabled && resolveTwoFactorPolicy(override) === 'required';
}
