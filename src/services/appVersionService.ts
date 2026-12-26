/**
 * Client-side deployed version checker and cache-clearing restart helper.
 * Compares the bundle's embedded `__APP_VERSION__` against `/version.json`
 * served live from Cloudflare so outdated PWA tabs can notify the user
 * gently (when healthy) or clearly require an update (on chunk load failure).
 */

export interface AppVersionCheckResult {
  updateAvailable: boolean;
  currentVersion: string;
  deployedVersion: string | null;
}

const STALE_BUNDLE_PATTERNS: readonly RegExp[] = [
  /not a valid JavaScript MIME type/i,
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /error loading dynamically imported module/i,
  /ChunkLoadError/i,
  /Loading chunk [\w-]+ failed/i,
  /Loading CSS chunk [\w-]+ failed/i,
];

export function getRunningAppVersion(): string {
  try {
    if (typeof __APP_VERSION__ === 'string' && __APP_VERSION__.trim()) {
      return __APP_VERSION__.trim();
    }
  } catch {
    // Fallback in non-Vite test environments
  }
  return 'dev';
}

export function isStaleBundleError(error: unknown): boolean {
  let message = '';
  if (typeof error === 'string') {
    message = error;
  } else if (error && typeof error === 'object') {
    const rec = error as { message?: unknown; name?: unknown };
    message = [
      typeof rec.name === 'string' ? rec.name : '',
      typeof rec.message === 'string' ? rec.message : '',
    ]
      .filter(Boolean)
      .join(' ');
  }
  if (!message) return false;
  return STALE_BUNDLE_PATTERNS.some((pattern) => pattern.test(message));
}

export async function checkForAppUpdate(
  fetchImpl: typeof fetch = fetch,
): Promise<AppVersionCheckResult> {
  const currentVersion = getRunningAppVersion();

  if (typeof fetchImpl !== 'function') {
    return { updateAvailable: false, currentVersion, deployedVersion: null };
  }

  try {
    const response = await fetchImpl(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });

    if (!response.ok) {
      return { updateAvailable: false, currentVersion, deployedVersion: null };
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return { updateAvailable: false, currentVersion, deployedVersion: null };
    }

    const data = (await response.json()) as { version?: unknown };
    const deployedVersion =
      typeof data.version === 'string' && data.version.trim() ? data.version.trim() : null;

    if (!deployedVersion || currentVersion === 'dev') {
      return { updateAvailable: false, currentVersion, deployedVersion };
    }

    return {
      updateAvailable: deployedVersion !== currentVersion,
      currentVersion,
      deployedVersion,
    };
  } catch {
    // Offline or transient network error — keep app functioning quietly
    return { updateAvailable: false, currentVersion, deployedVersion: null };
  }
}

/**
 * Clears all Service Worker registrations and Cache Storage entries (preserving
 * localStorage so user auth & progress remain intact) and reloads fresh.
 */
export async function clearCachesAndRestart(): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker?.getRegistrations) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister().catch(() => false)));
    }
  } catch {
    // Ignore SW unregister errors in restricted contexts
  }

  try {
    if ('caches' in window && typeof window.caches?.keys === 'function') {
      const cacheKeys = await window.caches.keys();
      await Promise.all(cacheKeys.map((key) => window.caches.delete(key).catch(() => false)));
    }
  } catch {
    // Ignore Cache Storage errors in restricted contexts
  }

  try {
    const url = new URL(window.location.href);
    url.searchParams.set('_v', String(Date.now()));
    window.location.replace(url.toString());
  } catch {
    window.location.reload();
  }
}
