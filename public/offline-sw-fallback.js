/**
 * Mythiko Chorio Opt-In Offline Service Worker Fallback
 *
 * Imported into the generated Workbox `sw.js` via `workbox.importScripts`.
 * - Online: ALWAYS fetches fresh HTML (`cache: 'no-store'`) and assets from
 *   the network first — never serves stale cached JS/HTML while online.
 * - Offline (network failure): ONLY if the parent has opted into Offline Play
 *   Mode (which populates a `mythiko-offline-*` cache), serves the matching
 *   cached asset (or cached `/` app shell for SPA navigations).
 */
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname === '/version.json' ||
    url.pathname === '/offline-manifest.json'
  ) {
    return;
  }

  const isNavigate = req.mode === 'navigate';
  const isOfflineAsset =
    isNavigate ||
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/audio/') ||
    url.pathname.startsWith('/images/') ||
    url.pathname === '/manifest.webmanifest' ||
    url.pathname === '/boot-guard.js';

  if (!isOfflineAsset) return;

  event.respondWith(
    (async () => {
      try {
        if (isNavigate) {
          return await fetch(req, { cache: 'no-store' });
        }
        return await fetch(req);
      } catch {
        const cacheNames = await caches.keys();
        const offlineCaches = cacheNames.filter((name) => name.startsWith('mythiko-offline-'));
        for (const name of offlineCaches) {
          const cache = await caches.open(name);
          const match = isNavigate
            ? (await cache.match('/')) || (await cache.match('/index.html'))
            : await cache.match(url.pathname);
          if (match) return match;
        }
        throw new Error('Offline and no cached offline pack available');
      }
    })(),
  );
});
