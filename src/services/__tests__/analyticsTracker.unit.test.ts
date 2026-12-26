import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/supabase', () => ({
  supabase: null,
}));

vi.mock('../platformSupabase', () => ({
  isUuid: vi.fn<(val: unknown) => boolean>((val: unknown) => typeof val === 'string' && val.length === 36),
}));

import {
  configureAnalyticsContext,
  isAdultAnalyticsPermitted,
  resetAnalyticsContextForTests,
} from '../analyticsTracker';

describe('Cookie Consent & Privacy-First Analytics Gate', () => {
  afterEach(() => {
    resetAnalyticsContextForTests();
  });

  it('defaults to OFF before explicit adult opt-in (UK PECR & Children’s Code)', () => {
    expect(isAdultAnalyticsPermitted('/welcome')).toBe(false);
    expect(isAdultAnalyticsPermitted('/parent')).toBe(false);
    expect(isAdultAnalyticsPermitted('/teacher')).toBe(false);
  });

  it('keeps product analytics OFF when Essential Only is selected', () => {
    configureAnalyticsContext({
      getConsentChoice: () => 'essential',
      getAuthContext: () => ({ userId: null, accountRole: null }),
    });
    expect(isAdultAnalyticsPermitted('/welcome')).toBe(false);
    expect(isAdultAnalyticsPermitted('/parent')).toBe(false);
  });

  it('allows adult/public analytics ONLY after explicit opt-in and NEVER on /kid/* routes', () => {
    configureAnalyticsContext({
      getConsentChoice: () => 'all',
      getAuthContext: () => ({ userId: null, accountRole: null }),
    });
    expect(isAdultAnalyticsPermitted('/welcome')).toBe(true);
    expect(isAdultAnalyticsPermitted('/parent')).toBe(true);
    expect(isAdultAnalyticsPermitted('/teacher')).toBe(true);

    // Hard Children's Code gate: never run product analytics on child gameplay routes
    expect(isAdultAnalyticsPermitted('/kid')).toBe(false);
    expect(isAdultAnalyticsPermitted('/kid/stories')).toBe(false);
    expect(isAdultAnalyticsPermitted('/kid/games')).toBe(false);
    expect(isAdultAnalyticsPermitted('/kid/map')).toBe(false);
    expect(isAdultAnalyticsPermitted('/kid/village')).toBe(false);
  });

  it('respects an explicit consentChoice parameter without global context', () => {
    expect(isAdultAnalyticsPermitted('/parent', 'all')).toBe(true);
    expect(isAdultAnalyticsPermitted('/parent', 'essential')).toBe(false);
    expect(isAdultAnalyticsPermitted('/kid/map', 'all')).toBe(false);
  });
});
