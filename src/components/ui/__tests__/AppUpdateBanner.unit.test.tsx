// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppVersionCheckResult } from '../../../services/appVersionService';

const checkForAppUpdateMock = vi.fn<() => Promise<AppVersionCheckResult>>();
const clearCachesAndRestartMock = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);

vi.mock('../../../services/appVersionService', () => ({
  checkForAppUpdate: () => checkForAppUpdateMock(),
  clearCachesAndRestart: () => clearCachesAndRestartMock(),
}));

import { AppUpdateBanner } from '../AppUpdateBanner';

describe('AppUpdateBanner', () => {
  beforeEach(() => {
    checkForAppUpdateMock.mockReset();
    clearCachesAndRestartMock.mockClear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('stays hidden when up to date, even if vite:preloadError fires (prevents iOS PWA modal loop)', async () => {
    checkForAppUpdateMock.mockResolvedValue({
      updateAvailable: false,
      currentVersion: 'v1',
      deployedVersion: 'v1',
    });

    render(<AppUpdateBanner />);

    await waitFor(() => {
      expect(checkForAppUpdateMock).toHaveBeenCalledTimes(1);
    });

    // Simulate iOS Safari PWA firing vite:preloadError during background idle prefetch
    const preloadEvent = new Event('vite:preloadError', { cancelable: true });
    act(() => {
      window.dispatchEvent(preloadEvent);
    });

    // Must NOT call preventDefault() — swallowing vite:preloadError makes Vite
    // resolve dynamic imports to `undefined` and crash React.lazy on `e._result.default`.
    expect(preloadEvent.defaultPrevented).toBe(false);

    await waitFor(() => {
      expect(checkForAppUpdateMock).toHaveBeenCalledTimes(2);
    });

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.queryByText(/You must load the latest version/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/New version available/i)).not.toBeInTheDocument();
  });

  it('shows a non-blocking dismissible notification when a new version is deployed and restarts on click', async () => {
    checkForAppUpdateMock.mockResolvedValue({
      updateAvailable: true,
      currentVersion: 'v1',
      deployedVersion: 'v2',
    });

    render(<AppUpdateBanner />);

    expect(await screen.findByText('New version available')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    // User can dismiss and keep using the app
    fireEvent.click(screen.getByRole('button', { name: /Dismiss update notification/i }));
    expect(screen.queryByText('New version available')).not.toBeInTheDocument();

    // When an even newer version (v3) deploys and user returns to the app, notification re-appears
    checkForAppUpdateMock.mockResolvedValue({
      updateAvailable: true,
      currentVersion: 'v1',
      deployedVersion: 'v3',
    });
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(await screen.findByText('New version available')).toBeInTheDocument();

    // Clicking Restart clears caches and reloads
    fireEvent.click(screen.getByRole('button', { name: /Restart/i }));
    expect(clearCachesAndRestartMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Updating/i })).toBeDisabled();
  });

  it('cleans up the one-time _v cache-busting query param from the URL on mount', async () => {
    checkForAppUpdateMock.mockResolvedValue({
      updateAvailable: false,
      currentVersion: 'v2',
      deployedVersion: 'v2',
    });

    window.history.replaceState({}, '', '/profiles?_v=1735226400000&keep=1');

    render(<AppUpdateBanner />);

    await waitFor(() => {
      expect(window.location.search).toBe('?keep=1');
    });
  });
});
