/**
 * Opt-In Offline Play Pack Manager
 *
 * Manages versioned Cache Storage packs (`mythiko-offline-<version>`) built
 * from `/offline-manifest.json`. Off by default; when enabled by a parent:
 *  - Downloads all app bundles, Greek audio MP3s, and story/map images with
 *    progress reporting and retry-once resilience.
 *  - Automatically cleans up older `mythiko-offline-*` caches after a new
 *    version is cached.
 *  - On reconnect or new release, verifies the cache still exists (handling
 *    iOS Safari 7-day cache eviction) and refreshes outdated packs silently.
 */

export const OFFLINE_CACHE_PREFIX = 'mythiko-offline-';
const OFFLINE_STATE_KEY = 'mythiko_offline_mode_v1';
const DOWNLOAD_CONCURRENCY = 6;

export interface OfflineManifest {
  version: string;
  builtAt: string;
  totalBytes: number;
  assets: string[];
}

export interface OfflineModeState {
  enabled: boolean;
  downloadedVersion: string | null;
  downloadedAt: string | null;
  assetCount: number;
  totalBytes: number;
}

export interface OfflineDownloadProgress {
  completed: number;
  total: number;
  percent: number;
  currentAsset: string;
}

export interface OfflineSyncResult {
  action: 'disabled' | 'offline' | 'unsupported' | 'up-to-date' | 'updated' | 'error';
  version?: string | null;
  error?: string;
}

const DEFAULT_STATE: OfflineModeState = {
  enabled: false,
  downloadedVersion: null,
  downloadedAt: null,
  assetCount: 0,
  totalBytes: 0,
};

let activeDownloadPromise: Promise<OfflineModeState> | null = null;

export function isOfflineStorageSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'caches' in window &&
    Boolean(window.caches) &&
    typeof window.caches.open === 'function'
  );
}

export function getOfflineModeState(): OfflineModeState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_STATE };
  }
  try {
    const raw = window.localStorage.getItem(OFFLINE_STATE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<OfflineModeState>;
    return {
      enabled: parsed.enabled === true,
      downloadedVersion:
        typeof parsed.downloadedVersion === 'string' ? parsed.downloadedVersion : null,
      downloadedAt: typeof parsed.downloadedAt === 'string' ? parsed.downloadedAt : null,
      assetCount: typeof parsed.assetCount === 'number' ? parsed.assetCount : 0,
      totalBytes: typeof parsed.totalBytes === 'number' ? parsed.totalBytes : 0,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function saveOfflineModeState(state: OfflineModeState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(OFFLINE_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function formatOfflineBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${mb.toFixed(1)} MB`;
}

export async function fetchOfflineManifest(
  fetchImpl: typeof fetch = fetch,
): Promise<OfflineManifest> {
  const res = await fetchImpl(`/offline-manifest.json?t=${Date.now()}`, {
    cache: 'no-store',
    headers: { 'Cache-Control': 'no-cache' },
  });
  if (!res.ok) {
    throw new Error(`Could not load offline manifest (HTTP ${res.status})`);
  }
  const data = (await res.json()) as Partial<OfflineManifest>;
  if (!data || typeof data.version !== 'string' || !Array.isArray(data.assets)) {
    throw new Error('Invalid offline manifest format');
  }
  const cleanAssets = data.assets.filter(
    (item): item is string => typeof item === 'string' && item.startsWith('/'),
  );
  return {
    version: data.version,
    builtAt: typeof data.builtAt === 'string' ? data.builtAt : new Date().toISOString(),
    totalBytes: typeof data.totalBytes === 'number' ? data.totalBytes : 0,
    assets: cleanAssets,
  };
}

export async function deleteOfflineCaches(keepCacheName?: string): Promise<number> {
  if (!isOfflineStorageSupported()) return 0;
  const keys = await window.caches.keys();
  const toDelete = keys.filter(
    (k) => k.startsWith(OFFLINE_CACHE_PREFIX) && k !== keepCacheName,
  );
  await Promise.all(toDelete.map((k) => window.caches.delete(k)));
  return toDelete.length;
}

/**
 * The host answers an unknown path with the app's HTML and status 200 (also seen briefly while
 * a release is still spreading), so `res.ok` alone would cache a web page as a clip or image.
 */
function isHtmlInPlaceOfFile(assetPath: string, res: Response): boolean {
  if (assetPath === '/') return false;
  return res.headers.get('content-type')?.toLowerCase().includes('text/html') ?? false;
}

async function fetchAndCacheAsset(
  cache: Cache,
  assetPath: string,
  fetchImpl: typeof fetch,
): Promise<void> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      // A retry skips the browser cache so it cannot be handed the same bad response again.
      const res = await fetchImpl(assetPath, {
        cache: assetPath === '/' ? 'no-store' : attempt > 0 ? 'reload' : 'default',
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${assetPath}`);
      }
      if (isHtmlInPlaceOfFile(assetPath, res)) {
        throw new Error(`Got a web page instead of ${assetPath}`);
      }
      await cache.put(assetPath, res.clone());
      return;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`Failed to cache ${assetPath}`);
}

export async function downloadOfflinePack(
  onProgress?: (progress: OfflineDownloadProgress) => void,
  fetchImpl: typeof fetch = fetch,
): Promise<OfflineModeState> {
  if (!isOfflineStorageSupported()) {
    throw new Error('Offline storage is not supported in this browser.');
  }
  if (activeDownloadPromise) {
    return activeDownloadPromise;
  }

  const run = async (): Promise<OfflineModeState> => {
    const manifest = await fetchOfflineManifest(fetchImpl);
    const cacheName = `${OFFLINE_CACHE_PREFIX}${manifest.version}`;
    const hadIntactCache = await verifyOfflineCacheIntact(manifest.version);
    const cache = await window.caches.open(cacheName);
    const hasRootAsset = manifest.assets.includes('/');
    const nonRootAssets = manifest.assets.filter((asset) => asset !== '/');
    const total = nonRootAssets.length + (hasRootAsset ? 1 : 0);
    let completed = 0;
    let cursor = 0;

    onProgress?.({ completed: 0, total, percent: 0, currentAsset: '' });

    try {
      const workers = Array.from(
        { length: Math.min(DOWNLOAD_CONCURRENCY, Math.max(1, nonRootAssets.length)) },
        async () => {
          while (cursor < nonRootAssets.length) {
            const idx = cursor;
            cursor += 1;
            const assetPath = nonRootAssets[idx];
            if (!assetPath) continue;
            await fetchAndCacheAsset(cache, assetPath, fetchImpl);
            completed += 1;
            onProgress?.({
              completed,
              total,
              percent: total > 0 ? Math.round((completed / total) * 100) : 100,
              currentAsset: assetPath,
            });
          }
        },
      );

      await Promise.all(workers);

      // Cache the app shell ('/') last as a commit marker so verifyOfflineCacheIntact()
      // and the offline SW fallback never treat a partially downloaded pack as complete.
      if (hasRootAsset) {
        await fetchAndCacheAsset(cache, '/', fetchImpl);
        completed += 1;
        onProgress?.({
          completed,
          total,
          percent: total > 0 ? Math.round((completed / total) * 100) : 100,
          currentAsset: '/',
        });
      }
    } catch (err) {
      // Remove incomplete partial cache so we never serve half-cached bundles,
      // but preserve an already-intact pack if a refresh fails (e.g. going offline mid-sync).
      if (!hadIntactCache) {
        await window.caches.delete(cacheName).catch(() => {});
      }
      throw err;
    }

    // Remove all older versioned offline caches now that the new pack is complete
    await deleteOfflineCaches(cacheName);

    // Best-effort request persistent storage so iOS/browsers retain the pack longer
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.storage &&
        typeof navigator.storage.persist === 'function'
      ) {
        await navigator.storage.persist();
      }
    } catch {
      // Ignore storage persistence permission errors
    }

    const nextState: OfflineModeState = {
      enabled: true,
      downloadedVersion: manifest.version,
      downloadedAt: new Date().toISOString(),
      assetCount: total,
      totalBytes: manifest.totalBytes,
    };
    saveOfflineModeState(nextState);
    return nextState;
  };

  activeDownloadPromise = run().finally(() => {
    activeDownloadPromise = null;
  });

  return activeDownloadPromise;
}

