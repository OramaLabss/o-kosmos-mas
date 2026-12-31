// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const navigateMock = vi.fn<(to: string | number) => void>();
const setConsentChoiceMock = vi.fn<(choice: 'essential' | 'all') => void>();
const showToastMock = vi.fn<(payload: { message: string; subMessage?: string; tone?: string }) => void>();

const consentState = {
  choice: 'essential' as 'essential' | 'all' | null,
  updatedAt: null as string | null,
  setConsentChoice: setConsentChoiceMock,
};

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
  BarChart3: () => <span data-testid="icon-chart" />,
  CheckCircle2: () => <span data-testid="icon-check" />,
  Cookie: () => <span data-testid="icon-cookie" />,
  GraduationCap: () => <span data-testid="icon-grad" />,
  Lock: () => <span data-testid="icon-lock" />,
  ShieldCheck: () => <span data-testid="icon-shield" />,
  SlidersHorizontal: () => <span data-testid="icon-sliders" />,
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

vi.mock('../../../store/useCookieConsentStore', () => ({
  useCookieConsentStore: <T,>(selector: (s: typeof consentState) => T): T => selector(consentState),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: { message: string; subMessage?: string; tone?: string }) =>
    showToastMock(payload),
}));

import { CookiePolicyScreen } from '../CookiePolicyScreen';

describe('CookiePolicyScreen', () => {
  beforeEach(() => {
    navigateMock.mockReset();
    setConsentChoiceMock.mockReset();
    showToastMock.mockReset();
    consentState.choice = 'essential';
    consentState.updatedAt = null;
    window.history.replaceState(null, '', '/cookies');
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders cookie policy, essential table, links, and empty preference state', () => {
    render(<CookiePolicyScreen />);

    expect(screen.getByRole('heading', { name: 'Cookie & Storage Policy' })).toBeInTheDocument();
    expect(screen.getByText(/No preference saved yet/i)).toBeInTheDocument();
    expect(screen.getByText('Essential Only')).toBeInTheDocument();
    expect(screen.getByText('Authentication Session')).toBeInTheDocument();
    expect(screen.getByText('Offline Story & Audio Cache')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Read Privacy & Children's Data Policy/i })).toHaveAttribute(
      'href',
      '/privacy',
    );
    expect(screen.getByRole('link', { name: /Read School & DPO Summary/i })).toHaveAttribute(
      'href',
      '/schools-privacy',
    );
    expect(screen.getByTestId('legal-footer')).toBeInTheDocument();
  });

  it('saves essential and analytics consent choices with toast feedback', () => {
    render(<CookiePolicyScreen />);

    fireEvent.click(screen.getByRole('button', { name: 'Use Essential Only' }));
    expect(setConsentChoiceMock).toHaveBeenCalledWith('essential');
    expect(showToastMock).toHaveBeenCalledWith({
      message: 'Preferences saved: Essential Only',
      subMessage: 'Optional first-party product analytics remain turned off.',
      tone: 'cobalt',
    });

    fireEvent.click(screen.getByRole('button', { name: 'Allow Product Analytics' }));
    expect(setConsentChoiceMock).toHaveBeenCalledWith('all');
    expect(showToastMock).toHaveBeenCalledWith({
      message: 'Preferences saved: Essential + Product Analytics',
      subMessage: 'Thank you for helping us improve adult pages on Mythiko Chorio.',
      tone: 'olive',
    });
  });

  it('displays formatted timestamp when valid and falls back cleanly when invalid', () => {
    consentState.choice = 'all';
    consentState.updatedAt = '2026-05-01T10:30:00.000Z';
    render(<CookiePolicyScreen />);

    expect(screen.getByText('Essential + Product Analytics')).toBeInTheDocument();
    expect(screen.getByText(/Preference last updated:/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Allow Product Analytics' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    cleanup();

    consentState.updatedAt = 'not-a-valid-date';
    render(<CookiePolicyScreen />);
    expect(screen.getByText(/No preference saved yet/i)).toBeInTheDocument();
  });

  it('navigates back using history when idx > 0, otherwise falls back to /welcome', () => {
    render(<CookiePolicyScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(navigateMock).toHaveBeenCalledWith('/welcome');
    cleanup();

    navigateMock.mockReset();
    window.history.replaceState({ idx: 2 }, '', '/cookies');
    render(<CookiePolicyScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(navigateMock).toHaveBeenCalledWith(-1);
  });
});
