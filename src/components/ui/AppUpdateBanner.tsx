import { useEffect, useState } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import {
  checkForAppUpdate,
  clearCachesAndRestart,
} from '../../services/appVersionService';

const VERSION_CHECK_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Quietly checks whether a newer version of Mythiko Chorio has been deployed:
 * - While the app is functioning normally: shows a non-blocking notification
 *   so the user can restart & clear cache whenever they want.
 * - If Vite reports a chunk preload failure (`vite:preloadError`): shows a
 *   clear blocking dialog explaining that the latest version must be loaded.
 */
export function AppUpdateBanner() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const [deployedVersion, setDeployedVersion] = useState<string | null>(null);
  const [updateRequiredByError, setUpdateRequiredByError] = useState(false);
  const [isRestarting, setIsRestarting] = useState(false);

  useEffect(() => {
    let active = true;

    const runCheck = () => {
      void checkForAppUpdate().then((result) => {
        if (!active) return;
        if (result.updateAvailable) {
          setUpdateAvailable(true);
          setDeployedVersion(result.deployedVersion);
        }
      });
    };

    runCheck();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        runCheck();
      }
    };

    const handlePreloadError = (event: Event) => {
      event.preventDefault();
      setUpdateRequiredByError(true);
    };

    const intervalId = window.setInterval(runCheck, VERSION_CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', runCheck);
    window.addEventListener('vite:preloadError', handlePreloadError);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', runCheck);
      window.removeEventListener('vite:preloadError', handlePreloadError);
    };
  }, []);

  const handleRestart = () => {
    setIsRestarting(true);
    void clearCachesAndRestart();
  };

  if (updateRequiredByError) {
    return (
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="update-required-title"
        className="fixed inset-0 z-[100] flex items-center justify-center bg-aegean-navy/60 px-4 backdrop-blur-xs"
      >
        <div className="myth-panel-static max-w-md rounded-[28px] bg-cycladic-white p-7 text-center shadow-2xl">
          <p className="text-xs font-extrabold uppercase tracking-wider text-aegean-cobalt">
            Απαιτείται Ενημέρωση • Update Required
          </p>
          <h2
            id="update-required-title"
            className="mt-2 text-2xl font-black text-aegean-navy"
          >
            You must load the latest version
          </h2>
          <p className="mt-2.5 text-sm font-semibold leading-relaxed text-aegean-navy-muted">
            A newer version of Mythiko Chorio has been deployed and this older cached version
            could not load the next screen. Tap below to clear the cache and restart — your
            progress is safely saved.
          </p>
          <button
            type="button"
            disabled={isRestarting}
            onClick={handleRestart}
            className="myth-tactile myth-btn-cobalt mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] px-6 py-2.5 text-[15px] font-extrabold"
          >
            <RefreshCw
              className={`h-4 w-4 stroke-[2.6] ${isRestarting ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isRestarting ? 'Updating & Clearing Cache...' : 'Restart & Load Latest Version'}</span>
          </button>
        </div>
      </div>
    );
  }

  const isDismissed = deployedVersion !== null && dismissedVersion === deployedVersion;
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
