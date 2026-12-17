import type { ComponentType } from 'react';

type LazyModule<T extends ComponentType<any> = ComponentType<any>> = {
  default: T;
};

type RouteLoader<T extends ComponentType<any> = ComponentType<any>> = () => Promise<LazyModule<T>>;

export interface NetworkNavigatorLike {
  connection?: {
    saveData?: boolean;
    effectiveType?: string;
  };
}

/**
 * Reusable dynamic module loaders shared between `React.lazy(...)` in App.tsx
 * and route prefetching so prefetching warms the exact same ES module cache.
 */
export const ROUTE_LOADERS = {
  ParentHomeScreen: () =>
    import('../features/parent-portal/ParentHomeScreen').then((m) => ({
      default: m.ParentHomeScreen,
    })),
  TeacherPortalScreen: () =>
    import('../features/teacher-portal/TeacherPortalScreen').then((m) => ({
      default: m.TeacherPortalScreen,
    })),
  PlatformAdminScreen: () =>
    import('../features/admin/PlatformAdminScreen').then((m) => ({
      default: m.PlatformAdminScreen,
    })),
  StoryTimeScreen: () =>
    import('../features/story-time/StoryTimeScreen').then((m) => ({
      default: m.StoryTimeScreen,
    })),
  AlphabetHomeworkScreen: () =>
    import('../features/alphabet/AlphabetHomeworkScreen').then((m) => ({
      default: m.AlphabetHomeworkScreen,
    })),
  MiddleSchoolHubScreen: () =>
    import('../features/middle-school/MiddleSchoolHubScreen').then((m) => ({
      default: m.MiddleSchoolHubScreen,
    })),
  GcseHubScreen: () =>
    import('../features/gcse/GcseHubScreen').then((m) => ({
      default: m.GcseHubScreen,
    })),
  ChildHomeScreen: () =>
    import('../features/child-hub/ChildHomeScreen').then((m) => ({
      default: m.ChildHomeScreen,
    })),
  OdysseyMapScreen: () =>
    import('../features/odyssey-map/OdysseyMapScreen').then((m) => ({
      default: m.OdysseyMapScreen,
    })),
  MiniGamesScreen: () =>
    import('../features/child-hub/MiniGamesScreen').then((m) => ({
      default: m.MiniGamesScreen,
    })),
  OpenWorldVillageScreen: () =>
    import('../features/open-world/OpenWorldVillageScreen'),
  ProfileSwitchScreen: () =>
    import('../features/profiles/ProfileSwitchScreen').then((m) => ({
      default: m.ProfileSwitchScreen,
    })),
  ResetPasswordScreen: () =>
    import('../features/auth/ResetPasswordScreen').then((m) => ({
      default: m.ResetPasswordScreen,
    })),
  PrivacyPolicyScreen: () =>
    import('../features/legal/PrivacyPolicyScreen').then((m) => ({
      default: m.PrivacyPolicyScreen,
    })),
  TermsOfUseScreen: () =>
    import('../features/legal/TermsOfUseScreen').then((m) => ({
      default: m.TermsOfUseScreen,
    })),
  CookiePolicyScreen: () =>
    import('../features/legal/CookiePolicyScreen').then((m) => ({
      default: m.CookiePolicyScreen,
    })),
  SchoolPrivacySummaryScreen: () =>
    import('../features/legal/SchoolPrivacySummaryScreen').then((m) => ({
      default: m.SchoolPrivacySummaryScreen,
    })),
} satisfies Record<string, RouteLoader>;

export type RouteLoaderKey = keyof typeof ROUTE_LOADERS;

/**
 * Normalized route prefixes mapped to their corresponding screen loader keys.
 * Matched longest-prefix-first so `/kid/alphabet/alpha-01` resolves to `/kid/alphabet`
 * rather than `/kid`.
 */
const ROUTE_PREFIX_TO_LOADER: ReadonlyArray<readonly [prefix: string, loaderKey: RouteLoaderKey]> = [
  ['/kid/middle-school', 'MiddleSchoolHubScreen'] as const,
  ['/schools-privacy', 'SchoolPrivacySummaryScreen'] as const,
  ['/preview/story', 'StoryTimeScreen'] as const,
  ['/kid/alphabet', 'AlphabetHomeworkScreen'] as const,
  ['/kid/stories', 'StoryTimeScreen'] as const,
  ['/kid/village', 'OpenWorldVillageScreen'] as const,
  ['/kid/middle', 'MiddleSchoolHubScreen'] as const,
  ['/kid/games', 'MiniGamesScreen'] as const,
  ['/kid/gcse', 'GcseHubScreen'] as const,
  ['/kid/home', 'ChildHomeScreen'] as const,
  ['/kid/map', 'OdysseyMapScreen'] as const,
  ['/auth/reset', 'ResetPasswordScreen'] as const,
  ['/profiles', 'ProfileSwitchScreen'] as const,
  ['/teacher', 'TeacherPortalScreen'] as const,
  ['/admin', 'PlatformAdminScreen'] as const,
  ['/privacy', 'PrivacyPolicyScreen'] as const,
  ['/cookies', 'CookiePolicyScreen'] as const,
  ['/parent', 'ParentHomeScreen'] as const,
  ['/terms', 'TermsOfUseScreen'] as const,
  ['/kid', 'ChildHomeScreen'] as const,
].sort((a, b) => b[0].length - a[0].length);

