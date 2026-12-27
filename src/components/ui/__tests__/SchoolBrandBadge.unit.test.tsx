// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('lucide-react', () => ({
  GraduationCap: ({ className }: { className?: string }) => (
    <svg data-testid="grad-cap-icon" className={className} />
  ),
}));

import {
  SchoolBrandPill,
  SchoolCoBrandBanner,
  SchoolLogoAvatar,
  getSchoolInitials,
} from '../SchoolBrandBadge';

describe('getSchoolInitials', () => {
  it('derives initials for empty, whitespace, single-word, and multi-word school names', () => {
    expect(getSchoolInitials('')).toBe('SC');
    expect(getSchoolInitials('   ')).toBe('SC');
    expect(getSchoolInitials('a')).toBe('A');
    expect(getSchoolInitials('athena')).toBe('AT');
    expect(getSchoolInitials('St Sophia')).toBe('SS');
    expect(getSchoolInitials('  Holy   Trinity   Greek  School ')).toBe('HT');
  });
});

describe('SchoolLogoAvatar', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders logo image when logoUrl is provided and falls back to initials on error', () => {
    const { rerender } = render(
      <SchoolLogoAvatar schoolName="Athena Academy" logoUrl="https://cdn.example.com/a.png" size="md" className="extra" />,
    );

    const img = screen.getByRole('img', { name: 'Athena Academy logo' });
    expect(img).toHaveAttribute('src', 'https://cdn.example.com/a.png');

    fireEvent.error(img);
    expect(screen.queryByRole('img', { name: 'Athena Academy logo' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Athena Academy emblem')).toHaveTextContent('AA');
    expect(screen.getByTestId('grad-cap-icon')).toHaveClass('h-4', 'w-4');

    // Providing a new URL clears the failed state and shows the new image
    rerender(<SchoolLogoAvatar schoolName="Athena Academy" logoUrl="https://cdn.example.com/b.png" size="lg" />);
    expect(screen.getByRole('img', { name: 'Athena Academy logo' })).toHaveAttribute(
      'src',
      'https://cdn.example.com/b.png',
    );
  });

  it('renders xs emblem without GraduationCap icon and lg emblem with larger icon', () => {
    const { rerender } = render(<SchoolLogoAvatar schoolName="Olympia" logoUrl="   " size="xs" />);
    expect(screen.getByLabelText('Olympia emblem')).toHaveTextContent('OL');
    expect(screen.queryByTestId('grad-cap-icon')).not.toBeInTheDocument();

    rerender(<SchoolLogoAvatar schoolName="Olympia" logoUrl={null} size="lg" />);
    expect(screen.getByLabelText('Olympia emblem')).toHaveTextContent('OL');
    expect(screen.getByTestId('grad-cap-icon')).toHaveClass('h-5', 'w-5');
  });

  it('renders default size md emblem when logoUrl is omitted', () => {
    render(<SchoolLogoAvatar schoolName="Pelagos" />);
    expect(screen.getByLabelText('Pelagos emblem')).toHaveClass('h-12', 'w-12');
    expect(screen.getByTestId('grad-cap-icon')).toHaveClass('h-4', 'w-4');
  });
});

describe('SchoolCoBrandBanner', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders default variant with default eyebrow and without optional slots', () => {
    render(<SchoolCoBrandBanner schoolName="Acropolis School" className="banner-extra" />);
    expect(screen.getByText('Partner School • Σχολείο')).toBeInTheDocument();
    expect(screen.getByText('Acropolis School')).toBeInTheDocument();
    const root = screen.getByText('Acropolis School').closest('.banner-extra');
    expect(root).toHaveClass('bg-cycladic-white');
  });

  it('renders gold variant with custom eyebrow, subtitle, logo, and rightSlot', () => {
    render(
      <SchoolCoBrandBanner
        schoolName="Acropolis School"
        logoUrl="https://cdn.example.com/logo.png"
        eyebrow="Connected School"
        subtitle="Grade 2 • Ms. Elena"
        variant="gold"
        className="gold-banner"
        rightSlot={<button type="button">Manage</button>}
      />,
    );

    expect(screen.getByText('Connected School')).toBeInTheDocument();
    expect(screen.getByText('Grade 2 • Ms. Elena')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Manage' })).toBeInTheDocument();
    expect(screen.getByText('Connected School').closest('.gold-banner')).toHaveClass('bg-olympus-cream');
  });
});

describe('SchoolBrandPill', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders with and without subtitle and sets matching title tooltip', () => {
    const { rerender } = render(<SchoolBrandPill schoolName="Delphi Kids" className="pill-cls" />);
    expect(screen.getAllByTitle('Delphi Kids')[0]).toHaveClass('pill-cls');

    rerender(<SchoolBrandPill schoolName="Delphi Kids" subtitle="Class A" logoUrl="https://cdn.example.com/d.png" />);
    expect(screen.getByTitle('Delphi Kids • Class A')).toBeInTheDocument();
    expect(screen.getByText('Class A')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Delphi Kids logo' })).toBeInTheDocument();
  });
});
