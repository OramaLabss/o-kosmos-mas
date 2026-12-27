// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { FormEvent } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccountRole } from '../../../core/types';

const requestPasswordResetMock = vi.fn<(email: string) => Promise<{ ok: boolean; error?: string }>>();
const resendVerificationEmailMock = vi.fn<(email: string) => Promise<{ ok: boolean; error?: string }>>();
const signInWithEmailMock = vi.fn<
  (email: string, pw: string) => Promise<{
    ok: boolean;
    error?: string;
    user?: { userId: string; email: string };
  }>
>();
const signUpAdultAccountMock = vi.fn<
  (payload: Record<string, unknown>) => Promise<{
    ok: boolean;
    error?: string;
    needsConfirmation?: boolean;
    user?: { userId: string; email: string };
  }>
>();
const setAuthSessionMock = vi.fn<(user: { userId: string; email: string }) => Promise<void>>();
const setPendingInviteCodeMock = vi.fn<(code: string | null) => void>();
const showToastMock = vi.fn<(payload: { message: string; subMessage?: string; tone?: string }) => void>();
const isValidBirthYearMock = vi.fn<(y: string) => boolean>();
const isValidMathAnswerMock = vi.fn<(a: string, idx: number) => boolean>();
const pickQuestionIndexMock = vi.fn<(exclude?: number) => number>();

const platformState = {
  accountRole: 'parent' as AccountRole | null,
  pendingInviteCode: null as string | null,
  setAuthSession: setAuthSessionMock,
  setPendingInviteCode: setPendingInviteCodeMock,
};

