import { describe, expect, it, vi } from 'vitest';
import { getWallStatus, WallStatus } from '../wallStatus';

vi.mock('cloudflare:workers', () => ({ WorkerEntrypoint: class {} }));

const env = { SUPABASE_URL: 'https://example.supabase.co/', SUPABASE_SECRET_KEY: 'sb_secret_x' };

describe('worker/wallStatus', () => {
  it('asks Supabase for the counts, with the key only in apikey', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => Response.json({ ok: true, openErrors: 2 }));
    await expect(getWallStatus(env, fetchImpl)).resolves.toEqual({ ok: true, openErrors: 2 });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://example.supabase.co/rest/v1/rpc/worker_get_wall_status');
    expect(init?.headers).toEqual({ apikey: 'sb_secret_x', 'Content-Type': 'application/json' });
  });

  it('sends a legacy key as a bearer token too', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => Response.json({}));
    await getWallStatus({ ...env, SUPABASE_SECRET_KEY: 'eyJx' }, fetchImpl);
    expect(fetchImpl.mock.calls[0][1]?.headers).toMatchObject({ Authorization: 'Bearer eyJx' });
  });

  it('fails when Supabase refuses, or is not set up', async () => {
    const refuse = vi.fn<typeof fetch>(async () => new Response(null, { status: 500 }));
    await expect(getWallStatus(env, refuse)).rejects.toThrow('HTTP 500');
    await expect(getWallStatus({}, refuse)).rejects.toThrow('not set up');
  });

  it('offers nothing but getStatus', () => {
    expect(Object.getOwnPropertyNames(WallStatus.prototype)).toEqual(['constructor', 'getStatus']);
  });
});
