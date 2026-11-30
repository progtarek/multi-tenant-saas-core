import { twoFactorPending } from '@core/auth/policy';
import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => vi.unstubAllEnvs());

it('blocks only un-enrolled users under an effective `required` policy', () => {
  vi.stubEnv('TWO_FACTOR_ENFORCEMENT', 'optional');
  expect(twoFactorPending({ twoFactorEnabled: false }, 'required')).toBe(true);
  expect(twoFactorPending({ twoFactorEnabled: null }, 'required')).toBe(true);
  expect(twoFactorPending({ twoFactorEnabled: true }, 'required')).toBe(false);
  expect(twoFactorPending({ twoFactorEnabled: false }, 'optional')).toBe(false);
  expect(twoFactorPending({ twoFactorEnabled: false }, null)).toBe(false);
});

it('falls back to the deployment default when the org has no valid override', () => {
  vi.stubEnv('TWO_FACTOR_ENFORCEMENT', 'required');
  expect(twoFactorPending({ twoFactorEnabled: false }, null)).toBe(true);
  expect(twoFactorPending({ twoFactorEnabled: false }, 'garbage')).toBe(true);
  expect(twoFactorPending({ twoFactorEnabled: false }, 'off')).toBe(false);
});
