/**
 * Mythiko Chorio Pre-React Boot Guard
 *
 * Loaded as an un-hashed same-origin external script (`/boot-guard.js`) so it
 * complies with strict CSP (`script-src 'self'`, no `unsafe-inline`) AND still
 * runs even if a stale cached `index.html` on an iOS Standalone PWA references
 * a deleted `/assets/index-OLDHASH.js` entry bundle.
 *
 * If React has not mounted (`window.__MYTHIKO_BOOTED__ !== true`) within 4s:
 *   1. First occurrence in 60s: clears Cache Storage + unregisters stale Service
 *      Workers + navigates with a cache-busting `?_v=` timestamp so iOS Safari
 *      fetches fresh `index.html` automatically.
 *   2. If still unable to boot (e.g. offline): renders a friendly recovery card
 *      inside `#root` instead of leaving a dead white screen.
 */
(function initMythikoBootGuard() {
  var BOOT_TIMEOUT_MS = 4000;
  var RECOVERY_KEY = 'mythiko_boot_recovery_ts';
  var RECOVERY_WINDOW_MS = 60000;

  function recentlyRecovered() {
    try {
      var raw = window.sessionStorage.getItem(RECOVERY_KEY);
      var ts = raw ? Number(raw) : 0;
      return Number.isFinite(ts) && ts > 0 && Date.now() - ts < RECOVERY_WINDOW_MS;
    } catch {
      return false;
    }
  }

  function markRecoveryAttempt() {
    try {
      window.sessionStorage.setItem(RECOVERY_KEY, String(Date.now()));
    } catch {
      // Ignore private browsing / quota errors
    }
  }

  function clearCachesAndReload() {
    markRecoveryAttempt();
    var tasks = [];
    try {
      if ('caches' in window && window.caches && typeof window.caches.keys === 'function') {
        tasks.push(
          window.caches.keys().then(function (keys) {
            return Promise.all(
              keys.map(function (k) {
                return window.caches.delete(k);
              }),
            );
          }),
        );
      }
    } catch {
      // Ignore cache API errors
    }
    try {
      if (
        'serviceWorker' in navigator &&
        navigator.serviceWorker &&
        typeof navigator.serviceWorker.getRegistrations === 'function'
      ) {
        tasks.push(
          navigator.serviceWorker.getRegistrations().then(function (regs) {
            return Promise.all(
              regs.map(function (reg) {
                return reg.unregister();
              }),
            );
          }),
        );
      }
    } catch {
      // Ignore SW API errors
    }

    var navigate = function () {
      try {
        var url = new URL(window.location.href);
        url.searchParams.set('_v', String(Date.now()));
        window.location.replace(url.toString());
      } catch {
        window.location.reload();
      }
    };

    Promise.allSettled(tasks).then(navigate, navigate);
  }

  function renderRecoveryFallback() {
    var root = document.getElementById('root');
    if (!root || window.__MYTHIKO_BOOTED__ === true) return;
    if (root.children.length > 0) return;

    var wrap = document.createElement('div');
    wrap.style.cssText =
      'min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#EDF5FF;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;';

    var card = document.createElement('div');
    card.style.cssText =
      'max-width:400px;width:100%;background:#FFFFFF;border:2px solid #BFD8F6;border-radius:24px;padding:28px;text-align:center;box-shadow:0 12px 32px rgba(11,37,69,0.12);';

    var badge = document.createElement('p');
    badge.textContent = 'ΜΥΘΙΚΌ ΧΩΡΙΌ • UPDATE REQUIRED';
    badge.style.cssText =
      'margin:0;font-size:11px;font-weight:800;letter-spacing:0.12em;color:#0B4F9C;';

    var title = document.createElement('h1');
    title.textContent = 'Load the latest version';
    title.style.cssText = 'margin:10px 0 0;font-size:22px;font-weight:900;color:#0B2545;';

    var desc = document.createElement('p');
    desc.textContent =
      'A newer version of Mythiko Chorio is available and this older cached screen could not start. Tap below to refresh — your progress is safely saved.';
    desc.style.cssText =
      'margin:10px 0 20px;font-size:14px;line-height:1.5;font-weight:600;color:#334E6E;';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Refresh & Load Latest Version';
    btn.style.cssText =
      'width:100%;padding:14px 20px;border:none;border-radius:14px;background:#0B4F9C;color:#FFFFFF;font-size:15px;font-weight:800;cursor:pointer;';
    btn.addEventListener('click', function () {
      btn.disabled = true;
      btn.textContent = 'Refreshing...';
      clearCachesAndReload();
    });

    card.appendChild(badge);
    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(btn);
    wrap.appendChild(card);
    root.appendChild(wrap);
  }

  function handleBootFailure() {
    if (window.__MYTHIKO_BOOTED__ === true) return;
    if (!recentlyRecovered()) {
      clearCachesAndReload();
      return;
    }
    renderRecoveryFallback();
  }

  // Catch immediate entry-script load errors (e.g. 404/MIME error on deleted /assets/index-*.js)
  window.addEventListener(
    'error',
    function (event) {
      if (window.__MYTHIKO_BOOTED__ === true) return;
      var target = event && event.target;
      if (
        target &&
        target.tagName === 'SCRIPT' &&
        typeof target.src === 'string' &&
        target.src.indexOf('/assets/') !== -1
      ) {
        handleBootFailure();
      }
    },
    true,
  );

  window.setTimeout(handleBootFailure, BOOT_TIMEOUT_MS);
})();
