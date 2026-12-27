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
  Building2: () => <span data-testid="icon-building" />,
  CheckCircle2: () => <span data-testid="icon-check" />,
  Globe2: () => <span data-testid="icon-globe" />,
  Lock: () => <span data-testid="icon-lock" />,
  Printer: () => <span data-testid="icon-printer" />,
  ShieldCheck: () => <span data-testid="icon-shield" />,
  Unlink: () => <span data-testid="icon-unlink" />,
  UserCheck: () => <span data-testid="icon-user" />,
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

import { SchoolPrivacySummaryScreen } from '../SchoolPrivacySummaryScreen';

describe('SchoolPrivacySummaryScreen', () => {
  beforeEach(() => {
    navigateMock.mockReset();
    window.history.replaceState(null, '', '/schools-privacy');
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders 6 summary governance cards, links, and footer', () => {
    render(<SchoolPrivacySummaryScreen />);

    expect(
      screen.getByRole('heading', { name: 'School & Headteacher Data Protection Summary' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Data Controller vs. Processor Role')).toBeInTheDocument();
    expect(screen.getByText('Strict Multi-School Isolation')).toBeInTheDocument();
    expect(screen.getByText('Separate Teacher & Parent Accounts')).toBeInTheDocument();
    expect(screen.getByText('Zero Child Emails, Ads, or Voice Storage')).toBeInTheDocument();
    expect(screen.getByText('EEA Data Residency & Encryption')).toBeInTheDocument();
    expect(screen.getByText('Parent-Controlled Linking & Erasure')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /Privacy & Children's Data Policy/i })).toHaveAttribute(
      'href',
      '/privacy',
    );
    expect(screen.getByRole('link', { name: /Terms of Use/i })).toHaveAttribute('href', '/terms');
    expect(screen.getByTestId('legal-footer')).toBeInTheDocument();
  });

  it('invokes window.print when clicking Print / Save PDF', () => {
    const printMock = vi.fn<() => void>();
    vi.stubGlobal('print', printMock);

    render(<SchoolPrivacySummaryScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Print / Save PDF' }));
    expect(printMock).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it('handles Back navigation with and without router history', () => {
    render(<SchoolPrivacySummaryScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(navigateMock).toHaveBeenCalledWith('/welcome');
    cleanup();

    navigateMock.mockReset();
    window.history.replaceState({ idx: 3 }, '', '/schools-privacy');
    render(<SchoolPrivacySummaryScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(navigateMock).toHaveBeenCalledWith(-1);
  });
});
