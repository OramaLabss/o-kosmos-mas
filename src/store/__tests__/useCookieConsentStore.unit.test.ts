// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCookieConsentStore } from '../useCookieConsentStore';

const CONSENT_STORAGE_KEY = 'mythiko-cookie-consent-v1';

describe('useCookieConsentStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useCookieConsentStore.getState().resetConsentForTests();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('starts in unset state with policyVersion v1.0 when localStorage is empty', () => {
    const state = useCookieConsentStore.getState();
    expect(state.choice).toBe('unset');
    expect(state.updatedAt).toBeNull();
    expect(state.policyVersion).toBe('v1.0');
  });

  it('acceptAll updates state and persists choice, timestamp, and policyVersion', () => {
    useCookieConsentStore.getState().acceptAll();

    const state = useCookieConsentStore.getState();
    expect(state.choice).toBe('all');
    expect(typeof state.updatedAt).toBe('string');
    expect(Number.isNaN(Date.parse(state.updatedAt ?? ''))).toBe(false);

    const stored = JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY) ?? '{}') as {
      choice?: string;
      updatedAt?: string;
      policyVersion?: string;
    };
    expect(stored.choice).toBe('all');
    expect(stored.updatedAt).toBe(state.updatedAt);
    expect(stored.policyVersion).toBe('v1.0');
  });

  it('acceptEssentialOnly updates state and persists essential-only preference', () => {
    useCookieConsentStore.getState().acceptEssentialOnly();

    const state = useCookieConsentStore.getState();
    expect(state.choice).toBe('essential');
    expect(typeof state.updatedAt).toBe('string');

    const stored = JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY) ?? '{}') as {
      choice?: string;
    };
    expect(stored.choice).toBe('essential');
  });

  it('allows reopening and changing consent preferences via setConsentChoice and ignores invalid runtime choices', () => {
    useCookieConsentStore.getState().acceptAll();
    expect(useCookieConsentStore.getState().choice).toBe('all');

    useCookieConsentStore.getState().setConsentChoice('essential');
    expect(useCookieConsentStore.getState().choice).toBe('essential');

    useCookieConsentStore.getState().setConsentChoice('all');
    expect(useCookieConsentStore.getState().choice).toBe('all');

    const prevUpdatedAt = useCookieConsentStore.getState().updatedAt;
    useCookieConsentStore.getState().setConsentChoice('unset' as never);
    useCookieConsentStore.getState().setConsentChoice('' as never);
    expect(useCookieConsentStore.getState().choice).toBe('all');
    expect(useCookieConsentStore.getState().updatedAt).toBe(prevUpdatedAt);
  });

  it('hydrates stored essential/all consent on module load and sanitizes malformed updatedAt', async () => {
    window.localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({
        choice: 'essential',
        updatedAt: '2026-05-01T10:00:00.000Z',
        policyVersion: 'v1.0',
      }),
    );
    vi.resetModules();
    const mod1 = await import('../useCookieConsentStore');
    expect(mod1.useCookieConsentStore.getState().choice).toBe('essential');
    expect(mod1.useCookieConsentStore.getState().updatedAt).toBe('2026-05-01T10:00:00.000Z');

    window.localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({
        choice: 'all',
        updatedAt: 12345,
      }),
    );
    vi.resetModules();
    const mod2 = await import('../useCookieConsentStore');
    expect(mod2.useCookieConsentStore.getState().choice).toBe('all');
    expect(mod2.useCookieConsentStore.getState().updatedAt).toBeNull();
  });

  it.each([
    ['corrupt JSON', '{not-valid-json'],
    ['JSON null', 'null'],
    ['JSON array', '["all"]'],
    ['unknown choice string', '{"choice":"marketing_only","updatedAt":"2026-05-01T00:00:00Z"}'],
  ])('falls back to unset when localStorage contains %s', async (_label, rawPayload) => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, rawPayload);
    vi.resetModules();
    const mod = await import('../useCookieConsentStore');
    expect(mod.useCookieConsentStore.getState().choice).toBe('unset');
    expect(mod.useCookieConsentStore.getState().updatedAt).toBeNull();
  });

  it('survives localStorage SecurityError / QuotaExceededError during load, save, and reset', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota full', 'QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });

    vi.resetModules();
    const mod = await import('../useCookieConsentStore');
    expect(mod.useCookieConsentStore.getState().choice).toBe('unset');

    mod.useCookieConsentStore.getState().acceptAll();
    expect(mod.useCookieConsentStore.getState().choice).toBe('all');

    mod.useCookieConsentStore.getState().resetConsentForTests();
    expect(mod.useCookieConsentStore.getState().choice).toBe('unset');
    expect(mod.useCookieConsentStore.getState().updatedAt).toBeNull();
  });

  it('operates safely when window is undefined (SSR / non-DOM runtime)', async () => {
    vi.stubGlobal('window', undefined);
    vi.resetModules();

    const mod = await import('../useCookieConsentStore');
    expect(mod.useCookieConsentStore.getState().choice).toBe('unset');

    mod.useCookieConsentStore.getState().acceptEssentialOnly();
    expect(mod.useCookieConsentStore.getState().choice).toBe('essential');

    mod.useCookieConsentStore.getState().resetConsentForTests();
    expect(mod.useCookieConsentStore.getState().choice).toBe('unset');
  });
});
