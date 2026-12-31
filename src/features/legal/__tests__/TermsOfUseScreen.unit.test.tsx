// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const navigateMock = vi.fn<(to: string | number) => void>();

vi.mock('react-router-dom', () => ({
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
  useNavigate: () => navigateMock,
}));

vi.mock('lucide-react', () => ({
  ArrowLeft: () => <span data-testid="icon-arrow-left" />,
  BookOpenCheck: () => <span data-testid="icon-book" />,
  GraduationCap: () => <span data-testid="icon-grad" />,
  Scale: () => <span data-testid="icon-scale" />,
  ShieldAlert: () => <span data-testid="icon-shield" />,
  UserCheck: () => <span data-testid="icon-user" />,
  Users: () => <span data-testid="icon-users" />,
}));

vi.mock('../../../components/ui/LegalFooter', () => ({
  LegalFooter: () => <footer data-testid="legal-footer" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { tone?: string; children: ReactNode }) => (
    <span data-testid="myth-badge">{children}</span>
  ),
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

import { TermsOfUseScreen } from '../TermsOfUseScreen';

describe('TermsOfUseScreen', () => {
  beforeEach(() => {
    navigateMock.mockReset();
    window.history.replaceState(null, '', '/terms');
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders terms sections, legal links, and footer', () => {
    render(<TermsOfUseScreen />);

    expect(screen.getByRole('heading', { name: 'Mythiko Chorio Terms of Use' })).toBeInTheDocument();
    expect(screen.getByText(/1\. Adult-Only \(18\+\) Account Creation/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. Parent & Guardian Consent/i)).toBeInTheDocument();
    expect(screen.getByText(/3\. Separate School & Personal Accounts/i)).toBeInTheDocument();
    expect(screen.getByText(/4\. Intellectual Property/i)).toBeInTheDocument();
    expect(screen.getByText(/5\. Acceptable Use & Account Deletion/i)).toBeInTheDocument();

    expect(screen.getAllByRole('link', { name: /Privacy & Children's Data Policy/i })).toHaveLength(
      2,
    );
    expect(screen.getByRole('link', { name: /School & DPO Summary/i })).toHaveAttribute(
      'href',
      '/schools-privacy',
    );
    expect(screen.getByTestId('legal-footer')).toBeInTheDocument();
  });

  it('handles Back navigation with and without router history', () => {
    render(<TermsOfUseScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(navigateMock).toHaveBeenCalledWith('/welcome');
    cleanup();

    navigateMock.mockReset();
    window.history.replaceState({ idx: 2 }, '', '/terms');
    render(<TermsOfUseScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(navigateMock).toHaveBeenCalledWith(-1);
  });
});
