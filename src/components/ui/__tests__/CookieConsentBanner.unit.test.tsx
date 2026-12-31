// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const useLocationMock = vi.fn<() => { pathname: string }>();
const acceptEssentialOnlyMock = vi.fn<() => void>();
const acceptAllMock = vi.fn<() => void>();
let consentState: {
  choice: 'unset' | 'essential' | 'all';
  acceptEssentialOnly: () => void;
  acceptAll: () => void;
};

vi.mock('lucide-react', () => ({
  Cookie: () => <svg data-testid="icon-cookie" />,
}));

vi.mock('react-router-dom', () => ({
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
  useLocation: () => useLocationMock(),
}));

vi.mock('../../../store/useCookieConsentStore', () => ({
  useCookieConsentStore: (selector: (s: typeof consentState) => unknown) => selector(consentState),
}));

vi.mock('../MythPrimitives', () => ({
  MythButton: ({
    children,
    onClick,
  }: {
    children: ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
}));

import { CookieConsentBanner } from '../CookieConsentBanner';

describe('CookieConsentBanner', () => {
  beforeEach(() => {
    useLocationMock.mockReturnValue({ pathname: '/parent' });
    consentState = {
      choice: 'unset',
      acceptEssentialOnly: acceptEssentialOnlyMock,
      acceptAll: acceptAllMock,
    };
  });

  afterEach(() => {
    cleanup();
    useLocationMock.mockReset();
    acceptEssentialOnlyMock.mockReset();
    acceptAllMock.mockReset();
  });

  it('renders banner with policy links and consent buttons on adult routes when unset', () => {
    render(<CookieConsentBanner />);

    expect(screen.getByRole('region', { name: 'Cookie and storage preferences' })).toBeInTheDocument();
    expect(screen.getByText('Your Privacy & Storage Choices')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cookie Policy' })).toHaveAttribute('href', '/cookies');
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy');
  });

  it('invokes acceptEssentialOnly and acceptAll handlers when buttons are clicked', () => {
    render(<CookieConsentBanner />);

    fireEvent.click(screen.getByRole('button', { name: 'Essential Only' }));
    expect(acceptEssentialOnlyMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Accept Analytics' }));
    expect(acceptAllMock).toHaveBeenCalledTimes(1);
  });

  it('hides banner when consent choice is already set', () => {
    consentState.choice = 'essential';
    const { rerender } = render(<CookieConsentBanner />);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();

    consentState.choice = 'all';
    rerender(<CookieConsentBanner />);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('hides banner on /kid routes and auth callback/reset routes', () => {
    for (const pathname of ['/kid', '/kid/home', '/kid/village', '/auth/callback', '/auth/reset']) {
      useLocationMock.mockReturnValue({ pathname });
      const { unmount } = render(<CookieConsentBanner />);
      expect(screen.queryByRole('region')).not.toBeInTheDocument();
      unmount();
    }
  });
});
