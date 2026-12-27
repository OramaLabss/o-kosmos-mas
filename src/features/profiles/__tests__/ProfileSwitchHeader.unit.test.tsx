// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfileSwitchHeader } from '../ProfileSwitchHeader';

const mockPlayGreekAudio = vi.fn<(id: string) => void>();

vi.mock('lucide-react', () => ({
  LogOut: () => <svg data-testid="logout-icon" aria-hidden="true" />,
  ShieldCheck: () => <svg data-testid="shield-icon" aria-hidden="true" />,
  Volume2: () => <svg data-testid="volume-icon" aria-hidden="true" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({
    children,
    disabled,
    icon,
    onClick,
  }: {
    children: ReactNode;
    disabled?: boolean;
    icon?: ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {icon}
      {children}
    </button>
  ),
  MythCrest: ({ primary }: { primary?: string }) => (
    <span data-testid="myth-crest" data-primary={primary}>
      Crest
    </span>
  ),
}));

vi.mock('../../../components/ui/SchoolBrandBadge', () => ({
  SchoolBrandPill: ({
    schoolName,
    logoUrl,
    subtitle,
  }: {
    schoolName: string;
    logoUrl?: string | null;
    subtitle?: string;
  }) => (
    <div data-testid="school-pill" data-logo={logoUrl ?? ''}>
      {schoolName} • {subtitle}
    </div>
  ),
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: string) => mockPlayGreekAudio(id),
}));

describe('ProfileSwitchHeader', () => {
  beforeEach(() => {
    mockPlayGreekAudio.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders onboarding welcome copy and plays ui_kalos_irthes when there are no children', () => {
    const onAdminClick = vi.fn<() => void>();
    const onSignOut = vi.fn<() => void>();

    render(
      <ProfileSwitchHeader
        hasChildren={false}
        isPlatformAdmin={false}
        linkedSchool={null}
        signingOut={false}
        onAdminClick={onAdminClick}
        onSignOut={onSignOut}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Καλώς ήρθατε στο Μυθικό Χωριό!' })).toBeInTheDocument();
    expect(
      screen.getByText('Create your first explorer profile to begin the Greek Odyssey.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Admin/i })).not.toBeInTheDocument();
    expect(screen.queryByTestId('school-pill')).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Listen to Καλώς ήρθατε (Welcome) in Greek' }),
    );
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_kalos_irthes');

    fireEvent.click(screen.getByRole('button', { name: /Sign Out/i }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('renders returning header with school pills, admin button, signing-out state, and plays ui_poios_paizei', () => {
    const onAdminClick = vi.fn<() => void>();
    const onSignOut = vi.fn<() => void>();

    render(
      <ProfileSwitchHeader
        hasChildren
        isPlatformAdmin
        linkedSchool={{
          schoolName: 'Olympus Greek School',
          schoolLogoUrl: '/logo.png',
          className: 'Year 1',
        }}
        signingOut
        onAdminClick={onAdminClick}
        onSignOut={onSignOut}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Ποιος εξερευνά σήμερα;' })).toBeInTheDocument();
    expect(
      screen.getByText("Who's Exploring Today? • Tap your explorer card to step into Mythiko Chorio."),
    ).toBeInTheDocument();

    const pills = screen.getAllByTestId('school-pill');
    expect(pills).toHaveLength(2);
    expect(pills[0]).toHaveTextContent('Olympus Greek School • Year 1');
    expect(pills[0]).toHaveAttribute('data-logo', '/logo.png');

    fireEvent.click(screen.getByRole('button', { name: /Admin/i }));
    expect(onAdminClick).toHaveBeenCalledTimes(1);

    expect(screen.getByRole('button', { name: /Signing Out.../i })).toBeDisabled();

    fireEvent.click(
      screen.getByRole('button', {
        name: "Listen to Ποιος εξερευνά σήμερα; (Who's Exploring Today?) in Greek",
      }),
    );
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_poios_paizei');
  });
});
