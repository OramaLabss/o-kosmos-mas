import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('cloudflare:workers', () => ({
  WorkerEntrypoint: class<Env = unknown> {
    protected env: Env;
    constructor(env: Env) {
      this.env = env;
    }
  },
}));

import { getWallStatus, WallStatus, type WallStatusEnv } from '../wallStatus';

const env: WallStatusEnv = {
  SUPABASE_URL: 'https://example.supabase.co///',
  SUPABASE_SECRET_KEY: 'sb_secret_x',
};

describe('worker/wallStatus', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('asks Supabase for the counts with sb_secret_ key only in apikey', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => Response.json({ ok: true, openErrors: 2 }));
    await expect(getWallStatus(env, fetchImpl)).resolves.toEqual({ ok: true, openErrors: 2 });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://example.supabase.co/rest/v1/rpc/worker_get_wall_status');
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe('{}');
    expect(init?.headers).toEqual({ apikey: 'sb_secret_x', 'Content-Type': 'application/json' });
  });

  it('sends a legacy key as a bearer token and supports SUPABASE_SERVICE_ROLE_KEY fallback', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => Response.json({ ok: true }));
    await getWallStatus(
      { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'eyJx' },
      fetchImpl,
    );
    expect(fetchImpl.mock.calls[0][1]?.headers).toEqual({
      apikey: 'eyJx',
      Authorization: 'Bearer eyJx',
      'Content-Type': 'application/json',
    });
  });

  it('fails fast when Supabase refuses or credentials are missing/blank', async () => {
    const refuse = vi.fn<typeof fetch>(async () => new Response(null, { status: 500 }));
    await expect(getWallStatus(env, refuse)).rejects.toThrow('HTTP 500');
    await expect(getWallStatus({}, refuse)).rejects.toThrow('not set up');
    await expect(getWallStatus({ SUPABASE_URL: '   ', SUPABASE_SECRET_KEY: '   ' }, refuse)).rejects.toThrow(
      'not set up',
    );
  });

  it('exposes only getStatus on WallStatus and delegates to getWallStatus with this.env', async () => {
    expect(Object.getOwnPropertyNames(WallStatus.prototype)).toEqual(['constructor', 'getStatus']);
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json({ ok: true, activePlayers7d: 5 }));
    const entrypoint = new (WallStatus as unknown as new (e: WallStatusEnv) => WallStatus)(env);
    await expect(entrypoint.getStatus()).resolves.toEqual({ ok: true, activePlayers7d: 5 });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
