// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const navigateMock = vi.fn<(to: string, opts?: { replace?: boolean }) => void>();
const setAuthSessionMock = vi.fn<(user: { userId: string; email: string }) => Promise<void>>();
const showToastMock = vi.fn<(payload: { message: string; tone?: string }) => void>();
const getSessionMock = vi.fn<() => Promise<{ data: { session: { user: { id: string; email?: string | null } } | null } }>>();
const exchangeCodeMock = vi.fn<
  (code: string) => Promise<{
    data: { session: { user: { id: string; email?: string | null } } | null };
    error: { message: string } | null;
  }>
>();
const unsubscribeMock = vi.fn<() => void>();
let authStateCallback:
  | ((event: string, session: { user: { id: string; email?: string | null } } | null) => void)
  | null = null;
const onAuthStateChangeMock = vi.fn<
  (
    cb: (event: string, session: { user: { id: string; email?: string | null } } | null) => void,
  ) => { data: { subscription: { unsubscribe: typeof unsubscribeMock } } }
>((cb) => {
  authStateCallback = cb;
  return { data: { subscription: { unsubscribe: unsubscribeMock } } };
});

const supabaseMock = vi.hoisted(() => ({
  supabase: null as null | {
    auth: {
      getSession: typeof getSessionMock;
      exchangeCodeForSession: typeof exchangeCodeMock;
      onAuthStateChange: typeof onAuthStateChangeMock;
    };
  },
}));

const platformState = {
  accountRole: 'parent' as 'parent' | 'teacher' | null,
  setAuthSession: setAuthSessionMock,
};

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
}));

vi.mock('lucide-react', () => ({
  AlertTriangle: () => <span data-testid="icon-alert" />,
  ArrowLeft: () => <span data-testid="icon-arrow-left" />,
  ShieldCheck: () => <span data-testid="icon-shield" />,
}));

vi.mock('../../../components/ui/LegalFooter', () => ({
  LegalFooter: () => <footer data-testid="legal-footer" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({
    children,
    icon,
    ...rest
  }: ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: string;
    size?: string;
    icon?: ReactNode;
  }) => (
    <button {...rest}>
      {icon}
      {children}
    </button>
  ),
  MythCrest: () => <div data-testid="myth-crest" />,
}));

vi.mock('../../../lib/supabase', () => supabaseMock);

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: Object.assign(
    <T,>(selector: (s: typeof platformState) => T): T => selector(platformState),
    { getState: () => platformState },
  ),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: { message: string; tone?: string }) => showToastMock(payload),
}));

import { AuthCallbackScreen } from '../AuthCallbackScreen';

