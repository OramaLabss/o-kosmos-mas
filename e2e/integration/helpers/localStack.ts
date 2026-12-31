import type { Page } from '@playwright/test';

export type LocalUserRole = 'parent' | 'teacher';

export interface LocalStackConfig {
  integrationBaseUrl: string;
  stubServerUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseServiceRoleKey: string;
}

export interface LocalUserCredentials {
  id: string;
  email: string;
  password: string;
  role: LocalUserRole;
  displayName: string;
}

export interface GoTrueSession {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at?: number;
  token_type: string;
  user: {
    id: string;
    email?: string;
    aud?: string;
    role?: string;
    user_metadata?: Record<string, unknown>;
  };
}

export interface RecordedStubEntry {
  service?: string;
  method: string;
  path: string;
  query: string;
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
  rawBody: string;
  timestamp: string;
}

export interface RecordedStubSnapshot {
  ok: boolean;
  requests: RecordedStubEntry[];
  slackWebhook: RecordedStubEntry[];
  resend: RecordedStubEntry[];
  gemini: RecordedStubEntry[];
}

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost']);

/**
 * Enforces the zero-live-services guarantee: every integration URL must point
 * strictly to local loopback (`http://127.0.0.1` or `http://localhost`).
 */
export function assertLocalLoopbackUrl(rawUrl: string, label: string): string {
  const cleaned = rawUrl.trim().replace(/\/+$/, '');
  let parsed: URL;
  try {
    parsed = new URL(cleaned);
  } catch {
    throw new Error(`[localStack] ${label} is not a valid URL: "${rawUrl}"`);
  }
  if (parsed.protocol !== 'http:' || !LOOPBACK_HOSTS.has(parsed.hostname)) {
    throw new Error(
      `[localStack] Refusing non-local ${label} "${rawUrl}". Integration tests must target 127.0.0.1 or localhost only.`,
    );
  }
  return cleaned;
}

export function getLocalStackConfig(): LocalStackConfig {
  const integrationBaseUrl = assertLocalLoopbackUrl(
    process.env.INTEGRATION_BASE_URL ?? 'http://127.0.0.1:4173',
    'INTEGRATION_BASE_URL',
  );
  const stubServerUrl = assertLocalLoopbackUrl(
    process.env.STUB_SERVER_URL ?? 'http://127.0.0.1:4199',
    'STUB_SERVER_URL',
  );
  const supabaseUrl = assertLocalLoopbackUrl(
    process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321',
    'SUPABASE_URL',
  );
  const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY ?? '').trim();
  const supabaseServiceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();

  return {
    integrationBaseUrl,
    stubServerUrl,
    supabaseUrl,
    supabaseAnonKey,
    supabaseServiceRoleKey,
  };
}

function requireKey(value: string, name: string): string {
  if (!value) {
    throw new Error(
      `[localStack] Missing required environment variable ${name} for local integration test.`,
    );
  }
  return value;
}

/**
 * Builds Supabase headers compatible with both legacy JWT keys (`eyJ...`) and
 * newer `sb_secret_...` / `sb_publishable_...` keys.
 */
function buildSupabaseHeaders(apiKey: string, bearerToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: apiKey,
    'Content-Type': 'application/json',
  };
  const authToken = bearerToken ?? (apiKey.startsWith('sb_secret_') ? '' : apiKey);
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  return headers;
}

