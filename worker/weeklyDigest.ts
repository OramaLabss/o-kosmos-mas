import { isValidHttpsWebhookUrl } from './alertDispatch';

export interface WeeklyDigestEnv {
  SUPABASE_URL?: string;
  SUPABASE_SECRET_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  ALERT_WEBHOOK_URL?: string;
}

export interface WeeklyDigestMetrics {
  ok?: boolean;
  generatedAt?: string;
  windowDays?: number;
  totalPlayers: number;
  activePlayers7d: number;
  newSignups7d: number;
  nonReturning7d: number;
  gamesPlayed7d: number;
  topGame7d: string | null;
  topGamePlays7d: number;
  openErrors: number;
  newErrors7d: number;
}

const ADMIN_URL = 'https://mythiko-chorio.oramalabs.dev/admin';
const OUTBOUND_TIMEOUT_MS = 5_000;
const DIGEST_TIMEZONE = 'Europe/London';
const DIGEST_TARGET_HOUR = 7;

/**
 * Cloudflare Cron Triggers run in UTC, so we schedule `0 6,7 * * SAT` and only
 * dispatch when the wall-clock hour in `Europe/London` is 07:00 (handles GMT/BST
 * automatically so the digest always lands at 7:00 AM London time year-round).
 */
export function isLondonDigestHour(date: Date = new Date()): boolean {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: DIGEST_TIMEZONE,
      hour: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const hourStr = parts.find((p) => p.type === 'hour')?.value;
    return Number(hourStr) === DIGEST_TARGET_HOUR;
  } catch {
    return date.getUTCHours() === DIGEST_TARGET_HOUR;
  }
}

function makeTimeoutSignal(): AbortSignal | undefined {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(OUTBOUND_TIMEOUT_MS);
  }
  return undefined;
}

export function buildWeeklyDigestWebhookBody(
  webhookUrl: string,
  metrics: WeeklyDigestMetrics,
): Record<string, unknown> {
  const topGameSummary =
    metrics.topGame7d && metrics.topGamePlays7d > 0
      ? `\`${metrics.topGame7d}\` (${metrics.topGamePlays7d} plays)`
      : 'None yet';
  const errorIcon = metrics.openErrors > 0 ? '⚠️' : '✅';

  const lines = [
    '*📊 Mythiko Chorio — Weekly Pulse (Last 7 Days)*',
    `• *Active players:* \`${metrics.activePlayers7d}\` / \`${metrics.totalPlayers}\` total (\`+${metrics.newSignups7d}\` new)`,
    `• *Games played:* \`${metrics.gamesPlayed7d}\` | Top game: ${topGameSummary}`,
    `• *Non-returning (7d+):* \`${metrics.nonReturning7d}\``,
    `• *Production errors:* ${errorIcon} \`${metrics.openErrors}\` open (\`${metrics.newErrors7d}\` logged this week)`,
    `• *Admin Dashboard:* ${ADMIN_URL}`,
  ];

  let hostname = '';
  let pathname = '';
  try {
    const parsed = new URL(webhookUrl);
    hostname = parsed.hostname.toLowerCase();
    pathname = parsed.pathname.toLowerCase();
  } catch {
    // Fallback to generic payload
  }

  if (
    (hostname === 'discord.com' || hostname === 'discordapp.com') &&
    pathname.startsWith('/api/webhooks/')
  ) {
    return {
      username: 'Mythiko Chorio Weekly Pulse',
      embeds: [
        {
          title: '📊 Mythiko Chorio — Weekly Pulse (Last 7 Days)',
          color: metrics.openErrors > 0 ? 0xd97706 : 0x0b4f9c,
          fields: [
            {
              name: 'Active Players (7d)',
              value: `${metrics.activePlayers7d} / ${metrics.totalPlayers} (+${metrics.newSignups7d} new)`,
              inline: true,
            },
            {
              name: 'Games Played (7d)',
              value: `${metrics.gamesPlayed7d}`,
              inline: true,
            },
            {
              name: 'Top Game',
              value:
                metrics.topGame7d && metrics.topGamePlays7d > 0
                  ? `${metrics.topGame7d} (${metrics.topGamePlays7d})`
                  : 'None yet',
              inline: true,
            },
            {
              name: 'Non-Returning (7d+)',
              value: `${metrics.nonReturning7d}`,
              inline: true,
            },
            {
              name: 'Errors',
              value: `${metrics.openErrors} open (${metrics.newErrors7d} this week)`,
              inline: true,
            },
          ],
          url: ADMIN_URL,
          timestamp: metrics.generatedAt ?? new Date().toISOString(),
        },
      ],
    };
  }

  if (hostname === 'hooks.slack.com') {
    return { text: lines.join('\n') };
  }

  return {
    type: 'MYTHIKO_WEEKLY_DIGEST',
    adminUrl: ADMIN_URL,
    ...metrics,
  };
}

