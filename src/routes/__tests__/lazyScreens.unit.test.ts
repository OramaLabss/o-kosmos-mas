// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { createElement, Suspense, type ComponentType } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { mockLoaders } = vi.hoisted(() => {
  const entries: Record<string, ReturnType<typeof vi.fn<() => Promise<{ default: ComponentType }>>>> = {};
  return { mockLoaders: entries };
});

vi.mock('../../core/routePrefetch', () => {
  const names = [
    'OpenWorldVillageScreen',
    'ParentHomeScreen',
    'TeacherPortalScreen',
    'PlatformAdminScreen',
    'StoryTimeScreen',
    'AlphabetHomeworkScreen',
    'MiddleSchoolHubScreen',
    'GcseHubScreen',
    'ChildHomeScreen',
    'OdysseyMapScreen',
    'MiniGamesScreen',
    'ProfileSwitchScreen',
    'ResetPasswordScreen',
    'PrivacyPolicyScreen',
    'TermsOfUseScreen',
    'CookiePolicyScreen',
    'SchoolPrivacySummaryScreen',
  ] as const;

  const ROUTE_LOADERS: Record<string, () => Promise<{ default: ComponentType }>> = {};
  for (const name of names) {
    const fn = vi.fn<() => Promise<{ default: ComponentType }>>(async () => ({
      default: () => createElement('div', { 'data-testid': `screen-${name}` }, name),
    }));
    mockLoaders[name] = fn;
    ROUTE_LOADERS[name] = fn;
  }
  return { ROUTE_LOADERS };
});

vi.mock('../../features/auth/AuthCallbackScreen', () => ({
  AuthCallbackScreen: () => createElement('div', { 'data-testid': 'auth-callback' }, 'callback'),
}));

vi.mock('../../features/auth/WelcomeAuthScreen', () => ({
  WelcomeAuthScreen: () => createElement('div', { 'data-testid': 'welcome-auth' }, 'welcome'),
}));

import {
  AlphabetHomeworkScreen,
  AuthCallbackScreen,
  ChildHomeScreen,
  CookiePolicyScreen,
  GcseHubScreen,
  MiddleSchoolHubScreen,
  MiniGamesScreen,
  OdysseyMapScreen,
  OpenWorldVillageScreen,
  ParentHomeScreen,
  PlatformAdminScreen,
  PrivacyPolicyScreen,
  ProfileSwitchScreen,
  ResetPasswordScreen,
  SchoolPrivacySummaryScreen,
  StoryTimeScreen,
  TeacherPortalScreen,
  TermsOfUseScreen,
  WelcomeAuthScreen,
} from '../lazyScreens';

const LAZY_SCREENS: ReadonlyArray<readonly [name: string, component: ComponentType]> = [
  ['OpenWorldVillageScreen', OpenWorldVillageScreen],
  ['ParentHomeScreen', ParentHomeScreen],
  ['TeacherPortalScreen', TeacherPortalScreen],
  ['PlatformAdminScreen', PlatformAdminScreen],
  ['StoryTimeScreen', StoryTimeScreen],
  ['AlphabetHomeworkScreen', AlphabetHomeworkScreen],
  ['MiddleSchoolHubScreen', MiddleSchoolHubScreen],
  ['GcseHubScreen', GcseHubScreen],
  ['ChildHomeScreen', ChildHomeScreen],
  ['OdysseyMapScreen', OdysseyMapScreen],
  ['MiniGamesScreen', MiniGamesScreen],
  ['ProfileSwitchScreen', ProfileSwitchScreen],
  ['ResetPasswordScreen', ResetPasswordScreen],
  ['PrivacyPolicyScreen', PrivacyPolicyScreen],
  ['TermsOfUseScreen', TermsOfUseScreen],
  ['CookiePolicyScreen', CookiePolicyScreen],
  ['SchoolPrivacySummaryScreen', SchoolPrivacySummaryScreen],
];

describe('src/routes/lazyScreens', () => {
  afterEach(() => {
    cleanup();
  });

  it('re-exports eager auth screens directly', () => {
    render(createElement(AuthCallbackScreen));
    render(createElement(WelcomeAuthScreen));

    expect(screen.getByTestId('auth-callback').textContent).toBe('callback');
    expect(screen.getByTestId('welcome-auth').textContent).toBe('welcome');
  });

  it.each(LAZY_SCREENS)(
    'wires %s to its corresponding ROUTE_LOADERS entry',
    async (name, ScreenComponent) => {
      render(
        createElement(
          Suspense,
          { fallback: createElement('span', null, 'loading') },
          createElement(ScreenComponent),
        ),
      );

      await waitFor(() => {
        expect(screen.getByTestId(`screen-${name}`).textContent).toBe(name);
      });
      expect(mockLoaders[name]).toHaveBeenCalledTimes(1);
    },
  );
});
