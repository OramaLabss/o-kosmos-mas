// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteOfflineCaches,
  disableOfflineMode,
  downloadOfflinePack,
  fetchOfflineManifest,
  formatOfflineBytes,
  getOfflineModeState,
  isOfflineStorageSupported,
  OFFLINE_CACHE_PREFIX,
  syncOfflinePackIfNeeded,
  verifyOfflineCacheIntact,
  type OfflineDownloadProgress,
  type OfflineManifest,
} from '../offlinePackService';

function createMockCacheStorage() {
  const stores = new Map<string, Map<string, Response>>();

  const api = {
    open: vi.fn<(name: string) => Promise<Cache>>(async (name) => {
      if (!stores.has(name)) stores.set(name, new Map());
      const bucket = stores.get(name)!;
      return {
        put: vi.fn<(req: RequestInfo | URL, res: Response) => Promise<void>>(async (req, res) => {
          bucket.set(String(req), res);
        }),
        match: vi.fn<(req: RequestInfo | URL) => Promise<Response | undefined>>(async (req) => {
          return bucket.get(String(req));
        }),
      } as unknown as Cache;
    }),
    keys: vi.fn<() => Promise<string[]>>(async () => Array.from(stores.keys())),
    delete: vi.fn<(name: string) => Promise<boolean>>(async (name) => stores.delete(name)),
    _stores: stores,
  };

  Object.defineProperty(window, 'caches', { configurable: true, value: api });
  return api;
}

const MANIFEST_V1: OfflineManifest = {
  version: 'v1-abc',
  builtAt: '2026-12-26T20:00:00.000Z',
  totalBytes: 21_500_000,
  assets: ['/', '/assets/index-v1.js', '/audio/el/words/gata.mp3', '/images/mythiko/owl.png'],
};

const MANIFEST_V2: OfflineManifest = {
  version: 'v2-def',
  builtAt: '2026-12-27T08:00:00.000Z',
  totalBytes: 22_100_000,
  assets: ['/', '/assets/index-v2.js', '/audio/el/words/gata.mp3', '/images/mythiko/owl.png'],
};

