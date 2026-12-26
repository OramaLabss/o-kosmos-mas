import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  applySecurityHeaders,
  checkRateLimit,
  enforceRateLimit,
  getClientIp,
  isAllowedOrigin,
  resetWorkerRateLimitsForTests,
  scrubPiiValue,
  verifySupabaseJwt,
} from '../security';

describe('worker/security', () => {
  afterEach(() => {
    resetWorkerRateLimitsForTests();
    vi.restoreAllMocks();
  });

  describe('getClientIp', () => {
    it('prefers cf-connecting-ip, then first x-forwarded-for, then unknown', () => {
      expect(
        getClientIp(
          new Request('https://mythiko.dev', {
            headers: { 'cf-connecting-ip': '198.51.100.1', 'x-forwarded-for': '203.0.113.2' },
          }),
        ),
      ).toBe('198.51.100.1');

      expect(
        getClientIp(
          new Request('https://mythiko.dev', {
            headers: { 'x-forwarded-for': ' 203.0.113.2 , 10.0.0.1 ' },
          }),
        ),
      ).toBe('203.0.113.2');

      expect(getClientIp(new Request('https://mythiko.dev'))).toBe('unknown');
    });

    it('falls back to unknown when IP headers are blank or whitespace', () => {
      expect(
        getClientIp(
          new Request('https://mythiko.dev', {
            headers: { 'cf-connecting-ip': '   ', 'x-forwarded-for': ', 10.0.0.1' },
          }),
        ),
      ).toBe('unknown');
    });
  });

  describe('scrubPiiValue', () => {
    it('scrubs sensitive keys and inline email addresses recursively', () => {
      const scrubbed = scrubPiiValue({
        action: 'signup',
        email: 'parent@example.com',
        childName: 'Elena',
        apiKey: 'secret-1',
        nested: {
          parentPin: '1234',
          note: 'Failed for teacher@school.org and boss@school.org on route /teacher',
        },
        list: ['hi parent@test.com', { password: 'pw', ok: 42 }, null, true],
      });

      expect(scrubbed).toEqual({
        action: 'signup',
        email: '[REDACTED]',
        childName: '[REDACTED]',
        apiKey: '[REDACTED]',
        nested: {
          parentPin: '[REDACTED]',
          note: 'Failed for [REDACTED_EMAIL] and [REDACTED_EMAIL] on route /teacher',
        },
        list: ['hi [REDACTED_EMAIL]', { password: '[REDACTED]', ok: 42 }, null, true],
      });
    });

    it('truncates arrays over 20 items and objects deeper than depth 4', () => {
      const longArr = Array.from({ length: 25 }, (_, i) => i);
      expect(scrubPiiValue(longArr)).toEqual(longArr.slice(0, 20));

      const deep = { a: { b: { c: { d: { e: { f: 'too-deep' } } } } } };
      expect(scrubPiiValue(deep)).toEqual({
        a: { b: { c: { d: { e: '[TRUNCATED]' } } } },
      });

      expect(scrubPiiValue(123)).toBe(123);
      expect(scrubPiiValue(undefined)).toBeUndefined();
    });
  });

  describe('rate limiting', () => {
    it('enforces sliding-window rate limits per bucket', () => {
      expect(checkRateLimit('ip:1', 2, 60_000, 1000)).toBe(true);
      expect(checkRateLimit('ip:1', 2, 60_000, 2000)).toBe(true);
      expect(checkRateLimit('ip:1', 2, 60_000, 3000)).toBe(false);
      expect(checkRateLimit('ip:1', 2, 60_000, 62_000)).toBe(true);
    });

    it('uses Cloudflare RateLimiterBinding when present and falls back locally when missing or throwing', async () => {
      const limitMock = vi.fn<(opts: { key: string }) => Promise<{ success: boolean }>>(
        async () => ({ success: false }),
      );
      expect(await enforceRateLimit({ limit: limitMock }, 'customize:1.2.3.4', 20, 60_000)).toBe(
        false,
      );
      expect(limitMock).toHaveBeenCalledWith({ key: 'customize:1.2.3.4' });

      const throwingBinding = {
        limit: vi.fn<(opts: { key: string }) => Promise<{ success: boolean }>>(async () => {
          throw new Error('binding down');
        }),
      };
      expect(await enforceRateLimit(throwingBinding, 'customize:fallback', 1, 60_000)).toBe(true);
      expect(await enforceRateLimit(throwingBinding, 'customize:fallback', 1, 60_000)).toBe(false);

      expect(await enforceRateLimit(undefined, 'customize:local', 1, 60_000)).toBe(true);
      expect(await enforceRateLimit(undefined, 'customize:local', 1, 60_000)).toBe(false);
    });
  });

  describe('verifySupabaseJwt', () => {
    it('returns MISSING_TOKEN for missing, non-Bearer, or blank Bearer headers', async () => {
      const noHeader = new Request('https://mythiko.dev/api/customize-room', { method: 'POST' });
      expect(await verifySupabaseJwt(noHeader, 'https://proj.supabase.co')).toEqual({
        ok: false,
        code: 'MISSING_TOKEN',
      });

      const basicAuth = new Request('https://mythiko.dev/api/customize-room', {
        method: 'POST',
        headers: { Authorization: 'Basic abc123' },
      });
      expect(await verifySupabaseJwt(basicAuth, 'https://proj.supabase.co')).toEqual({
        ok: false,
        code: 'MISSING_TOKEN',
      });

      const emptyBearer = new Request('https://mythiko.dev/api/customize-room', {
        method: 'POST',
        headers: { Authorization: 'Bearer    ' },
      });
      expect(await verifySupabaseJwt(emptyBearer, 'https://proj.supabase.co')).toEqual({
        ok: false,
        code: 'MISSING_TOKEN',
      });
    });

    it('verifies valid JWTs with and without anon key and strips trailing slashes', async () => {
      const validReq = new Request('https://mythiko.dev/api/customize-room', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid-token' },
      });
      const fakeFetch = vi.fn<typeof fetch>(
        async () => new Response(JSON.stringify({ id: 'user-abc' }), { status: 200 }),
      );
      expect(
        await verifySupabaseJwt(validReq, 'https://proj.supabase.co///', '  anon-key  ', fakeFetch),
      ).toEqual({ ok: true, userId: 'user-abc' });
      expect(fakeFetch).toHaveBeenCalledWith('https://proj.supabase.co/auth/v1/user', {
        method: 'GET',
        headers: { Authorization: 'Bearer valid-token', apikey: 'anon-key' },
      });

      fakeFetch.mockClear();
      expect(await verifySupabaseJwt(validReq, 'https://proj.supabase.co', '  ', fakeFetch)).toEqual({
        ok: true,
        userId: 'user-abc',
      });
      expect(fakeFetch).toHaveBeenCalledWith('https://proj.supabase.co/auth/v1/user', {
        method: 'GET',
        headers: { Authorization: 'Bearer valid-token' },
      });
    });

    it('returns INVALID_TOKEN on non-OK status, invalid user payload, or network error', async () => {
      const validReq = new Request('https://mythiko.dev/api/customize-room', {
        method: 'POST',
        headers: { Authorization: 'Bearer bad-token' },
      });

      const status401 = vi.fn<typeof fetch>(async () => new Response('{}', { status: 401 }));
      expect(await verifySupabaseJwt(validReq, 'https://proj.supabase.co', 'anon', status401)).toEqual({
        ok: false,
        code: 'INVALID_TOKEN',
      });

      const emptyId = vi.fn<typeof fetch>(
        async () => new Response(JSON.stringify({ id: '' }), { status: 200 }),
      );
      expect(await verifySupabaseJwt(validReq, 'https://proj.supabase.co', 'anon', emptyId)).toEqual({
        ok: false,
        code: 'INVALID_TOKEN',
      });

      const netErr = vi.fn<typeof fetch>(async () => {
        throw new Error('network down');
      });
      expect(await verifySupabaseJwt(validReq, 'https://proj.supabase.co', 'anon', netErr)).toEqual({
        ok: false,
        code: 'INVALID_TOKEN',
      });
    });
  });

  describe('isAllowedOrigin', () => {
    it('allows missing, same-origin, localhost, and 127.0.0.1 origins; rejects cross-site and malformed origins', () => {
      const noOrigin = new Request('https://mythiko-chorio.oramalabs.dev/api/report-error');
      const sameOrigin = new Request('https://mythiko-chorio.oramalabs.dev/api/report-error', {
        headers: { Origin: 'https://mythiko-chorio.oramalabs.dev' },
      });
      const localhostOrigin = new Request('https://mythiko-chorio.oramalabs.dev/api/report-error', {
        headers: { Origin: 'http://localhost:5173' },
      });
      const loopbackOrigin = new Request('https://mythiko-chorio.oramalabs.dev/api/report-error', {
        headers: { Origin: 'http://127.0.0.1:4199' },
      });
      const crossOrigin = new Request('https://mythiko-chorio.oramalabs.dev/api/report-error', {
        headers: { Origin: 'https://evil.example.com' },
      });
      const malformedOrigin = new Request('https://mythiko-chorio.oramalabs.dev/api/report-error', {
        headers: { Origin: 'not-a-valid-url' },
      });

      expect(isAllowedOrigin(noOrigin)).toBe(true);
      expect(isAllowedOrigin(sameOrigin)).toBe(true);
      expect(isAllowedOrigin(localhostOrigin)).toBe(true);
      expect(isAllowedOrigin(loopbackOrigin)).toBe(true);
      expect(isAllowedOrigin(crossOrigin)).toBe(false);
      expect(isAllowedOrigin(malformedOrigin)).toBe(false);
    });
  });

  describe('applySecurityHeaders', () => {
    it('applies strict security headers and CSP for HTML vs API vs local test mode', () => {
      const htmlRes = applySecurityHeaders(
        new Response('<html></html>', { status: 201, statusText: 'Created', headers: { 'X-Custom': '1' } }),
        true,
      );
      const csp = htmlRes.headers.get('Content-Security-Policy') ?? '';
      expect(htmlRes.status).toBe(201);
      expect(htmlRes.statusText).toBe('Created');
      expect(htmlRes.headers.get('X-Custom')).toBe('1');
      expect(htmlRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(htmlRes.headers.get('X-Frame-Options')).toBe('DENY');
      expect(htmlRes.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
      expect(htmlRes.headers.get('Permissions-Policy')).toBe('camera=(), geolocation=(), payment=()');
      expect(csp).toContain("script-src 'self'");
      expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
      expect(csp).not.toContain('http://127.0.0.1:*');

      const apiRes = applySecurityHeaders(new Response('{}'), false);
      expect(apiRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(apiRes.headers.get('Content-Security-Policy')).toBeNull();

      const localTestHtmlRes = applySecurityHeaders(new Response('<html></html>'), true, {
        allowLocalTestUrls: true,
      });
      expect(localTestHtmlRes.headers.get('Content-Security-Policy') ?? '').toContain(
        'http://127.0.0.1:*',
      );
    });
  });
});
