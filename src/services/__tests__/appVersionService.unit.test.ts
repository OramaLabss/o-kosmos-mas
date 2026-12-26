// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  checkForAppUpdate,
  clearCachesAndRestart,
  getRunningAppVersion,
  isStaleBundleError,
} from '../appVersionService';

describe('appVersionService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('detects stale bundle / MIME-type / chunk load errors accurately', () => {
    expect(
      isStaleBundleError(
        new Error(
          "'text/html' is not a valid JavaScript MIME type for module script 'https://mythiko-chorio.oramalabs.dev/assets/calendar-BPp79YQD.js'.",
        ),
      ),
    ).toBe(true);
    expect(
      isStaleBundleError(new Error('Failed to fetch dynamically imported module: /assets/x.js')),
    ).toBe(true);
    expect(isStaleBundleError(new Error('Importing a module script failed.'))).toBe(true);
    expect(isStaleBundleError(new Error('ChunkLoadError: Loading chunk 42 failed.'))).toBe(true);
    expect(isStaleBundleError(new Error('Synthetic render crash'))).toBe(false);
    expect(isStaleBundleError(null)).toBe(false);
  });

  it('reports updateAvailable=false when deployed version matches running version', async () => {
    const running = getRunningAppVersion();
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ version: running, builtAt: '2026-12-26T15:00:00Z' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const result = await checkForAppUpdate(fetchMock);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.deployedVersion).toBe(running);
    expect(result.updateAvailable).toBe(false);
  });

  it('reports updateAvailable when deployed version differs from running version', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ version: 'deployed-v2', builtAt: '2026-12-26T15:00:00Z' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const result = await checkForAppUpdate(fetchMock);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.deployedVersion).toBe('deployed-v2');
    expect(result.updateAvailable).toBe(result.currentVersion !== 'dev');
  });

  it('returns updateAvailable=false safely when offline or non-JSON response', async () => {
    const offlineFetch = vi.fn<typeof fetch>().mockRejectedValue(new Error('Network offline'));
    const offlineRes = await checkForAppUpdate(offlineFetch);
    expect(offlineRes.updateAvailable).toBe(false);
    expect(offlineRes.deployedVersion).toBeNull();

    const htmlFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('<html></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      }),
    );
    const htmlRes = await checkForAppUpdate(htmlFetch);
    expect(htmlRes.updateAvailable).toBe(false);
  });

  it('unregisters service workers and clears Cache Storage on clearCachesAndRestart while preserving localStorage', async () => {
    const unregisterMock = vi.fn<() => Promise<boolean>>().mockResolvedValue(true);
    const getRegistrationsMock = vi
      .fn<() => Promise<Array<{ unregister: () => Promise<boolean> }>>>()
      .mockResolvedValue([{ unregister: unregisterMock }]);

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { getRegistrations: getRegistrationsMock },
    });

    const deleteCacheMock = vi.fn<(key: string) => Promise<boolean>>().mockResolvedValue(true);
    const keysMock = vi
      .fn<() => Promise<string[]>>()
      .mockResolvedValue(['workbox-precache-v2', 'mythiko-kid-pages-v1']);

    Object.defineProperty(window, 'caches', {
      configurable: true,
      value: { keys: keysMock, delete: deleteCacheMock },
    });

    window.localStorage.setItem('mythiko-progress-test', 'keep-me');

    await clearCachesAndRestart();

    expect(getRegistrationsMock).toHaveBeenCalledTimes(1);
    expect(unregisterMock).toHaveBeenCalledTimes(1);
    expect(keysMock).toHaveBeenCalledTimes(1);
    expect(deleteCacheMock).toHaveBeenCalledWith('workbox-precache-v2');
    expect(deleteCacheMock).toHaveBeenCalledWith('mythiko-kid-pages-v1');
    expect(window.localStorage.getItem('mythiko-progress-test')).toBe('keep-me');

    window.localStorage.removeItem('mythiko-progress-test');
  });
});