describe('AuthCallbackScreen', () => {
  beforeEach(() => {
    vi.useRealTimers();
    navigateMock.mockReset();
    setAuthSessionMock.mockReset().mockResolvedValue(undefined);
    showToastMock.mockReset();
    getSessionMock.mockReset().mockResolvedValue({ data: { session: null } });
    exchangeCodeMock.mockReset().mockResolvedValue({ data: { session: null }, error: null });
    unsubscribeMock.mockReset();
    authStateCallback = null;
    platformState.accountRole = 'parent';
    supabaseMock.supabase = {
      auth: {
        getSession: getSessionMock,
        exchangeCodeForSession: exchangeCodeMock,
        onAuthStateChange: onAuthStateChangeMock,
      },
    };
    window.history.replaceState({}, '', '/auth/callback');
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows configuration error when supabase is null and navigates back on click', async () => {
    supabaseMock.supabase = null;
    render(<AuthCallbackScreen />);

    expect(
      await screen.findByText('Cloud authentication is not configured in this environment.'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Back to Welcome & Sign In/i }));
    expect(navigateMock).toHaveBeenCalledWith('/welcome', { replace: true });
  });

  it('decodes search and hash error parameters and handles malformed percent-encoding', async () => {
    window.history.replaceState({}, '', '/auth/callback?error_description=Link%20expired');
    render(<AuthCallbackScreen />);
    expect(await screen.findByText('Link expired')).toBeInTheDocument();
    cleanup();

    window.history.replaceState({}, '', '/auth/callback#error_description=%25E0%25A4%25A');
    render(<AuthCallbackScreen />);
    expect(await screen.findByText('%E0%A4%A')).toBeInTheDocument();
  });

  it('finalizes existing parent session and navigates to /profiles', async () => {
    getSessionMock.mockResolvedValueOnce({
      data: { session: { user: { id: 'u1', email: 'p@example.com' } } },
    });
    render(<AuthCallbackScreen />);

    await waitFor(() => {
      expect(setAuthSessionMock).toHaveBeenCalledWith({ userId: 'u1', email: 'p@example.com' });
      expect(showToastMock).toHaveBeenCalledWith({
        message: 'Email verified! Welcome to Mythiko Chorio',
        tone: 'olive',
      });
      expect(navigateMock).toHaveBeenCalledWith('/profiles', { replace: true });
    });
  });

  it('finalizes existing teacher session (with null email fallback) and navigates to /teacher', async () => {
    platformState.accountRole = 'teacher';
    getSessionMock.mockResolvedValueOnce({
      data: { session: { user: { id: 't1', email: null } } },
    });
    render(<AuthCallbackScreen />);

    await waitFor(() => {
      expect(setAuthSessionMock).toHaveBeenCalledWith({ userId: 't1', email: '' });
      expect(showToastMock).toHaveBeenCalledWith({
        message: 'Email verified! Welcome to Teacher Portal',
        tone: 'olive',
      });
      expect(navigateMock).toHaveBeenCalledWith('/teacher', { replace: true });
    });
  });

  it('exchanges PKCE code and handles concurrent retry success and exchange errors', async () => {
    window.history.replaceState({}, '', '/auth/callback?code=pkce-1');
    exchangeCodeMock.mockResolvedValueOnce({
      data: { session: { user: { id: 'u2', email: 'pkce@example.com' } } },
      error: null,
    });
    render(<AuthCallbackScreen />);
    await waitFor(() => {
      expect(exchangeCodeMock).toHaveBeenCalledWith('pkce-1');
      expect(navigateMock).toHaveBeenCalledWith('/profiles', { replace: true });
    });
    cleanup();

    navigateMock.mockReset();
    exchangeCodeMock.mockResolvedValueOnce({ data: { session: null }, error: null });
    getSessionMock
      .mockResolvedValueOnce({ data: { session: null } })
      .mockResolvedValueOnce({ data: { session: { user: { id: 'u3', email: 'retry@x.com' } } } });
    render(<AuthCallbackScreen />);
    await waitFor(() => {
      expect(setAuthSessionMock).toHaveBeenCalledWith({ userId: 'u3', email: 'retry@x.com' });
    });
    cleanup();

    exchangeCodeMock.mockResolvedValueOnce({
      data: { session: null },
      error: { message: 'PKCE code expired' },
    });
    getSessionMock.mockResolvedValue({ data: { session: null } });
    render(<AuthCallbackScreen />);
    expect(await screen.findByText('PKCE code expired')).toBeInTheDocument();
    cleanup();

    exchangeCodeMock.mockResolvedValueOnce({ data: { session: null }, error: null });
    render(<AuthCallbackScreen />);
    expect(
      await screen.findByText(
        'Your verification link has expired or was already used. Please sign in or request a new link.',
      ),
    ).toBeInTheDocument();
  });

  it('handles PKCE null email fallback and search error fallback', async () => {
    window.history.replaceState({}, '', '/auth/callback?error=access_denied');
    render(<AuthCallbackScreen />);
    expect(await screen.findByText('access_denied')).toBeInTheDocument();
    cleanup();

    window.history.replaceState({}, '', '/auth/callback?code=pkce-2');
    exchangeCodeMock.mockResolvedValueOnce({
      data: { session: { user: { id: 'u2b', email: null } } },
      error: null,
    });
    render(<AuthCallbackScreen />);
    await waitFor(() => {
      expect(setAuthSessionMock).toHaveBeenCalledWith({ userId: 'u2b', email: '' });
    });
  });

  it('handles onAuthStateChange session and finalization rejection', async () => {
    render(<AuthCallbackScreen />);
    await waitFor(() => expect(authStateCallback).not.toBeNull());

    act(() => {
      authStateCallback?.('SIGNED_IN', null);
      authStateCallback?.('SIGNED_IN', { user: { id: 'u4', email: 'hash@example.com' } });
    });
    await waitFor(() => {
      expect(setAuthSessionMock).toHaveBeenCalledWith({ userId: 'u4', email: 'hash@example.com' });
    });
    cleanup();

    setAuthSessionMock.mockRejectedValueOnce(new Error('boom'));
    render(<AuthCallbackScreen />);
    await waitFor(() => expect(authStateCallback).not.toBeNull());
    act(() => {
      authStateCallback?.('SIGNED_IN', { user: { id: 'u5', email: 'fail@example.com' } });
    });
    expect(
      await screen.findByText('We could not complete your sign-in. Please try signing in again.'),
    ).toBeInTheDocument();
  });

  it('resolves late check on timeout, fails when empty, and catches getSession rejection', async () => {
    vi.useFakeTimers();
    render(<AuthCallbackScreen />);
    await act(async () => {
      await Promise.resolve();
    });

    getSessionMock.mockResolvedValueOnce({
      data: { session: { user: { id: 'u6', email: 'late@x.com' } } },
    });
    await act(async () => {
      vi.advanceTimersByTime(4500);
      await Promise.resolve();
    });
    expect(setAuthSessionMock).toHaveBeenCalledWith({ userId: 'u6', email: 'late@x.com' });
    cleanup();

    getSessionMock.mockResolvedValue({ data: { session: null } });
    render(<AuthCallbackScreen />);
    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      vi.advanceTimersByTime(4500);
      await Promise.resolve();
    });
    expect(
      screen.getByText('We could not verify this link. It may have expired or already been used.'),
    ).toBeInTheDocument();
    cleanup();

    getSessionMock.mockRejectedValueOnce(new Error('offline'));
    render(<AuthCallbackScreen />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      screen.getByText('We could not verify this link. Please check your connection and try again.'),
    ).toBeInTheDocument();
    cleanup();

    // Timeout lateCheck rejection
    getSessionMock
      .mockResolvedValueOnce({ data: { session: null } })
      .mockRejectedValueOnce(new Error('late fail'));
    render(<AuthCallbackScreen />);
    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      vi.advanceTimersByTime(4500);
      await Promise.resolve();
    });
    expect(
      screen.getByText('We could not verify this link. Please check your connection and try again.'),
    ).toBeInTheDocument();
  });

  it('unsubscribes and avoids state updates after unmount', async () => {
    const { unmount } = render(<AuthCallbackScreen />);
    await waitFor(() => expect(authStateCallback).not.toBeNull());
    unmount();
    expect(unsubscribeMock).toHaveBeenCalledTimes(1);
  });
});