vi.mock('../../../services/accountServices', () => ({
  requestPasswordReset: (email: string) => requestPasswordResetMock(email),
}));
vi.mock('../../../services/platformSupabase', () => ({
  resendVerificationEmail: (email: string) => resendVerificationEmailMock(email),
  signInWithEmail: (email: string, pw: string) => signInWithEmailMock(email, pw),
  signUpAdultAccount: (payload: Record<string, unknown>) => signUpAdultAccountMock(payload),
}));
vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: Object.assign(
    <T,>(selector: (s: typeof platformState) => T): T => selector(platformState),
    { getState: () => platformState },
  ),
}));
vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: { message: string; subMessage?: string; tone?: string }) =>
    showToastMock(payload),
}));
vi.mock('../adultGateQuestions', () => ({
  isValidAdultBirthYear: (y: string) => isValidBirthYearMock(y),
  isValidAdultMathAnswer: (a: string, idx: number) => isValidMathAnswerMock(a, idx),
  pickAdultQuestionIndex: (exclude?: number) => pickQuestionIndexMock(exclude),
}));
vi.mock('../AuthRoleTabs', () => ({
  AuthRoleTabs: ({ role, onRoleChange }: { role: AccountRole; onRoleChange: (r: AccountRole) => void }) => (
    <div data-testid="role-tabs" data-role={role}>
      <button type="button" onClick={() => onRoleChange('parent')}>role-parent</button>
      <button type="button" onClick={() => onRoleChange('teacher')}>role-teacher</button>
    </div>
  ),
}));
vi.mock('../AuthSignInForm', () => ({
  AuthSignInForm: (p: {
    email: string;
    onEmailChange: (v: string) => void;
    password: string;
    onPasswordChange: (v: string) => void;
    showPassword: boolean;
    onToggleShowPassword: () => void;
    formError: string | null;
    onForgotPassword: () => void;
    onSubmit: (e: FormEvent) => void;
  }) => (
    <form data-testid="signin-form" onSubmit={p.onSubmit}>
      <input aria-label="si-email" value={p.email} onChange={(e) => p.onEmailChange(e.target.value)} />
      <input aria-label="si-password" value={p.password} onChange={(e) => p.onPasswordChange(e.target.value)} />
      <button type="button" onClick={p.onToggleShowPassword}>toggle-pw:{String(p.showPassword)}</button>
      <button type="button" onClick={p.onForgotPassword}>go-forgot</button>
      <div data-testid="si-error">{p.formError ?? ''}</div>
      <button type="submit">submit-signin</button>
    </form>
  ),
}));
vi.mock('../AuthSignUpForm', () => ({
  AuthSignUpForm: (p: {
    displayName: string;
    onDisplayNameChange: (v: string) => void;
    email: string;
    onEmailChange: (v: string) => void;
    password: string;
    onPasswordChange: (v: string) => void;
    showPassword: boolean;
    onToggleShowPassword: () => void;
    birthYearInput: string;
    onBirthYearChange: (v: string) => void;
    adultQuestionIdx: number;
    adultAnswerInput: string;
    onAdultAnswerChange: (v: string) => void;
    onRefreshAdultQuestion: () => void;
    gdprAccepted: boolean;
    onGdprAcceptedChange: (v: boolean) => void;
    formError: string | null;
    onSubmit: (e: FormEvent) => void;
  }) => (
    <form data-testid="signup-form" onSubmit={p.onSubmit}>
      <input aria-label="su-name" value={p.displayName} onChange={(e) => p.onDisplayNameChange(e.target.value)} />
      <input aria-label="su-email" value={p.email} onChange={(e) => p.onEmailChange(e.target.value)} />
      <input aria-label="su-password" value={p.password} onChange={(e) => p.onPasswordChange(e.target.value)} />
      <button type="button" onClick={p.onToggleShowPassword}>su-toggle-pw:{String(p.showPassword)}</button>
      <input aria-label="su-birth" value={p.birthYearInput} onChange={(e) => p.onBirthYearChange(e.target.value)} />
      <input aria-label="su-ans" value={p.adultAnswerInput} onChange={(e) => p.onAdultAnswerChange(e.target.value)} />
      <span data-testid="su-qidx">{p.adultQuestionIdx}</span>
      <button type="button" onClick={p.onRefreshAdultQuestion}>refresh-q</button>
      <input aria-label="su-gdpr" type="checkbox" checked={p.gdprAccepted} onChange={(e) => p.onGdprAcceptedChange(e.target.checked)} />
      <div data-testid="su-error">{p.formError ?? ''}</div>
      <button type="submit">submit-signup</button>
    </form>
  ),
}));
vi.mock('../ForgotPasswordCard', () => ({
  ForgotPasswordCard: (p: {
    email: string;
    onEmailChange: (v: string) => void;
    formError: string | null;
    onSubmit: (e: FormEvent) => void;
    onBackToSignIn: () => void;
  }) => (
    <form data-testid="forgot-form" onSubmit={p.onSubmit}>
      <input aria-label="fg-email" value={p.email} onChange={(e) => p.onEmailChange(e.target.value)} />
      <div data-testid="fg-error">{p.formError ?? ''}</div>
      <button type="submit">submit-forgot</button>
      <button type="button" onClick={p.onBackToSignIn}>back-signin</button>
    </form>
  ),
}));
vi.mock('../VerificationSentCard', () => ({
  VerificationSentCard: (p: {
    verificationEmail: string;
    resendCooldown: number;
    onResendEmail: () => void;
    onBackToSignIn: () => void;
  }) => (
    <div data-testid="verification-card">
      <span>{p.verificationEmail}</span>
      <span data-testid="cooldown">{p.resendCooldown}</span>
      <button type="button" onClick={p.onResendEmail}>resend</button>
      <button type="button" onClick={p.onBackToSignIn}>ver-back</button>
    </div>
  ),
}));

import { AuthCard } from '../AuthCard';

function makeProps(overrides: Partial<Parameters<typeof AuthCard>[0]> = {}) {
  return {
    role: 'parent' as AccountRole,
    onRoleChange: vi.fn<(r: AccountRole) => void>(),
    mode: 'signup' as const,
    onModeChange: vi.fn<(m: 'signup' | 'signin' | 'forgot') => void>(),
    inviteCodeField: '',
    onInviteCodeFieldChange: vi.fn<(v: string) => void>(),
    verificationEmail: null,
    onVerificationEmailChange: vi.fn<(e: string | null) => void>(),
    resetSentEmail: null,
    onResetSentEmailChange: vi.fn<(e: string | null) => void>(),
    onAuthSuccess: vi.fn<(r: AccountRole | null) => void>(),
    ...overrides,
  };
}

