import {
  handleCustomizeRoomRequest,
  onRequestOptions,
} from '../functions/api/customize-room';
import {
  applySecurityHeaders,
  checkRateLimit,
  enforceRateLimit,
  getClientIp,
  isAllowedOrigin,
  scrubPiiValue,
  verifySupabaseJwt,
  type RateLimiterBinding,
} from './security';

export interface WorkerEnv {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  CUSTOMIZE_ROOM_LIMITER?: RateLimiterBinding;
  ERROR_REPORT_LIMITER?: RateLimiterBinding;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  GEMINI_API_KEY?: string;
  RESEND_API_KEY?: string;
  ALERT_EMAIL?: string;
}

interface ErrorAlertPayload {
  action?: string;
  errorMessage?: string;
  errorCode?: string | null;
  severity?: string;
  route?: string | null;
  userRole?: string | null;
  context?: Record<string, unknown>;
  userAgent?: string | null;
}

const recentAlertEmails = new Map<string, number>();
const ALERT_COOLDOWN_MS = 5 * 60 * 1000; // 5 min per unique error signature per isolate
const MAX_ALERTS_PER_WINDOW = 10;
const CUSTOMIZE_RATE_LIMIT = { maxRequests: 20, windowMs: 60_000 };
const ERROR_REPORT_RATE_LIMIT = { maxRequests: 30, windowMs: 60_000 };

function escapeHtml(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function jsonError(body: Record<string, unknown>, status: number): Response {
  return applySecurityHeaders(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    }),
  );
}

