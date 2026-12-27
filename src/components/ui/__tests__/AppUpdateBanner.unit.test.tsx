// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppVersionCheckResult } from '../../../services/appVersionService';

const checkForAppUpdateMock = vi.fn<() => Promise<AppVersionCheckResult>>();
const clearCachesAndRestartMock = vi.fn<() => Promise<void>>();
const syncOfflinePackIfNeededMock = vi.fn<() => Promise<void>>();
const syncQueuedOfflineProgressMock = vi.fn<() => Promise<void>>();

vi.mock('lucide-react', () => ({
  RefreshCw: (props: { className?: string }) => <svg data-testid="icon-refresh" className={props.className} />,
  Sparkles: (props: { className?: string }) => <svg data-testid="icon-sparkles" className={props.className} />,
  X: (props: { className?: string }) => <svg data-testid="icon-x" className={props.className} />,
}));

vi.mock('../../../services/appVersionService', () => ({
  checkForAppUpdate: () => checkForAppUpdateMock(),
  clearCachesAndRestart: () => clearCachesAndRestartMock(),
}));

vi.mock('../../../services/offlinePackService', () => ({
  syncOfflinePackIfNeeded: () => syncOfflinePackIfNeededMock(),
}));

vi.mock('../../../services/supabase/familyAndProgressService', () => ({
  syncQueuedOfflineProgress: () => syncQueuedOfflineProgressMock(),
}));

import { AppUpdateBanner } from '../AppUpdateBanner';

describe('AppUpdateBanner', () => {
  beforeEach(() => {
    clearCachesAndRestartMock.mockResolvedValue(undefined);
    syncOfflinePackIfNeededMock.mockResolvedValue(undefined);
    syncQueuedOfflineProgressMock.mockResolvedValue(undefined);
    checkForAppUpdateMock.mockResolvedValue({
      updateAvailable: false,
      currentVersion: 'v1',
      deployedVersion: 'v1',
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    checkForAppUpdateMock.mockReset();
    clearCachesAndRestartMock.mockReset();
    syncOfflinePackIfNeededMock.mockReset();
    syncQueuedOfflineProgressMock.mockReset();
    vi.restoreAllMocks();
  });

  it('stays hidden when up to date, even if vite:preloadError fires without preventDefault', async () => {
    render(<AppUpdateBanner />);

    await waitFor(() => {
      expect(checkForAppUpdateMock).toHaveBeenCalledTimes(1);
    });
    expect(syncQueuedOfflineProgressMock).toHaveBeenCalledTimes(1);
    expect(syncOfflinePackIfNeededMock).toHaveBeenCalledTimes(1);

    const preloadEvent = new Event('vite:preloadError', { cancelable: true });
    act(() => {
      window.dispatchEvent(preloadEvent);
    });

    expect(preloadEvent.defaultPrevented).toBe(false);

    await waitFor(() => {
      expect(checkForAppUpdateMock).toHaveBeenCalledTimes(2);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows dismissible notification, reappears for newer version, and restarts on click', async () => {
    checkForAppUpdateMock.mockResolvedValue({
      updateAvailable: true,
      currentVersion: 'v1',
      deployedVersion: 'v2',
    });

    render(<AppUpdateBanner />);

    expect(await screen.findByText('New version available')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Dismiss update notification/i }));
    expect(screen.queryByText('New version available')).not.toBeInTheDocument();

    // Hidden visibility does not trigger check
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(checkForAppUpdateMock).toHaveBeenCalledTimes(1);

    // Visible visibility triggers check for v3
    checkForAppUpdateMock.mockResolvedValue({
      updateAvailable: true,
      currentVersion: 'v1',
      deployedVersion: 'v3',
    });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(await screen.findByText('New version available')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Restart/i }));
    expect(clearCachesAndRestartMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Updating/i })).toBeDisabled();
  });

  it('dismisses properly even when deployedVersion is null', async () => {
    checkForAppUpdateMock.mockResolvedValue({
      updateAvailable: true,
      currentVersion: 'v1',
      deployedVersion: null,
    });

    render(<AppUpdateBanner />);
    expect(await screen.findByText('New version available')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Dismiss update notification/i }));
    expect(screen.queryByText('New version available')).not.toBeInTheDocument();
  });

  it('re-checks version and syncs offline progress/packs on online event', async () => {
    render(<AppUpdateBanner />);
    await waitFor(() => {
      expect(checkForAppUpdateMock).toHaveBeenCalledTimes(1);
    });

    act(() => {
      window.dispatchEvent(new Event('online'));
    });

    await waitFor(() => {
      expect(checkForAppUpdateMock).toHaveBeenCalledTimes(2);
    });
    expect(syncQueuedOfflineProgressMock).toHaveBeenCalledTimes(2);
    expect(syncOfflinePackIfNeededMock).toHaveBeenCalledTimes(2);
  });

  it('polls periodically every 5 minutes and ignores stale resolution after unmount', async () => {
    vi.useFakeTimers();
    let resolveDeferred: ((val: AppVersionCheckResult) => void) | undefined;
    checkForAppUpdateMock.mockImplementationOnce(
      () =>
        new Promise<AppVersionCheckResult>((resolve) => {
          resolveDeferred = resolve;
        }),
    );

    const { unmount } = render(<AppUpdateBanner />);
    expect(checkForAppUpdateMock).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(5 * 60 * 1000);
    });
    expect(checkForAppUpdateMock).toHaveBeenCalledTimes(2);

    unmount();
    resolveDeferred?.({ updateAvailable: true, currentVersion: 'v1', deployedVersion: 'v2' });
    await act(async () => {
      await Promise.resolve();
    });
  });

  it('cleans up _v cache-busting query param on mount and tolerates history.replaceState errors', async () => {
    window.history.replaceState({}, '', '/profiles?_v=1735226400000&keep=1');
    render(<AppUpdateBanner />);

    await waitFor(() => {
      expect(window.location.search).toBe('?keep=1');
    });

    cleanup();
    window.history.replaceState({}, '', '/profiles?_v=999');
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => {
      throw new Error('SecurityError');
    });

    expect(() => render(<AppUpdateBanner />)).not.toThrow();
    await waitFor(() => {
      expect(checkForAppUpdateMock).toHaveBeenCalledTimes(2);
    });
  });
});
