import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const createClientMock = vi.fn<(url: string, key: string, options: unknown) => { url: string }>();

vi.mock('@supabase/supabase-js', () => ({
  createClient: createClientMock,
}));

describe('src/lib/supabase', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    createClientMock.mockImplementation((url) => ({ url }));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('creates a configured Supabase client with X-App-Version header when env vars are valid', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', ' https://my-project.supabase.co ');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', ' anon-public-key-123 ');
    vi.stubGlobal('__APP_VERSION__', 'abc123-build');

    const mod = await import('../supabase');

    expect(mod.isSupabaseConfigured).toBe(true);
    expect(mod.APP_VERSION).toBe('abc123-build');
    expect(mod.supabase).toEqual({ url: 'https://my-project.supabase.co' });
    expect(createClientMock).toHaveBeenCalledWith(
      'https://my-project.supabase.co',
      'anon-public-key-123',
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
        global: {
          headers: {
            'X-App-Version': 'abc123-build',
          },
        },
      },
    );
  });

  it('falls back APP_VERSION to "dev" when __APP_VERSION__ is not a string', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://my-project.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key');
    vi.stubGlobal('__APP_VERSION__', undefined);

    const mod = await import('../supabase');

    expect(mod.APP_VERSION).toBe('dev');
    expect(createClientMock).toHaveBeenCalledWith(
      'https://my-project.supabase.co',
      'anon-key',
      expect.objectContaining({
        global: { headers: { 'X-App-Version': 'dev' } },
      }),
    );
  });

  it.each([
    ['undefined env vars', undefined, undefined],
    ['missing env vars', '', ''],
    ['placeholder URL', 'https://your-project-id.supabase.co', 'anon-key'],
    ['placeholder anon key', 'https://my-project.supabase.co', 'your_supabase_anon_public_key'],
    ['non-http URL', 'wss://my-project.supabase.co', 'anon-key'],
    ['whitespace anon key', 'https://my-project.supabase.co', '   '],
  ])('returns null client for %s', async (_label, url, key) => {
    vi.stubEnv('VITE_SUPABASE_URL', url as string);
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', key as string);

    const mod = await import('../supabase');

    expect(mod.isSupabaseConfigured).toBe(false);
    expect(mod.supabase).toBeNull();
    expect(createClientMock).not.toHaveBeenCalled();
  });
});
