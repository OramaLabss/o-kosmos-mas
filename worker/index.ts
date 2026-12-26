import {
  handleCustomizeRoomRequest,
  onRequestOptions,
} from '../functions/api/customize-room';
import {
  dispatchErrorAlerts,
  isValidHttpsWebhookUrl,
  type AlertDispatchEnv,
} from './alertDispatch';
import { runWeeklyDigest } from './weeklyDigest';
import {
  applySecurityHeaders,
  enforceRateLimit,
  getClientIp,
  isAllowedOrigin,
  scrubPiiValue,
  verifySupabaseJwt,
  type RateLimiterBinding,
} from './security';

export { WallStatus } from './wallStatus';

export interface WorkerEnv extends AlertDispatchEnv {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  CUSTOMIZE_ROOM_LIMITER?: RateLimiterBinding;
  ERROR_REPORT_LIMITER?: RateLimiterBinding;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_SECRET_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  GEMINI_API_KEY?: string;
  GEMINI_API_BASE_URL?: string;
  ALLOW_LOCAL_TEST_URLS?: string;
}

interface ErrorAlertPayload {
  action?: string;
  errorMessage?: string;
  errorCode?: string | null;
  severity?: string;
  route?: string | null;
  userRole?: string | null;
  appVersion?: string | null;
  displayMode?: string | null;
  context?: Record<string, unknown>;
  userAgent?: string | null;
}

const CUSTOMIZE_RATE_LIMIT = { maxRequests: 20, windowMs: 60_000 };
const ERROR_REPORT_RATE_LIMIT = { maxRequests: 30, windowMs: 60_000 };

function jsonError(body: Record<string, unknown>, status: number): Response {
  return applySecurityHeaders(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    }),
  );
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

export async function handleReportErrorRequest(
  request: Request,
  env: WorkerEnv,
  ctx?: WorkerExecutionContext,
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
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonError({ ok: false, error: 'INVALID_JSON' }, 400);
    }
    body = parsed as ErrorAlertPayload;
  } catch {
    return jsonError({ ok: false, error: 'INVALID_JSON' }, 400);
  }

  const action = String(scrubPiiValue(String(body.action ?? 'unknown_action'))).slice(0, 120);
  const errorMessage = String(scrubPiiValue(String(body.errorMessage ?? 'Unknown error'))).slice(
    0,
    1500,
  );
  const errorCode = body.errorCode
    ? String(scrubPiiValue(String(body.errorCode))).slice(0, 80)
    : null;
  const severity = String(body.severity ?? 'error').slice(0, 20);
  const route = body.route ? String(scrubPiiValue(String(body.route))).slice(0, 200) : '/';
  const userRole = body.userRole ? String(body.userRole).slice(0, 40) : 'unknown';
  const headerAppVersion = request.headers.get('x-app-version');
  const rawAppVersion = body.appVersion || headerAppVersion;
  const appVersion = rawAppVersion
    ? String(scrubPiiValue(String(rawAppVersion))).slice(0, 60)
    : 'unknown';
  const displayMode = body.displayMode === 'standalone' ? 'standalone' : 'browser';
  const userAgent = body.userAgent ? String(body.userAgent).slice(0, 240) : '';
  const scrubbedContext = scrubPiiValue(body.context ?? {});
  const contextStr = JSON.stringify(scrubbedContext).slice(0, 800);
  const timestamp = new Date().toISOString();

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
      appVersion,
      displayMode,
      context: scrubbedContext,
      userAgent,
      timestamp,
    }),
  );

  // Dispatch instant alerts without blocking the HTTP response when ExecutionContext is available
  const alertTask = dispatchErrorAlerts(
    {
      action,
      errorMessage,
      errorCode,
      severity,
      route,
      userRole,
      appVersion,
      displayMode,
      contextStr,
      timestamp,
    },
    env,
  );
  if (ctx) {
    ctx.waitUntil(alertTask);
  } else {
    await alertTask;
  }

  return jsonError({ ok: true }, 200);
}

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx?: WorkerExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/report-error') {
      return handleReportErrorRequest(request, env, ctx);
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
      const allowLocalTestUrls = env.ALLOW_LOCAL_TEST_URLS === 'true';
      const supabaseUrl = env.SUPABASE_URL?.trim() ?? '';
      if (supabaseUrl) {
        if (!isValidHttpsWebhookUrl(supabaseUrl, allowLocalTestUrls)) {
          return jsonError({ ok: false, fallback: true, code: 'INVALID_SUPABASE_URL' }, 500);
        }
        const auth = await verifySupabaseJwt(request, supabaseUrl, env.SUPABASE_ANON_KEY);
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
      const appVersion = request.headers.get('x-app-version')?.slice(0, 60) ?? 'unknown';
      console.info(
        JSON.stringify({
          type: 'MYTHIKO_API_REQUEST',
          route: '/api/customize-room',
          appVersion,
        }),
      );
      const res = await handleCustomizeRoomRequest(request, env.GEMINI_API_KEY, {
        geminiApiBaseUrl: env.GEMINI_API_BASE_URL,
        allowLocalTestUrls,
      });
      return applySecurityHeaders(res);
    }

    const assetRes = await env.ASSETS.fetch(request);
    const contentType = assetRes.headers.get('content-type') ?? '';
    return applySecurityHeaders(assetRes, contentType.includes('text/html'), {
      allowLocalTestUrls: env.ALLOW_LOCAL_TEST_URLS === 'true',
    });
  },

  async scheduled(
    _controller: { scheduledTime?: number; cron?: string },
    env: WorkerEnv,
    ctx?: WorkerExecutionContext,
  ): Promise<void> {
    const digestTask = runWeeklyDigest(env);
    if (ctx) {
      ctx.waitUntil(digestTask);
    } else {
      await digestTask;
    }
  },
};