const prefetchedKeys = new Set<string>();

function normalizeRoutePath(rawPath: string): string {
  const withoutHash = rawPath.split('#')[0] ?? '';
  const withoutQuery = withoutHash.split('?')[0] ?? '';
  const trimmed = withoutQuery.trim().toLowerCase();
  if (!trimmed) return '/';
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (withLeadingSlash.length > 1 && withLeadingSlash.endsWith('/')) {
    return withLeadingSlash.slice(0, -1);
  }
  return withLeadingSlash;
}

export function resolveLoaderKeyForPath(path: string): RouteLoaderKey | null {
  const normalized = normalizeRoutePath(path);
  for (const [prefix, loaderKey] of ROUTE_PREFIX_TO_LOADER) {
    if (normalized === prefix || normalized.startsWith(`${prefix}/`)) {
      return loaderKey;
    }
  }
  return null;
}

/**
 * Respects Data Saver (`saveData`) and ultra-slow cellular networks (`2g` / `slow-2g`).
 */
export function shouldAllowPrefetch(nav?: NetworkNavigatorLike): boolean {
  const resolvedNav =
    nav ??
    (typeof navigator !== 'undefined'
      ? (navigator as Navigator & NetworkNavigatorLike)
      : undefined);

  const connection = resolvedNav?.connection;
  if (!connection) return true;
  if (connection.saveData === true) return false;
  if (connection.effectiveType === '2g' || connection.effectiveType === 'slow-2g') {
    return false;
  }
  return true;
}

/**
 * Triggers a deduplicated background module prefetch for the given route path.
 * Returns `true` if a new prefetch was started, or `false` if skipped/already prefetched.
 */
export function prefetchRoute(path: string): boolean {
  if (!shouldAllowPrefetch()) return false;

  const loaderKey = resolveLoaderKeyForPath(path);
  if (!loaderKey) return false;
  if (prefetchedKeys.has(loaderKey)) return false;

  prefetchedKeys.add(loaderKey);
  try {
    void Promise.resolve(ROUTE_LOADERS[loaderKey]()).catch(() => {
      // Silently swallow offline/transient prefetch errors; React.lazy handles real navigation errors.
    });
  } catch {
    // Ignore synchronous errors from test doubles or broken environments.
  }

  return true;
}

export function resetPrefetchCacheForTest(): void {
  prefetchedKeys.clear();
}

/**
 * Event handlers to spread onto interactive navigation triggers so the target chunk
 * starts loading ~150ms before navigation commits (hover on desktop, touchstart on mobile).
 */
export function getPrefetchProps(path: string): {
  onPointerEnter: () => void;
  onTouchStart: () => void;
  onFocus: () => void;
} {
  const trigger = () => {
    prefetchRoute(path);
  };

  return {
    onPointerEnter: trigger,
    onTouchStart: trigger,
    onFocus: trigger,
  };
}

type IdleCallbackWindow = Window & {
  requestIdleCallback?: (
    callback: () => void,
    options?: { timeout?: number },
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
};

/**
 * Quietly warms likely next screens during browser idle time after first paint
 * without blocking main-thread interaction.
 */
export function scheduleIdlePrefetch(paths: string[], delayMs = 1500): () => void {
  if (typeof window === 'undefined' || paths.length === 0) {
    return () => {};
  }

  let cancelled = false;
  const win = window as IdleCallbackWindow;

  const runPrefetches = () => {
    if (cancelled || !shouldAllowPrefetch()) return;
    for (const path of paths) {
      prefetchRoute(path);
    }
  };

  if (typeof win.requestIdleCallback === 'function') {
    const idleHandle = win.requestIdleCallback(runPrefetches, { timeout: delayMs });
    return () => {
      cancelled = true;
      win.cancelIdleCallback?.(idleHandle);
    };
  }

  const timerId = window.setTimeout(runPrefetches, delayMs);
  return () => {
    cancelled = true;
    window.clearTimeout(timerId);
  };
}
