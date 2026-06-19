/**
 * Onboarding mode — CONFIGURABLE, not hard-coded.
 *   self-serve            → users create organizations directly.
 *   invite-only-approval  → org-creation requests queue for admin approval
 *                           (the approval-queue UI is built in Phase 8).
 */
export type OnboardingMode = 'self-serve' | 'invite-only-approval';

export function onboardingMode(): OnboardingMode {
  return process.env.ONBOARDING_MODE === 'invite-only-approval'
    ? 'invite-only-approval'
    : 'self-serve';
}