export async function disableOfflineMode(): Promise<OfflineModeState> {
  await deleteOfflineCaches();
  const nextState: OfflineModeState = { ...DEFAULT_STATE };
  saveOfflineModeState(nextState);
  return nextState;
}

export async function verifyOfflineCacheIntact(version: string | null): Promise<boolean> {
  if (!version || !isOfflineStorageSupported()) return false;
  const cacheName = `${OFFLINE_CACHE_PREFIX}${version}`;
  const keys = await window.caches.keys();
  if (!keys.includes(cacheName)) return false;
  const cache = await window.caches.open(cacheName);
  const rootMatch = await cache.match('/');
  return Boolean(rootMatch);
}

/**
 * Called on app boot, reconnect (`online`), and new release detection:
 * - If Offline Mode is disabled: cleans up any stray `mythiko-offline-*` caches.
 * - If Offline Mode is enabled and device is online: checks latest manifest
 *   version AND verifies iOS Safari hasn't evicted the cached pack. If outdated
 *   or evicted, downloads the updated pack and deletes old caches.
 */
export async function syncOfflinePackIfNeeded(
  onProgress?: (progress: OfflineDownloadProgress) => void,
  fetchImpl: typeof fetch = fetch,
): Promise<OfflineSyncResult> {
  const state = getOfflineModeState();
  if (!state.enabled) {
    await deleteOfflineCaches().catch(() => {});
    return { action: 'disabled' };
  }
  if (!isOfflineStorageSupported()) {
    return { action: 'unsupported' };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { action: 'offline', version: state.downloadedVersion };
  }

  try {
    const manifest = await fetchOfflineManifest(fetchImpl);
    const cacheIntact = await verifyOfflineCacheIntact(state.downloadedVersion);
    if (state.downloadedVersion === manifest.version && cacheIntact) {
      return { action: 'up-to-date', version: state.downloadedVersion };
    }
    const updated = await downloadOfflinePack(onProgress, fetchImpl);
    return { action: 'updated', version: updated.downloadedVersion };
  } catch (err) {
    return {
      action: 'error',
      version: state.downloadedVersion,
      error: err instanceof Error ? err.message : 'Offline sync failed',
    };
  }
}
