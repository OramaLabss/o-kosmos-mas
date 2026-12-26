import { checkRateLimit } from './security';

export interface AlertDispatchEnv {
  RESEND_API_KEY?: string;
  RESEND_API_BASE_URL?: string;
  ALERT_EMAIL?: string;
  ALERT_WEBHOOK_URL?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  ALLOW_LOCAL_TEST_URLS?: string;
}

export interface NormalizedErrorAlert {
  action: string;
  errorMessage: string;
  errorCode: string | null;
  severity: string;
  route: string;
  userRole: string;
  appVersion: string;
  displayMode: string;
  contextStr: string;
  timestamp: string;
}

const recentAlertSignatures = new Map<string, number>();
const ALERT_COOLDOWN_MS = 5 * 60 * 1000; // 5 min per unique error signature per isolate
const MAX_ALERTS_PER_WINDOW = 10;
const MAX_SIGNATURE_CACHE_SIZE = 200;
const OUTBOUND_TIMEOUT_MS = 4_000;
const ADMIN_ERRORS_URL = 'https://mythiko-chorio.oramalabs.dev/admin';
const TELEGRAM_TOKEN_RE = /^\d+:[A-Za-z0-9_-]{20,}$/;

const PRIVATE_HOST_PATTERNS: readonly RegExp[] = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^\[?::1\]?$/,
  /^0\.0\.0\.0$/,
];

