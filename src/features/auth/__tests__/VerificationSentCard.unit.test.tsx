// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('lucide-react', () => ({
  MailCheck: () => <span data-testid="icon-mail-check" />,
  RefreshCw: () => <span data-testid="icon-refresh" />,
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

import { VerificationSentCard } from '../VerificationSentCard';

describe('VerificationSentCard', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders parent copy and enables resend when cooldown is zero', () => {
    const onResendEmail = vi.fn<() => void>();
    const onBackToSignIn = vi.fn<() => void>();

    render(
      <VerificationSentCard
        verificationEmail="parent@example.com"
        role="parent"
        resendCooldown={0}
        resending={false}
        onResendEmail={onResendEmail}
        onBackToSignIn={onBackToSignIn}
      />,
    );

    expect(screen.getByText('parent@example.com')).toBeInTheDocument();
    expect(screen.getByText(/Family Profiles/i)).toBeInTheDocument();

    const resendBtn = screen.getByRole('button', { name: 'Resend Verification Email' });
    expect(resendBtn).toBeEnabled();
    fireEvent.click(resendBtn);
    expect(onResendEmail).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Back to Sign In' }));
    expect(onBackToSignIn).toHaveBeenCalledTimes(1);
  });

  it('renders teacher copy and disables resend during cooldown', () => {
    render(
      <VerificationSentCard
        verificationEmail="teacher@school.org"
        role="teacher"
        resendCooldown={27}
        resending={false}
        onResendEmail={vi.fn<() => void>()}
        onBackToSignIn={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByText(/Teacher Portal/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Resend Email (27s)' })).toBeDisabled();
  });

  it('shows Sending... and disables resend while resending', () => {
    render(
      <VerificationSentCard
        verificationEmail="teacher@school.org"
        role="teacher"
        resendCooldown={0}
        resending={true}
        onResendEmail={vi.fn<() => void>()}
        onBackToSignIn={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Sending...' })).toBeDisabled();
  });
});
