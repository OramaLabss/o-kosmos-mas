import { useEffect, useState } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import {
  checkForAppUpdate,
  clearCachesAndRestart,
} from '../../services/appVersionService';
import { syncOfflinePackIfNeeded } from '../../services/offlinePackService';
import { syncQueuedOfflineProgress } from '../../services/supabase/familyAndProgressService';

const VERSION_CHECK_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Quietly checks whether a newer version of Mythiko Chorio has been deployed:
 * - While the app is functioning normally: shows a non-blocking, dismissible
 *   notification so the user can restart & clear cache whenever they want.
 * - On `vite:preloadError` (e.g. background idle prefetch on iOS PWA):
 *   prevents uncaught errors and verifies against `/version.json` before
 *   showing anything — never locks an up-to-date user in an update modal.
 *   Real fatal navigation/chunk crashes are handled by `AppErrorBoundary`.
 */
export function AppUpdateBanner() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const [deployedVersion, setDeployedVersion] = useState<string | null>(null);
  const [isRestarting, setIsRestarting] = useState(false);

  useEffect(() => {
    let active = true;

    // Clean up any one-time cache-bust query param left from a previous restart
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('_v')) {
        url.searchParams.delete('_v');
        window.history.replaceState(window.history.state, '', url.toString());
      }
    } catch {
      // Ignore history errors in restricted environments
    }

    const runCheck = () => {
      void checkForAppUpdate().then((result) => {
        if (!active) return;
        if (result.updateAvailable) {
          setUpdateAvailable(true);
          setDeployedVersion(result.deployedVersion);
        }
      });
    };

    const runReconnectSync = () => {
      runCheck();
      void syncQueuedOfflineProgress();
      void syncOfflinePackIfNeeded();
    };

    runCheck();
    void syncQueuedOfflineProgress();
    void syncOfflinePackIfNeeded();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        runCheck();
      }
    };

    const handlePreloadError = () => {
      // Do NOT call event.preventDefault() here: doing so makes Vite resolve
      // dynamic imports to `undefined` instead of rejecting, which crashes
      // React.lazy with `undefined is not an object (evaluating 'e._result.default')`.
      // Just check whether a newer version is deployed so we can notify the user.
      runCheck();
    };

    const intervalId = window.setInterval(runCheck, VERSION_CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', runReconnectSync);
    window.addEventListener('vite:preloadError', handlePreloadError);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', runReconnectSync);
      window.removeEventListener('vite:preloadError', handlePreloadError);
    };
  }, []);

  const handleRestart = () => {
    setIsRestarting(true);
    void clearCachesAndRestart();
  };

  const isDismissed =
    dismissedVersion !== null && dismissedVersion === (deployedVersion ?? 'dismissed');
  if (!updateAvailable || isDismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 z-[80] mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border-2 border-aegean-cobalt bg-cycladic-white px-3.5 py-2.5 shadow-[0_6px_24px_rgba(11,37,69,0.2)] sm:right-4 sm:left-auto"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-olympus-gold-border bg-olympus-cream text-aegean-navy">
          <Sparkles className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-black text-aegean-navy">
            New version available
          </p>
          <p className="truncate text-[11.5px] font-bold text-aegean-navy-muted">
            Restart whenever you&apos;re ready to update.
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          disabled={isRestarting}
          onClick={handleRestart}
          className="myth-tactile myth-btn-cobalt inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[12px] font-black"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 stroke-[2.6] ${isRestarting ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{isRestarting ? 'Updating...' : 'Restart'}</span>
        </button>
        <button
          type="button"
          onClick={() => setDismissedVersion(deployedVersion ?? 'dismissed')}
          aria-label="Dismiss update notification"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-aegean-navy-muted hover:bg-aegean-mist hover:text-aegean-navy"
        >
          <X className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
