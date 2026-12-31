// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getPrefetchProps,
  loadModuleWithRetry,
  prefetchRoute,
  resetPrefetchCacheForTest,
  resolveLoaderKeyForPath,
  ROUTE_LOADERS,
  scheduleIdlePrefetch,
  shouldAllowPrefetch,
} from '../routePrefetch';

describe('routePrefetch', () => {
  beforeEach(() => {
    resetPrefetchCacheForTest();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    resetPrefetchCacheForTest();
  });

  describe('loadModuleWithRetry', () => {
    it('resolves immediately when the loader returns a valid default export', async () => {
      const mod = { default: () => null };
      const loader = vi.fn<() => Promise<{ default: () => null }>>().mockResolvedValue(mod);

      await expect(loadModuleWithRetry(loader, 0)).resolves.toBe(mod);
      expect(loader).toHaveBeenCalledTimes(1);
    });

    it('retries once after a transient rejection and recovers', async () => {
      vi.useFakeTimers();
      const mod = { default: () => null };
      const loader = vi
        .fn<() => Promise<{ default: () => null }>>()
        .mockRejectedValueOnce(new Error('network blip'))
        .mockResolvedValueOnce(mod);

      const promise = loadModuleWithRetry(loader, 50);
      await vi.advanceTimersByTimeAsync(50);

      await expect(promise).resolves.toBe(mod);
      expect(loader).toHaveBeenCalledTimes(2);
    });

    it('throws when the loader resolves to an empty or missing default export twice', async () => {
      const loader = vi
        .fn<() => Promise<{ default: () => null }>>()
        .mockResolvedValue(undefined as never);

      await expect(loadModuleWithRetry(loader, 0)).rejects.toThrow(/empty module result/i);
      expect(loader).toHaveBeenCalledTimes(2);
    });

    it('rethrows when both attempts reject', async () => {
      const loader = vi
        .fn<() => Promise<{ default: () => null }>>()
        .mockRejectedValue(new Error('persistent failure'));

      await expect(loadModuleWithRetry(loader, 0)).rejects.toThrow('persistent failure');
      expect(loader).toHaveBeenCalledTimes(2);
    });
  });

  describe('resolveLoaderKeyForPath', () => {
    it('normalizes hashes, query strings, casing, missing leading slash, and trailing slash', () => {
      expect(resolveLoaderKeyForPath('kid/alphabet/alpha-01/?foo=1#top')).toBe(
        'AlphabetHomeworkScreen',
      );
      expect(resolveLoaderKeyForPath('/KID/MIDDLE-SCHOOL/')).toBe('MiddleSchoolHubScreen');
      expect(resolveLoaderKeyForPath('/kid')).toBe('ChildHomeScreen');
      expect(resolveLoaderKeyForPath('')).toBeNull();
      expect(resolveLoaderKeyForPath('/unknown-route')).toBeNull();
    });
  });

  describe('shouldAllowPrefetch', () => {
    it('blocks prefetch on saveData, 2g, and slow-2g', () => {
      expect(shouldAllowPrefetch({ connection: { saveData: true, effectiveType: '4g' } })).toBe(
        false,
      );
      expect(shouldAllowPrefetch({ connection: { effectiveType: '2g' } })).toBe(false);
      expect(shouldAllowPrefetch({ connection: { effectiveType: 'slow-2g' } })).toBe(false);
    });

    it('allows prefetch on 4g, 3g, missing connection, and default navigator', () => {
      expect(shouldAllowPrefetch({ connection: { effectiveType: '4g', saveData: false } })).toBe(
        true,
      );
      expect(shouldAllowPrefetch({ connection: { effectiveType: '3g' } })).toBe(true);
      expect(shouldAllowPrefetch({ connection: undefined })).toBe(true);
      expect(shouldAllowPrefetch({})).toBe(true);
      expect(shouldAllowPrefetch()).toBe(true);
    });
  });

  describe('prefetchRoute', () => {
    it('deduplicates repeated prefetches and matches longest prefix', () => {
      const alphabetSpy = vi
        .spyOn(ROUTE_LOADERS, 'AlphabetHomeworkScreen')
        .mockResolvedValue({ default: () => null } as never);
      const childHomeSpy = vi
        .spyOn(ROUTE_LOADERS, 'ChildHomeScreen')
        .mockResolvedValue({ default: () => null } as never);

      expect(prefetchRoute('/kid/alphabet')).toBe(true);
      expect(prefetchRoute('/kid/alphabet')).toBe(false);
      expect(prefetchRoute('/kid/alphabet/alpha-01')).toBe(false);
      expect(alphabetSpy).toHaveBeenCalledTimes(1);
      expect(childHomeSpy).not.toHaveBeenCalled();
    });

    it('returns false when blocked by navigator saveData or unknown path', () => {
      vi.stubGlobal('navigator', { connection: { saveData: true } });
      expect(prefetchRoute('/kid/map')).toBe(false);

      vi.unstubAllGlobals();
      expect(prefetchRoute('/does-not-exist')).toBe(false);
    });

    it('silently swallows rejected promises and synchronous loader throws', async () => {
      vi.spyOn(ROUTE_LOADERS, 'OdysseyMapScreen').mockRejectedValue(new Error('offline'));
      vi.spyOn(ROUTE_LOADERS, 'MiniGamesScreen').mockImplementation(() => {
        throw new Error('sync boom');
      });

      expect(prefetchRoute('/kid/map')).toBe(true);
      expect(prefetchRoute('/kid/games')).toBe(true);
      await Promise.resolve();
    });
  });

  describe('getPrefetchProps', () => {
    it('triggers deduplicated prefetch on pointer enter, touch start, and focus', () => {
      const spy = vi
        .spyOn(ROUTE_LOADERS, 'OdysseyMapScreen')
        .mockResolvedValue({ default: () => null } as never);

      const props = getPrefetchProps('/kid/map');
      props.onTouchStart();
      props.onPointerEnter();
      props.onFocus();
      expect(spy).toHaveBeenCalledTimes(1);
    });
  });

  describe('scheduleIdlePrefetch', () => {
    it('returns a safe noop when paths is empty or window is undefined', () => {
      const noopEmpty = scheduleIdlePrefetch([]);
      expect(() => noopEmpty()).not.toThrow();

      vi.stubGlobal('window', undefined);
      const noopNoWin = scheduleIdlePrefetch(['/kid/map']);
      expect(() => noopNoWin()).not.toThrow();
    });

    it('uses requestIdleCallback when available and supports cancellation', () => {
      let capturedCb: (() => void) | null = null;
      const ric = vi.fn<(cb: () => void, opts?: { timeout?: number }) => number>((cb) => {
        capturedCb = cb;
        return 77;
      });
      const cic = vi.fn<(handle: number) => void>();
      const mapSpy = vi
        .spyOn(ROUTE_LOADERS, 'OdysseyMapScreen')
        .mockResolvedValue({ default: () => null } as never);

      Object.assign(window, { requestIdleCallback: ric, cancelIdleCallback: cic });

      const _cancel = scheduleIdlePrefetch(['/kid/map'], 500);
      expect(_cancel).toBeTypeOf('function');
      expect(ric).toHaveBeenCalledWith(expect.any(Function), { timeout: 500 });
      capturedCb!();
      expect(mapSpy).toHaveBeenCalledTimes(1);

      // Cancellation prevents execution & calls cancelIdleCallback
      mapSpy.mockClear();
      resetPrefetchCacheForTest();
      const cancel2 = scheduleIdlePrefetch(['/kid/map'], 500);
      cancel2();
      capturedCb!();
      expect(cic).toHaveBeenCalledWith(77);
      expect(mapSpy).not.toHaveBeenCalled();

      delete (window as { requestIdleCallback?: unknown }).requestIdleCallback;
      delete (window as { cancelIdleCallback?: unknown }).cancelIdleCallback;
    });

    it('falls back to setTimeout when requestIdleCallback is unavailable and cancels cleanly', () => {
      vi.useFakeTimers();
      delete (window as { requestIdleCallback?: unknown }).requestIdleCallback;
      const spy = vi
        .spyOn(ROUTE_LOADERS, 'GcseHubScreen')
        .mockResolvedValue({ default: () => null } as never);

      const cancel = scheduleIdlePrefetch(['/kid/gcse'], 300);
      cancel();
      vi.advanceTimersByTime(500);
      expect(spy).not.toHaveBeenCalled();

      scheduleIdlePrefetch(['/kid/gcse'], 300);
      vi.advanceTimersByTime(300);
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('skips idle prefetch when saveData is enabled at callback execution time', () => {
      vi.useFakeTimers();
      delete (window as { requestIdleCallback?: unknown }).requestIdleCallback;
      vi.stubGlobal('navigator', { connection: { saveData: true } });
      const spy = vi
        .spyOn(ROUTE_LOADERS, 'StoryTimeScreen')
        .mockResolvedValue({ default: () => null } as never);

      scheduleIdlePrefetch(['/kid/stories'], 100);
      vi.advanceTimersByTime(150);
      expect(spy).not.toHaveBeenCalled();
    });
  });
});
