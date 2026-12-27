// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, FormEvent, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-router-dom', () => ({
  Link: ({ to, className, children }: { to: string; className?: string; children: ReactNode }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

vi.mock('lucide-react', () => ({
  AlertTriangle: () => <span data-testid="icon-alert" />,
  ArrowRight: () => <span data-testid="icon-arrow-right" />,
  Eye: () => <span data-testid="icon-eye" />,
  EyeOff: () => <span data-testid="icon-eye-off" />,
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
}));

vi.mock('../AdultGateChallengeCard', () => ({
  AdultGateChallengeCard: ({
    birthYearInput,
    adultQuestionIdx,
    adultAnswerInput,
  }: {
    birthYearInput: string;
    adultQuestionIdx: number;
    adultAnswerInput: string;
  }) => (
    <div data-testid="adult-gate-stub">
      year={birthYearInput};idx={adultQuestionIdx};ans={adultAnswerInput}
    </div>
  ),
}));

import { AuthSignUpForm } from '../AuthSignUpForm';

function makeProps(overrides: Partial<Parameters<typeof AuthSignUpForm>[0]> = {}) {
  return {
    role: 'parent' as const,
    displayName: '',
    onDisplayNameChange: vi.fn<(v: string) => void>(),
    email: '',
    onEmailChange: vi.fn<(v: string) => void>(),
    password: '',
    onPasswordChange: vi.fn<(v: string) => void>(),
    showPassword: false,
    onToggleShowPassword: vi.fn<() => void>(),
    inviteCodeField: '',
    onInviteCodeFieldChange: vi.fn<(v: string) => void>(),
    birthYearInput: '1988',
    onBirthYearChange: vi.fn<(v: string) => void>(),
    adultQuestionIdx: 2,
    adultAnswerInput: '54',
    onAdultAnswerChange: vi.fn<(v: string) => void>(),
    onRefreshAdultQuestion: vi.fn<() => void>(),
    gdprAccepted: false,
    onGdprAcceptedChange: vi.fn<(accepted: boolean) => void>(),
    formError: null,
    submitting: false,
    onSubmit: vi.fn<(e: FormEvent) => void>((e) => e.preventDefault()),
    ...overrides,
  };
}

describe('AuthSignUpForm', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders parent sign-up fields including optional invite code and uppercases input', () => {
    const props = makeProps();
    render(<AuthSignUpForm {...props} />);

    fireEvent.change(screen.getByLabelText('Parent / Guardian Name'), {
      target: { value: 'Maria Nikou' },
    });
    expect(props.onDisplayNameChange).toHaveBeenCalledWith('Maria Nikou');

    fireEvent.change(screen.getByLabelText('Personal Email'), {
      target: { value: 'maria@example.com' },
    });
    expect(props.onEmailChange).toHaveBeenCalledWith('maria@example.com');

    const pw = screen.getByLabelText(/Password \(min\. 6 characters\)/i);
    expect(pw).toHaveAttribute('type', 'password');
    fireEvent.change(pw, { target: { value: 'abcdef' } });
    expect(props.onPasswordChange).toHaveBeenCalledWith('abcdef');

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(props.onToggleShowPassword).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText(/Class or Invite Code/i), {
      target: { value: 'myt-4821' },
    });
    expect(props.onInviteCodeFieldChange).toHaveBeenCalledWith('MYT-4821');

    expect(screen.getByTestId('adult-gate-stub')).toHaveTextContent('year=1988;idx=2;ans=54');

    fireEvent.click(screen.getByRole('checkbox'));
    expect(props.onGdprAcceptedChange).toHaveBeenCalledWith(true);

    expect(screen.getByRole('link', { name: /Privacy & Children's Data Policy/i })).toHaveAttribute(
      'href',
      '/privacy',
    );
    expect(screen.getByRole('link', { name: 'Terms of Use' })).toHaveAttribute('href', '/terms');

    fireEvent.click(screen.getByRole('button', { name: 'Create Parent Account' }));
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('renders teacher sign-up copy without invite code input, with alert and submitting state', () => {
    const props = makeProps({
      role: 'teacher',
      showPassword: true,
      gdprAccepted: true,
      formError: 'Please fix fields',
      submitting: true,
    });
    render(<AuthSignUpForm {...props} />);

    expect(screen.getByLabelText('Teacher Display Name')).toHaveAttribute(
      'placeholder',
      'e.g. Ms. Eleni Papadopoulou',
    );
    expect(screen.getByLabelText('School Email')).toHaveAttribute(
      'placeholder',
      'teacher@greekschool.org',
    );
    expect(screen.queryByLabelText(/Class or Invite Code/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Password \(min\. 6 characters\)/i)).toHaveAttribute(
      'type',
      'text',
    );
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeInTheDocument();
    expect(screen.getByText(/authorised educator/i)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Please fix fields');
    expect(screen.getByRole('button', { name: 'Creating Account...' })).toBeDisabled();
  });

  it('shows Create Teacher Account label when teacher role is idle', () => {
    render(<AuthSignUpForm {...makeProps({ role: 'teacher' })} />);
    expect(screen.getByRole('button', { name: 'Create Teacher Account' })).toBeEnabled();
  });
});
