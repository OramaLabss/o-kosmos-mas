import { useEffect, useState } from 'react';
import { CloudDownload, RefreshCw, Trash2, Wifi, WifiOff } from 'lucide-react';
import {
  MythBadge,
  MythButton,
  MythCard,
  MythToggle,
} from '../../components/ui/MythPrimitives';
import {
  disableOfflineMode,
  downloadOfflinePack,
  formatOfflineBytes,
  getOfflineModeState,
  isOfflineStorageSupported,
  syncOfflinePackIfNeeded,
  type OfflineDownloadProgress,
  type OfflineModeState,
} from '../../services/offlinePackService';
import { getPendingOfflineProgressCount } from '../../services/offlineProgressQueue';
import { syncQueuedOfflineProgress } from '../../services/supabase/familyAndProgressService';
import { showToast } from '../../store/useToastStore';

export function OfflineModeCard() {
  const supported = isOfflineStorageSupported();
  const [state, setState] = useState<OfflineModeState>(() => getOfflineModeState());
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<OfflineDownloadProgress | null>(null);
  const [pendingSyncCount, setPendingSyncCount] = useState(() => getPendingOfflineProgressCount());
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void syncQueuedOfflineProgress()
        .then(() => {
          setPendingSyncCount(getPendingOfflineProgressCount());
        })
        .catch(() => {
          setPendingSyncCount(getPendingOfflineProgressCount());
        });
      void syncOfflinePackIfNeeded((p) => setProgress(p))
        .then((res) => {
          if (res.action === 'updated') {
            setState(getOfflineModeState());
          }
          setProgress(null);
        })
        .catch(() => {
          setProgress(null);
        });
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleToggleOffline = async (nextEnabled: boolean) => {
    setErrorMsg(null);
    if (!nextEnabled) {
      try {
        const next = await disableOfflineMode();
        setState(next);
        setProgress(null);
        showToast({
          message: 'Offline Play Mode disabled',
          subMessage: 'Downloaded offline assets were removed from this device.',
          tone: 'cobalt',
        });
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Could not clear offline pack. Please try again.',
        );
      }
      return;
    }

    if (!isOnline) {
      setErrorMsg('Connect to Wi-Fi or mobile data once to download the offline pack.');
      return;
    }

    setDownloading(true);
    setProgress({ completed: 0, total: 0, percent: 0, currentAsset: '' });
    try {
      const next = await downloadOfflinePack((p) => setProgress(p));
      setState(next);
      setProgress(null);
      showToast({
        message: 'Ready for Offline Play!',
        subMessage: `${next.assetCount} game, story & audio files saved (${formatOfflineBytes(next.totalBytes)}).`,
        tone: 'olive',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Download interrupted. Please try again.';
      setErrorMsg(message);
      setProgress(null);
    } finally {
      setDownloading(false);
    }
  };

  const handleRefreshAndSync = async () => {
    setErrorMsg(null);
    setDownloading(true);
    try {
      const queueRes = await syncQueuedOfflineProgress();
      setPendingSyncCount(queueRes.remaining);
      const syncRes = await syncOfflinePackIfNeeded((p) => setProgress(p));
      setState(getOfflineModeState());
      setProgress(null);
      if (syncRes.action === 'error') {
        setErrorMsg(syncRes.error ?? 'Could not refresh offline pack.');
      } else {
        showToast({
          message: syncRes.action === 'updated' ? 'Offline pack updated' : 'Offline pack is up to date',
          subMessage:
            queueRes.flushed > 0
              ? `Synced ${queueRes.flushed} offline score${queueRes.flushed === 1 ? '' : 's'} to the cloud.`
              : 'All latest stories, games, and audio are ready offline.',
          tone: 'olive',
        });
      }
    } catch (err) {
      setProgress(null);
      setErrorMsg(err instanceof Error ? err.message : 'Could not refresh offline pack.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <MythCard interactive={false} className="p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-aegean-cobalt/30 bg-aegean-mist text-aegean-cobalt">
            <CloudDownload className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-black text-aegean-navy sm:text-lg">
                Offline Play Mode • Λειτουργία εκτός σύνδεσης
              </h3>
              <MythBadge tone={state.enabled ? 'olive' : 'cobalt'}>
                {downloading
                  ? `Downloading ${progress?.percent ?? 0}%`
                  : state.enabled
                    ? `Ready Offline • ${formatOfflineBytes(state.totalBytes)}`
                    : 'Off (Default)'}
              </MythBadge>
              {!isOnline ? (
                <MythBadge tone="gold">
                  <WifiOff className="mr-1 inline h-3 w-3" />
                  Offline
                </MythBadge>
              ) : null}
            </div>
            <p className="mt-1 text-xs font-bold leading-relaxed text-aegean-navy-muted sm:text-sm">
              Download all mini-games, Odyssey islands, Aesop stories, and Greek audio (~21 MB) to
              this device for flights or car trips. Progress saves locally and syncs automatically
              when you reconnect.
            </p>
          </div>
        </div>

        <MythToggle
          label="Enable Offline Play Mode"
          checked={state.enabled}
          onChange={(checked) => {
            if (!supported || downloading) return;
            void handleToggleOffline(checked);
          }}
        />
      </div>

      {!supported ? (
        <p className="mt-3 rounded-xl border border-aegean-border bg-aegean-mist/60 px-3 py-2 text-xs font-bold text-aegean-navy-muted">
          Offline asset storage is not available in this browser context.
        </p>
      ) : null}

      {downloading && progress ? (
        <div className="mt-4 rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-3.5">
          <div className="flex items-center justify-between text-xs font-black text-aegean-navy">
            <span>
              Downloading offline pack ({progress.completed} / {progress.total || '…'} files)
            </span>
            <span className="tabular-nums">{progress.percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-cycladic-white"
          >
            <div
              className="h-full rounded-full bg-aegean-cobalt transition-[width] duration-150"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
      ) : null}

      {errorMsg ? (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-danger/30 bg-[#FEF2F2] px-3 py-2 text-xs font-extrabold text-danger"
        >
          {errorMsg}
        </p>
      ) : null}

      {state.enabled && !downloading ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-aegean-border bg-cycladic-white px-3.5 py-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-aegean-navy-muted">
            <span className="inline-flex items-center gap-1.5 text-aegean-navy">
              <Wifi className="h-3.5 w-3.5 text-olive-green" />
              {state.assetCount} files cached ({formatOfflineBytes(state.totalBytes)})
            </span>
            {state.downloadedAt ? (
              <span>
                Updated {new Date(state.downloadedAt).toLocaleDateString('en-GB')}
              </span>
            ) : null}
            {pendingSyncCount > 0 ? (
              <span className="rounded-md bg-olympus-cream px-2 py-0.5 font-extrabold text-aegean-navy">
                {pendingSyncCount} offline score{pendingSyncCount === 1 ? '' : 's'} waiting to sync
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <MythButton
              type="button"
              variant="cobalt"
              size="sm"
              disabled={!isOnline || downloading}
              icon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => {
                void handleRefreshAndSync();
              }}
            >
              Sync &amp; Check Updates
            </MythButton>
            <MythButton
              type="button"
              variant="white"
              size="sm"
              disabled={downloading}
              icon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={() => {
                void handleToggleOffline(false);
              }}
            >
              Clear Offline Pack
            </MythButton>
          </div>
        </div>
      ) : null}

      <p className="mt-3 text-[11.5px] font-bold text-aegean-navy-muted">
        Works offline: Mini-Games, Odyssey Map, Story Time &amp; Greek audio, and 3D Village.
        Requires internet: initial sign-in and AI Magic Room voice customisation. New app releases
        refresh your offline pack automatically when back online.
      </p>
    </MythCard>
  );
}
