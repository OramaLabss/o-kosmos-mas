// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, FormEvent, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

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

import { AuthSignInForm } from '../AuthSignInForm';

function makeProps(overrides: Partial<Parameters<typeof AuthSignInForm>[0]> = {}) {
  return {
    role: 'parent' as const,
    email: '',
    onEmailChange: vi.fn<(v: string) => void>(),
    password: '',
    onPasswordChange: vi.fn<(v: string) => void>(),
    showPassword: false,
    onToggleShowPassword: vi.fn<() => void>(),
    formError: null,
    submitting: false,
    onForgotPassword: vi.fn<() => void>(),
    onSubmit: vi.fn<(e: FormEvent) => void>((e) => e.preventDefault()),
    ...overrides,
  };
}

describe('AuthSignInForm', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders parent email copy, password field, and fires input/toggle/forgot handlers', () => {
    const props = makeProps();
    render(<AuthSignInForm {...props} />);

    const emailInput = screen.getByLabelText('Personal Email');
    expect(emailInput).toHaveAttribute('placeholder', 'parent@example.com');
    fireEvent.change(emailInput, { target: { value: 'maria@example.com' } });
    expect(props.onEmailChange).toHaveBeenCalledWith('maria@example.com');

    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');
    fireEvent.change(passwordInput, { target: { value: 'secret1' } });
    expect(props.onPasswordChange).toHaveBeenCalledWith('secret1');

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(props.onToggleShowPassword).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('icon-eye')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Forgot password\?/i }));
    expect(props.onForgotPassword).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('renders teacher email copy, revealed password, alert error, and submitting state', () => {
    const props = makeProps({
      role: 'teacher',
      showPassword: true,
      formError: 'Invalid credentials',
      submitting: true,
    });
    render(<AuthSignInForm {...props} />);

    expect(screen.getByLabelText('School Email')).toHaveAttribute(
      'placeholder',
      'teacher@greekschool.org',
    );
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeInTheDocument();
    expect(screen.getByTestId('icon-eye-off')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid credentials');
    expect(screen.getByRole('button', { name: 'Signing In...' })).toBeDisabled();
  });
});
