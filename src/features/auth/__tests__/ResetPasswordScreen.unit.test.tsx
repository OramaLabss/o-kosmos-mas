// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const navigateMock = vi.fn<(to: string, opts?: { replace?: boolean }) => void>();
const setAuthSessionMock = vi.fn<(user: { userId: string; email: string }) => Promise<void>>();
const showToastMock = vi.fn<(payload: { message: string; tone?: string }) => void>();
const updateAccountPasswordMock = vi.fn<(pw: string) => Promise<{ ok: boolean; error?: string }>>();

interface FakeSession {
  user: { id: string; email?: string | null };
}

const getSessionMock = vi.fn<() => Promise<{ data: { session: FakeSession | null } }>>();
const exchangeCodeMock = vi.fn<
  (code: string) => Promise<{ data: { session: FakeSession | null }; error: { message: string } | null }>
>();
const unsubscribeMock = vi.fn<() => void>();
let authStateCallback: ((event: string, session: FakeSession | null) => void) | null = null;
const onAuthStateChangeMock = vi.fn<
  (cb: (event: string, session: FakeSession | null) => void) => {
    data: { subscription: { unsubscribe: typeof unsubscribeMock } };
  }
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

vi.mock('react-router-dom', () => ({ useNavigate: () => navigateMock }));
vi.mock('lucide-react', () => ({
  AlertTriangle: () => <span data-testid="icon-alert" />,
  ArrowLeft: () => <span data-testid="icon-arrow-left" />,
  CheckCircle2: () => <span data-testid="icon-check" />,
  Eye: () => <span data-testid="icon-eye" />,
  EyeOff: () => <span data-testid="icon-eye-off" />,
  KeyRound: () => <span data-testid="icon-key" />,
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
vi.mock('../../../services/accountServices', () => ({
  updateAccountPassword: (pw: string) => updateAccountPasswordMock(pw),
}));
vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: Object.assign(
    <T,>(selector: (s: typeof platformState) => T): T => selector(platformState),
    { getState: () => platformState },
  ),
}));
vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: { message: string; tone?: string }) => showToastMock(payload),
}));

import { ResetPasswordScreen } from '../ResetPasswordScreen';

