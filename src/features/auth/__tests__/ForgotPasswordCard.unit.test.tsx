// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, FormEvent, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('lucide-react', () => ({
  AlertTriangle: () => <span data-testid="icon-alert" />,
  ArrowLeft: () => <span data-testid="icon-arrow-left" />,
  ArrowRight: () => <span data-testid="icon-arrow-right" />,
  MailCheck: () => <span data-testid="icon-mail-check" />,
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

import { ForgotPasswordCard } from '../ForgotPasswordCard';

function makeProps(overrides: Partial<Parameters<typeof ForgotPasswordCard>[0]> = {}) {
  return {
    role: 'parent' as const,
    email: '',
    onEmailChange: vi.fn<(v: string) => void>(),
    resetSentEmail: null,
    formError: null,
    submitting: false,
    onSubmit: vi.fn<(e: FormEvent) => void>((e) => e.preventDefault()),
    onBackToSignIn: vi.fn<() => void>(),
    ...overrides,
  };
}

describe('ForgotPasswordCard', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders reset request form and triggers submit/change/back actions', () => {
    const props = makeProps();
    render(<ForgotPasswordCard {...props} />);

    const input = screen.getByLabelText('Email Address');
    expect(input).toHaveAttribute('placeholder', 'parent@example.com');
    fireEvent.change(input, { target: { value: 'p@example.com' } });
    expect(props.onEmailChange).toHaveBeenCalledWith('p@example.com');

    fireEvent.click(screen.getByRole('button', { name: 'Send Reset Link' }));
    expect(props.onSubmit).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Back to Sign In' }));
    expect(props.onBackToSignIn).toHaveBeenCalledTimes(1);
  });

  it('shows teacher placeholder, formError alert, and submitting button label', () => {
    const props = makeProps({
      role: 'teacher',
      formError: 'Rate limited',
      submitting: true,
    });
    render(<ForgotPasswordCard {...props} />);

    expect(screen.getByLabelText('Email Address')).toHaveAttribute(
      'placeholder',
      'teacher@greekschool.org',
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Rate limited');
    expect(screen.getByRole('button', { name: 'Sending...' })).toBeDisabled();
  });

  it('renders confirmation state when resetSentEmail is set', () => {
    const props = makeProps({ resetSentEmail: 'maria@example.com' });
    render(<ForgotPasswordCard {...props} />);

    expect(screen.getByText(/Reset Link Sent/)).toBeInTheDocument();
    expect(screen.getByText('maria@example.com')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Back to Sign In' }));
    expect(props.onBackToSignIn).toHaveBeenCalledTimes(1);
  });
});