function escapeHtml(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pruneExpiredSignatures(now: number): void {
  if (recentAlertSignatures.size <= MAX_SIGNATURE_CACHE_SIZE) return;
  for (const [k, ts] of recentAlertSignatures.entries()) {
    if (now - ts >= ALERT_COOLDOWN_MS) {
      recentAlertSignatures.delete(k);
    }
  }
  if (recentAlertSignatures.size > MAX_SIGNATURE_CACHE_SIZE) {
    const excess = recentAlertSignatures.size - MAX_SIGNATURE_CACHE_SIZE;
    let removed = 0;
    for (const k of recentAlertSignatures.keys()) {
      recentAlertSignatures.delete(k);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function resetAlertDispatchStateForTests(): void {
  recentAlertSignatures.clear();
}

export function isValidTelegramBotToken(token: string): boolean {
  return TELEGRAM_TOKEN_RE.test(token.trim());
}

export function isLocalLoopbackTestUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' || parsed.hostname !== '127.0.0.1') return false;
    if (parsed.username || parsed.password) return false;
    return true;
  } catch {
    return false;
  }
}

export function isValidHttpsWebhookUrl(rawUrl: string, allowLocalTestUrls = false): boolean {
  if (allowLocalTestUrls && isLocalLoopbackTestUrl(rawUrl)) {
    return true;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' || !parsed.hostname) return false;
    if (parsed.username || parsed.password) return false;
    if (PRIVATE_HOST_PATTERNS.some((re) => re.test(parsed.hostname))) return false;
    return true;
  } catch {
    return false;
  }
}

export function buildWebhookAlertBody(
  webhookUrl: string,
  alert: NormalizedErrorAlert,
): Record<string, unknown> {
  const sev = alert.severity.toUpperCase();
  const title = `[Mythiko Chorio ${sev}] ${alert.action}${alert.errorCode ? ` (${alert.errorCode})` : ''}`.slice(
    0,
    256,
  );
  const summaryLines = [
    `*${title}*`,
    `• Route: \`${alert.route || '/'}\` | Role: \`${alert.userRole || 'unknown'}\``,
    `• Build: \`${alert.appVersion || 'unknown'}\` (${alert.displayMode || 'browser'})`,
    `• Message: ${alert.errorMessage || 'Unknown error'}`,
    `• Admin: ${ADMIN_ERRORS_URL}`,
  ];

  let hostname = '';
  let pathname = '';
  try {
    const parsed = new URL(webhookUrl);
    hostname = parsed.hostname.toLowerCase();
    pathname = parsed.pathname.toLowerCase();
  } catch {
    // Fallback to generic JSON payload below
  }

  // Discord webhook format
  if (
    (hostname === 'discord.com' || hostname === 'discordapp.com') &&
    pathname.startsWith('/api/webhooks/')
  ) {
    return {
      username: 'Mythiko Chorio Alerts',
      embeds: [
        {
          title,
          color: alert.severity === 'critical' ? 0xb91c1c : 0xd97706,
          description: (alert.errorMessage || 'Unknown error').slice(0, 1000),
          fields: [
            { name: 'Route', value: alert.route || '—', inline: true },
            { name: 'Role', value: alert.userRole || '—', inline: true },
            {
              name: 'Build',
              value: `${alert.appVersion || 'unknown'} (${alert.displayMode || 'browser'})`,
              inline: true,
            },
          ],
          url: ADMIN_ERRORS_URL,
          timestamp: alert.timestamp,
        },
      ],
    };
  }

  // Slack incoming webhook format
  if (hostname === 'hooks.slack.com') {
    return {
      text: summaryLines.join('\n'),
    };
  }

  // Generic JSON webhook (Zapier, Make, Better Stack, ntfy, etc.)
  return {
    type: 'MYTHIKO_APP_ERROR',
    title,
    adminUrl: ADMIN_ERRORS_URL,
    ...alert,
  };
}

function buildResendEmailHtml(alert: NormalizedErrorAlert): string {
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0B2545;max-width:560px;">
      <h2 style="margin:0 0 8px;color:#B91C1C;">Mythiko Chorio Error Alert (${escapeHtml(alert.severity.toUpperCase())})</h2>
      <p style="margin:0 0 14px;color:#334E6E;">An error was automatically captured in production.</p>
      <table style="width:100%;border-collapse:collapse;font-size:13.5px;">
        <tr><td style="padding:6px 8px;font-weight:700;background:#EDF5FF;width:130px;">Action</td><td style="padding:6px 8px;border:1px solid #BFD8F6;">${escapeHtml(alert.action)}</td></tr>
        <tr><td style="padding:6px 8px;font-weight:700;background:#EDF5FF;">Route</td><td style="padding:6px 8px;border:1px solid #BFD8F6;">${escapeHtml(alert.route)}</td></tr>
        <tr><td style="padding:6px 8px;font-weight:700;background:#EDF5FF;">Build / Mode</td><td style="padding:6px 8px;border:1px solid #BFD8F6;">${escapeHtml(alert.appVersion)} (${escapeHtml(alert.displayMode)})</td></tr>
        <tr><td style="padding:6px 8px;font-weight:700;background:#EDF5FF;">User Role</td><td style="padding:6px 8px;border:1px solid #BFD8F6;">${escapeHtml(alert.userRole)}</td></tr>
        <tr><td style="padding:6px 8px;font-weight:700;background:#EDF5FF;">Error Code</td><td style="padding:6px 8px;border:1px solid #BFD8F6;">${escapeHtml(alert.errorCode ?? '—')}</td></tr>
        <tr><td style="padding:6px 8px;font-weight:700;background:#EDF5FF;">Error Message</td><td style="padding:6px 8px;border:1px solid #BFD8F6;color:#B91C1C;font-weight:600;">${escapeHtml(alert.errorMessage)}</td></tr>
        <tr><td style="padding:6px 8px;font-weight:700;background:#EDF5FF;">Context</td><td style="padding:6px 8px;border:1px solid #BFD8F6;font-family:monospace;font-size:12px;">${escapeHtml(alert.contextStr)}</td></tr>
      </table>
      <p style="margin:16px 0 0;">
        <a href="${ADMIN_ERRORS_URL}" style="display:inline-block;padding:10px 18px;background:#0B4F9C;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:700;">Open Platform Admin → Errors</a>
      </p>
    </div>
  `;
}

function makeTimeoutSignal(): AbortSignal | undefined {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(OUTBOUND_TIMEOUT_MS);
  }
  return undefined;
}

export async function dispatchErrorAlerts(
  alert: NormalizedErrorAlert,
  env: AlertDispatchEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<{ sentChannels: string[] }> {
  if (alert.severity !== 'error' && alert.severity !== 'critical') {
    return { sentChannels: [] };
  }

  const allowLocalTestUrls = env.ALLOW_LOCAL_TEST_URLS === 'true';
  const resendKey = env.RESEND_API_KEY?.trim() ?? '';
  const webhookUrl = env.ALERT_WEBHOOK_URL?.trim() ?? '';
  const telegramToken = env.TELEGRAM_BOT_TOKEN?.trim() ?? '';
  const telegramChatId = env.TELEGRAM_CHAT_ID?.trim() ?? '';
  const validWebhook = isValidHttpsWebhookUrl(webhookUrl, allowLocalTestUrls);
  const validTelegram = Boolean(telegramChatId) && isValidTelegramBotToken(telegramToken);

  if (!resendKey && !validWebhook && !validTelegram) {
    return { sentChannels: [] };
  }

  const sigKey = `${alert.action}::${alert.errorCode ?? ''}::${alert.errorMessage.slice(0, 80)}`;
  const now = Date.now();
  pruneExpiredSignatures(now);

  const lastSent = recentAlertSignatures.get(sigKey);
  if (lastSent && now - lastSent < ALERT_COOLDOWN_MS) {
    return { sentChannels: [] };
  }
  if (!checkRateLimit('error-alert-global', MAX_ALERTS_PER_WINDOW, ALERT_COOLDOWN_MS, now)) {
    return { sentChannels: [] };
  }

  const tasks: Array<Promise<string | null>> = [];

  if (resendKey) {
    const alertTo = env.ALERT_EMAIL?.trim() || 'anthony.ladas@oramadigital.dev';
    const rawResendBase = env.RESEND_API_BASE_URL?.trim().replace(/\/+$/, '') ?? '';
    const resendEndpoint =
      allowLocalTestUrls && rawResendBase && isLocalLoopbackTestUrl(rawResendBase)
        ? `${rawResendBase}/emails`
        : 'https://api.resend.com/emails';
    tasks.push(
      fetchImpl(resendEndpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        signal: makeTimeoutSignal(),
        body: JSON.stringify({
          from: 'Mythiko Chorio Alerts <noreply@oramadigital.dev>',
          to: [alertTo],
          subject: `[Mythiko Chorio ${alert.severity.toUpperCase()}] ${alert.action}${alert.errorCode ? ` (${alert.errorCode})` : ''}`,
          html: buildResendEmailHtml(alert),
        }),
      })
        .then((res) => {
          if (res.ok) return 'resend';
          console.warn(JSON.stringify({ type: 'ALERT_DELIVERY_FAILED', channel: 'resend', status: res.status }));
          return null;
        })
        .catch(() => {
          console.warn(JSON.stringify({ type: 'ALERT_DELIVERY_FAILED', channel: 'resend', status: 'network_error' }));
          return null;
        }),
    );
  }

  if (validWebhook) {
    tasks.push(
      fetchImpl(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: makeTimeoutSignal(),
        body: JSON.stringify(buildWebhookAlertBody(webhookUrl, alert)),
      })
        .then((res) => {
          if (res.ok) return 'webhook';
          console.warn(JSON.stringify({ type: 'ALERT_DELIVERY_FAILED', channel: 'webhook', status: res.status }));
          return null;
        })
        .catch(() => {
          console.warn(JSON.stringify({ type: 'ALERT_DELIVERY_FAILED', channel: 'webhook', status: 'network_error' }));
          return null;
        }),
    );
  }

  if (validTelegram) {
    const text = [
      `🚨 Mythiko Chorio ${alert.severity.toUpperCase()}: ${alert.action}`,
      `Route: ${alert.route} (${alert.displayMode}, ${alert.appVersion})`,
      `Error: ${alert.errorMessage.slice(0, 400)}`,
      ADMIN_ERRORS_URL,
    ].join('\n');

    tasks.push(
      fetchImpl(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: makeTimeoutSignal(),
        body: JSON.stringify({
          chat_id: telegramChatId,
          text,
          disable_web_page_preview: true,
        }),
      })
        .then((res) => {
          if (res.ok) return 'telegram';
          console.warn(JSON.stringify({ type: 'ALERT_DELIVERY_FAILED', channel: 'telegram', status: res.status }));
          return null;
        })
        .catch(() => {
          console.warn(JSON.stringify({ type: 'ALERT_DELIVERY_FAILED', channel: 'telegram', status: 'network_error' }));
          return null;
        }),
    );
  }

  const settled = await Promise.all(tasks);
  const sentChannels = settled.filter((c): c is string => Boolean(c));
  if (sentChannels.length > 0) {
    recentAlertSignatures.set(sigKey, now);
  }
  return { sentChannels };
}
