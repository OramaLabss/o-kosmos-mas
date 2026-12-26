// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { lazy, type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  store: { authInitialized: true },
  consent: { choice: 'accepted' as string | null },
  trackAdultProductEvent: vi.fn<(event: string, path: string) => void>(),
  suspendVillage: false,
}));

vi.mock('../../components/layout/PageTransitionShell', () => ({
  DelayedSuspenseFallback: ({ delayMs }: { delayMs: number }) => (
    <div data-testid="delayed-fallback">{delayMs}</div>
  ),
  PageTransitionShell: ({ children }: { children: ReactNode }) => (
    <div data-testid="page-shell">{children}</div>
  ),
}));

vi.mock('../../components/ui/MythPrimitives', () => ({
  MythCrest: () => <div data-testid="myth-crest" />,
}));

vi.mock('../../services/analyticsTracker', () => ({
  trackAdultProductEvent: mocks.trackAdultProductEvent,
}));

vi.mock('../../store/useCookieConsentStore', () => ({
  useCookieConsentStore: (selector: (s: typeof mocks.consent) => unknown) =>
    selector(mocks.consent),
}));

vi.mock('../../store/usePlatformStore', () => ({
  usePlatformStore: (selector: (s: typeof mocks.store) => unknown) => selector(mocks.store),
}));

