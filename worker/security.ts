/**
 * Cloudflare Worker security helpers:
 * - Same-origin enforcement for browser API requests
 * - Durable Cloudflare Rate Limiting binding with sliding-window local fallback
 * - Optional Supabase JWT verification for authenticated API routes
 * - Recursive PII scrubbing for error telemetry context
 * - Strict Security & Content-Security-Policy headers (no unsafe-inline scripts)
 */

const SENSITIVE_KEY_RE =
  /email|password|passcode|token|secret|pin|phone|mobile|childname|parentname|displayname|fullname|studentname|authorization|cookie|jwt|apikey|api_key/i;
const EMAIL_VALUE_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

export interface RateLimiterBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

const rateBuckets = new Map<string, number[]>();

export function resetWorkerRateLimitsForTests(): void {
  rateBuckets.clear();
}

export function getClientIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip')?.trim() ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number,
  now = Date.now(),
): boolean {
  const cutoff = now - windowMs;
  const existing = (rateBuckets.get(bucketKey) ?? []).filter((ts) => ts > cutoff);
  if (existing.length >= maxRequests) {
    rateBuckets.set(bucketKey, existing);
    return false;
  }
  existing.push(now);
  rateBuckets.set(bucketKey, existing);
  return true;
}

export async function enforceRateLimit(
  binding: RateLimiterBinding | undefined,
  bucketKey: string,
  maxRequests: number,
  windowMs: number,
): Promise<boolean> {
  if (binding) {
    try {
      const { success } = await binding.limit({ key: bucketKey });
      return success;
    } catch {
      // Fall through to local sliding-window limiter if binding is unavailable
    }
  }
  return checkRateLimit(bucketKey, maxRequests, windowMs);
}

export async function verifySupabaseJwt(
  request: Request,
  supabaseUrl: string,
  supabaseAnonKey?: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true; userId: string } | { ok: false; code: 'MISSING_TOKEN' | 'INVALID_TOKEN' }> {
  const authHeader = request.headers.get('authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const token = match?.[1]?.trim();
  if (!token) {
    return { ok: false, code: 'MISSING_TOKEN' };
  }

  const baseUrl = supabaseUrl.replace(/\/+$/, '');
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (supabaseAnonKey?.trim()) {
    headers.apikey = supabaseAnonKey.trim();
  }

  try {
    const res = await fetchImpl(`${baseUrl}/auth/v1/user`, {
      method: 'GET',
      headers,
    });
    if (!res.ok) {
      return { ok: false, code: 'INVALID_TOKEN' };
    }
    const user = (await res.json()) as { id?: unknown };
    if (typeof user?.id !== 'string' || !user.id) {
      return { ok: false, code: 'INVALID_TOKEN' };
    }
    return { ok: true, userId: user.id };
  } catch {
    return { ok: false, code: 'INVALID_TOKEN' };
  }
}

export function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const reqUrl = new URL(request.url);
    const originUrl = new URL(origin);
    if (originUrl.host === reqUrl.host) return true;
    if (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1') {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function scrubPiiValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[TRUNCATED]';
  if (typeof value === 'string') {
    return value.replace(EMAIL_VALUE_RE, '[REDACTED_EMAIL]');
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => scrubPiiValue(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_RE.test(k)) {
        clean[k] = '[REDACTED]';
      } else {
        clean[k] = scrubPiiValue(v, depth + 1);
      }
    }
    return clean;
  }
  return value;
}

function buildContentSecurityPolicy(allowLocalTestUrls = false): string {
  const connectSrc = allowLocalTestUrls
    ? "connect-src 'self' http://127.0.0.1:* ws://127.0.0.1:* https://*.supabase.co wss://*.supabase.co https://generativelanguage.googleapis.com"
    : "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://generativelanguage.googleapis.com";
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: https:",
    connectSrc,
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

export function applySecurityHeaders(
  response: Response,
  isHtmlDocument = false,
  options?: { allowLocalTestUrls?: boolean },
): Response {
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), geolocation=(), payment=()');
  if (isHtmlDocument) {
    headers.set(
      'Content-Security-Policy',
      buildContentSecurityPolicy(options?.allowLocalTestUrls === true),
    );
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
