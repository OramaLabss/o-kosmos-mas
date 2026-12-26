// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type AuthChangeCallback = (
  event: string,
  session: { user?: { id: string; email?: string } } | null,
) => void;

const mocks = vi.hoisted(() => {
  const state = {
    supabase: null as {
      auth: {
        onAuthStateChange: (cb: AuthChangeCallback) => {
          data: { subscription: { unsubscribe: () => void } };
        };
      };
    } | null,
    store: {
      hydratePublicCatalog: vi.fn<() => Promise<void>>(async () => {}),
      setAuthSession: vi.fn<(s: { userId: string; email: string } | null) => Promise<void>>(
        async () => {},
      ),
      refreshCloudState: vi.fn<() => Promise<void>>(async () => {}),
      authUser: null as { id: string } | null,
      classroom: null as { id: string } | null,
    },
    authUnsubscribe: vi.fn<() => void>(),
    realtimeUnsubscribe: vi.fn<() => void>(),
    idleCleanup: vi.fn<() => void>(),
  };

  return {
    state,
    getCurrentAuthSession: vi.fn<() => Promise<{ userId: string; email: string } | null>>(
      async () => null,
    ),
    subscribeClassroomRealtime: vi.fn<
      (classroomId: string, onChange: () => void) => (() => void) | undefined
    >(() => state.realtimeUnsubscribe),
    scheduleIdlePrefetch: vi.fn<(paths: string[]) => () => void>(() => state.idleCleanup),
    onAuthStateChange: vi.fn<(cb: AuthChangeCallback) => {
      data: { subscription: { unsubscribe: () => void } };
    }>(() => ({
      data: { subscription: { unsubscribe: state.authUnsubscribe } },
    })),
  };
});

vi.mock('react-router-dom', () => ({
  BrowserRouter: ({ children }: { children: ReactNode }) => (
    <div data-testid="browser-router">{children}</div>
  ),
}));

vi.mock('../components/ui/CookieConsentBanner', () => ({
  CookieConsentBanner: () => <div data-testid="cookie-banner" />,
}));

vi.mock('../components/ui/MythToast', () => ({
  MythToastContainer: () => <div data-testid="toast-container" />,
}));

vi.mock('../core/routePrefetch', () => ({
  scheduleIdlePrefetch: mocks.scheduleIdlePrefetch,
}));

vi.mock('../lib/supabase', () => ({
  get supabase() {
    return mocks.state.supabase;
  },
}));

vi.mock('../routes/AppRoutes', () => ({
  AppRoutes: () => <div data-testid="app-routes" />,
}));

vi.mock('../services/platformSupabase', () => ({
  getCurrentAuthSession: mocks.getCurrentAuthSession,
  subscribeClassroomRealtime: mocks.subscribeClassroomRealtime,
}));

vi.mock('../store/usePlatformStore', () => ({
  usePlatformStore: (selector: (s: typeof mocks.state.store) => unknown) =>
    selector(mocks.state.store),
}));

import App from '../App';

