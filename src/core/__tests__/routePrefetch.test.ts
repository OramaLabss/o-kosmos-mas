import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getPrefetchProps,
  prefetchRoute,
  resetPrefetchCacheForTest,
  ROUTE_LOADERS,
  shouldAllowPrefetch,
} from '../routePrefetch';

describe('routePrefetch', () => {
  beforeEach(() => {
    resetPrefetchCacheForTest();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetPrefetchCacheForTest();
  });

  describe('shouldAllowPrefetch', () => {
    it('blocks prefetch when saveData is true', () => {
      expect(shouldAllowPrefetch({ connection: { saveData: true, effectiveType: '4g' } })).toBe(
        false,
      );
    });

    it('blocks prefetch on 2g and slow-2g connections', () => {
      expect(shouldAllowPrefetch({ connection: { effectiveType: '2g' } })).toBe(false);
      expect(shouldAllowPrefetch({ connection: { effectiveType: 'slow-2g' } })).toBe(false);
    });

    it('allows prefetch on 4g, 3g, and when connection info is unavailable', () => {
      expect(shouldAllowPrefetch({ connection: { effectiveType: '4g', saveData: false } })).toBe(
        true,
      );
      expect(shouldAllowPrefetch({ connection: { effectiveType: '3g' } })).toBe(true);
      expect(shouldAllowPrefetch({ connection: undefined })).toBe(true);
      expect(shouldAllowPrefetch({})).toBe(true);
    });
  });

  describe('prefetchRoute', () => {
    it('deduplicates repeated prefetches for the same route loader', () => {
      const alphabetSpy = vi
        .spyOn(ROUTE_LOADERS, 'AlphabetHomeworkScreen')
        .mockResolvedValue({ default: () => null } as never);

      expect(prefetchRoute('/kid/alphabet')).toBe(true);
      expect(prefetchRoute('/kid/alphabet')).toBe(false);
      expect(prefetchRoute('/kid/alphabet/alpha-01')).toBe(false);
      expect(alphabetSpy).toHaveBeenCalledTimes(1);
    });

    it('matches dynamic child paths to their specific screen loaders', () => {
      const alphabetSpy = vi
        .spyOn(ROUTE_LOADERS, 'AlphabetHomeworkScreen')
        .mockResolvedValue({ default: () => null } as never);
      const gcseSpy = vi
        .spyOn(ROUTE_LOADERS, 'GcseHubScreen')
        .mockResolvedValue({ default: () => null } as never);
      const childHomeSpy = vi
        .spyOn(ROUTE_LOADERS, 'ChildHomeScreen')
        .mockResolvedValue({ default: () => null } as never);

      expect(prefetchRoute('/kid/alphabet/alpha-01')).toBe(true);
      expect(alphabetSpy).toHaveBeenCalledTimes(1);
      expect(childHomeSpy).not.toHaveBeenCalled();

      expect(prefetchRoute('/kid/gcse/gcse-theme-1')).toBe(true);
      expect(gcseSpy).toHaveBeenCalledTimes(1);
      expect(childHomeSpy).not.toHaveBeenCalled();
    });

    it('returns false for unknown paths without throwing', () => {
      expect(prefetchRoute('/does-not-exist')).toBe(false);
    });
  });

  describe('getPrefetchProps', () => {
    it('returns onPointerEnter, onTouchStart, and onFocus handlers that trigger prefetchRoute', () => {
      const mapSpy = vi
        .spyOn(ROUTE_LOADERS, 'OdysseyMapScreen')
        .mockResolvedValue({ default: () => null } as never);

      const props = getPrefetchProps('/kid/map');
      expect(typeof props.onPointerEnter).toBe('function');
      expect(typeof props.onTouchStart).toBe('function');
      expect(typeof props.onFocus).toBe('function');

      props.onTouchStart();
      props.onPointerEnter();
      props.onFocus();

      expect(mapSpy).toHaveBeenCalledTimes(1);
    });
  });
});
