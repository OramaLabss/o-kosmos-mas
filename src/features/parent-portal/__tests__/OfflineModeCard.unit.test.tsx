// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  OfflineDownloadProgress,
  OfflineModeState,
  OfflineSyncResult,
} from '../../../services/offlinePackService';

const isSupportedMock = vi.fn<() => boolean>();
const getStateMock = vi.fn<() => OfflineModeState>();
const downloadPackMock = vi.fn<
  (onProgress?: (p: OfflineDownloadProgress) => void) => Promise<OfflineModeState>
>();
const disablePackMock = vi.fn<() => Promise<OfflineModeState>>();
const syncPackMock = vi.fn<
  (onProgress?: (p: OfflineDownloadProgress) => void) => Promise<OfflineSyncResult>
>();
const getPendingCountMock = vi.fn<() => number>();
const syncQueuedProgressMock = vi.fn<() => Promise<{ flushed: number; remaining: number }>>();
const showToastMock = vi.fn<
  (t: { message: string; subMessage?: string; tone?: string }) => void
>();

vi.mock('lucide-react', () => ({
  CloudDownload: () => <span data-testid="icon-cloud" />,
  RefreshCw: () => <span data-testid="icon-refresh" />,
  Trash2: () => <span data-testid="icon-trash" />,
  Wifi: () => <span data-testid="icon-wifi" />,
  WifiOff: () => <span data-testid="icon-wifi-off" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({
    children,
    disabled,
    onClick,
  }: {
    children: ReactNode;
    disabled?: boolean;
    onClick?: () => void;
  }) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  MythToggle: ({
    checked,
    onChange,
    label,
  }: {
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    />
  ),
}));

vi.mock('../../../services/offlinePackService', () => ({
  isOfflineStorageSupported: () => isSupportedMock(),
  getOfflineModeState: () => getStateMock(),
  formatOfflineBytes: (bytes: number) => `${Math.round(bytes / 1_000_000)} MB`,
  downloadOfflinePack: (onProgress?: (p: OfflineDownloadProgress) => void) =>
    downloadPackMock(onProgress),
  disableOfflineMode: () => disablePackMock(),
  syncOfflinePackIfNeeded: (onProgress?: (p: OfflineDownloadProgress) => void) =>
    syncPackMock(onProgress),
}));

vi.mock('../../../services/offlineProgressQueue', () => ({
  getPendingOfflineProgressCount: () => getPendingCountMock(),
}));

vi.mock('../../../services/supabase/familyAndProgressService', () => ({
  syncQueuedOfflineProgress: () => syncQueuedProgressMock(),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (t: { message: string; subMessage?: string; tone?: string }) => showToastMock(t),
}));

import { OfflineModeCard } from '../OfflineModeCard';

const disabledState: OfflineModeState = {
  enabled: false,
  version: null,
  downloadedAt: null,
  totalBytes: 0,
  assetCount: 0,
};

const enabledState: OfflineModeState = {
  enabled: true,
  version: 'v10',
  downloadedAt: '2026-12-20T12:00:00.000Z',
  totalBytes: 21_000_000,
  assetCount: 48,
};

describe('OfflineModeCard', () => {
  beforeEach(() => {
    isSupportedMock.mockReset().mockReturnValue(true);
    getStateMock.mockReset().mockReturnValue(disabledState);
    downloadPackMock.mockReset();
    disablePackMock.mockReset();
    syncPackMock.mockReset();
    getPendingCountMock.mockReset().mockReturnValue(0);
    syncQueuedProgressMock.mockReset().mockResolvedValue({ flushed: 0, remaining: 0 });
    showToastMock.mockReset();
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('blocks toggle when browser storage is unsupported or when currently offline', () => {
    isSupportedMock.mockReturnValue(false);
    const { unmount } = render(<OfflineModeCard />);
    expect(
      screen.getByText(/Offline asset storage is not available in this browser context/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: 'Enable Offline Play Mode' }));
    expect(downloadPackMock).not.toHaveBeenCalled();
    unmount();

    isSupportedMock.mockReturnValue(true);
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    render(<OfflineModeCard />);
    expect(screen.getByText('Offline')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: 'Enable Offline Play Mode' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Connect to Wi-Fi or mobile data once to download the offline pack.',
    );
    expect(downloadPackMock).not.toHaveBeenCalled();
  });

  it('downloads pack with live progress, ignores clicks mid-download, and handles download & clear errors', async () => {
    let finishDownload: ((s: OfflineModeState) => void) | null = null;
    let progressCb: ((p: OfflineDownloadProgress) => void) | undefined;
    downloadPackMock.mockImplementationOnce(
      (cb) =>
        new Promise<OfflineModeState>((resolve) => {
          progressCb = cb;
          finishDownload = resolve;
        }),
    );

    render(<OfflineModeCard />);
    const toggle = screen.getByRole('switch', { name: 'Enable Offline Play Mode' });
    fireEvent.click(toggle);

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByText(/0 \/ … files/)).toBeInTheDocument();

    act(() => {
      progressCb?.({ completed: 12, total: 48, percent: 25, currentAsset: 'gata.mp3' });
    });
    expect(screen.getByText('Downloading 25%')).toBeInTheDocument();
    expect(screen.getByText(/12 \/ 48 files/)).toBeInTheDocument();

    // Clicking toggle while downloading is ignored
    fireEvent.click(toggle);
    expect(downloadPackMock).toHaveBeenCalledTimes(1);

    act(() => {
      finishDownload?.(enabledState);
    });
    await waitFor(() => {
      expect(screen.getByText('Ready Offline • 21 MB')).toBeInTheDocument();
    });
    expect(screen.getByText(/48 files cached \(21 MB\)/)).toBeInTheDocument();
    expect(screen.getByText(/Updated/)).toBeInTheDocument();
    expect(showToastMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ message: 'Ready for Offline Play!', tone: 'olive' }),
    );

    // Clear pack rejection (Error & non-Error) then success
    disablePackMock.mockRejectedValueOnce(new Error('Cache busy'));
    fireEvent.click(screen.getByRole('button', { name: 'Clear Offline Pack' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Cache busy');
    });

    disablePackMock.mockRejectedValueOnce('raw-err');
    fireEvent.click(screen.getByRole('button', { name: 'Clear Offline Pack' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Could not clear offline pack. Please try again.',
      );
    });

    disablePackMock.mockResolvedValueOnce(disabledState);
    fireEvent.click(screen.getByRole('button', { name: 'Clear Offline Pack' }));
    await waitFor(() => {
      expect(screen.getByText('Off (Default)')).toBeInTheDocument();
    });

    // Download failures (Error and non-Error)
    downloadPackMock.mockRejectedValueOnce(new Error('Disk full'));
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Disk full');
    });

    downloadPackMock.mockRejectedValueOnce('aborted');
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Download interrupted. Please try again.',
      );
    });
  });

  it('syncs queued scores, refreshes pack (updated, up-to-date, error, rejection), and reacts to online/offline events', async () => {
    getStateMock.mockReturnValue({ ...enabledState, downloadedAt: null });
    getPendingCountMock.mockReturnValue(1);

    render(<OfflineModeCard />);
    expect(screen.getByText('1 offline score waiting to sync')).toBeInTheDocument();
    expect(screen.queryByText(/Updated/)).not.toBeInTheDocument();

    // Refresh: updated + 1 flushed score
    syncQueuedProgressMock.mockResolvedValueOnce({ flushed: 1, remaining: 2 });
    syncPackMock.mockImplementationOnce(async (cb) => {
      cb?.({ completed: 1, total: 1, percent: 100, currentAsset: 'index.js' });
      return { action: 'updated', version: 'v11' };
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sync & Check Updates' }));
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          message: 'Offline pack updated',
          subMessage: 'Synced 1 offline score to the cloud.',
        }),
      );
    });
    expect(screen.getByText('2 offline scores waiting to sync')).toBeInTheDocument();

    // Refresh: up-to-date + 2 flushed scores
    syncQueuedProgressMock.mockResolvedValueOnce({ flushed: 2, remaining: 0 });
    syncPackMock.mockResolvedValueOnce({ action: 'up-to-date', version: 'v11' });
    fireEvent.click(screen.getByRole('button', { name: 'Sync & Check Updates' }));
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          message: 'Offline pack is up to date',
          subMessage: 'Synced 2 offline scores to the cloud.',
        }),
      );
    });

    // Refresh: up-to-date + 0 flushed scores
    syncQueuedProgressMock.mockResolvedValueOnce({ flushed: 0, remaining: 0 });
    syncPackMock.mockResolvedValueOnce({ action: 'up-to-date', version: 'v11' });
    fireEvent.click(screen.getByRole('button', { name: 'Sync & Check Updates' }));
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          subMessage: 'All latest stories, games, and audio are ready offline.',
        }),
      );
    });

    // Refresh: action === 'error' (with message & default message) and thrown rejections
    syncPackMock.mockResolvedValueOnce({ action: 'error', error: 'Manifest 503' });
    fireEvent.click(screen.getByRole('button', { name: 'Sync & Check Updates' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Manifest 503');
    });

    syncPackMock.mockResolvedValueOnce({ action: 'error' });
    fireEvent.click(screen.getByRole('button', { name: 'Sync & Check Updates' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Could not refresh offline pack.');
    });

    syncQueuedProgressMock.mockRejectedValueOnce(new Error('Sync timeout'));
    fireEvent.click(screen.getByRole('button', { name: 'Sync & Check Updates' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Sync timeout');
    });

    syncQueuedProgressMock.mockRejectedValueOnce('bad');
    fireEvent.click(screen.getByRole('button', { name: 'Sync & Check Updates' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Could not refresh offline pack.');
    });

    // Window offline -> online reconnect events (happy & rejected)
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByText('Offline')).toBeInTheDocument();

    syncQueuedProgressMock.mockResolvedValueOnce({ flushed: 1, remaining: 0 });
    syncPackMock.mockImplementationOnce(async (cb) => {
      cb?.({ completed: 1, total: 2, percent: 50, currentAsset: 'a' });
      return { action: 'updated', version: 'v12' };
    });
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    await waitFor(() => {
      expect(syncPackMock).toHaveBeenCalled();
    });

    syncQueuedProgressMock.mockRejectedValueOnce(new Error('flaky'));
    syncPackMock.mockRejectedValueOnce(new Error('flaky-pack'));
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    await waitFor(() => {
      expect(getPendingCountMock).toHaveBeenCalled();
    });
  });
});
