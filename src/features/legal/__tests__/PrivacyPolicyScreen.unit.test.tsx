// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const navigateMock = vi.fn<(to: string | number) => void>();

vi.mock('react-router-dom', () => ({
  Link: ({
    to,
    children,
    className,
    ...rest
  }: {
    to: string;
    children: ReactNode;
    className?: string;
    'aria-label'?: string;
  }) => (
    <a href={to} className={className} {...rest}>
      {children}
    </a>
  ),
  useNavigate: () => navigateMock,
}));

vi.mock('lucide-react', () => ({
  ArrowLeft: () => <span data-testid="icon-arrow-left" />,
  CheckCircle2: () => <span data-testid="icon-check" />,
  Database: () => <span data-testid="icon-db" />,
  FileCheck2: () => <span data-testid="icon-file" />,
  Lock: () => <span data-testid="icon-lock" />,
  ShieldCheck: () => <span data-testid="icon-shield" />,
  UserCheck: () => <span data-testid="icon-user" />,
  XCircle: () => <span data-testid="icon-x" />,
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

import { PrivacyPolicyScreen } from '../PrivacyPolicyScreen';

describe('PrivacyPolicyScreen', () => {
  beforeEach(() => {
    navigateMock.mockReset();
    window.history.replaceState(null, '', '/privacy');
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders privacy policy sections, cross-links, and footer', () => {
    render(<PrivacyPolicyScreen />);

    expect(
      screen.getByRole('heading', { name: "Privacy & Children's Data Policy" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/1\. Who This App Is For/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. Regulations & Standards/i)).toBeInTheDocument();
    expect(screen.getByText(/3\. What Data We Collect/i)).toBeInTheDocument();
    expect(screen.getByText(/4\. Data Storage & Security/i)).toBeInTheDocument();
    expect(screen.getByText(/5\. Your Rights & Parental Controls/i)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /School & Headteacher Data Protection Summary/i }),
    ).toHaveAttribute('href', '/schools-privacy');
    expect(screen.getByRole('link', { name: /Read Terms of Use/i })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: 'Go to Mythiko Chorio Welcome' })).toHaveAttribute(
      'href',
      '/welcome',
    );
    expect(screen.getByTestId('legal-footer')).toBeInTheDocument();
  });

  it('navigates to /welcome without history and navigates -1 when history idx > 0', () => {
    render(<PrivacyPolicyScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(navigateMock).toHaveBeenCalledWith('/welcome');
    cleanup();

    navigateMock.mockReset();
    window.history.replaceState({ idx: 1 }, '', '/privacy');
    render(<PrivacyPolicyScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(navigateMock).toHaveBeenCalledWith(-1);
  });
});
