import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  handleCustomizeRoomRequest: vi.fn<
    (req: Request, apiKey?: string, opts?: unknown) => Promise<Response>
  >(),
  onRequestOptions: vi.fn<() => Promise<Response>>(),
  dispatchErrorAlerts: vi.fn<(alert: unknown, env: unknown) => Promise<{ sentChannels: string[] }>>(),
  isValidHttpsWebhookUrl: vi.fn<(url: string, allowLocal?: boolean) => boolean>(),
  runWeeklyDigest: vi.fn<(env: unknown) => Promise<{ sent: boolean }>>(),
  applySecurityHeaders: vi.fn<
    (res: Response, isHtml?: boolean, opts?: unknown) => Response
  >(),
  enforceRateLimit: vi.fn<
    (binding: unknown, key: string, max: number, windowMs: number) => Promise<boolean>
  >(),
  getClientIp: vi.fn<(req: Request) => string>(),
  isAllowedOrigin: vi.fn<(req: Request) => boolean>(),
  scrubPiiValue: vi.fn<(val: unknown) => unknown>(),
  verifySupabaseJwt: vi.fn<
    (req: Request, url: string, anonKey?: string) => Promise<
      { ok: true; userId: string } | { ok: false; code: 'MISSING_TOKEN' | 'INVALID_TOKEN' }
    >
  >(),
}));

vi.mock('../../functions/api/customize-room', () => ({
  handleCustomizeRoomRequest: mocks.handleCustomizeRoomRequest,
  onRequestOptions: mocks.onRequestOptions,
}));

vi.mock('../alertDispatch', () => ({
  dispatchErrorAlerts: mocks.dispatchErrorAlerts,
  isValidHttpsWebhookUrl: mocks.isValidHttpsWebhookUrl,
}));

vi.mock('../weeklyDigest', () => ({
  runWeeklyDigest: mocks.runWeeklyDigest,
}));

vi.mock('../security', () => ({
  applySecurityHeaders: mocks.applySecurityHeaders,
  enforceRateLimit: mocks.enforceRateLimit,
  getClientIp: mocks.getClientIp,
  isAllowedOrigin: mocks.isAllowedOrigin,
  scrubPiiValue: mocks.scrubPiiValue,
  verifySupabaseJwt: mocks.verifySupabaseJwt,
}));

vi.mock('../wallStatus', () => ({
  WallStatus: class {},
}));

import worker, { handleReportErrorRequest, type WorkerEnv } from '../index';

function makeEnv(overrides: Partial<WorkerEnv> = {}): WorkerEnv {
  return {
    ASSETS: {
      fetch: vi.fn<(req: Request) => Promise<Response>>(
        async () => new Response('<html>ok</html>', { headers: { 'content-type': 'text/html' } }),
      ),
    },
    ...overrides,
  };
}