vi.mock('../RouteGuards', () => ({
  DefaultRoleRedirect: () => <div data-testid="default-role-redirect" />,
  InviteRouteGuard: () => <div data-testid="invite-guard" />,
  KidDefaultRedirect: () => <div data-testid="kid-default-redirect" />,
  ProtectedParentRoute: () => <div data-testid="protected-parent-route" />,
  RequireChild: ({ children }: { children: ReactNode }) => <>{children}</>,
  RequireGuest: ({ children }: { children: ReactNode }) => <>{children}</>,
  RequireParent: ({ children }: { children: ReactNode }) => <>{children}</>,
  RequireTeacher: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock('../lazyScreens', () => {
  const SuspendingVillage = lazy(
    () =>
      new Promise<{ default: () => ReactNode }>(() => {
        // intentionally never resolves to trigger OpenWorldLoadingFallback
      }),
  );
  return {
    AlphabetHomeworkScreen: () => <div data-testid="alphabet-screen" />,
    AuthCallbackScreen: () => <div data-testid="auth-callback-screen" />,
    ChildHomeScreen: () => <div data-testid="child-home-screen" />,
    CookiePolicyScreen: () => <div data-testid="cookie-policy-screen" />,
    GcseHubScreen: () => <div data-testid="gcse-screen" />,
    MiddleSchoolHubScreen: () => <div data-testid="middle-school-screen" />,
    MiniGamesScreen: () => <div data-testid="mini-games-screen" />,
    OdysseyMapScreen: () => <div data-testid="odyssey-map-screen" />,
    OpenWorldVillageScreen: () =>
      mocks.suspendVillage ? <SuspendingVillage /> : <div data-testid="village-screen" />,
    PlatformAdminScreen: () => <div data-testid="admin-screen" />,
    PrivacyPolicyScreen: () => <div data-testid="privacy-screen" />,
    ProfileSwitchScreen: () => <div data-testid="profiles-screen" />,
    ResetPasswordScreen: () => <div data-testid="reset-password-screen" />,
    SchoolPrivacySummaryScreen: () => <div data-testid="schools-privacy-screen" />,
    StoryTimeScreen: ({ guestPreview }: { guestPreview?: boolean }) => (
      <div data-testid="story-screen">{guestPreview ? 'guest' : 'member'}</div>
    ),
    TeacherPortalScreen: () => <div data-testid="teacher-screen" />,
    TermsOfUseScreen: () => <div data-testid="terms-screen" />,
    WelcomeAuthScreen: () => <div data-testid="welcome-screen" />,
  };
});

import { AppRoutes } from '../AppRoutes';

function renderRoute(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('src/routes/AppRoutes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.store.authInitialized = true;
    mocks.consent.choice = 'accepted';
    mocks.suspendVillage = false;
  });

  afterEach(() => {
    cleanup();
  });

  it('shows CycladicLoadingScreen while auth is uninitialized on non-public routes', () => {
    mocks.store.authInitialized = false;
    renderRoute('/profiles');

    expect(screen.getByTestId('myth-crest')).toBeTruthy();
    expect(screen.getByText('Μυθικό Χωριό • Loading...')).toBeTruthy();
    expect(mocks.trackAdultProductEvent).toHaveBeenCalledWith('page_view', '/profiles');
  });

  it.each([
    ['/preview/story', 'story-screen'],
    ['/auth/callback', 'auth-callback-screen'],
    ['/auth/reset', 'reset-password-screen'],
    ['/privacy', 'privacy-screen'],
    ['/terms', 'terms-screen'],
    ['/schools-privacy', 'schools-privacy-screen'],
    ['/cookies', 'cookie-policy-screen'],
  ])('renders immediate public route %s even before authInitialized', (path, testId) => {
    mocks.store.authInitialized = false;
    renderRoute(path);

    expect(screen.getByTestId(testId)).toBeTruthy();
    expect(mocks.trackAdultProductEvent).toHaveBeenCalledWith('page_view', path);
  });

  it.each([
    ['/welcome', 'welcome-screen'],
    ['/invite/CODE1', 'invite-guard'],
    ['/profiles', 'profiles-screen'],
    ['/parent', 'protected-parent-route'],
    ['/kid', 'kid-default-redirect'],
    ['/kid/home', 'child-home-screen'],
    ['/kid/map', 'odyssey-map-screen'],
    ['/kid/map/level-1', 'odyssey-map-screen'],
    ['/kid/village', 'village-screen'],
    ['/kid/stories', 'story-screen'],
    ['/kid/games', 'mini-games-screen'],
    ['/kid/alphabet', 'alphabet-screen'],
    ['/kid/alphabet/alpha-01', 'alphabet-screen'],
    ['/kid/middle', 'middle-school-screen'],
    ['/kid/middle-school', 'middle-school-screen'],
    ['/kid/middle-school/m1', 'middle-school-screen'],
    ['/kid/gcse', 'gcse-screen'],
    ['/kid/gcse/g1', 'gcse-screen'],
    ['/teacher', 'teacher-screen'],
    ['/admin', 'admin-screen'],
    ['/', 'default-role-redirect'],
    ['/non-existent-route', 'default-role-redirect'],
  ])('renders route %s accurately and tracks page_view', (path, testId) => {
    renderRoute(path);

    expect(screen.getByTestId('page-shell')).toBeTruthy();
    expect(screen.getByTestId(testId)).toBeTruthy();
    expect(mocks.trackAdultProductEvent).toHaveBeenCalledWith('page_view', path);
  });

  it('passes guestPreview=true on /preview/story and omits it on /kid/stories', () => {
    renderRoute('/preview/story');
    expect(screen.getByTestId('story-screen').textContent).toBe('guest');
    cleanup();

    renderRoute('/kid/stories');
    expect(screen.getByTestId('story-screen').textContent).toBe('member');
  });

  it('displays OpenWorldLoadingFallback while OpenWorldVillageScreen suspends', () => {
    mocks.suspendVillage = true;
    renderRoute('/kid/village');

    expect(screen.getByText('Άνοιγμα του Μυθικού Χωριού...')).toBeTruthy();
    expect(screen.getByText('Opening My Mythiko Village...')).toBeTruthy();
  });

  it('re-tracks page_view when consent choice changes', () => {
    const { rerender } = render(
      <MemoryRouter initialEntries={['/privacy']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(mocks.trackAdultProductEvent).toHaveBeenCalledTimes(1);

    mocks.consent.choice = 'rejected';
    rerender(
      <MemoryRouter initialEntries={['/privacy']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(mocks.trackAdultProductEvent).toHaveBeenCalledTimes(2);
  });
});
