import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { checkRateLimitMock } = vi.hoisted(() => ({
  checkRateLimitMock: vi.fn<
    (bucketKey: string, maxRequests: number, windowMs: number, now?: number) => boolean
  >(),
}));

vi.mock('../security', () => ({
  checkRateLimit: checkRateLimitMock,
}));

import {
  buildWebhookAlertBody,
  dispatchErrorAlerts,
  isLocalLoopbackTestUrl,
  isValidHttpsWebhookUrl,
  isValidTelegramBotToken,
  resetAlertDispatchStateForTests,
  type NormalizedErrorAlert,
} from '../alertDispatch';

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
  beforeEach(() => {
    vi.clearAllMocks();
    checkRateLimitMock.mockReturnValue(true);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    resetAlertDispatchStateForTests();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('validates local loopback test URLs strictly', () => {
    expect(isLocalLoopbackTestUrl('http://127.0.0.1:4199/hook')).toBe(true);
    expect(isLocalLoopbackTestUrl('https://127.0.0.1:4199/hook')).toBe(false);
    expect(isLocalLoopbackTestUrl('http://localhost:4199/hook')).toBe(false);
    expect(isLocalLoopbackTestUrl('http://user:pass@127.0.0.1:4199/hook')).toBe(false);
    expect(isLocalLoopbackTestUrl('not-a-url')).toBe(false);
  });

  it('validates HTTPS webhook URLs strictly and rejects private/loopback/credential URLs', () => {
    expect(isValidHttpsWebhookUrl('https://hooks.slack.com/services/T00/B00/XXX')).toBe(true);
    expect(isValidHttpsWebhookUrl('https://discord.com/api/webhooks/123/abc')).toBe(true);
    expect(isValidHttpsWebhookUrl('http://insecure.example.com/hook')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://localhost/hook')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://127.0.0.1/hook')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://10.0.0.5/hook')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://172.16.0.1/hook')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://172.31.255.254/hook')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://192.168.1.5/hook')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://169.254.169.254/latest/meta-data')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://[::1]/hook')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://0.0.0.0/hook')).toBe(false);
    expect(isValidHttpsWebhookUrl('https://user:pass@hooks.slack.com/services/a/b/c')).toBe(false);
    expect(isValidHttpsWebhookUrl('javascript:alert(1)')).toBe(false);
    expect(isValidHttpsWebhookUrl('')).toBe(false);

    expect(isValidHttpsWebhookUrl('http://127.0.0.1:4199/slack-webhook')).toBe(false);
    expect(isValidHttpsWebhookUrl('http://127.0.0.1:4199/slack-webhook', true)).toBe(true);
    expect(isValidHttpsWebhookUrl('http://localhost:4199/slack-webhook', true)).toBe(false);
    expect(isValidHttpsWebhookUrl('http://169.254.169.254/latest', true)).toBe(false);
    expect(isValidHttpsWebhookUrl('http://user:pass@127.0.0.1:4199/slack-webhook', true)).toBe(false);
  });

  it('validates Telegram bot tokens without encoding the literal colon', () => {
    expect(isValidTelegramBotToken(VALID_TG_TOKEN)).toBe(true);
    expect(isValidTelegramBotToken(`  ${VALID_TG_TOKEN}  `)).toBe(true);
    expect(isValidTelegramBotToken('not-a-valid-token')).toBe(false);
    expect(isValidTelegramBotToken('123:short')).toBe(false);
  });

  it('formats Discord, Slack, and generic webhook payloads including fallbacks and malformed URLs', () => {
    const discordCrit = buildWebhookAlertBody(
      'https://discord.com/api/webhooks/123/abc',
      SAMPLE_ALERT,
    );
    expect(discordCrit.username).toBe('Mythiko Chorio Alerts');
    const critEmbed = (discordCrit.embeds as Array<Record<string, unknown>>)[0];
    expect(critEmbed.color).toBe(0xb91c1c);

    const discordErr = buildWebhookAlertBody('https://discordapp.com/api/webhooks/123/abc', {
      ...SAMPLE_ALERT,
      severity: 'error',
      errorCode: null,
      errorMessage: '',
      route: '',
      userRole: '',
      appVersion: '',
      displayMode: '',
    });
    const errEmbed = (discordErr.embeds as Array<Record<string, unknown>>)[0];
    expect(errEmbed.color).toBe(0xd97706);
    expect(errEmbed.description).toBe('Unknown error');
    expect(errEmbed.fields).toEqual([
      { name: 'Route', value: '—', inline: true },
      { name: 'Role', value: '—', inline: true },
      { name: 'Build', value: 'unknown (browser)', inline: true },
    ]);

    const slack = buildWebhookAlertBody('https://hooks.slack.com/services/T1/B1/X', {
      ...SAMPLE_ALERT,
      route: '',
      userRole: '',
      appVersion: '',
      displayMode: '',
      errorMessage: '',
      errorCode: null,
    });
    expect(String(slack.text)).toContain('Route: `/` | Role: `unknown`');
    expect(String(slack.text)).toContain('Build: `unknown` (browser)');
    expect(String(slack.text)).toContain('Message: Unknown error');

    const generic = buildWebhookAlertBody(
      'https://example.com/alerts?ref=hooks.slack.com',
      SAMPLE_ALERT,
    );
    expect(generic.type).toBe('MYTHIKO_APP_ERROR');
    expect(generic.appVersion).toBe('c356faf9-abc');

    const malformed = buildWebhookAlertBody('not a valid url', SAMPLE_ALERT);
    expect(malformed.type).toBe('MYTHIKO_APP_ERROR');
  });

  it('dispatches to Resend, Webhook, and Telegram with HTML escaping and deduplicates within cooldown', async () => {
    const fakeFetch = vi.fn<typeof fetch>(async () => new Response('{"ok":true}', { status: 200 }));
    const env = {
      RESEND_API_KEY: 're_test_123',
      ALERT_EMAIL: 'owner@example.com',
      ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X',
      TELEGRAM_BOT_TOKEN: VALID_TG_TOKEN,
      TELEGRAM_CHAT_ID: '999999',
    };
    const xssAlert: NormalizedErrorAlert = {
      ...SAMPLE_ALERT,
      action: 'load_<script>&"boom"',
      errorMessage: '<img src=x onerror="alert(1)"> & more',
      errorCode: null,
    };

    const first = await dispatchErrorAlerts(xssAlert, env, fakeFetch);
    expect(first.sentChannels).toEqual(['resend', 'webhook', 'telegram']);
    expect(fakeFetch).toHaveBeenCalledTimes(3);

    const urls = fakeFetch.mock.calls.map((c) => String(c[0]));
    expect(urls[0]).toBe('https://api.resend.com/emails');
    expect(urls[1]).toBe('https://hooks.slack.com/services/T1/B1/X');
    expect(urls[2]).toBe(`https://api.telegram.org/bot${VALID_TG_TOKEN}/sendMessage`);
    expect(urls[2]).not.toContain('%3A');

    const resendBody = JSON.parse(String(fakeFetch.mock.calls[0]?.[1]?.body)) as {
      subject: string;
      html: string;
      to: string[];
    };
    expect(resendBody.to).toEqual(['owner@example.com']);
    expect(resendBody.subject).toBe('[Mythiko Chorio CRITICAL] load_<script>&"boom"');
    expect(resendBody.html).toContain('&lt;script&gt;&amp;&quot;boom&quot;');
    expect(resendBody.html).toContain('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
    expect(resendBody.html).toContain('—');

    const second = await dispatchErrorAlerts(xssAlert, env, fakeFetch);
    expect(second.sentChannels).toEqual([]);
    expect(fakeFetch).toHaveBeenCalledTimes(3);
  });

  it('uses default ALERT_EMAIL and permits loopback RESEND_API_BASE_URL only when ALLOW_LOCAL_TEST_URLS=true', async () => {
    const fakeFetch = vi.fn<typeof fetch>(async () => new Response('ok', { status: 200 }));

    await dispatchErrorAlerts(
      { ...SAMPLE_ALERT, errorMessage: 'local-resend-test' },
      {
        ALLOW_LOCAL_TEST_URLS: 'true',
        RESEND_API_KEY: 're_test_123',
        RESEND_API_BASE_URL: 'http://127.0.0.1:4199/resend///',
      },
      fakeFetch,
    );
    expect(String(fakeFetch.mock.calls[0]?.[0])).toBe('http://127.0.0.1:4199/resend/emails');
    const body = JSON.parse(String(fakeFetch.mock.calls[0]?.[1]?.body)) as { to: string[] };
    expect(body.to).toEqual(['anthony.ladas@oramadigital.dev']);

    await dispatchErrorAlerts(
      { ...SAMPLE_ALERT, errorMessage: 'prod-resend-blocks-loopback' },
      {
        ALLOW_LOCAL_TEST_URLS: 'false',
        RESEND_API_KEY: 're_test_123',
        RESEND_API_BASE_URL: 'http://127.0.0.1:4199/resend',
      },
      fakeFetch,
    );
    expect(String(fakeFetch.mock.calls[1]?.[0])).toBe('https://api.resend.com/emails');
  });

  it('handles HTTP errors and network rejections across Resend, Webhook, and Telegram', async () => {
    const env = {
      RESEND_API_KEY: 're_test_123',
      ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X',
      TELEGRAM_BOT_TOKEN: VALID_TG_TOKEN,
      TELEGRAM_CHAT_ID: '999999',
    };

    const httpFailFetch = vi.fn<typeof fetch>(async () => new Response('err', { status: 500 }));
    const httpRes = await dispatchErrorAlerts(SAMPLE_ALERT, env, httpFailFetch);
    expect(httpRes.sentChannels).toEqual([]);
    expect(console.warn).toHaveBeenCalledTimes(3);

    vi.mocked(console.warn).mockClear();
    const netFailFetch = vi.fn<typeof fetch>(async () => {
      throw new Error('timeout');
    });
    const netRes = await dispatchErrorAlerts(SAMPLE_ALERT, env, netFailFetch);
    expect(netRes.sentChannels).toEqual([]);
    expect(console.warn).toHaveBeenCalledTimes(3);

    const partialFetch = vi.fn<typeof fetch>(async (url) =>
      String(url).includes('resend')
        ? new Response('err', { status: 500 })
        : new Response('ok', { status: 200 }),
    );
    const partialRes = await dispatchErrorAlerts(SAMPLE_ALERT, env, partialFetch);
    expect(partialRes.sentChannels).toEqual(['webhook', 'telegram']);
  });

  it('handles unavailable AbortSignal.timeout gracefully', async () => {
    const originalTimeout = AbortSignal.timeout;
    Object.defineProperty(AbortSignal, 'timeout', {
      value: undefined,
      configurable: true,
      writable: true,
    });
    try {
      const fakeFetch = vi.fn<typeof fetch>(async () => new Response('ok', { status: 200 }));
      const res = await dispatchErrorAlerts(
        SAMPLE_ALERT,
        { ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X' },
        fakeFetch,
      );
      expect(res.sentChannels).toEqual(['webhook']);
      expect(fakeFetch.mock.calls[0]?.[1]?.signal).toBeUndefined();
    } finally {
      Object.defineProperty(AbortSignal, 'timeout', {
        value: originalTimeout,
        configurable: true,
        writable: true,
      });
    }
  });

  it('respects global rate limiter rejecting alerts', async () => {
    checkRateLimitMock.mockReturnValue(false);
    const fakeFetch = vi.fn<typeof fetch>(async () => new Response('ok', { status: 200 }));
    const res = await dispatchErrorAlerts(
      SAMPLE_ALERT,
      { ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X' },
      fakeFetch,
    );
    expect(res.sentChannels).toEqual([]);
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  it('prunes expired and excess alert signatures when cache exceeds 200 entries', async () => {
    vi.useFakeTimers();
    const start = new Date('2026-12-26T17:00:00.000Z');
    vi.setSystemTime(start);
    const fakeFetch = vi.fn<typeof fetch>(async () => new Response('ok', { status: 200 }));
    const env = { ALERT_WEBHOOK_URL: 'https://hooks.slack.com/services/T1/B1/X' };

    for (let i = 0; i < 205; i += 1) {
      await dispatchErrorAlerts(
        { ...SAMPLE_ALERT, errorMessage: `sig-fresh-${i}` },
        env,
        fakeFetch,
      );
    }
    expect(fakeFetch).toHaveBeenCalledTimes(205);

    // Advance past 5-minute cooldown so expired entries are pruned on next call
    vi.setSystemTime(new Date(start.getTime() + 6 * 60 * 1000));
    await dispatchErrorAlerts(
      { ...SAMPLE_ALERT, errorMessage: 'sig-after-expiry' },
      env,
      fakeFetch,
    );
    expect(fakeFetch).toHaveBeenCalledTimes(206);
  });

  it('skips non-alertable severities and missing/invalid channel configs', async () => {
    const fakeFetch = vi.fn<typeof fetch>(async () => new Response('ok', { status: 200 }));

    const warnRes = await dispatchErrorAlerts(
      { ...SAMPLE_ALERT, severity: 'warning' },
      { RESEND_API_KEY: 're_test_123' },
      fakeFetch,
    );
    expect(warnRes.sentChannels).toEqual([]);

    const emptyEnvRes = await dispatchErrorAlerts(SAMPLE_ALERT, {}, fakeFetch);
    expect(emptyEnvRes.sentChannels).toEqual([]);

    const invalidTgRes = await dispatchErrorAlerts(
      SAMPLE_ALERT,
      { TELEGRAM_BOT_TOKEN: 'bad', TELEGRAM_CHAT_ID: '123' },
      fakeFetch,
    );
    expect(invalidTgRes.sentChannels).toEqual([]);
    expect(fakeFetch).not.toHaveBeenCalled();
  });
});