export async function handleReportErrorRequest(
  request: Request,
  env: WorkerEnv,
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return applySecurityHeaders(new Response(null, { status: 204 }));
  }
  if (request.method !== 'POST') {
    return jsonError({ ok: false, error: 'METHOD_NOT_ALLOWED' }, 405);
  }
  if (!isAllowedOrigin(request)) {
    return jsonError({ ok: false, error: 'FORBIDDEN_ORIGIN' }, 403);
  }

  const clientIp = getClientIp(request);
  if (
    !(await enforceRateLimit(
      env.ERROR_REPORT_LIMITER,
      `report-error:${clientIp}`,
      ERROR_REPORT_RATE_LIMIT.maxRequests,
      ERROR_REPORT_RATE_LIMIT.windowMs,
    ))
  ) {
    return jsonError({ ok: false, error: 'RATE_LIMITED' }, 429);
  }

  let body: ErrorAlertPayload = {};
  try {
    body = (await request.json()) as ErrorAlertPayload;
  } catch {
    return jsonError({ ok: false, error: 'INVALID_JSON' }, 400);
  }

  const action = String(body.action ?? 'unknown_action').slice(0, 120);
  const errorMessage = String(scrubPiiValue(String(body.errorMessage ?? 'Unknown error'))).slice(
    0,
    1500,
  );
  const errorCode = body.errorCode ? String(body.errorCode).slice(0, 80) : null;
  const severity = String(body.severity ?? 'error').slice(0, 20);
  const route = body.route ? String(body.route).slice(0, 200) : '/';
  const userRole = body.userRole ? String(body.userRole).slice(0, 40) : 'unknown';
  const userAgent = body.userAgent ? String(body.userAgent).slice(0, 240) : '';
  const scrubbedContext = scrubPiiValue(body.context ?? {});
  const contextStr = JSON.stringify(scrubbedContext).slice(0, 800);

  // Always emit structured error log to Cloudflare Workers Observability (Logs & Traces)
  console.error(
    JSON.stringify({
      type: 'MYTHIKO_APP_ERROR',
      severity,
      action,
      errorCode,
      errorMessage,
      route,
      userRole,
      context: scrubbedContext,
      userAgent,
      timestamp: new Date().toISOString(),
    }),
  );

  // Send instant email alert via Resend if RESEND_API_KEY runtime secret is configured
  const resendKey = env.RESEND_API_KEY?.trim();
  const alertTo = env.ALERT_EMAIL?.trim() || 'anthony.ladas@oramadigital.dev';
  if (resendKey && (severity === 'error' || severity === 'critical')) {
    const key = `${action}::${errorCode ?? ''}::${errorMessage.slice(0, 80)}`;
    const now = Date.now();
    const lastSent = recentAlertEmails.get(key);
    const withinSignatureCooldown = lastSent && now - lastSent < ALERT_COOLDOWN_MS;
    const withinGlobalCap = checkRateLimit(
      'resend-alert-global',
      MAX_ALERTS_PER_WINDOW,
      ALERT_COOLDOWN_MS,
      now,
    );

    if (!withinSignatureCooldown && withinGlobalCap) {
      recentAlertEmails.set(key, now);
      const html = `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0B2545;max-width:560px;">
          <h2 style="margin:0 0 8px;color:#B91C1C;">Mythiko Chorio Error Alert (${escapeHtml(severity.toUpperCase())})</h2>
          <p style="margin:0 0 14px;color:#334E6E;">An error was automatically captured in production.</p>
          <table style="width:100%;border-collapse:collapse;font-size:13.5px;">
            <tr><td style="padding:6px 8px;font-weight:700;background:#EDF5FF;width:130px;">Action</td><td style="padding:6px 8px;border:1px solid #BFD8F6;">${escapeHtml(action)}</td></tr>
            <tr><td style="padding:6px 8px;font-weight:700;background:#EDF5FF;">Route</td><td style="padding:6px 8px;border:1px solid #BFD8F6;">${escapeHtml(route)}</td></tr>
            <tr><td style="padding:6px 8px;font-weight:700;background:#EDF5FF;">User Role</td><td style="padding:6px 8px;border:1px solid #BFD8F6;">${escapeHtml(userRole)}</td></tr>
            <tr><td style="padding:6px 8px;font-weight:700;background:#EDF5FF;">Error Code</td><td style="padding:6px 8px;border:1px solid #BFD8F6;">${escapeHtml(errorCode ?? '—')}</td></tr>
            <tr><td style="padding:6px 8px;font-weight:700;background:#EDF5FF;">Error Message</td><td style="padding:6px 8px;border:1px solid #BFD8F6;color:#B91C1C;font-weight:600;">${escapeHtml(errorMessage)}</td></tr>
            <tr><td style="padding:6px 8px;font-weight:700;background:#EDF5FF;">Context</td><td style="padding:6px 8px;border:1px solid #BFD8F6;font-family:monospace;font-size:12px;">${escapeHtml(contextStr)}</td></tr>
          </table>
          <p style="margin:16px 0 0;">
            <a href="https://mythiko-chorio.oramalabs.dev/admin" style="display:inline-block;padding:10px 18px;background:#0B4F9C;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:700;">Open Platform Admin → Errors</a>
          </p>
        </div>
      `;
      try {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'Mythiko Chorio Alerts <noreply@oramadigital.dev>',
            to: [alertTo],
            subject: `[Mythiko Chorio ${severity.toUpperCase()}] ${action}${errorCode ? ` (${errorCode})` : ''}`,
            html,
          }),
        });
      } catch {
        // Ignore alert delivery failure so the endpoint stays fast
      }
    }
  }

  return jsonError({ ok: true }, 200);
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/report-error') {
      return handleReportErrorRequest(request, env);
    }

    if (url.pathname === '/api/customize-room') {
      if (request.method === 'OPTIONS') {
        return applySecurityHeaders(await onRequestOptions());
      }
      if (request.method !== 'POST') {
        return jsonError({ ok: false, fallback: true, code: 'METHOD_NOT_ALLOWED' }, 405);
      }
      if (!isAllowedOrigin(request)) {
        return jsonError({ ok: false, fallback: true, code: 'FORBIDDEN_ORIGIN' }, 403);
      }
      if (env.SUPABASE_URL?.trim()) {
        const auth = await verifySupabaseJwt(request, env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
        if (!auth.ok) {
          return jsonError({ ok: false, fallback: true, code: auth.code }, 401);
        }
      }
      const clientIp = getClientIp(request);
      if (
        !(await enforceRateLimit(
          env.CUSTOMIZE_ROOM_LIMITER,
          `customize-room:${clientIp}`,
          CUSTOMIZE_RATE_LIMIT.maxRequests,
          CUSTOMIZE_RATE_LIMIT.windowMs,
        ))
      ) {
        return jsonError({ ok: false, fallback: true, code: 'RATE_LIMITED' }, 429);
      }
      const res = await handleCustomizeRoomRequest(request, env.GEMINI_API_KEY);
      return applySecurityHeaders(res);
    }

    const assetRes = await env.ASSETS.fetch(request);
    const contentType = assetRes.headers.get('content-type') ?? '';
    return applySecurityHeaders(assetRes, contentType.includes('text/html'));
  },
};