describe('worker/index', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});

    mocks.applySecurityHeaders.mockImplementation((res) => res);
    mocks.enforceRateLimit.mockResolvedValue(true);
    mocks.getClientIp.mockReturnValue('203.0.113.5');
    mocks.isAllowedOrigin.mockReturnValue(true);
    mocks.scrubPiiValue.mockImplementation((v) => v);
    mocks.isValidHttpsWebhookUrl.mockReturnValue(true);
    mocks.verifySupabaseJwt.mockResolvedValue({ ok: true, userId: 'user-1' });
    mocks.dispatchErrorAlerts.mockResolvedValue({ sentChannels: [] });
    mocks.runWeeklyDigest.mockResolvedValue({ sent: true });
    mocks.onRequestOptions.mockResolvedValue(new Response(null, { status: 204 }));
    mocks.handleCustomizeRoomRequest.mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('handleReportErrorRequest', () => {
    it('handles OPTIONS preflight with 204 and security headers', async () => {
      const req = new Request('https://mythiko.dev/api/report-error', { method: 'OPTIONS' });
      const res = await handleReportErrorRequest(req, makeEnv());
      expect(res.status).toBe(204);
      expect(mocks.applySecurityHeaders).toHaveBeenCalledTimes(1);
    });

    it('rejects non-POST methods with 405', async () => {
      const req = new Request('https://mythiko.dev/api/report-error', { method: 'GET' });
      const res = await handleReportErrorRequest(req, makeEnv());
      expect(res.status).toBe(405);
      expect(await res.json()).toEqual({ ok: false, error: 'METHOD_NOT_ALLOWED' });
    });

    it('rejects disallowed origins with 403', async () => {
      mocks.isAllowedOrigin.mockReturnValue(false);
      const req = new Request('https://mythiko.dev/api/report-error', { method: 'POST' });
      const res = await handleReportErrorRequest(req, makeEnv());
      expect(res.status).toBe(403);
      expect(await res.json()).toEqual({ ok: false, error: 'FORBIDDEN_ORIGIN' });
    });

    it('rejects rate-limited callers with 429', async () => {
      mocks.enforceRateLimit.mockResolvedValue(false);
      const req = new Request('https://mythiko.dev/api/report-error', { method: 'POST' });
      const res = await handleReportErrorRequest(req, makeEnv());
      expect(res.status).toBe(429);
      expect(await res.json()).toEqual({ ok: false, error: 'RATE_LIMITED' });
      expect(mocks.enforceRateLimit).toHaveBeenCalledWith(
        undefined,
        'report-error:203.0.113.5',
        30,
        60_000,
      );
    });

    it.each([
      ['malformed json', '{bad'],
      ['json null', 'null'],
      ['json array', '[]'],
      ['json primitive', '"hello"'],
    ])('rejects %s with 400 INVALID_JSON', async (_label, body) => {
      const req = new Request('https://mythiko.dev/api/report-error', {
        method: 'POST',
        body,
      });
      const res = await handleReportErrorRequest(req, makeEnv());
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ ok: false, error: 'INVALID_JSON' });
    });

    it('normalizes minimal payload with defaults and awaits alert dispatch when ctx is omitted', async () => {
      const req = new Request('https://mythiko.dev/api/report-error', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      const env = makeEnv();
      const res = await handleReportErrorRequest(req, env);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ ok: true });
      expect(mocks.dispatchErrorAlerts).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'unknown_action',
          errorMessage: 'Unknown error',
          errorCode: null,
          severity: 'error',
          route: '/',
          userRole: 'unknown',
          appVersion: 'unknown',
          displayMode: 'browser',
          contextStr: '{}',
        }),
        env,
      );
      expect(console.error).toHaveBeenCalledTimes(1);
    });

    it('normalizes full payload, falls back to x-app-version header, truncates long fields, and uses ctx.waitUntil', async () => {
      const waitUntil = vi.fn<(p: Promise<unknown>) => void>();
      const req = new Request('https://mythiko.dev/api/report-error', {
        method: 'POST',
        headers: { 'x-app-version': 'v'.repeat(100) },
        body: JSON.stringify({
          action: 'a'.repeat(200),
          errorMessage: 'm'.repeat(2000),
          errorCode: 'c'.repeat(120),
          severity: 's'.repeat(40),
          route: 'r'.repeat(260),
          userRole: 'u'.repeat(80),
          displayMode: 'standalone',
          userAgent: 'g'.repeat(300),
          context: { big: 'x'.repeat(1000) },
        }),
      });
      const res = await handleReportErrorRequest(req, makeEnv(), { waitUntil });
      expect(res.status).toBe(200);
      expect(waitUntil).toHaveBeenCalledTimes(1);

      const alertArg = mocks.dispatchErrorAlerts.mock.calls[0]?.[0] as Record<string, string>;
      expect(alertArg.action).toHaveLength(120);
      expect(alertArg.errorMessage).toHaveLength(1500);
      expect(alertArg.errorCode).toHaveLength(80);
      expect(alertArg.severity).toHaveLength(20);
      expect(alertArg.route).toHaveLength(200);
      expect(alertArg.userRole).toHaveLength(40);
      expect(alertArg.appVersion).toHaveLength(60);
      expect(alertArg.displayMode).toBe('standalone');
      expect(alertArg.contextStr).toHaveLength(800);

      const loggedPayload = JSON.parse(
        String((console.error as ReturnType<typeof vi.fn>).mock.calls[0]?.[0]),
      ) as { userAgent: string };
      expect(loggedPayload.userAgent).toHaveLength(240);
    });

    it('prefers body.appVersion over x-app-version header', async () => {
      const req = new Request('https://mythiko.dev/api/report-error', {
        method: 'POST',
        headers: { 'x-app-version': 'header-ver' },
        body: JSON.stringify({ appVersion: 'body-ver' }),
      });
      await handleReportErrorRequest(req, makeEnv());
      expect(mocks.dispatchErrorAlerts).toHaveBeenCalledWith(
        expect.objectContaining({ appVersion: 'body-ver' }),
        expect.anything(),
      );
    });
  });

  describe('default.fetch', () => {
    it('routes /api/report-error to handleReportErrorRequest', async () => {
      const req = new Request('https://mythiko.dev/api/report-error', { method: 'OPTIONS' });
      const res = await worker.fetch(req, makeEnv());
      expect(res.status).toBe(204);
    });

    it('handles /api/customize-room OPTIONS, method check, origin check, and rate limit', async () => {
      const env = makeEnv();

      const optRes = await worker.fetch(
        new Request('https://mythiko.dev/api/customize-room', { method: 'OPTIONS' }),
        env,
      );
      expect(optRes.status).toBe(204);
      expect(mocks.onRequestOptions).toHaveBeenCalledTimes(1);

      const getRes = await worker.fetch(
        new Request('https://mythiko.dev/api/customize-room', { method: 'GET' }),
        env,
      );
      expect(getRes.status).toBe(405);
      expect(await getRes.json()).toEqual({
        ok: false,
        fallback: true,
        code: 'METHOD_NOT_ALLOWED',
      });

      mocks.isAllowedOrigin.mockReturnValueOnce(false);
      const originRes = await worker.fetch(
        new Request('https://mythiko.dev/api/customize-room', { method: 'POST' }),
        env,
      );
      expect(originRes.status).toBe(403);
      expect(await originRes.json()).toEqual({
        ok: false,
        fallback: true,
        code: 'FORBIDDEN_ORIGIN',
      });

      mocks.enforceRateLimit.mockResolvedValueOnce(false);
      const rlRes = await worker.fetch(
        new Request('https://mythiko.dev/api/customize-room', { method: 'POST' }),
        env,
      );
      expect(rlRes.status).toBe(429);
      expect(await rlRes.json()).toEqual({
        ok: false,
        fallback: true,
        code: 'RATE_LIMITED',
      });
    });

    it('validates SUPABASE_URL and JWT on /api/customize-room when configured', async () => {
      mocks.isValidHttpsWebhookUrl.mockReturnValueOnce(false);
      const badUrlRes = await worker.fetch(
        new Request('https://mythiko.dev/api/customize-room', { method: 'POST' }),
        makeEnv({ SUPABASE_URL: 'http://bad.local', ALLOW_LOCAL_TEST_URLS: 'false' }),
      );
      expect(badUrlRes.status).toBe(500);
      expect(await badUrlRes.json()).toEqual({
        ok: false,
        fallback: true,
        code: 'INVALID_SUPABASE_URL',
      });

      mocks.verifySupabaseJwt.mockResolvedValueOnce({ ok: false, code: 'INVALID_TOKEN' });
      const unauthRes = await worker.fetch(
        new Request('https://mythiko.dev/api/customize-room', { method: 'POST' }),
        makeEnv({ SUPABASE_URL: 'https://proj.supabase.co', SUPABASE_ANON_KEY: 'anon' }),
      );
      expect(unauthRes.status).toBe(401);
      expect(await unauthRes.json()).toEqual({
        ok: false,
        fallback: true,
        code: 'INVALID_TOKEN',
      });
    });

    it('proxies authorized /api/customize-room requests with options and logs version', async () => {
      const req = new Request('https://mythiko.dev/api/customize-room', {
        method: 'POST',
        headers: { 'x-app-version': '1.2.3' },
      });
      const env = makeEnv({
        SUPABASE_URL: 'https://proj.supabase.co',
        SUPABASE_ANON_KEY: 'anon',
        GEMINI_API_KEY: 'gem-key',
        GEMINI_API_BASE_URL: 'http://127.0.0.1:4199',
        ALLOW_LOCAL_TEST_URLS: 'true',
      });
      const res = await worker.fetch(req, env);
      expect(res.status).toBe(200);
      expect(mocks.verifySupabaseJwt).toHaveBeenCalledWith(req, 'https://proj.supabase.co', 'anon');
      expect(mocks.handleCustomizeRoomRequest).toHaveBeenCalledWith(req, 'gem-key', {
        geminiApiBaseUrl: 'http://127.0.0.1:4199',
        allowLocalTestUrls: true,
      });
      expect(console.info).toHaveBeenCalledWith(
        JSON.stringify({
          type: 'MYTHIKO_API_REQUEST',
          route: '/api/customize-room',
          appVersion: '1.2.3',
        }),
      );
    });

    it('logs unknown appVersion when x-app-version header is absent on /api/customize-room', async () => {
      const req = new Request('https://mythiko.dev/api/customize-room', { method: 'POST' });
      await worker.fetch(req, makeEnv({ SUPABASE_URL: '   ' }));
      expect(mocks.verifySupabaseJwt).not.toHaveBeenCalled();
      expect(console.info).toHaveBeenCalledWith(
        JSON.stringify({
          type: 'MYTHIKO_API_REQUEST',
          route: '/api/customize-room',
          appVersion: 'unknown',
        }),
      );
    });

    it('serves static assets with isHtmlDocument=true only for text/html responses', async () => {
      const htmlEnv = makeEnv({ ALLOW_LOCAL_TEST_URLS: 'true' });
      const htmlReq = new Request('https://mythiko.dev/');
      await worker.fetch(htmlReq, htmlEnv);
      expect(mocks.applySecurityHeaders).toHaveBeenCalledWith(expect.any(Response), true, {
        allowLocalTestUrls: true,
      });

      mocks.applySecurityHeaders.mockClear();
      const jsEnv = makeEnv({
        ASSETS: {
          fetch: vi.fn<(req: Request) => Promise<Response>>(
            async () => new Response('console.log(1)', { headers: { 'content-type': 'text/javascript' } }),
          ),
        },
      });
      await worker.fetch(new Request('https://mythiko.dev/app.js'), jsEnv);
      expect(mocks.applySecurityHeaders).toHaveBeenCalledWith(expect.any(Response), false, {
        allowLocalTestUrls: false,
      });

      mocks.applySecurityHeaders.mockClear();
      const noCtEnv = makeEnv({
        ASSETS: {
          fetch: vi.fn<(req: Request) => Promise<Response>>(async () => new Response('raw')),
        },
      });
      await worker.fetch(new Request('https://mythiko.dev/raw'), noCtEnv);
      expect(mocks.applySecurityHeaders).toHaveBeenCalledWith(expect.any(Response), false, {
        allowLocalTestUrls: false,
      });
    });
  });

  describe('default.scheduled', () => {
    it('passes digest task to ctx.waitUntil when ctx is provided', async () => {
      const waitUntil = vi.fn<(p: Promise<unknown>) => void>();
      const env = makeEnv();
      await worker.scheduled({ cron: '0 8 * * 1' }, env, { waitUntil });
      expect(mocks.runWeeklyDigest).toHaveBeenCalledWith(env);
      expect(waitUntil).toHaveBeenCalledTimes(1);
    });

    it('awaits digest task when ctx is omitted', async () => {
      const env = makeEnv();
      await worker.scheduled({}, env);
      expect(mocks.runWeeklyDigest).toHaveBeenCalledWith(env);
    });
  });
});
