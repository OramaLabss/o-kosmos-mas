import { afterEach, describe, expect, it } from 'vitest';
import {
  applySecurityHeaders,
  checkRateLimit,
  isAllowedOrigin,
  resetWorkerRateLimitsForTests,
  scrubPiiValue,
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
    // After window expires
    expect(checkRateLimit('ip:1', 2, 60_000, 62_000)).toBe(true);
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

  it('applies security headers and CSP on HTML documents', () => {
    const htmlRes = applySecurityHeaders(new Response('<html></html>'), true);
    expect(htmlRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(htmlRes.headers.get('X-Frame-Options')).toBe('DENY');
    expect(htmlRes.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");

    const apiRes = applySecurityHeaders(new Response('{}'), false);
    expect(apiRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(apiRes.headers.get('Content-Security-Policy')).toBeNull();
  });
});
