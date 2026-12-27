// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-router-dom', () => ({
  Link: ({ to, className, children }: { to: string; className?: string; children: ReactNode }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

import { LegalFooter } from '../LegalFooter';

describe('LegalFooter', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders legal navigation links with expected routes and copyright year', () => {
    render(<LegalFooter />);

    const footer = screen.getByRole('contentinfo', { name: 'Legal and Privacy Links' });
    expect(footer).toBeInTheDocument();
    expect(footer).toHaveClass('print:hidden');

    const nav = screen.getByRole('navigation', { name: 'Legal navigation' });
    expect(nav).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /Privacy & Children's Data/i })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: 'Terms of Use' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: 'For Schools & DPOs' })).toHaveAttribute('href', '/schools-privacy');
    expect(screen.getByRole('link', { name: 'Cookie Policy' })).toHaveAttribute('href', '/cookies');

    const year = new Date().getFullYear();
    expect(screen.getByText(new RegExp(`© ${year} Mythiko Chorio • Built for Families & Schools`))).toBeInTheDocument();
  });

  it('merges a custom className onto the footer element', () => {
    render(<LegalFooter className="custom-footer-cls mt-10" />);

    const footer = screen.getByRole('contentinfo', { name: 'Legal and Privacy Links' });
    expect(footer).toHaveClass('custom-footer-cls', 'mt-10');
  });
});
