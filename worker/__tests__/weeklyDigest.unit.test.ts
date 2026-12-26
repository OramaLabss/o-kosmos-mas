import { afterEach, describe, expect, it, vi } from 'vitest';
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
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('formats Slack, Discord, and generic webhook payloads cleanly', () => {
    const slack = buildWeeklyDigestWebhookBody(
      'https://hooks.slack.com/services/T1/B1/X',
      SAMPLE_METRICS,
    );
    expect(typeof slack.text).toBe('string');
    expect(String(slack.text)).toContain('Weekly Pulse');
    expect(String(slack.text)).toContain('`12` / `28`');
    expect(String(slack.text)).toContain('greek_letter_builder');

    const discord = buildWeeklyDigestWebhookBody(
      'https://discord.com/api/webhooks/123/abc',
      SAMPLE_METRICS,
    );
    expect(discord.username).toBe('Mythiko Chorio Weekly Pulse');
    expect(Array.isArray(discord.embeds)).toBe(true);

    const generic = buildWeeklyDigestWebhookBody(
      'https://example.com/digest',
      SAMPLE_METRICS,
    );
    expect(generic.type).toBe('MYTHIKO_WEEKLY_DIGEST');
    expect(generic.activePlayers7d).toBe(12);
  });

  it('fetches metrics via service_role RPC and posts digest to Slack webhook', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const fakeFetch = vi.fn<typeof fetch>(async (url) => {
      if (String(url).includes('/rest/v1/rpc/worker_get_weekly_digest')) {
        return new Response(JSON.stringify(SAMPLE_METRICS), { status: 200 });
      }
      return new Response('ok', { status: 200 });
    });

    const result = await runWeeklyDigest(
      {
        SUPABASE_URL: 'https://fygvirgwprbizozmuvie.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'eyJ_service_role_test',
        ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X',
      },
      fakeFetch,
    );

    expect(result.sent).toBe(true);
    expect(result.metrics?.activePlayers7d).toBe(12);
    expect(fakeFetch).toHaveBeenCalledTimes(2);
    expect(String(fakeFetch.mock.calls[0]?.[0])).toBe(
      'https://fygvirgwprbizozmuvie.supabase.co/rest/v1/rpc/worker_get_weekly_digest',
    );
    const legacyHeaders = fakeFetch.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(legacyHeaders.apikey).toBe('eyJ_service_role_test');
    expect(legacyHeaders.Authorization).toBe('Bearer eyJ_service_role_test');
    expect(String(fakeFetch.mock.calls[1]?.[0])).toBe(
      'https://hooks.slack.com/services/T1/B1/X',
    );
  });

  it('sends new sb_secret_ keys via apikey header only (no Bearer header)', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const fakeFetch = vi.fn<typeof fetch>(async (url) => {
      if (String(url).includes('/rest/v1/rpc/worker_get_weekly_digest')) {
        return new Response(JSON.stringify(SAMPLE_METRICS), { status: 200 });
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
    const headers = fakeFetch.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(headers.apikey).toBe('sb_secret_test_12345');
    expect(headers.Authorization).toBeUndefined();
  });

  it('skips cleanly when credentials or webhook are missing or invalid', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fakeFetch = vi.fn<typeof fetch>();

    const noWebhook = await runWeeklyDigest(
      {
        SUPABASE_URL: 'https://fygvirgwprbizozmuvie.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'key',
      },
      fakeFetch,
    );
    expect(noWebhook.sent).toBe(false);
    expect(noWebhook.reason).toBe('missing_or_invalid_webhook');

    const noSupabase = await runWeeklyDigest(
      {
        ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X',
      },
      fakeFetch,
    );
    expect(noSupabase.sent).toBe(false);
    expect(noSupabase.reason).toBe('missing_supabase_credentials');
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  it('rejects http://127.0.0.1:* by default and permits it only when ALLOW_LOCAL_TEST_URLS=true', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const fakeFetch = vi.fn<typeof fetch>(async (url) => {
      if (String(url).includes('/rest/v1/rpc/worker_get_weekly_digest')) {
        return new Response(JSON.stringify(SAMPLE_METRICS), { status: 200 });
      }
      return new Response('{"ok":true}', { status: 200 });
    });

    const blockedByDefault = await runWeeklyDigest(
      {
        SUPABASE_URL: 'http://127.0.0.1:54321',
        SUPABASE_SERVICE_ROLE_KEY: 'eyJ_local_service_role',
        ALERT_WEBHOOK_URL: 'http://127.0.0.1:4199/slack-webhook',
      },
      fakeFetch,
    );
    expect(blockedByDefault.sent).toBe(false);
    expect(fakeFetch).not.toHaveBeenCalled();

    const allowedForLocalHarness = await runWeeklyDigest(
      {
        ALLOW_LOCAL_TEST_URLS: 'true',
        SUPABASE_URL: 'http://127.0.0.1:54321',
        SUPABASE_SERVICE_ROLE_KEY: 'eyJ_local_service_role',
        ALERT_WEBHOOK_URL: 'http://127.0.0.1:4199/slack-webhook',
      },
      fakeFetch,
    );
    expect(allowedForLocalHarness.sent).toBe(true);
    expect(fakeFetch).toHaveBeenCalledTimes(2);
  });
});