describe('AuthCard', () => {
  beforeEach(() => {
    vi.useRealTimers();
    requestPasswordResetMock.mockReset().mockResolvedValue({ ok: true });
    resendVerificationEmailMock.mockReset().mockResolvedValue({ ok: true });
    signInWithEmailMock.mockReset().mockResolvedValue({ ok: true, user: { userId: 'u1', email: 'p@x.com' } });
    signUpAdultAccountMock.mockReset().mockResolvedValue({ ok: true, needsConfirmation: true });
    setAuthSessionMock.mockReset().mockResolvedValue(undefined);
    setPendingInviteCodeMock.mockReset();
    showToastMock.mockReset();
    isValidBirthYearMock.mockReset().mockReturnValue(true);
    isValidMathAnswerMock.mockReset().mockReturnValue(true);
    pickQuestionIndexMock.mockReset().mockImplementation((prev) => (prev === undefined ? 0 : prev + 1));
    platformState.accountRole = 'parent';
    platformState.pendingInviteCode = null;
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.restoreAllMocks();
  });

  it('switches roles/modes and refreshes adult gate question', () => {
    const props = makeProps();
    render(<AuthCard {...props} />);

    fireEvent.click(screen.getByText('role-teacher'));
    expect(props.onRoleChange).toHaveBeenCalledWith('teacher');

    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(props.onModeChange).toHaveBeenCalledWith('signin');
    expect(props.onVerificationEmailChange).toHaveBeenCalledWith(null);
    expect(props.onResetSentEmailChange).toHaveBeenCalledWith(null);

    expect(screen.getByTestId('su-qidx')).toHaveTextContent('0');
    fireEvent.click(screen.getByText('refresh-q'));
    expect(screen.getByTestId('su-qidx')).toHaveTextContent('1');

    fireEvent.click(screen.getByText('su-toggle-pw:false'));
    expect(screen.getByText('su-toggle-pw:true')).toBeInTheDocument();
  });

  it('switches from sign in mode back to sign up mode and shows parent mismatch toast', async () => {
    const props = makeProps({ role: 'teacher', mode: 'signin' });
    render(<AuthCard {...props} />);

    fireEvent.click(screen.getByRole('button', { name: 'Create Account (Sign Up)' }));
    expect(props.onModeChange).toHaveBeenCalledWith('signup');

    fireEvent.change(screen.getByLabelText('si-email'), { target: { value: 'p@x.com' } });
    fireEvent.change(screen.getByLabelText('si-password'), { target: { value: 'secret' } });
    signInWithEmailMock.mockResolvedValueOnce({ ok: false });
    fireEvent.click(screen.getByText('submit-signin'));
    await waitFor(() =>
      expect(screen.getByTestId('si-error')).toHaveTextContent(
        'Sign-in failed. Check your email and password.',
      ),
    );

    platformState.accountRole = 'parent';
    fireEvent.click(screen.getByText('submit-signin'));
    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Signed in to your Parent account', tone: 'cobalt' }),
      );
    });
  });

  it('validates all sign-up rules and handles errors, confirmation, and instant session', async () => {
    const props = makeProps({ inviteCodeField: ' myt-1111 ' });
    render(<AuthCard {...props} />);

    fireEvent.click(screen.getByText('submit-signup'));
    expect(screen.getByTestId('su-error')).toHaveTextContent('Please enter your email address.');

    fireEvent.change(screen.getByLabelText('su-email'), { target: { value: 'p@x.com' } });
    fireEvent.click(screen.getByText('submit-signup'));
    expect(screen.getByTestId('su-error')).toHaveTextContent('Please enter your Parent / Guardian name.');

    fireEvent.change(screen.getByLabelText('su-name'), { target: { value: 'Maria' } });
    fireEvent.change(screen.getByLabelText('su-password'), { target: { value: '123' } });
    fireEvent.click(screen.getByText('submit-signup'));
    expect(screen.getByTestId('su-error')).toHaveTextContent('Password must be at least 6 characters.');

    fireEvent.change(screen.getByLabelText('su-password'), { target: { value: '123456' } });
    isValidBirthYearMock.mockReturnValueOnce(false);
    fireEvent.click(screen.getByText('submit-signup'));
    expect(screen.getByTestId('su-error')).toHaveTextContent('Only adults (18+)');

    isValidMathAnswerMock.mockReturnValueOnce(false);
    fireEvent.click(screen.getByText('submit-signup'));
    expect(screen.getByTestId('su-error')).toHaveTextContent('quick adult maths question');

    fireEvent.click(screen.getByText('submit-signup'));
    expect(screen.getByTestId('su-error')).toHaveTextContent('privacy consent checkbox');

    fireEvent.click(screen.getByLabelText('su-gdpr'));
    signUpAdultAccountMock.mockResolvedValueOnce({ ok: false, error: 'Email taken' });
    fireEvent.click(screen.getByText('submit-signup'));
    await waitFor(() => expect(screen.getByTestId('su-error')).toHaveTextContent('Email taken'));
    expect(setPendingInviteCodeMock).toHaveBeenCalledWith('MYT-1111');

    signUpAdultAccountMock.mockResolvedValueOnce({ ok: false });
    fireEvent.click(screen.getByText('submit-signup'));
    await waitFor(() =>
      expect(screen.getByTestId('su-error')).toHaveTextContent(
        'Could not create account. Please try again.',
      ),
    );

    signUpAdultAccountMock.mockRejectedValueOnce(new Error('offline'));
    fireEvent.click(screen.getByText('submit-signup'));
    await waitFor(() => expect(screen.getByTestId('su-error')).toHaveTextContent('check your connection'));

    signUpAdultAccountMock.mockResolvedValueOnce({ ok: true, needsConfirmation: true });
    fireEvent.click(screen.getByText('submit-signup'));
    await waitFor(() => expect(props.onVerificationEmailChange).toHaveBeenCalledWith('p@x.com'));

    signUpAdultAccountMock.mockResolvedValueOnce({ ok: true, user: { userId: 'u2', email: 'p@x.com' } });
    fireEvent.click(screen.getByText('submit-signup'));
    await waitFor(() => {
      expect(setAuthSessionMock).toHaveBeenCalledWith({ userId: 'u2', email: 'p@x.com' });
      expect(props.onAuthSuccess).toHaveBeenCalledWith('parent');
    });
  });

  it('validates teacher sign-up name message and ignores invite code', async () => {
    render(<AuthCard {...makeProps({ role: 'teacher', inviteCodeField: 'MYT-9999' })} />);
    fireEvent.change(screen.getByLabelText('su-email'), { target: { value: 't@s.org' } });
    fireEvent.click(screen.getByText('submit-signup'));
    expect(screen.getByTestId('su-error')).toHaveTextContent('Please enter your Teacher display name.');
  });

  it('handles sign-in validation, failure, rejection, role-mismatch toast, and password toggle', async () => {
    const props = makeProps({ mode: 'signin' });
    render(<AuthCard {...props} />);

    fireEvent.click(screen.getByText('submit-signin'));
    expect(screen.getByTestId('si-error')).toHaveTextContent('Please enter your email address.');

    fireEvent.change(screen.getByLabelText('si-email'), { target: { value: 'p@x.com' } });
    fireEvent.click(screen.getByText('submit-signin'));
    expect(screen.getByTestId('si-error')).toHaveTextContent('Please enter your password.');

    fireEvent.click(screen.getByText('toggle-pw:false'));
    expect(screen.getByText('toggle-pw:true')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('si-password'), { target: { value: 'secret' } });
    signInWithEmailMock.mockResolvedValueOnce({ ok: false, error: 'Wrong password' });
    fireEvent.click(screen.getByText('submit-signin'));
    await waitFor(() => expect(screen.getByTestId('si-error')).toHaveTextContent('Wrong password'));

    signInWithEmailMock.mockRejectedValueOnce(new Error('net'));
    fireEvent.click(screen.getByText('submit-signin'));
    await waitFor(() => expect(screen.getByTestId('si-error')).toHaveTextContent('check your connection'));

    platformState.accountRole = 'teacher';
    fireEvent.click(screen.getByText('submit-signin'));
    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Signed in to your Teacher account', tone: 'cobalt' }),
      );
      expect(props.onAuthSuccess).toHaveBeenCalledWith('teacher');
    });

    fireEvent.click(screen.getByText('go-forgot'));
    expect(props.onModeChange).toHaveBeenCalledWith('forgot');
  });

  it('handles forgot password validation, api error, rejection, and success', async () => {
    const props = makeProps({ mode: 'forgot' });
    render(<AuthCard {...props} />);

    fireEvent.click(screen.getByText('submit-forgot'));
    expect(screen.getByTestId('fg-error')).toHaveTextContent('Please enter your email address.');

    fireEvent.change(screen.getByLabelText('fg-email'), { target: { value: 'p@x.com' } });
    requestPasswordResetMock.mockResolvedValueOnce({ ok: false, error: 'Try later' });
    fireEvent.click(screen.getByText('submit-forgot'));
    await waitFor(() => expect(screen.getByTestId('fg-error')).toHaveTextContent('Try later'));

    requestPasswordResetMock.mockResolvedValueOnce({ ok: false });
    fireEvent.click(screen.getByText('submit-forgot'));
    await waitFor(() =>
      expect(screen.getByTestId('fg-error')).toHaveTextContent(
        'Could not send reset link. Please try again.',
      ),
    );

    requestPasswordResetMock.mockRejectedValueOnce(new Error('net'));
    fireEvent.click(screen.getByText('submit-forgot'));
    await waitFor(() => expect(screen.getByTestId('fg-error')).toHaveTextContent('check your connection'));

    fireEvent.click(screen.getByText('submit-forgot'));
    await waitFor(() => expect(props.onResetSentEmailChange).toHaveBeenCalledWith('p@x.com'));

    fireEvent.click(screen.getByText('back-signin'));
    expect(props.onModeChange).toHaveBeenCalledWith('signin');
  });

  it('handles resend verification success, cooldown countdown, error, and rejection', async () => {
    vi.useFakeTimers();
    const props = makeProps({ verificationEmail: 'p@x.com' });
    render(<AuthCard {...props} />);

    await act(async () => {
      fireEvent.click(screen.getByText('resend'));
      await Promise.resolve();
    });
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Verification email resent!', tone: 'olive' }),
    );
    expect(screen.getByTestId('cooldown')).toHaveTextContent('45');

    // Blocked while cooldown active
    await act(async () => {
      fireEvent.click(screen.getByText('resend'));
      await Promise.resolve();
    });
    expect(resendVerificationEmailMock).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(45000);
    });
    expect(screen.getByTestId('cooldown')).toHaveTextContent('0');

    resendVerificationEmailMock.mockResolvedValueOnce({ ok: false, error: 'Rate limit' });
    await act(async () => {
      fireEvent.click(screen.getByText('resend'));
      await Promise.resolve();
    });
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Could not resend email', subMessage: 'Rate limit', tone: 'danger' }),
    );

    resendVerificationEmailMock.mockResolvedValueOnce({ ok: false });
    await act(async () => {
      fireEvent.click(screen.getByText('resend'));
      await Promise.resolve();
    });
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Could not resend email',
        subMessage: 'Please wait a moment and try again.',
        tone: 'danger',
      }),
    );

    resendVerificationEmailMock.mockRejectedValueOnce(new Error('net'));
    await act(async () => {
      fireEvent.click(screen.getByText('resend'));
      await Promise.resolve();
    });
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Could not resend email', tone: 'danger' }),
    );

    fireEvent.click(screen.getByText('ver-back'));
    expect(props.onModeChange).toHaveBeenCalledWith('signin');
  });
});
