import { describe, expect, it } from 'vitest';
import {
  PLANS,
  canAddMember,
  formatFils,
  formatKwd,
  kwdToFils,
  planForTier,
  resolveSubscription,
} from '../src/index';

describe('money — integer fils, KWD (3 decimals)', () => {
  it('formats fils as a KWD amount', () => {
    expect(formatFils(0)).toBe('0.000');
    expect(formatFils(9000)).toBe('9.000');
    expect(formatFils(29000)).toBe('29.000');
    expect(formatFils(1)).toBe('0.001');
    expect(formatFils(1234)).toBe('1.234');
    expect(formatFils(-500)).toBe('-0.500');
  });

  it('round-trips KWD ↔ fils with no float drift', () => {
    expect(kwdToFils(9)).toBe(9000);
    expect(kwdToFils(0.001)).toBe(1);
    expect(kwdToFils(29.999)).toBe(29999);
    // the classic float hazard, done in integer space
    expect(kwdToFils(0.1) + kwdToFils(0.2)).toBe(300);
  });

  it('renders a localized KWD string', () => {
    expect(formatKwd(9000, 'en')).toMatch(/9\.000/);
  });
});

describe('plans + tier-limit seam', () => {
  it('exposes flat per-org tiers priced in fils', () => {
    expect(PLANS.free.priceFils).toBe(0);
    expect(PLANS.team.priceFils).toBe(9000);
    expect(PLANS.business.memberCap).toBeNull();
  });

  it('falls back to the free tier for unknown values', () => {
    expect(planForTier('bogus').tier).toBe('free');
  });

  it('gates seats at the tier cap (unlimited never blocks)', () => {
    expect(canAddMember('free', 2)).toBe(true);
    expect(canAddMember('free', 3)).toBe(false);
    expect(canAddMember('team', 14)).toBe(true);
    expect(canAddMember('team', 15)).toBe(false);
    expect(canAddMember('business', 9999)).toBe(true);
  });

  it('entitles the paid tier only while the paid period runs', () => {
    const now = new Date('2026-06-15T00:00:00Z');
    const sub = (currentPeriodEnd: Date | null, status = 'active') => ({ tier: 'team', status, currentPeriodEnd });
    expect(resolveSubscription(null, now)).toEqual({ tier: 'free', status: 'active', entitled: 'free' });
    expect(resolveSubscription(sub(new Date('2026-07-01T00:00:00Z')), now).entitled).toBe('team');
    expect(resolveSubscription(sub(new Date('2026-06-01T00:00:00Z')), now)).toEqual({
      tier: 'team',
      status: 'expired',
      entitled: 'free',
    });
    expect(resolveSubscription(sub(null, 'canceled'), now).entitled).toBe('free');
    expect(resolveSubscription(sub(null, 'past_due'), now).entitled).toBe('team');
  });
});
