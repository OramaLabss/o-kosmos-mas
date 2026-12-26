import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  applySecurityHeaders,
  checkRateLimit,
  enforceRateLimit,
  isAllowedOrigin,
  resetWorkerRateLimitsForTests,
  scrubPiiValue,
  verifySupabaseJwt,
} from '../security';

describe('worker/security', () => {
  afterEach(() => {
    resetWorkerRateLimitsForTests();
  });

  it('scrubs sensitive keys and inline email addresses recursively', () => {
    const scrubbed = scrubPiiValue({
      action: 'signup',
      email: 'parent@example.com',
      childName: 'Elena',
      nested: {
        parentPin: '1234',
        note: 'Failed for teacher@school.org on route /teacher',
      },
    });

    expect(scrubbed).toEqual({
      action: 'signup',
      email: '[REDACTED]',
      childName: '[REDACTED]',
      nested: {
        parentPin: '[REDACTED]',
        note: 'Failed for [REDACTED_EMAIL] on route /teacher',
      },
    });
  });

  it('enforces sliding-window rate limits per bucket', () => {
    expect(checkRateLimit('ip:1', 2, 60_000, 1000)).toBe(true);
    expect(checkRateLimit('ip:1', 2, 60_000, 2000)).toBe(true);
    expect(checkRateLimit('ip:1', 2, 60_000, 3000)).toBe(false);
    expect(checkRateLimit('ip:1', 2, 60_000, 62_000)).toBe(true);
  });

  it('uses Cloudflare RateLimiterBinding when present and falls back locally otherwise', async () => {
    const limitMock = vi.fn<(opts: { key: string }) => Promise<{ success: boolean }>>(
      async () => ({ success: false }),
    );
    const allowed = await enforceRateLimit({ limit: limitMock }, 'customize:1.2.3.4', 20, 60_000);
    expect(limitMock).toHaveBeenCalledWith({ key: 'customize:1.2.3.4' });
    expect(allowed).toBe(false);

    const localAllowed = await enforceRateLimit(undefined, 'customize:local', 1, 60_000);
    const localBlocked = await enforceRateLimit(undefined, 'customize:local', 1, 60_000);
    expect(localAllowed).toBe(true);
    expect(localBlocked).toBe(false);
  });

  it('verifies Supabase Bearer JWTs cleanly', async () => {
    const missingReq = new Request('https://mythiko.dev/api/customize-room', { method: 'POST' });
    expect(await verifySupabaseJwt(missingReq, 'https://proj.supabase.co')).toEqual({
      ok: false,
      code: 'MISSING_TOKEN',
    });

    const validReq = new Request('https://mythiko.dev/api/customize-room', {
      method: 'POST',
      headers: { Authorization: 'Bearer valid-token' },
    });
    const fakeFetch = vi.fn<typeof fetch>(
      async () => new Response(JSON.stringify({ id: 'user-abc' }), { status: 200 }),
    );
    expect(await verifySupabaseJwt(validReq, 'https://proj.supabase.co', 'anon-key', fakeFetch)).toEqual({
      ok: true,
      userId: 'user-abc',
    });

    const invalidFetch = vi.fn<typeof fetch>(async () => new Response('{}', { status: 401 }));
    expect(
      await verifySupabaseJwt(validReq, 'https://proj.supabase.co', 'anon-key', invalidFetch),
    ).toEqual({
      ok: false,
      code: 'INVALID_TOKEN',
    });
  });

  it('validates same-origin and localhost origins while rejecting cross-site origins', () => {
    const sameOrigin = new Request('https://mythiko-chorio.oramalabs.dev/api/report-error', {
      headers: { Origin: 'https://mythiko-chorio.oramalabs.dev' },
    });
    const crossOrigin = new Request('https://mythiko-chorio.oramalabs.dev/api/report-error', {
      headers: { Origin: 'https://evil.example.com' },
    });
    const localhostOrigin = new Request('https://mythiko-chorio.oramalabs.dev/api/report-error', {
      headers: { Origin: 'http://localhost:5173' },
    });

    expect(isAllowedOrigin(sameOrigin)).toBe(true);
    expect(isAllowedOrigin(localhostOrigin)).toBe(true);
    expect(isAllowedOrigin(crossOrigin)).toBe(false);
  });

  it('applies strict security headers and CSP without unsafe-inline scripts on HTML documents', () => {
    const htmlRes = applySecurityHeaders(new Response('<html></html>'), true);
    const csp = htmlRes.headers.get('Content-Security-Policy') ?? '';
    expect(htmlRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(htmlRes.headers.get('X-Frame-Options')).toBe('DENY');
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).toContain("frame-ancestors 'none'");

    const apiRes = applySecurityHeaders(new Response('{}'), false);
    expect(apiRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(apiRes.headers.get('Content-Security-Policy')).toBeNull();
    expect(csp).not.toContain('http://127.0.0.1:*');

    const localTestHtmlRes = applySecurityHeaders(new Response('<html></html>'), true, {
      allowLocalTestUrls: true,
    });
    expect(localTestHtmlRes.headers.get('Content-Security-Policy') ?? '').toContain(
      'http://127.0.0.1:*',
    );
  });
});
