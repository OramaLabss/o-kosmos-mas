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
    vi.unstubAllGlobals();
  });

  describe('getRunningAppVersion', () => {
    it('returns trimmed __APP_VERSION__ when defined and non-empty', () => {
      vi.stubGlobal('__APP_VERSION__', ' 2026.12.27-abc ');
      expect(getRunningAppVersion()).toBe('2026.12.27-abc');
    });

    it('falls back to dev when __APP_VERSION__ is blank or throws', () => {
      vi.stubGlobal('__APP_VERSION__', '   ');
      expect(getRunningAppVersion()).toBe('dev');

      const original = Object.getOwnPropertyDescriptor(globalThis, '__APP_VERSION__');
      Object.defineProperty(globalThis, '__APP_VERSION__', {
        configurable: true,
        get() {
          throw new ReferenceError('__APP_VERSION__ is not defined');
        },
      });
      try {
        expect(getRunningAppVersion()).toBe('dev');
      } finally {
        if (original) {
          Object.defineProperty(globalThis, '__APP_VERSION__', original);
        } else {
          delete (globalThis as Record<string, unknown>).__APP_VERSION__;
        }
      }
    });
  });

  describe('isStaleBundleError', () => {
    it('detects every stale bundle / MIME / chunk load pattern', () => {
      expect(
        isStaleBundleError(
          new Error("'text/html' is not a valid JavaScript MIME type for module script"),
        ),
      ).toBe(true);
      expect(
        isStaleBundleError(new Error('Failed to fetch dynamically imported module: /assets/x.js')),
      ).toBe(true);
      expect(isStaleBundleError(new Error('Importing a module script failed.'))).toBe(true);
      expect(isStaleBundleError(new Error('error loading dynamically imported module'))).toBe(true);
      expect(isStaleBundleError(Object.assign(new Error('boom'), { name: 'ChunkLoadError' }))).toBe(
        true,
      );
      expect(isStaleBundleError('Loading chunk vendor-42 failed')).toBe(true);
      expect(isStaleBundleError('Loading CSS chunk main-9 failed')).toBe(true);
    });

    it('returns false for unrelated errors and non-error inputs', () => {
      expect(isStaleBundleError(new Error('Synthetic render crash'))).toBe(false);
      expect(isStaleBundleError('Plain unrelated error')).toBe(false);
      expect(isStaleBundleError('')).toBe(false);
      expect(isStaleBundleError(null)).toBe(false);
      expect(isStaleBundleError(undefined)).toBe(false);
      expect(isStaleBundleError(42)).toBe(false);
      expect(isStaleBundleError(true)).toBe(false);
      expect(isStaleBundleError({})).toBe(false);
      expect(isStaleBundleError({ name: 123, message: null })).toBe(false);
    });
  });

  describe('checkForAppUpdate', () => {
    it('reports updateAvailable=false when deployed matches running version', async () => {
      vi.stubGlobal('__APP_VERSION__', 'v1.0.0');
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify({ version: 'v1.0.0', builtAt: '2026-12-26T15:00:00Z' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const result = await checkForAppUpdate(fetchMock);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        updateAvailable: false,
        currentVersion: 'v1.0.0',
        deployedVersion: 'v1.0.0',
      });
    });

    it('reports updateAvailable=true when deployed differs from non-dev running version', async () => {
      vi.stubGlobal('__APP_VERSION__', 'v1.0.0');
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify({ version: ' v2.0.0 ' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const result = await checkForAppUpdate(fetchMock);
      expect(result).toEqual({
        updateAvailable: true,
        currentVersion: 'v1.0.0',
        deployedVersion: 'v2.0.0',
      });
    });

    it('reports updateAvailable=false in dev mode even when deployed differs', async () => {
      vi.stubGlobal('__APP_VERSION__', 'dev');
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify({ version: 'deployed-v2' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const result = await checkForAppUpdate(fetchMock);
      expect(result).toEqual({
        updateAvailable: false,
        currentVersion: 'dev',
        deployedVersion: 'deployed-v2',
      });
    });

    it('returns deployedVersion=null on HTTP errors, non-JSON, malformed JSON, missing version, offline, or non-function fetch', async () => {
      vi.stubGlobal('__APP_VERSION__', 'v1.0.0');

      const httpErr = await checkForAppUpdate(
        vi.fn<typeof fetch>().mockResolvedValue(new Response('fail', { status: 503 })),
      );
      expect(httpErr).toEqual({
        updateAvailable: false,
        currentVersion: 'v1.0.0',
        deployedVersion: null,
      });

      const nonJson = await checkForAppUpdate(
        vi.fn<typeof fetch>().mockResolvedValue(
          new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }),
        ),
      );
      expect(nonJson.deployedVersion).toBeNull();

      const noContentType = await checkForAppUpdate(
        vi.fn<typeof fetch>().mockResolvedValue(new Response('{"version":"v2"}', { status: 200 })),
      );
      expect(noContentType.deployedVersion).toBeNull();

      const badJson = await checkForAppUpdate(
        vi.fn<typeof fetch>().mockResolvedValue(
          new Response('{broken', { status: 200, headers: { 'Content-Type': 'application/json' } }),
        ),
      );
      expect(badJson.deployedVersion).toBeNull();

      const missingVersion = await checkForAppUpdate(
        vi.fn<typeof fetch>().mockResolvedValue(
          new Response(JSON.stringify({ version: '   ' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        ),
      );
      expect(missingVersion.deployedVersion).toBeNull();

      const offline = await checkForAppUpdate(
        vi.fn<typeof fetch>().mockRejectedValue(new Error('Network offline')),
      );
      expect(offline.deployedVersion).toBeNull();

      const badFetch = await checkForAppUpdate(null as unknown as typeof fetch);
      expect(badFetch).toEqual({
        updateAvailable: false,
        currentVersion: 'v1.0.0',
        deployedVersion: null,
      });
    });

    it('uses global fetch by default when no fetchImpl argument is supplied', async () => {
      vi.stubGlobal('__APP_VERSION__', 'v1.0.0');
      const globalFetch = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify({ version: 'v1.0.0' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', globalFetch);

      const res = await checkForAppUpdate();
      expect(globalFetch).toHaveBeenCalledTimes(1);
      expect(res.deployedVersion).toBe('v1.0.0');
    });
  });

  describe('clearCachesAndRestart', () => {
    it('unregisters service workers, clears Cache Storage, preserves localStorage, and replaces URL', async () => {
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

      const replaceMock = vi.fn<(url: string) => void>();
      const reloadMock = vi.fn<() => void>();
      const origLocation = window.location;
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { href: 'https://mythiko.example/kid', replace: replaceMock, reload: reloadMock },
      });

      window.localStorage.setItem('mythiko-progress-test', 'keep-me');
      try {
        await clearCachesAndRestart();
        expect(getRegistrationsMock).toHaveBeenCalledTimes(1);
        expect(unregisterMock).toHaveBeenCalledTimes(1);
        expect(keysMock).toHaveBeenCalledTimes(1);
        expect(deleteCacheMock).toHaveBeenCalledWith('workbox-precache-v2');
        expect(deleteCacheMock).toHaveBeenCalledWith('mythiko-kid-pages-v1');
        expect(window.localStorage.getItem('mythiko-progress-test')).toBe('keep-me');
        expect(replaceMock).toHaveBeenCalledWith(expect.stringContaining('_v='));
        expect(reloadMock).not.toHaveBeenCalled();
      } finally {
        Object.defineProperty(window, 'location', { configurable: true, value: origLocation });
        window.localStorage.removeItem('mythiko-progress-test');
      }
    });

    it('handles SW/cache errors, individual rejections, and falls back to location.reload', async () => {
      const unregisterFail = vi.fn<() => Promise<boolean>>().mockRejectedValue(new Error('denied'));
      Object.defineProperty(navigator, 'serviceWorker', {
        configurable: true,
        value: {
          getRegistrations: vi
            .fn<() => Promise<Array<{ unregister: () => Promise<boolean> }>>>()
            .mockResolvedValue([{ unregister: unregisterFail }]),
        },
      });
      Object.defineProperty(window, 'caches', {
        configurable: true,
        value: {
          keys: vi.fn<() => Promise<string[]>>().mockResolvedValue(['cache-1']),
          delete: vi.fn<(k: string) => Promise<boolean>>().mockRejectedValue(new Error('busy')),
        },
      });

      const replaceMock = vi.fn<(url: string) => void>(() => {
        throw new Error('replace blocked');
      });
      const reloadMock = vi.fn<() => void>();
      const origLocation = window.location;
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { href: 'https://mythiko.example/', replace: replaceMock, reload: reloadMock },
      });

      try {
        await clearCachesAndRestart();
        expect(reloadMock).toHaveBeenCalledTimes(1);

        // Also verify outer catch blocks when getRegistrations/keys throw
        Object.defineProperty(navigator, 'serviceWorker', {
          configurable: true,
          value: {
            getRegistrations: vi.fn<() => Promise<unknown[]>>().mockRejectedValue(new Error('sw err')),
          },
        });
        Object.defineProperty(window, 'caches', {
          configurable: true,
          value: {
            keys: vi.fn<() => Promise<string[]>>().mockRejectedValue(new Error('caches err')),
            delete: vi.fn<(k: string) => Promise<boolean>>(),
          },
        });
        await clearCachesAndRestart();
        expect(reloadMock).toHaveBeenCalledTimes(2);
      } finally {
        Object.defineProperty(window, 'location', { configurable: true, value: origLocation });
      }
    });

    it('succeeds safely when caches and serviceWorker are unavailable', async () => {
      Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: undefined });
      Object.defineProperty(window, 'caches', { configurable: true, value: undefined });
      const replaceMock = vi.fn<(url: string) => void>();
      const origLocation = window.location;
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { href: 'https://mythiko.example/', replace: replaceMock, reload: vi.fn<() => void>() },
      });

      try {
        await clearCachesAndRestart();
        expect(replaceMock).toHaveBeenCalledTimes(1);
      } finally {
        Object.defineProperty(window, 'location', { configurable: true, value: origLocation });
      }
    });

    it('returns early when window is undefined', async () => {
      const origWindow = globalThis.window;
      vi.stubGlobal('window', undefined);
      try {
        await expect(clearCachesAndRestart()).resolves.toBeUndefined();
      } finally {
        vi.stubGlobal('window', origWindow);
      }
    });
  });
});