describe('src/App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.state.supabase = {
      auth: { onAuthStateChange: mocks.onAuthStateChange },
    };
    mocks.state.store.authUser = null;
    mocks.state.store.classroom = null;
    mocks.getCurrentAuthSession.mockResolvedValue({ userId: 'u-1', email: 'p@example.com' });
    mocks.subscribeClassroomRealtime.mockReturnValue(mocks.state.realtimeUnsubscribe);
    mocks.scheduleIdlePrefetch.mockReturnValue(mocks.state.idleCleanup);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders shell components, hydrates catalog, resolves auth session, and cleans up idle prefetch', async () => {
    const { unmount } = render(<App />);

    expect(screen.getByTestId('browser-router')).toBeTruthy();
    expect(screen.getByTestId('toast-container')).toBeTruthy();
    expect(screen.getByTestId('cookie-banner')).toBeTruthy();
    expect(screen.getByTestId('app-routes')).toBeTruthy();

    expect(mocks.state.store.hydratePublicCatalog).toHaveBeenCalledTimes(1);
    expect(mocks.scheduleIdlePrefetch).toHaveBeenCalledWith([
      '/preview/story',
      '/kid',
      '/kid/alphabet',
    ]);
    await waitFor(() => {
      expect(mocks.state.store.setAuthSession).toHaveBeenCalledWith({
        userId: 'u-1',
        email: 'p@example.com',
      });
    });

    unmount();
    expect(mocks.state.authUnsubscribe).toHaveBeenCalledTimes(1);
    expect(mocks.state.idleCleanup).toHaveBeenCalledTimes(1);
  });

  it('does not update auth session if unmounted before getCurrentAuthSession resolves', async () => {
    let resolveSession!: (val: { userId: string; email: string } | null) => void;
    mocks.getCurrentAuthSession.mockReturnValue(
      new Promise((resolve) => {
        resolveSession = resolve;
      }),
    );

    const { unmount } = render(<App />);
    unmount();

    resolveSession({ userId: 'late-user', email: 'late@example.com' });
    await Promise.resolve();
    await Promise.resolve();

    expect(mocks.state.store.setAuthSession).not.toHaveBeenCalled();
  });

  it('handles Supabase onAuthStateChange events and skips INITIAL_SESSION', async () => {
    render(<App />);
    await waitFor(() => expect(mocks.onAuthStateChange).toHaveBeenCalledTimes(1));

    const callback = mocks.onAuthStateChange.mock.calls[0]?.[0];
    mocks.state.store.setAuthSession.mockClear();

    callback('INITIAL_SESSION', { user: { id: 'init', email: 'i@example.com' } });
    expect(mocks.state.store.setAuthSession).not.toHaveBeenCalled();

    callback('SIGNED_IN', { user: { id: 'u-2', email: 'new@example.com' } });
    expect(mocks.state.store.setAuthSession).toHaveBeenCalledWith({
      userId: 'u-2',
      email: 'new@example.com',
    });

    callback('TOKEN_REFRESHED', { user: { id: 'u-2' } });
    expect(mocks.state.store.setAuthSession).toHaveBeenCalledWith({
      userId: 'u-2',
      email: '',
    });

    callback('SIGNED_OUT', null);
    expect(mocks.state.store.setAuthSession).toHaveBeenCalledWith(null);
  });

  it('handles null supabase client gracefully', async () => {
    mocks.state.supabase = null;
    const { unmount } = render(<App />);

    await waitFor(() => {
      expect(mocks.state.store.setAuthSession).toHaveBeenCalledWith({
        userId: 'u-1',
        email: 'p@example.com',
      });
    });
    expect(mocks.onAuthStateChange).not.toHaveBeenCalled();

    unmount();
    expect(mocks.state.idleCleanup).toHaveBeenCalledTimes(1);
  });

  it('subscribes to classroom realtime updates only when authUser and classroomId exist and cleans up', () => {
    const first = render(<App />);
    expect(mocks.subscribeClassroomRealtime).not.toHaveBeenCalled();
    first.unmount();

    mocks.state.store.authUser = { id: 'u-1' };
    mocks.state.store.classroom = { id: 'cls-42' };

    const second = render(<App />);
    expect(mocks.subscribeClassroomRealtime).toHaveBeenCalledWith('cls-42', expect.any(Function));

    const onRealtimeUpdate = mocks.subscribeClassroomRealtime.mock.calls[0]?.[1];
    onRealtimeUpdate();
    expect(mocks.state.store.refreshCloudState).toHaveBeenCalledTimes(1);

    second.unmount();
    expect(mocks.state.realtimeUnsubscribe).toHaveBeenCalledTimes(1);
  });

  it('tolerates subscribeClassroomRealtime returning undefined on unmount', () => {
    mocks.state.store.authUser = { id: 'u-1' };
    mocks.state.store.classroom = { id: 'cls-99' };
    mocks.subscribeClassroomRealtime.mockReturnValue(undefined);

    const { unmount } = render(<App />);
    expect(() => unmount()).not.toThrow();
  });
});