describe('ResetPasswordScreen', () => {
  beforeEach(() => {
    vi.useRealTimers();
    navigateMock.mockReset();
    setAuthSessionMock.mockReset().mockResolvedValue(undefined);
    showToastMock.mockReset();
    updateAccountPasswordMock.mockReset().mockResolvedValue({ ok: true });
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
    window.history.replaceState({}, '', '/reset-password');
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows error when supabase is missing and navigates back to /welcome', async () => {
    supabaseMock.supabase = null;
    render(<ResetPasswordScreen />);

    expect(
      await screen.findByText('Cloud authentication is not configured in this environment.'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Back to Welcome & Sign In/i }));
    expect(navigateMock).toHaveBeenCalledWith('/welcome', { replace: true });
  });

  it('shows decoded error query or raw malformed hash error', async () => {
    window.history.replaceState({}, '', '/reset-password?error_description=Bad%20link');
    render(<ResetPasswordScreen />);
    expect(await screen.findByText('Bad link')).toBeInTheDocument();
    cleanup();

    window.history.replaceState({}, '', '/reset-password#error=%25E0%25A4%25A');
    render(<ResetPasswordScreen />);
    expect(await screen.findByText('%E0%A4%A')).toBeInTheDocument();
  });

  it('validates password rules, toggles visibility, handles errors and network rejections', async () => {
    getSessionMock.mockResolvedValueOnce({
      data: { session: { user: { id: 'u1', email: 'u@example.com' } } },
    });
    render(<ResetPasswordScreen />);

    const newPw = await screen.findByLabelText(/^New Password \(min\. 8 characters\)/i);
    const confirmPw = screen.getByLabelText(/Confirm New Password/i);

    fireEvent.click(screen.getByRole('button', { name: 'Show new password' }));
    expect(newPw).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: 'Show confirm password' }));
    expect(confirmPw).toHaveAttribute('type', 'text');

    fireEvent.change(newPw, { target: { value: 'short' } });
    fireEvent.change(confirmPw, { target: { value: 'short' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Password must be at least 8 characters.');

    fireEvent.change(newPw, { target: { value: 'validpass1' } });
    fireEvent.change(confirmPw, { target: { value: 'validpass2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match');

    updateAccountPasswordMock.mockResolvedValueOnce({ ok: false, error: 'Weak password' });
    fireEvent.change(confirmPw, { target: { value: 'validpass1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Weak password');

    updateAccountPasswordMock.mockResolvedValueOnce({ ok: false });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not update password. Please try again.',
    );

    updateAccountPasswordMock.mockRejectedValueOnce(new Error('network'));
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not update password. Please check your connection and try again.',
    );
  });

  it.each([
    ['parent', '/profiles'],
    ['teacher', '/teacher'],
    [null, '/welcome'],
  ] as const)('updates password and redirects role=%s to %s', async (role, expectedPath) => {
    platformState.accountRole = role;
    getSessionMock.mockResolvedValueOnce({
      data: { session: { user: { id: 'u9', email: 'ok@example.com' } } },
    });
    render(<ResetPasswordScreen />);

    fireEvent.change(await screen.findByLabelText(/^New Password \(min\. 8 characters\)/i), {
      target: { value: 'strongpass123' },
    });
    fireEvent.change(screen.getByLabelText(/Confirm New Password/i), {
      target: { value: 'strongpass123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));

    await waitFor(() => {
      expect(updateAccountPasswordMock).toHaveBeenCalledWith('strongpass123');
      expect(setAuthSessionMock).toHaveBeenCalledWith({ userId: 'u9', email: 'ok@example.com' });
      expect(showToastMock).toHaveBeenCalledWith({ message: 'Password updated!', tone: 'olive' });
      expect(navigateMock).toHaveBeenCalledWith(expectedPath, { replace: true });
    });
  });

  it('handles PKCE code success, retry success, and exchange error', async () => {
    window.history.replaceState({}, '', '/reset-password?code=c1');
    exchangeCodeMock.mockResolvedValueOnce({
      data: { session: { user: { id: 'p1', email: 'p@x.com' } } },
      error: null,
    });
    render(<ResetPasswordScreen />);
    expect(await screen.findByLabelText(/^New Password \(min\. 8 characters\)/i)).toBeInTheDocument();
    cleanup();

    exchangeCodeMock.mockResolvedValueOnce({ data: { session: null }, error: null });
    getSessionMock
      .mockResolvedValueOnce({ data: { session: null } })
      .mockResolvedValueOnce({ data: { session: { user: { id: 'p2', email: null } } } });
    render(<ResetPasswordScreen />);
    expect(await screen.findByLabelText(/^New Password \(min\. 8 characters\)/i)).toBeInTheDocument();
    cleanup();

    exchangeCodeMock.mockResolvedValueOnce({
      data: { session: null },
      error: { message: 'Code already used' },
    });
    getSessionMock.mockResolvedValue({ data: { session: null } });
    render(<ResetPasswordScreen />);
    expect(await screen.findByText('Code already used')).toBeInTheDocument();
    cleanup();

    exchangeCodeMock.mockResolvedValueOnce({ data: { session: null }, error: null });
    render(<ResetPasswordScreen />);
    expect(
      await screen.findByText(
        'Your password reset link has expired or was already used. Please request a new one.',
      ),
    ).toBeInTheDocument();
  });

  it('handles PASSWORD_RECOVERY auth event, ignores unrelated events, and handles timeout/rejection', async () => {
    render(<ResetPasswordScreen />);
    await waitFor(() => expect(authStateCallback).not.toBeNull());

    act(() => {
      authStateCallback?.('TOKEN_REFRESHED', { user: { id: 'x', email: 'x@x.com' } });
      authStateCallback?.('PASSWORD_RECOVERY', { user: { id: 'r1', email: 'r@x.com' } });
    });
    expect(await screen.findByLabelText(/^New Password \(min\. 8 characters\)/i)).toBeInTheDocument();
    cleanup();

    vi.useFakeTimers();
    window.history.replaceState({}, '', '/reset-password#type=recovery&access_token=abc');
    render(<ResetPasswordScreen />);
    await act(async () => {
      await Promise.resolve();
    });
    getSessionMock.mockResolvedValueOnce({ data: { session: null } });
    await act(async () => {
      vi.advanceTimersByTime(4500);
      await Promise.resolve();
    });
    expect(screen.getByText(/This password reset link is missing, invalid, or has expired/i)).toBeInTheDocument();
    cleanup();

    window.history.replaceState({}, '', '/reset-password');
    getSessionMock
      .mockResolvedValueOnce({ data: { session: null } })
      .mockResolvedValueOnce({ data: { session: { user: { id: 'late-1', email: 'l@x.com' } } } });
    render(<ResetPasswordScreen />);
    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      vi.advanceTimersByTime(1200);
      await Promise.resolve();
    });
    expect(screen.getByLabelText(/^New Password \(min\. 8 characters\)/i)).toBeInTheDocument();
    cleanup();

    getSessionMock
      .mockResolvedValueOnce({ data: { session: null } })
      .mockRejectedValueOnce(new Error('late err'));
    render(<ResetPasswordScreen />);
    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      vi.advanceTimersByTime(1200);
      await Promise.resolve();
    });
    expect(
      screen.getByText(
        'We could not verify this reset link. Please check your connection and try again.',
      ),
    ).toBeInTheDocument();
    cleanup();

    getSessionMock.mockRejectedValueOnce(new Error('offline'));
    render(<ResetPasswordScreen />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      screen.getByText('We could not verify this reset link. Please check your connection and try again.'),
    ).toBeInTheDocument();
    cleanup();

    getSessionMock.mockResolvedValue({ data: { session: null } });
    const { unmount } = render(<ResetPasswordScreen />);
    await act(async () => {
      await Promise.resolve();
    });
    unmount();
    expect(unsubscribeMock).toHaveBeenCalled();
  });
});
