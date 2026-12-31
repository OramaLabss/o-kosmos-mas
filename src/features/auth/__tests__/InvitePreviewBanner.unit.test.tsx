// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, FormEvent, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('lucide-react', () => ({
  AlertTriangle: () => <span data-testid="icon-alert" />,
  Sparkles: () => <span data-testid="icon-sparkles" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { tone?: string; children: ReactNode }) => (
    <span data-testid="myth-badge">{children}</span>
  ),
  MythButton: ({
    children,
    ...rest
  }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; size?: string }) => (
    <button {...rest}>{children}</button>
  ),
}));

vi.mock('../../../components/ui/SchoolBrandBadge', () => ({
  SchoolLogoAvatar: ({ schoolName, logoUrl }: { schoolName: string; logoUrl?: string | null }) => (
    <div data-testid="school-logo" data-logo={logoUrl ?? ''}>
      {schoolName}
    </div>
  ),
}));

import { InviteLookupSection, InvitePreviewBanner } from '../InvitePreviewBanner';

describe('InviteLookupSection', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('uppercases input, submits form, and displays loading and error states', () => {
    const onChange = vi.fn<(v: string) => void>();
    const onSubmit = vi.fn<(e: FormEvent) => void>((e) => e.preventDefault());

    const { rerender } = render(
      <InviteLookupSection
        inviteLookupInput=""
        onInviteLookupInputChange={onChange}
        inviteLoading={false}
        inviteError={null}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Enter your teacher's Class Code/i), {
      target: { value: 'inv-7xk29' },
    });
    expect(onChange).toHaveBeenCalledWith('INV-7XK29');

    fireEvent.click(screen.getByRole('button', { name: 'Preview Invite' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    rerender(
      <InviteLookupSection
        inviteLookupInput="BAD"
        onInviteLookupInputChange={onChange}
        inviteLoading={true}
        inviteError="Code not found"
        onSubmit={onSubmit}
      />,
    );

    expect(screen.getByRole('button', { name: 'Checking...' })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('Code not found');
  });
});

describe('InvitePreviewBanner', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('returns null when invitePreview is not ok', () => {
    const { container } = render(
      <InvitePreviewBanner invitePreview={{ ok: false, error: 'expired' }} fallbackCode="X" />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders school logo, class name, teacher, child hint, and resolved code', () => {
    render(
      <InvitePreviewBanner
        invitePreview={{
          ok: true,
          code: 'MYT-4821',
          schoolName: 'Athens Greek School',
          schoolLogoUrl: 'https://cdn.example/logo.png',
          className: 'Year 1 Owls',
          teacherDisplayName: 'Ms. Eleni',
          childHintName: 'Nikos',
        }}
        fallbackCode="FALLBACK"
      />,
    );

    expect(screen.getByTestId('school-logo')).toHaveTextContent('Athens Greek School');
    expect(screen.getByTestId('school-logo')).toHaveAttribute(
      'data-logo',
      'https://cdn.example/logo.png',
    );
    expect(
      screen.getByText('Welcome to Athens Greek School on Mythiko Chorio!'),
    ).toBeInTheDocument();
    expect(screen.getByText('Year 1 Owls')).toBeInTheDocument();
    expect(screen.getByText('Ms. Eleni')).toBeInTheDocument();
    expect(screen.getByText('Nikos')).toBeInTheDocument();
    expect(screen.getByTestId('myth-badge')).toHaveTextContent('Code: MYT-4821');
  });

  it('renders sparkles fallback icon and fallbackCode when schoolName and code are absent', () => {
    render(
      <InvitePreviewBanner
        invitePreview={{
          ok: true,
          className: 'Olive Class',
          teacherDisplayName: 'Mr. Nikos',
        }}
        fallbackCode="INV-99999"
      />,
    );

    expect(screen.getByTestId('icon-sparkles')).toBeInTheDocument();
    expect(screen.queryByTestId('school-logo')).not.toBeInTheDocument();
    expect(screen.getByText("You're invited to join Olive Class")).toBeInTheDocument();
    expect(screen.getByTestId('myth-badge')).toHaveTextContent('Code: INV-99999');
  });
});
