import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildWebhookAlertBody,
  dispatchErrorAlerts,
  isValidHttpsWebhookUrl,
  isValidTelegramBotToken,
  resetAlertDispatchStateForTests,
  type NormalizedErrorAlert,
} from '../alertDispatch';
import { resetWorkerRateLimitsForTests } from '../security';

const SAMPLE_ALERT: NormalizedErrorAlert = {
  action: 'react_error_boundary',
  errorMessage: 'Chunk load failed on /kid/home',
  errorCode: 'CHUNK_ERR',
  severity: 'critical',
  route: '/kid/home',
  userRole: 'parent',
  appVersion: 'c356faf9-abc',
  displayMode: 'standalone',
  contextStr: '{"appVersion":"c356faf9-abc","displayMode":"standalone"}',
  timestamp: '2026-12-26T17:00:00.000Z',
};

const VALID_TG_TOKEN = '123456789:ABCdefGHIjklMNOpqrSTUvwxYZ_1234';

describe('worker/alertDispatch', () => {
  afterEach(() => {
    resetAlertDispatchStateForTests();
    resetWorkerRateLimitsForTests();
    vi.restoreAllMocks();
  });

  it('validates HTTPS webhook URLs strictly and rejects private/loopback/credential URLs', () => {
    expect(isValidHttpsWebhookUrl('https://hooks.slack.com/services/T00/B00/XXX')).toBe(true);
    expect(isValidHttpsWebhookUrl('https://discord.com/api/webhooks/123/abc')).toBe(true);
    expect(isValidHttpsWebhookUrl('http://insecure.example.com/hook')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://localhost/hook')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://127.0.0.1/hook')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://192.168.1.5/hook')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://169.254.169.254/latest/meta-data')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://user:pass@hooks.slack.com/services/a/b/c')).toBe(false);
    expect(isValidHttpsWebhookUrl('javascript:alert(1)')).toBe(false);
    expect(isValidHttpsWebhookUrl('')).toBe(false);

    // Local test loopback URLs are rejected by default and ONLY permitted when allowLocalTestUrls=true
    expect(isValidHttpsWebhookUrl('http://127.0.0.1:4199/slack-webhook')).toBe(false);
    expect(isValidHttpsWebhookUrl('http://127.0.0.1:4199/slack-webhook', true)).toBe(true);
    expect(isValidHttpsWebhookUrl('http://localhost:4199/slack-webhook', true)).toBe(false);
    expect(isValidHttpsWebhookUrl('http://169.254.169.254/latest', true)).toBe(false);
    expect(isValidHttpsWebhookUrl('http://user:pass@127.0.0.1:4199/slack-webhook', true)).toBe(false);
  });

  it('validates Telegram bot tokens without encoding the literal colon', () => {
    expect(isValidTelegramBotToken(VALID_TG_TOKEN)).toBe(true);
    expect(isValidTelegramBotToken('not-a-valid-token')).toBe(false);
    expect(isValidTelegramBotToken('123:short')).toBe(false);
  });

  it('formats Discord, Slack, and generic webhook payloads cleanly by hostname', () => {
    const discord = buildWebhookAlertBody('https://discord.com/api/webhooks/123/abc', SAMPLE_ALERT);
    expect(discord.username).toBe('Mythiko Chorio Alerts');
    expect(Array.isArray(discord.embeds)).toBe(true);

    const slack = buildWebhookAlertBody('https://hooks.slack.com/services/T1/B1/X', SAMPLE_ALERT);
    expect(typeof slack.text).toBe('string');
    expect(String(slack.text)).toContain('c356faf9-abc');
    expect(String(slack.text)).toContain('standalone');

    // Non-Slack host containing hooks.slack.com in query falls back to generic JSON
    const generic = buildWebhookAlertBody(
      'https://example.com/alerts?ref=hooks.slack.com',
      SAMPLE_ALERT,
    );
    expect(generic.type).toBe('MYTHIKO_APP_ERROR');
    expect(generic.appVersion).toBe('c356faf9-abc');
  });

  it('dispatches to Resend, Webhook, and Telegram with exact URLs (literal colon) and deduplicates within cooldown', async () => {
    const fakeFetch = vi.fn<typeof fetch>(async () => new Response('{"ok":true}', { status: 200 }));
    const env = {
      RESEND_API_KEY: 're_test_123',
      ALERT_EMAIL: 'owner@example.com',
      ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X',
      TELEGRAM_BOT_TOKEN: VALID_TG_TOKEN,
      TELEGRAM_CHAT_ID: '999999',
    };

    const first = await dispatchErrorAlerts(SAMPLE_ALERT, env, fakeFetch);
    expect(first.sentChannels).toEqual(['resend', 'webhook', 'telegram']);
    expect(fakeFetch).toHaveBeenCalledTimes(3);

    const urls = fakeFetch.mock.calls.map((c) => String(c[0]));
    expect(urls[0]).toBe('https://api.resend.com/emails');
    expect(urls[1]).toBe('https://hooks.slack.com/services/T1/B1/X');
    expect(urls[2]).toBe(`https://api.telegram.org/bot${VALID_TG_TOKEN}/sendMessage`);
    expect(urls[2]).not.toContain('%3A');

    // Identical error within 5-minute cooldown is deduplicated
    const second = await dispatchErrorAlerts(SAMPLE_ALERT, env, fakeFetch);
    expect(second.sentChannels).toEqual([]);
    expect(fakeFetch).toHaveBeenCalledTimes(3);
  });

  it('handles partial channel failures cleanly and does not lock cooldown when all channels fail', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const env = {
      RESEND_API_KEY: 're_test_123',
      ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X',
    };

    // Both fail -> sentChannels empty -> retry is NOT suppressed by cooldown
    const failFetch = vi.fn<typeof fetch>(async () => new Response('err', { status: 500 }));
    const failedRes = await dispatchErrorAlerts(SAMPLE_ALERT, env, failFetch);
    expect(failedRes.sentChannels).toEqual([]);

    // Partial success: Resend 500, Webhook 200 -> reports ['webhook'] and activates cooldown
    const partialFetch = vi.fn<typeof fetch>(async (url) =>
      String(url).includes('resend')
        ? new Response('err', { status: 500 })
        : new Response('ok', { status: 200 }),
    );
    const partialRes = await dispatchErrorAlerts(SAMPLE_ALERT, env, partialFetch);
    expect(partialRes.sentChannels).toEqual(['webhook']);
  });

  it('enforces global rate limit cap across distinct error signatures', async () => {
    const fakeFetch = vi.fn<typeof fetch>(async () => new Response('ok', { status: 200 }));
    const env = { ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X' };

    for (let i = 0; i < 10; i += 1) {
      const res = await dispatchErrorAlerts(
        { ...SAMPLE_ALERT, errorMessage: `Unique error ${i}` },
        env,
        fakeFetch,
      );
      expect(res.sentChannels).toEqual(['webhook']);
    }

    const eleventh = await dispatchErrorAlerts(
      { ...SAMPLE_ALERT, errorMessage: 'Unique error 11' },
      env,
      fakeFetch,
    );
    expect(eleventh.sentChannels).toEqual([]);
    expect(fakeFetch).toHaveBeenCalledTimes(10);
  });

  it('skips non-alertable warning severity and gracefully ignores missing secrets', async () => {
    const fakeFetch = vi.fn<typeof fetch>(async () => new Response('ok', { status: 200 }));

    const warnRes = await dispatchErrorAlerts(
      { ...SAMPLE_ALERT, severity: 'warning' },
      { RESEND_API_KEY: 're_test_123' },
      fakeFetch,
    );
    expect(warnRes.sentChannels).toEqual([]);
    expect(fakeFetch).not.toHaveBeenCalled();

    const emptyEnvRes = await dispatchErrorAlerts(SAMPLE_ALERT, {}, fakeFetch);
    expect(emptyEnvRes.sentChannels).toEqual([]);
    expect(fakeFetch).not.toHaveBeenCalled();
  });
});
