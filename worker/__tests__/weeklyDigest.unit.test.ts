import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { isValidHttpsWebhookUrlMock } = vi.hoisted(() => ({
  isValidHttpsWebhookUrlMock: vi.fn<(url: string, allowLocal?: boolean) => boolean>(),
}));

vi.mock('../alertDispatch', () => ({
  isValidHttpsWebhookUrl: isValidHttpsWebhookUrlMock,
}));

import {
  buildWeeklyDigestWebhookBody,
  runWeeklyDigest,
  type WeeklyDigestMetrics,
} from '../weeklyDigest';

const SAMPLE_METRICS: WeeklyDigestMetrics = {
  ok: true,
  generatedAt: '2026-12-27T18:00:00.000Z',
  windowDays: 7,
  totalPlayers: 28,
  activePlayers7d: 12,
  newSignups7d: 3,
  nonReturning7d: 5,
  gamesPlayed7d: 47,
  topGame7d: 'greek_letter_builder',
  topGamePlays7d: 19,
  openErrors: 0,
  newErrors7d: 1,
};

describe('worker/weeklyDigest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isValidHttpsWebhookUrlMock.mockReturnValue(true);
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('buildWeeklyDigestWebhookBody', () => {
    it('formats Slack payloads with active top game and zero/non-zero openErrors', () => {
      const okSlack = buildWeeklyDigestWebhookBody(
        'https://hooks.slack.com/services/T1/B1/X',
        SAMPLE_METRICS,
      );
      expect(String(okSlack.text)).toContain('Weekly Pulse');
      expect(String(okSlack.text)).toContain('`12` / `28`');
      expect(String(okSlack.text)).toContain('`greek_letter_builder` (19 plays)');
      expect(String(okSlack.text)).toContain('✅');

      const warnSlack = buildWeeklyDigestWebhookBody('https://hooks.slack.com/services/T1/B1/X', {
        ...SAMPLE_METRICS,
        topGame7d: null,
        topGamePlays7d: 0,
        openErrors: 3,
      });
      expect(String(warnSlack.text)).toContain('Top game: None yet');
      expect(String(warnSlack.text)).toContain('⚠️');
    });

    it('formats Discord payloads for discord.com and discordapp.com with error/zero-play variants', () => {
      const discordOk = buildWeeklyDigestWebhookBody(
        'https://discord.com/api/webhooks/123/abc',
        SAMPLE_METRICS,
      );
      expect(discordOk.username).toBe('Mythiko Chorio Weekly Pulse');
      const okEmbed = (discordOk.embeds as Array<Record<string, unknown>>)[0];
      expect(okEmbed.color).toBe(0x0b4f9c);
      expect(okEmbed.timestamp).toBe('2026-12-27T18:00:00.000Z');

      const discordWarn = buildWeeklyDigestWebhookBody(
        'https://discordapp.com/api/webhooks/123/abc',
        {
          ...SAMPLE_METRICS,
          generatedAt: undefined,
          topGame7d: 'memory_match',
          topGamePlays7d: 0,
          openErrors: 2,
        },
      );
      const warnEmbed = (discordWarn.embeds as Array<Record<string, unknown>>)[0];
      expect(warnEmbed.color).toBe(0xd97706);
      expect(typeof warnEmbed.timestamp).toBe('string');
      const fields = warnEmbed.fields as Array<{ name: string; value: string }>;
      expect(fields.find((f) => f.name === 'Top Game')?.value).toBe('None yet');
    });

    it('falls back to generic JSON payload for unknown hosts and malformed URLs', () => {
      const generic = buildWeeklyDigestWebhookBody('https://example.com/digest', SAMPLE_METRICS);
      expect(generic.type).toBe('MYTHIKO_WEEKLY_DIGEST');
      expect(generic.activePlayers7d).toBe(12);

      const malformed = buildWeeklyDigestWebhookBody('not-a-valid-url', SAMPLE_METRICS);
      expect(malformed.type).toBe('MYTHIKO_WEEKLY_DIGEST');
    });
  });

  describe('runWeeklyDigest', () => {
    it('fetches metrics via legacy service_role JWT and posts digest to Slack', async () => {
      const fakeFetch = vi.fn<typeof fetch>(async (url) => {
        if (String(url).includes('/rest/v1/rpc/worker_get_weekly_digest')) {
          return new Response(JSON.stringify(SAMPLE_METRICS), { status: 200 });
        }
        return new Response('ok', { status: 200 });
      });

      const result = await runWeeklyDigest(
        {
          SUPABASE_URL: 'https://fygvirgwprbizozmuvie.supabase.co///',
          SUPABASE_SERVICE_ROLE_KEY: 'eyJ_service_role_test',
          ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X',
        },
        fakeFetch,
      );

      expect(result.sent).toBe(true);
      expect(result.metrics?.activePlayers7d).toBe(12);
      expect(String(fakeFetch.mock.calls[0]?.[0])).toBe(
        'https://fygvirgwprbizozmuvie.supabase.co/rest/v1/rpc/worker_get_weekly_digest',
      );
      const headers = fakeFetch.mock.calls[0]?.[1]?.headers as Record<string, string>;
      expect(headers.apikey).toBe('eyJ_service_role_test');
      expect(headers.Authorization).toBe('Bearer eyJ_service_role_test');
    });

    it('sends sb_secret_ keys via apikey header only (no Bearer header)', async () => {
      const fakeFetch = vi.fn<typeof fetch>(async (url) => {
        if (String(url).includes('/rest/v1/rpc/worker_get_weekly_digest')) {
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }
        return new Response('ok', { status: 200 });
      });

      const result = await runWeeklyDigest(
        {
          SUPABASE_URL: 'https://fygvirgwprbizozmuvie.supabase.co',
          SUPABASE_SECRET_KEY: 'sb_secret_test_12345',
          ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X',
        },
        fakeFetch,
      );

      expect(result.sent).toBe(true);
      expect(result.metrics).toMatchObject({
        ok: true,
        windowDays: 7,
        totalPlayers: 0,
        activePlayers7d: 0,
        newSignups7d: 0,
        nonReturning7d: 0,
        gamesPlayed7d: 0,
        topGame7d: null,
        topGamePlays7d: 0,
        openErrors: 0,
        newErrors7d: 0,
      });
      const headers = fakeFetch.mock.calls[0]?.[1]?.headers as Record<string, string>;
      expect(headers.apikey).toBe('sb_secret_test_12345');
      expect(headers.Authorization).toBeUndefined();
    });

    it('skips cleanly when webhook or Supabase credentials fail validation', async () => {
      const fakeFetch = vi.fn<typeof fetch>();

      isValidHttpsWebhookUrlMock.mockReturnValueOnce(false);
      const noWebhook = await runWeeklyDigest(
        {
          SUPABASE_URL: 'https://proj.supabase.co',
          SUPABASE_SERVICE_ROLE_KEY: 'key',
        },
        fakeFetch,
      );
      expect(noWebhook).toEqual({ sent: false, reason: 'missing_or_invalid_webhook' });

      isValidHttpsWebhookUrlMock.mockReturnValueOnce(true).mockReturnValueOnce(false);
      const badSupabaseUrl = await runWeeklyDigest(
        {
          SUPABASE_URL: 'http://127.0.0.1:54321',
          SUPABASE_SERVICE_ROLE_KEY: 'key',
          ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X',
        },
        fakeFetch,
      );
      expect(badSupabaseUrl).toEqual({ sent: false, reason: 'missing_supabase_credentials' });

      const noKey = await runWeeklyDigest(
        {
          SUPABASE_URL: 'https://proj.supabase.co',
          ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X',
        },
        fakeFetch,
      );
      expect(noKey).toEqual({ sent: false, reason: 'missing_supabase_credentials' });
      expect(fakeFetch).not.toHaveBeenCalled();
    });

    it('passes ALLOW_LOCAL_TEST_URLS flag to isValidHttpsWebhookUrl', async () => {
      const fakeFetch = vi.fn<typeof fetch>(async (url) => {
        if (String(url).includes('/rest/v1/rpc/worker_get_weekly_digest')) {
          return new Response(JSON.stringify(SAMPLE_METRICS), { status: 200 });
        }
        return new Response('ok', { status: 200 });
      });

      await runWeeklyDigest(
        {
          ALLOW_LOCAL_TEST_URLS: 'true',
          SUPABASE_URL: 'http://127.0.0.1:54321',
          SUPABASE_SERVICE_ROLE_KEY: 'eyJ_local',
          ALERT_WEBHOOK_URL: 'http://127.0.0.1:4199/hook',
        },
        fakeFetch,
      );

      expect(isValidHttpsWebhookUrlMock).toHaveBeenCalledWith('http://127.0.0.1:4199/hook', true);
      expect(isValidHttpsWebhookUrlMock).toHaveBeenCalledWith('http://127.0.0.1:54321', true);
    });

    it('handles RPC HTTP errors, ok:false payloads, and network failures', async () => {
      const env = {
        SUPABASE_URL: 'https://proj.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'eyJ_key',
        ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X',
      };

      const httpErr = vi.fn<typeof fetch>(async () => new Response('boom', { status: 503 }));
      expect(await runWeeklyDigest(env, httpErr)).toEqual({ sent: false, reason: 'rpc_http_503' });

      const notOk = vi.fn<typeof fetch>(
        async () => new Response(JSON.stringify({ ok: false }), { status: 200 }),
      );
      expect(await runWeeklyDigest(env, notOk)).toEqual({ sent: false, reason: 'rpc_not_ok' });

      const netErr = vi.fn<typeof fetch>(async () => {
        throw new Error('ECONNRESET');
      });
      expect(await runWeeklyDigest(env, netErr)).toEqual({
        sent: false,
        reason: 'rpc_network_error',
      });
    });

    it('handles webhook HTTP errors and network failures while preserving metrics', async () => {
      const env = {
        SUPABASE_URL: 'https://proj.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'eyJ_key',
        ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X',
      };

      const webhook502 = vi.fn<typeof fetch>(async (url) =>
        String(url).includes('rpc')
          ? new Response(JSON.stringify(SAMPLE_METRICS), { status: 200 })
          : new Response('bad gateway', { status: 502 }),
      );
      const httpRes = await runWeeklyDigest(env, webhook502);
      expect(httpRes.sent).toBe(false);
      expect(httpRes.reason).toBe('webhook_http_502');
      expect(httpRes.metrics?.totalPlayers).toBe(28);

      const webhookNet = vi.fn<typeof fetch>(async (url) => {
        if (String(url).includes('rpc')) {
          return new Response(JSON.stringify(SAMPLE_METRICS), { status: 200 });
        }
        throw new Error('socket hang up');
      });
      const netRes = await runWeeklyDigest(env, webhookNet);
      expect(netRes.sent).toBe(false);
      expect(netRes.reason).toBe('webhook_network_error');
      expect(netRes.metrics?.totalPlayers).toBe(28);
    });

    it('tolerates unavailable AbortSignal.timeout', async () => {
      const originalTimeout = AbortSignal.timeout;
      Object.defineProperty(AbortSignal, 'timeout', {
        value: undefined,
        configurable: true,
        writable: true,
      });
      try {
        const fakeFetch = vi.fn<typeof fetch>(async (url) =>
          String(url).includes('rpc')
            ? new Response(JSON.stringify(SAMPLE_METRICS), { status: 200 })
            : new Response('ok', { status: 200 }),
        );
        const res = await runWeeklyDigest(
          {
            SUPABASE_URL: 'https://proj.supabase.co',
            SUPABASE_SERVICE_ROLE_KEY: 'eyJ_key',
            ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X',
          },
          fakeFetch,
        );
        expect(res.sent).toBe(true);
        expect(fakeFetch.mock.calls[0]?.[1]?.signal).toBeUndefined();
      } finally {
        Object.defineProperty(AbortSignal, 'timeout', {
          value: originalTimeout,
          configurable: true,
          writable: true,
        });
      }
    });
  });
});
