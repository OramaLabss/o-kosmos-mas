// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { detectDisplayMode, reportAppError } from '../errorReporter';

describe('errorReporter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('detects standalone PWA mode vs browser mode cleanly', () => {
    Object.defineProperty(navigator, 'standalone', { configurable: true, value: false });
    expect(detectDisplayMode()).toBe('browser');

    Object.defineProperty(navigator, 'standalone', { configurable: true, value: true });
    expect(detectDisplayMode()).toBe('standalone');
    Object.defineProperty(navigator, 'standalone', { configurable: true, value: false });
  });

  it('enriches Worker /api/report-error payload with appVersion and displayMode and deduplicates rapid repeats', () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{"ok":true}', { status: 200 }));

    reportAppError({
      action: 'unit_test_crash',
      error: new Error('Boom in test'),
      severity: 'critical',
      userRole: 'parent',
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe('/api/report-error');
    const headers = init?.headers as Record<string, string>;
    expect(typeof headers['X-App-Version']).toBe('string');
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(body.action).toBe('unit_test_crash');
    expect(typeof body.appVersion).toBe('string');
    expect(headers['X-App-Version']).toBe(body.appVersion);
    expect(body.displayMode).toBe('browser');

    // Immediate identical error is deduplicated
    reportAppError({
      action: 'unit_test_crash',
      error: new Error('Boom in test'),
      severity: 'critical',
      userRole: 'parent',
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