function makeManifestFetch(manifest: OfflineManifest): typeof fetch {
  return vi.fn<typeof fetch>(async (input) => {
    const url = String(input);
    if (url.startsWith('/offline-manifest.json')) {
      return new Response(JSON.stringify(manifest), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(`asset:${url}`, { status: 200 });
  });
}

describe('offlinePackService', () => {
  beforeEach(() => {
    window.localStorage.clear();
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    Object.defineProperty(navigator, 'storage', { configurable: true, value: undefined });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('formats byte sizes cleanly for 0, NaN, negative, KB, and MB', () => {
    expect(formatOfflineBytes(0)).toBe('0 MB');
    expect(formatOfflineBytes(-500)).toBe('0 MB');
    expect(formatOfflineBytes(Number.NaN)).toBe('0 MB');
    expect(formatOfflineBytes(Number.POSITIVE_INFINITY)).toBe('0 MB');
    expect(formatOfflineBytes(100)).toBe('1 KB');
    expect(formatOfflineBytes(50_000)).toBe('49 KB');
    expect(formatOfflineBytes(21_500_000)).toBe('20.5 MB');
  });

  it('handles corrupt and partially malformed localStorage state and quota errors', async () => {
    window.localStorage.setItem('mythiko_offline_mode_v1', '{broken-json');
    expect(getOfflineModeState()).toEqual({
      enabled: false,
      downloadedVersion: null,
      downloadedAt: null,
      assetCount: 0,
      totalBytes: 0,
    });

    window.localStorage.setItem(
      'mythiko_offline_mode_v1',
      JSON.stringify({
        enabled: 'yes',
        downloadedVersion: 123,
        downloadedAt: false,
        assetCount: '4',
        totalBytes: null,
      }),
    );
    expect(getOfflineModeState()).toEqual({
      enabled: false,
      downloadedVersion: null,
      downloadedAt: null,
      assetCount: 0,
      totalBytes: 0,
    });

    createMockCacheStorage();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const state = await downloadOfflinePack(undefined, makeManifestFetch(MANIFEST_V1));
    expect(state.enabled).toBe(true);

    const origStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', { configurable: true, value: undefined });
    try {
      expect(getOfflineModeState()).toEqual({
        enabled: false,
        downloadedVersion: null,
        downloadedAt: null,
        assetCount: 0,
        totalBytes: 0,
      });
    } finally {
      if (origStorage) Object.defineProperty(window, 'localStorage', origStorage);
    }
  });

  it('validates manifest responses and filters out non-string and relative asset entries', async () => {
    const httpErrFetch = vi.fn<typeof fetch>(async () => new Response('missing', { status: 404 }));
    await expect(fetchOfflineManifest(httpErrFetch)).rejects.toThrow('HTTP 404');

    const invalidFetch = vi.fn<typeof fetch>(
      async () => new Response(JSON.stringify({ version: 123 }), { status: 200 }),
    );
    await expect(fetchOfflineManifest(invalidFetch)).rejects.toThrow('Invalid offline manifest');

    const mixedFetch = vi.fn<typeof fetch>(
      async () =>
        new Response(
          JSON.stringify({
            version: 'v3',
            assets: ['/', '/a.js', 'relative.js', 42, null, 'https://evil.test/x.js'],
          }),
          { status: 200 },
        ),
    );
    const parsed = await fetchOfflineManifest(mixedFetch);
    expect(parsed.version).toBe('v3');
    expect(parsed.assets).toEqual(['/', '/a.js']);
    expect(parsed.totalBytes).toBe(0);
    expect(typeof parsed.builtAt).toBe('string');
  });

  it('handles unsupported caches gracefully across helpers', async () => {
    Object.defineProperty(window, 'caches', { configurable: true, value: undefined });
    expect(isOfflineStorageSupported()).toBe(false);
    expect(await deleteOfflineCaches()).toBe(0);
    expect(await verifyOfflineCacheIntact('v1-abc')).toBe(false);
    await expect(downloadOfflinePack(undefined, makeManifestFetch(MANIFEST_V1))).rejects.toThrow(
      'not supported',
    );

    window.localStorage.setItem(
      'mythiko_offline_mode_v1',
      JSON.stringify({ enabled: true, downloadedVersion: 'v1-abc' }),
    );
    expect(await syncOfflinePackIfNeeded(undefined, makeManifestFetch(MANIFEST_V1))).toEqual({
      action: 'unsupported',
    });
  });

  it('downloads assets with progress updates, dedupes concurrent calls, and ignores storage.persist rejection', async () => {
    const mockCaches = createMockCacheStorage();
    const fakeFetch = makeManifestFetch(MANIFEST_V1);
    const persistMock = vi.fn<() => Promise<boolean>>().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { persist: persistMock },
    });

    const progressEvents: OfflineDownloadProgress[] = [];
    const p1 = downloadOfflinePack((p) => progressEvents.push(p), fakeFetch);
    const p2 = downloadOfflinePack(undefined, fakeFetch);
    const [state1, state2] = await Promise.all([p1, p2]);

    expect(state1).toEqual(state2);
    expect(state1.enabled).toBe(true);
    expect(state1.downloadedVersion).toBe('v1-abc');
    expect(state1.assetCount).toBe(4);
    expect(persistMock).toHaveBeenCalledTimes(1);
    expect(progressEvents[0]?.percent).toBe(0);
    expect(progressEvents[progressEvents.length - 1]?.percent).toBe(100);
    expect(mockCaches._stores.get(`${OFFLINE_CACHE_PREFIX}v1-abc`)?.size).toBe(4);

    // Manifest was fetched only once thanks to concurrent download dedupe
    const manifestCalls = (fakeFetch as ReturnType<typeof vi.fn>).mock.calls.filter((c) =>
      String(c[0]).startsWith('/offline-manifest.json'),
    );
    expect(manifestCalls).toHaveLength(1);
  });

  it('retries transient failure, rolls back partial cache, and wraps non-Error fetch rejection', async () => {
    const mockCaches = createMockCacheStorage();
    let gataAttempts = 0;

    const flakyFetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.startsWith('/offline-manifest.json')) {
        return new Response(JSON.stringify(MANIFEST_V1), { status: 200 });
      }
      if (url === '/audio/el/words/gata.mp3' && gataAttempts === 0) {
        gataAttempts += 1;
        return new Response('temporary 503', { status: 503 });
      }
      return new Response('ok', { status: 200 });
    });

    const recovered = await downloadOfflinePack(undefined, flakyFetch);
    expect(recovered.enabled).toBe(true);
    expect(gataAttempts).toBe(1);

    const brokenFetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.startsWith('/offline-manifest.json')) {
        return new Response(JSON.stringify(MANIFEST_V2), { status: 200 });
      }
      if (url === '/assets/index-v2.js') {
        return new Response('missing', { status: 404 });
      }
      return new Response('ok', { status: 200 });
    });
    await expect(downloadOfflinePack(undefined, brokenFetch)).rejects.toThrow('HTTP 404');
    expect(mockCaches._stores.has(`${OFFLINE_CACHE_PREFIX}v2-def`)).toBe(false);

    const nonErrorFetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.startsWith('/offline-manifest.json')) {
        return new Response(JSON.stringify(MANIFEST_V2), { status: 200 });
      }
      if (url === '/assets/index-v2.js') {
        return Promise.reject('raw string rejection');
      }
      return new Response('ok', { status: 200 });
    });
    await expect(downloadOfflinePack(undefined, nonErrorFetch)).rejects.toThrow(
      'Failed to cache /assets/index-v2.js',
    );

    // Swallow cache delete failure during partial rollback
    mockCaches.delete.mockRejectedValueOnce(new Error('cache busy'));
    await expect(downloadOfflinePack(undefined, brokenFetch)).rejects.toThrow('HTTP 404');
  });

  it('updates on new release, handles eviction/offline, and surfaces sync errors', async () => {
    const mockCaches = createMockCacheStorage();
    await downloadOfflinePack(undefined, makeManifestFetch(MANIFEST_V1));

    const upToDate = await syncOfflinePackIfNeeded(undefined, makeManifestFetch(MANIFEST_V1));
    expect(upToDate.action).toBe('up-to-date');

    const updated = await syncOfflinePackIfNeeded(undefined, makeManifestFetch(MANIFEST_V2));
    expect(updated.action).toBe('updated');
    expect(updated.version).toBe('v2-def');
    expect(mockCaches._stores.has(`${OFFLINE_CACHE_PREFIX}v1-abc`)).toBe(false);

    // Sync error catch with Error and non-Error throw
    const syncErr = await syncOfflinePackIfNeeded(
      undefined,
      vi.fn<typeof fetch>().mockRejectedValue(new Error('DNS failure')),
    );
    expect(syncErr).toEqual({
      action: 'error',
      version: 'v2-def',
      error: 'DNS failure',
    });

    const syncNonErr = await syncOfflinePackIfNeeded(
      undefined,
      vi.fn<typeof fetch>().mockRejectedValue('boom'),
    );
    expect(syncNonErr).toEqual({
      action: 'error',
      version: 'v2-def',
      error: 'Offline sync failed',
    });

    // Simulate cache eviction + offline + reconnect
    mockCaches._stores.delete(`${OFFLINE_CACHE_PREFIX}v2-def`);
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    expect((await syncOfflinePackIfNeeded(undefined, makeManifestFetch(MANIFEST_V2))).action).toBe(
      'offline',
    );
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    expect((await syncOfflinePackIfNeeded(undefined, makeManifestFetch(MANIFEST_V2))).action).toBe(
      'updated',
    );
  });

  it('deletes all offline caches when disabled and cleans stray caches on sync', async () => {
    const mockCaches = createMockCacheStorage();
    await downloadOfflinePack(undefined, makeManifestFetch(MANIFEST_V1));

    const next = await disableOfflineMode();
    expect(next.enabled).toBe(false);
    expect(mockCaches._stores.size).toBe(0);

    mockCaches._stores.set(`${OFFLINE_CACHE_PREFIX}stray`, new Map());
    expect((await syncOfflinePackIfNeeded(undefined, makeManifestFetch(MANIFEST_V1))).action).toBe(
      'disabled',
    );
    expect(mockCaches._stores.size).toBe(0);
    expect(await verifyOfflineCacheIntact(null)).toBe(false);

    // Swallow stray cache cleanup error when disabled
    mockCaches.keys.mockRejectedValueOnce(new Error('keys denied'));
    expect((await syncOfflinePackIfNeeded(undefined, makeManifestFetch(MANIFEST_V1))).action).toBe(
      'disabled',
    );
  });

  it('caches the root app shell last as a commit marker and preserves an intact cache on failed refresh', async () => {
    const mockCaches = createMockCacheStorage();
    const putOrder: string[] = [];
    const origOpen = mockCaches.open.getMockImplementation()!;
    mockCaches.open.mockImplementation(async (name) => {
      const cache = await origOpen(name);
      const origPut = (cache.put as ReturnType<typeof vi.fn>).getMockImplementation()!;
      (cache.put as ReturnType<typeof vi.fn>).mockImplementation(
        async (req: RequestInfo | URL, res: Response) => {
          putOrder.push(String(req));
          return origPut(req, res);
        },
      );
      return cache;
    });

    await downloadOfflinePack(undefined, makeManifestFetch(MANIFEST_V1));
    expect(putOrder[putOrder.length - 1]).toBe('/');
    expect(mockCaches._stores.get(`${OFFLINE_CACHE_PREFIX}v1-abc`)?.has('/')).toBe(true);

    // If a refresh of the same version fails mid-download, preserve the existing intact pack
    const failingRefreshFetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.startsWith('/offline-manifest.json')) {
        return new Response(JSON.stringify(MANIFEST_V1), { status: 200 });
      }
      if (url === '/audio/el/words/gata.mp3') {
        return new Response('offline', { status: 503 });
      }
      return new Response('ok', { status: 200 });
    });

    await expect(downloadOfflinePack(undefined, failingRefreshFetch)).rejects.toThrow('HTTP 503');
    expect(mockCaches._stores.has(`${OFFLINE_CACHE_PREFIX}v1-abc`)).toBe(true);
    expect(await verifyOfflineCacheIntact('v1-abc')).toBe(true);

    // Also handles a manifest without a root '/' entry
    const noRootManifest: OfflineManifest = {
      version: 'v3-noroot',
      builtAt: '2026-12-28T00:00:00.000Z',
      totalBytes: 1000,
      assets: ['/assets/only.js'],
    };
    const noRootState = await downloadOfflinePack(undefined, makeManifestFetch(noRootManifest));
    expect(noRootState.assetCount).toBe(1);
    expect(mockCaches._stores.get(`${OFFLINE_CACHE_PREFIX}v3-noroot`)?.has('/assets/only.js')).toBe(
      true,
    );
  });

  it('ships Network-First SW fallback script that never caches /api or manifests', () => {
    const swScript = readFileSync(
      resolve(process.cwd(), 'public/offline-sw-fallback.js'),
      'utf8',
    );
    expect(swScript).toContain("cache: 'no-store'");
    expect(swScript).toContain("startsWith('mythiko-offline-')");
    expect(swScript).toContain("'/offline-manifest.json'");
    expect(swScript).toContain("'/version.json'");
  });
});