export function uniqueTag(prefix = 'it'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function getSupabaseStorageKey(supabaseUrl?: string): string {
  const cfgUrl = supabaseUrl ?? getLocalStackConfig().supabaseUrl;
  const hostPrefix = new URL(cfgUrl).hostname.split('.')[0];
  return `sb-${hostPrefix}-auth-token`;
}

/**
 * Creates a confirmed user directly in local Docker GoTrue Admin API.
 */
export async function createLocalUser(params: {
  email: string;
  password: string;
  role: LocalUserRole;
  displayName: string;
}): Promise<LocalUserCredentials> {
  const cfg = getLocalStackConfig();
  const serviceKey = requireKey(cfg.supabaseServiceRoleKey, 'SUPABASE_SERVICE_ROLE_KEY');

  const res = await fetch(`${cfg.supabaseUrl}/auth/v1/admin/users`, {
    method: 'POST',
    headers: buildSupabaseHeaders(serviceKey),
    body: JSON.stringify({
      email: params.email,
      password: params.password,
      email_confirm: true,
      user_metadata: {
        role: params.role,
        account_role: params.role,
        display_name: params.displayName,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`[localStack] createLocalUser failed (${res.status}): ${errText}`);
  }

  const created = (await res.json()) as { id?: string };
  if (!created.id) {
    throw new Error('[localStack] createLocalUser response missing user id');
  }

  return {
    id: created.id,
    email: params.email,
    password: params.password,
    role: params.role,
    displayName: params.displayName,
  };
}

export async function deleteLocalUser(userId: string): Promise<void> {
  const cfg = getLocalStackConfig();
  if (!cfg.supabaseServiceRoleKey || !userId) return;
  await fetch(`${cfg.supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
    headers: buildSupabaseHeaders(cfg.supabaseServiceRoleKey),
  }).catch(() => {
    // Best-effort teardown
  });
}

export async function signInLocalUser(email: string, password: string): Promise<GoTrueSession> {
  const cfg = getLocalStackConfig();
  const anonKey = requireKey(cfg.supabaseAnonKey, 'SUPABASE_ANON_KEY');

  const res = await fetch(`${cfg.supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: buildSupabaseHeaders(anonKey),
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`[localStack] signInLocalUser failed (${res.status}): ${errText}`);
  }

  const session = (await res.json()) as GoTrueSession;
  if (!session.access_token || !session.user?.id) {
    throw new Error('[localStack] signInLocalUser response missing access_token or user.id');
  }
  return session;
}

/**
 * Seeds a real GoTrue session into browser localStorage before page scripts run.
 * Also sets cookie consent to 'essential' unless explicitly opted out.
 */
export async function seedBrowserSession(
  page: Page,
  session: GoTrueSession,
  options?: { acceptEssentialCookies?: boolean },
): Promise<void> {
  const cfg = getLocalStackConfig();
  const storageKey = getSupabaseStorageKey(cfg.supabaseUrl);
  const acceptCookies = options?.acceptEssentialCookies !== false;

  await page.addInitScript(
    ({ key, sess, setConsent }) => {
      window.localStorage.setItem(key, JSON.stringify(sess));
      if (setConsent) {
        window.localStorage.setItem(
          'mythiko-cookie-consent-v1',
          JSON.stringify({ choice: 'essential', updatedAt: new Date().toISOString() }),
        );
      }
    },
    { key: storageKey, sess: session, setConsent: acceptCookies },
  );
}

export async function dismissCookieBanner(page: Page): Promise<void> {
  const banner = page.getByRole('region', { name: 'Cookie and storage preferences' });
  if (await banner.isVisible({ timeout: 2_000 }).catch(() => false)) {
    await banner.getByRole('button', { name: 'Essential Only' }).click();
  }
}

export async function signInViaUi(
  page: Page,
  params: { email: string; password: string; role?: LocalUserRole },
): Promise<void> {
  const cfg = getLocalStackConfig();
  await page.goto(`${cfg.integrationBaseUrl}/welcome`);
  await dismissCookieBanner(page);

  if (params.role === 'teacher') {
    await page.getByRole('tab', { name: /Teacher/i }).click();
  }

  const signInToggle = page.getByRole('button', { name: /^Sign In$/i }).first();
  await signInToggle.click();

  await page.locator('#auth-email').fill(params.email);
  await page.locator('#auth-password').fill(params.password);
  await page.locator('form button[type="submit"]').click();
}

export async function queryRest<T = Record<string, unknown>>(
  table: string,
  query = '',
  token?: string,
): Promise<T[]> {
  const cfg = getLocalStackConfig();
  const apiKey = token
    ? requireKey(cfg.supabaseAnonKey, 'SUPABASE_ANON_KEY')
    : requireKey(cfg.supabaseServiceRoleKey, 'SUPABASE_SERVICE_ROLE_KEY');
  const qs = query ? (query.startsWith('?') ? query : `?${query}`) : '';

  const res = await fetch(`${cfg.supabaseUrl}/rest/v1/${table}${qs}`, {
    method: 'GET',
    headers: buildSupabaseHeaders(apiKey, token),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`[localStack] queryRest(${table}) failed (${res.status}): ${errText}`);
  }
  return (await res.json()) as T[];
}

export async function insertRest<T = Record<string, unknown>>(
  table: string,
  row: Record<string, unknown>,
  token?: string,
): Promise<T> {
  const cfg = getLocalStackConfig();
  const apiKey = token
    ? requireKey(cfg.supabaseAnonKey, 'SUPABASE_ANON_KEY')
    : requireKey(cfg.supabaseServiceRoleKey, 'SUPABASE_SERVICE_ROLE_KEY');

  const res = await fetch(`${cfg.supabaseUrl}/rest/v1/${table}`, {
    method: 'POST',
    headers: {
      ...buildSupabaseHeaders(apiKey, token),
      Prefer: 'return=representation',
    },
    body: JSON.stringify(row),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`[localStack] insertRest(${table}) failed (${res.status}): ${errText}`);
  }

  const rows = (await res.json()) as T[];
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error(`[localStack] insertRest(${table}) returned no rows`);
  }
  return rows[0];
}

export async function callRpc<T = Record<string, unknown>>(
  rpcName: string,
  args: Record<string, unknown>,
  token?: string,
): Promise<T> {
  const cfg = getLocalStackConfig();
  const apiKey = token
    ? requireKey(cfg.supabaseAnonKey, 'SUPABASE_ANON_KEY')
    : requireKey(cfg.supabaseServiceRoleKey, 'SUPABASE_SERVICE_ROLE_KEY');

  const res = await fetch(`${cfg.supabaseUrl}/rest/v1/rpc/${rpcName}`, {
    method: 'POST',
    headers: buildSupabaseHeaders(apiKey, token),
    body: JSON.stringify(args),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`[localStack] callRpc(${rpcName}) failed (${res.status}): ${errText}`);
  }
  return (await res.json()) as T;
}

export async function bootstrapParentFamily(params: {
  userId: string;
  accessToken: string;
  displayName: string;
}): Promise<{ familyId: string }> {
  await insertRest(
    'app_memberships',
    {
      user_id: params.userId,
      app_id: 'mythiko_chorio',
      role: 'parent',
      display_name: params.displayName,
    },
    params.accessToken,
  );
  const family = await insertRest<{ id: string }>(
    'families',
    {
      owner_user_id: params.userId,
      parent_name: params.displayName,
    },
    params.accessToken,
  );
  await insertRest(
    'parent_consents',
    {
      family_id: family.id,
      consent_type: 'family_account',
      policy_version: 'v1.0',
    },
    params.accessToken,
  );
  return { familyId: family.id };
}

export async function bootstrapTeacherMembership(params: {
  userId: string;
  accessToken: string;
  displayName: string;
}): Promise<void> {
  await insertRest(
    'app_memberships',
    {
      user_id: params.userId,
      app_id: 'teacher_portal',
      role: 'teacher',
      display_name: params.displayName,
    },
    params.accessToken,
  );
}

export async function resetStubServer(): Promise<void> {
  const cfg = getLocalStackConfig();
  const res = await fetch(`${cfg.stubServerUrl}/__reset`, { method: 'POST' });
  if (!res.ok) {
    throw new Error(`[localStack] resetStubServer failed (${res.status})`);
  }
}

export async function getRecordedStubRequests(): Promise<RecordedStubSnapshot> {
  const cfg = getLocalStackConfig();
  const res = await fetch(`${cfg.stubServerUrl}/__recorded`);
  if (!res.ok) {
    throw new Error(`[localStack] getRecordedStubRequests failed (${res.status})`);
  }
  return (await res.json()) as RecordedStubSnapshot;
}

export async function checkStubHealth(): Promise<boolean> {
  const cfg = getLocalStackConfig();
  try {
    const res = await fetch(`${cfg.stubServerUrl}/__health`);
    return res.ok;
  } catch {
    return false;
  }
}
