import { WorkerEntrypoint } from 'cloudflare:workers';

export interface WallStatusEnv {
  SUPABASE_URL?: string;
  SUPABASE_SECRET_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

const TIMEOUT_MS = 5_000;

/** Reads the counts for the wall dashboard. They hold no personal data. */
export async function getWallStatus(
  env: WallStatusEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<Record<string, unknown>> {
  const url = env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = (env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY)?.trim();
  if (!url || !key) throw new Error('Supabase is not set up');

  const headers: Record<string, string> = { apikey: key, 'Content-Type': 'application/json' };
  // New `sb_secret_` keys are not JWTs, so they only go in `apikey`.
  if (!key.startsWith('sb_secret_')) headers.Authorization = `Bearer ${key}`;

  const res = await fetchImpl(`${url}/rest/v1/rpc/worker_get_wall_status`, {
    method: 'POST',
    headers,
    body: '{}',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Wall status failed with HTTP ${res.status}`);
  return (await res.json()) as Record<string, unknown>;
}

/**
 * Lets the Orama Wall Worker ask for those counts through a service binding.
 * Only Workers in the same Cloudflare account can bind to it: it has no public address.
 */
export class WallStatus extends WorkerEntrypoint<WallStatusEnv> {
  async getStatus(): Promise<Record<string, unknown>> {
    return getWallStatus(this.env);
  }
}