export async function runWeeklyDigest(
  env: WeeklyDigestEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<{ sent: boolean; reason?: string; metrics?: WeeklyDigestMetrics }> {
  const supabaseUrl = env.SUPABASE_URL?.trim().replace(/\/+$/, '') ?? '';
  const serviceRoleKey = (env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY)?.trim() ?? '';
  const webhookUrl = env.ALERT_WEBHOOK_URL?.trim() ?? '';

  if (!isValidHttpsWebhookUrl(webhookUrl)) {
    console.warn(JSON.stringify({ type: 'WEEKLY_DIGEST_SKIPPED', reason: 'missing_or_invalid_webhook' }));
    return { sent: false, reason: 'missing_or_invalid_webhook' };
  }
  if (!isValidHttpsWebhookUrl(supabaseUrl) || !serviceRoleKey) {
    console.warn(JSON.stringify({ type: 'WEEKLY_DIGEST_SKIPPED', reason: 'missing_supabase_credentials' }));
    return { sent: false, reason: 'missing_supabase_credentials' };
  }

  // New Supabase `sb_secret_...` keys are NOT JWTs and must ONLY be sent via `apikey`
  // (PostgREST rejects non-JWT tokens in `Authorization: Bearer`). Legacy `service_role`
  // JWTs (starting with `eyJ`) still receive both `apikey` and `Authorization: Bearer`.
  const rpcHeaders: Record<string, string> = {
    apikey: serviceRoleKey,
    'Content-Type': 'application/json',
  };
  if (!serviceRoleKey.startsWith('sb_secret_')) {
    rpcHeaders.Authorization = `Bearer ${serviceRoleKey}`;
  }

  let metrics: WeeklyDigestMetrics;
  try {
    const rpcRes = await fetchImpl(`${supabaseUrl}/rest/v1/rpc/worker_get_weekly_digest`, {
      method: 'POST',
      headers: rpcHeaders,
      body: '{}',
      signal: makeTimeoutSignal(),
    });
    if (!rpcRes.ok) {
      console.warn(
        JSON.stringify({ type: 'WEEKLY_DIGEST_RPC_FAILED', status: rpcRes.status }),
      );
      return { sent: false, reason: `rpc_http_${rpcRes.status}` };
    }
    const parsed = (await rpcRes.json()) as Partial<WeeklyDigestMetrics>;
    if (!parsed || parsed.ok !== true) {
      return { sent: false, reason: 'rpc_not_ok' };
    }
    metrics = {
      ok: true,
      generatedAt: typeof parsed.generatedAt === 'string' ? parsed.generatedAt : new Date().toISOString(),
      windowDays: typeof parsed.windowDays === 'number' ? parsed.windowDays : 7,
      totalPlayers: Number(parsed.totalPlayers ?? 0),
      activePlayers7d: Number(parsed.activePlayers7d ?? 0),
      newSignups7d: Number(parsed.newSignups7d ?? 0),
      nonReturning7d: Number(parsed.nonReturning7d ?? 0),
      gamesPlayed7d: Number(parsed.gamesPlayed7d ?? 0),
      topGame7d: typeof parsed.topGame7d === 'string' ? parsed.topGame7d : null,
      topGamePlays7d: Number(parsed.topGamePlays7d ?? 0),
      openErrors: Number(parsed.openErrors ?? 0),
      newErrors7d: Number(parsed.newErrors7d ?? 0),
    };
  } catch {
    console.warn(JSON.stringify({ type: 'WEEKLY_DIGEST_RPC_FAILED', status: 'network_error' }));
    return { sent: false, reason: 'rpc_network_error' };
  }

  try {
    const webhookRes = await fetchImpl(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildWeeklyDigestWebhookBody(webhookUrl, metrics)),
      signal: makeTimeoutSignal(),
    });
    if (!webhookRes.ok) {
      console.warn(
        JSON.stringify({ type: 'WEEKLY_DIGEST_WEBHOOK_FAILED', status: webhookRes.status }),
      );
      return { sent: false, reason: `webhook_http_${webhookRes.status}`, metrics };
    }
    console.info(JSON.stringify({ type: 'WEEKLY_DIGEST_SENT', activePlayers7d: metrics.activePlayers7d }));
    return { sent: true, metrics };
  } catch {
    console.warn(JSON.stringify({ type: 'WEEKLY_DIGEST_WEBHOOK_FAILED', status: 'network_error' }));
    return { sent: false, reason: 'webhook_network_error', metrics };
  }
}
