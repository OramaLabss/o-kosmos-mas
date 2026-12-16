import { beforeEach, describe, expect, it } from 'vitest';
import { isAdultAnalyticsPermitted } from '../analyticsTracker';
import { useCookieConsentStore } from '../../store/useCookieConsentStore';

describe('Cookie Consent & Privacy-First Analytics Gate', () => {
  beforeEach(() => {
    useCookieConsentStore.getState().resetConsentForTests();
  });

  it('defaults to OFF before explicit adult opt-in (UK PECR & Children’s Code)', () => {
    expect(useCookieConsentStore.getState().choice).toBe('unset');
    expect(isAdultAnalyticsPermitted('/welcome')).toBe(false);
    expect(isAdultAnalyticsPermitted('/parent')).toBe(false);
    expect(isAdultAnalyticsPermitted('/teacher')).toBe(false);
  });

  it('keeps product analytics OFF when Essential Only is selected', () => {
    useCookieConsentStore.getState().acceptEssentialOnly();
    expect(useCookieConsentStore.getState().choice).toBe('essential');
    expect(isAdultAnalyticsPermitted('/welcome')).toBe(false);
    expect(isAdultAnalyticsPermitted('/parent')).toBe(false);
  });

  it('allows adult/public analytics ONLY after explicit opt-in and NEVER on /kid/* routes', () => {
    useCookieConsentStore.getState().acceptAll();
    expect(useCookieConsentStore.getState().choice).toBe('all');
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
});
