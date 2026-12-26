// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  disableOfflineMode,
  downloadOfflinePack,
  formatOfflineBytes,
  getOfflineModeState,
  OFFLINE_CACHE_PREFIX,
  syncOfflinePackIfNeeded,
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

  Object.defineProperty(window, 'caches', {
    configurable: true,
    value: api,
  });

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
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('downloads all manifest assets into a versioned cache with live progress updates', async () => {
    const mockCaches = createMockCacheStorage();
    const fakeFetch = makeManifestFetch(MANIFEST_V1);
    const progressEvents: OfflineDownloadProgress[] = [];

    const state = await downloadOfflinePack((p) => progressEvents.push(p), fakeFetch);

    expect(state.enabled).toBe(true);
    expect(state.downloadedVersion).toBe('v1-abc');
    expect(state.assetCount).toBe(4);
    expect(state.totalBytes).toBe(21_500_000);
    expect(formatOfflineBytes(state.totalBytes)).toBe('20.5 MB');

    expect(progressEvents[0]?.percent).toBe(0);
    expect(progressEvents[progressEvents.length - 1]?.percent).toBe(100);
    expect(mockCaches._stores.has(`${OFFLINE_CACHE_PREFIX}v1-abc`)).toBe(true);
    expect(mockCaches._stores.get(`${OFFLINE_CACHE_PREFIX}v1-abc`)?.size).toBe(4);
  });

  it('refuses a web page served in place of a file, but keeps the app page itself', async () => {
    const mockCaches = createMockCacheStorage();
    const html = (): Response =>
      new Response('<!doctype html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    let clipIsReady = false;
    const fakeFetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.startsWith('/offline-manifest.json')) {
        return new Response(JSON.stringify(MANIFEST_V1), { status: 200 });
      }
      if (url === '/') return html();
      if (url.endsWith('gata.mp3') && !clipIsReady) return html();
      return new Response('ok', { status: 200 });
    });

    await expect(downloadOfflinePack(undefined, fakeFetch)).rejects.toThrow(
      'Got a web page instead of /audio/el/words/gata.mp3',
    );
    expect(mockCaches._stores.has(`${OFFLINE_CACHE_PREFIX}v1-abc`)).toBe(false);
    expect(fakeFetch).toHaveBeenCalledWith('/audio/el/words/gata.mp3', { cache: 'reload' });

    clipIsReady = true;
    await expect(downloadOfflinePack(undefined, fakeFetch)).resolves.toMatchObject({
      enabled: true,
    });
  });

  it('retries a transient single-asset failure and cleans up partial cache on persistent error', async () => {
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

    // Persistent failure rolls back the new partial cache without leaving broken data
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
  });

  it('updates offline assets automatically on a new release and deletes older versioned caches', async () => {
    const mockCaches = createMockCacheStorage();

    // 1. Initial download of v1
    await downloadOfflinePack(undefined, makeManifestFetch(MANIFEST_V1));
    expect(mockCaches._stores.has(`${OFFLINE_CACHE_PREFIX}v1-abc`)).toBe(true);

    // 2. Same release & intact cache -> up-to-date (no re-download)
    const upToDate = await syncOfflinePackIfNeeded(undefined, makeManifestFetch(MANIFEST_V1));
    expect(upToDate.action).toBe('up-to-date');

    // 3. New release deployed (v2) -> downloads v2 and deletes v1 cache
    const updated = await syncOfflinePackIfNeeded(undefined, makeManifestFetch(MANIFEST_V2));
    expect(updated.action).toBe('updated');
    expect(updated.version).toBe('v2-def');
    expect(mockCaches._stores.has(`${OFFLINE_CACHE_PREFIX}v2-def`)).toBe(true);
    expect(mockCaches._stores.has(`${OFFLINE_CACHE_PREFIX}v1-abc`)).toBe(false);
    expect(getOfflineModeState().downloadedVersion).toBe('v2-def');
  });

  it('re-downloads assets on reconnect if iOS Safari evicted the offline cache', async () => {
    const mockCaches = createMockCacheStorage();
    await downloadOfflinePack(undefined, makeManifestFetch(MANIFEST_V1));

    // Simulate iOS Safari 7-day cache eviction
    mockCaches._stores.delete(`${OFFLINE_CACHE_PREFIX}v1-abc`);

    // While offline -> skips cleanly without erroring
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    const offlineRes = await syncOfflinePackIfNeeded(undefined, makeManifestFetch(MANIFEST_V1));
    expect(offlineRes.action).toBe('offline');

    // On reconnect -> detects missing cache and automatically re-downloads
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    const reconnectRes = await syncOfflinePackIfNeeded(undefined, makeManifestFetch(MANIFEST_V1));
    expect(reconnectRes.action).toBe('updated');
    expect(mockCaches._stores.has(`${OFFLINE_CACHE_PREFIX}v1-abc`)).toBe(true);
  });

  it('deletes all offline caches when disabled and cleans stray caches on sync', async () => {
    const mockCaches = createMockCacheStorage();
    await downloadOfflinePack(undefined, makeManifestFetch(MANIFEST_V1));

    const next = await disableOfflineMode();
    expect(next.enabled).toBe(false);
    expect(mockCaches._stores.size).toBe(0);

    // Stray cache left over while disabled is purged on sync
    mockCaches._stores.set(`${OFFLINE_CACHE_PREFIX}stray`, new Map());
    const syncRes = await syncOfflinePackIfNeeded(undefined, makeManifestFetch(MANIFEST_V1));
    expect(syncRes.action).toBe('disabled');
    expect(mockCaches._stores.size).toBe(0);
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
