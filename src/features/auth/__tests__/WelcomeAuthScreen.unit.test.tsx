// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { FormEvent, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccountRole, InvitePreview } from '../../../core/types';

const navigateMock = vi.fn<(to: string, opts?: { replace?: boolean }) => void>();
let routeParams: { code?: string } = {};
const previewInviteMock = vi.fn<(code: string) => Promise<InvitePreview>>();
const setPendingInviteCodeMock = vi.fn<(code: string | null) => void>();

const platformState = {
  pendingInviteCode: null as string | null,
  setPendingInviteCode: setPendingInviteCodeMock,
};

vi.mock('react-router-dom', () => ({
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
  useNavigate: () => navigateMock,
  useParams: () => routeParams,
}));
vi.mock('lucide-react', () => ({
  KeyRound: () => <span data-testid="icon-key" />,
  ShieldCheck: () => <span data-testid="icon-shield" />,
}));
vi.mock('../../../components/ui/LegalFooter', () => ({
  LegalFooter: () => <footer data-testid="legal-footer" />,
}));
vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythCrest: () => <div data-testid="myth-crest" />,
}));
vi.mock('../../../services/platformSupabase', () => ({
  previewCloudClassInvite: (code: string) => previewInviteMock(code),
}));
vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: Object.assign(
    <T,>(selector: (s: typeof platformState) => T): T => selector(platformState),
    { getState: () => platformState },
  ),
}));
vi.mock('../AuthCard', () => ({
  AuthCard: (p: {
    role: AccountRole;
    mode: string;
    inviteCodeField: string;
    onAuthSuccess: (actualRole: AccountRole | null) => void;
  }) => (
    <div data-testid="auth-card" data-role={p.role} data-mode={p.mode} data-invite={p.inviteCodeField}>
      <button type="button" onClick={() => p.onAuthSuccess('teacher')}>auth-teacher</button>
      <button type="button" onClick={() => p.onAuthSuccess('parent')}>auth-parent</button>
    </div>
  ),
}));
vi.mock('../InvitePreviewBanner', () => ({
  InviteLookupSection: (p: {
    inviteLookupInput: string;
    onInviteLookupInputChange: (v: string) => void;
    inviteLoading: boolean;
    inviteError: string | null;
    onSubmit: (e: FormEvent) => void;
  }) => (
    <form data-testid="invite-lookup" onSubmit={p.onSubmit}>
      <input
        aria-label="invite-input"
        value={p.inviteLookupInput}
        onChange={(e) => p.onInviteLookupInputChange(e.target.value)}
      />
      <span data-testid="invite-loading">{String(p.inviteLoading)}</span>
      <span data-testid="invite-error">{p.inviteError ?? ''}</span>
      <button type="submit">check-invite</button>
    </form>
  ),
  InvitePreviewBanner: ({ invitePreview, fallbackCode }: { invitePreview: InvitePreview; fallbackCode: string }) => (
    <div data-testid="invite-banner">
      {invitePreview.ok ? invitePreview.className : ''} ({fallbackCode})
    </div>
  ),
}));
vi.mock('../WelcomeHeroColumn', () => ({
  WelcomeHeroColumn: ({ onPreviewStory }: { onPreviewStory: () => void }) => (
    <button type="button" onClick={onPreviewStory}>preview-story</button>
  ),
}));

import { WelcomeAuthScreen } from '../WelcomeAuthScreen';

describe('WelcomeAuthScreen', () => {
  beforeEach(() => {
    navigateMock.mockReset();
    previewInviteMock.mockReset();
    setPendingInviteCodeMock.mockReset();
    routeParams = {};
    platformState.pendingInviteCode = null;
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders header links, handles guest story preview, and routes auth success by role', () => {
    render(<WelcomeAuthScreen />);

    expect(screen.getByRole('link', { name: /Children's Privacy First/i })).toHaveAttribute(
      'href',
      '/privacy',
    );
    expect(screen.queryByTestId('invite-lookup')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('preview-story'));
    expect(navigateMock).toHaveBeenCalledWith('/preview/story');

    fireEvent.click(screen.getByText('auth-teacher'));
    expect(navigateMock).toHaveBeenCalledWith('/teacher', { replace: true });

    fireEvent.click(screen.getByText('auth-parent'));
    expect(navigateMock).toHaveBeenCalledWith('/profiles', { replace: true });
  });

  it('toggles invite lookup bar and handles empty, valid, invalid, and rejected lookups', async () => {
    render(<WelcomeAuthScreen />);

    fireEvent.click(screen.getByRole('button', { name: /Have a School Invite Code\?/i }));
    expect(screen.getByTestId('invite-lookup')).toBeInTheDocument();

    fireEvent.click(screen.getByText('check-invite'));
    expect(screen.getByTestId('invite-error')).toHaveTextContent(
      'Please enter a class or invite code.',
    );

    fireEvent.change(screen.getByLabelText('invite-input'), { target: { value: ' myt-4821 ' } });
    previewInviteMock.mockResolvedValueOnce({
      ok: true,
      code: 'MYT-4821',
      className: 'Year 1 Owls',
      teacherDisplayName: 'Ms. Eleni',
    });
    fireEvent.click(screen.getByText('check-invite'));
    await waitFor(() => {
      expect(previewInviteMock).toHaveBeenCalledWith('MYT-4821');
      expect(setPendingInviteCodeMock).toHaveBeenCalledWith('MYT-4821');
      expect(screen.getByTestId('invite-banner')).toHaveTextContent('Year 1 Owls (MYT-4821)');
    });

    previewInviteMock.mockResolvedValueOnce({ ok: false, error: 'Expired code' });
    fireEvent.click(screen.getByText('check-invite'));
    await waitFor(() => {
      expect(screen.queryByTestId('invite-banner')).not.toBeInTheDocument();
      expect(screen.getByTestId('invite-error')).toHaveTextContent('Expired code');
    });

    previewInviteMock.mockResolvedValueOnce({ ok: false });
    fireEvent.click(screen.getByText('check-invite'));
    await waitFor(() => {
      expect(screen.getByTestId('invite-error')).toHaveTextContent(
        'Invite or class code not found.',
      );
    });

    previewInviteMock.mockRejectedValueOnce(new Error('network'));
    fireEvent.click(screen.getByText('check-invite'));
    await waitFor(() => {
      expect(screen.getByTestId('invite-error')).toHaveTextContent(
        'Could not check invite code. Please check your connection and try again.',
      );
    });
  });

  it('auto-loads route invite code parameter and catches route lookup rejection', async () => {
    routeParams = { code: 'inv-123' };
    previewInviteMock.mockResolvedValueOnce({
      ok: true,
      className: 'Class A',
      teacherDisplayName: 'Teacher',
    });
    render(<WelcomeAuthScreen />);

    expect(screen.getByTestId('invite-lookup')).toBeInTheDocument();
    await waitFor(() => {
      expect(previewInviteMock).toHaveBeenCalledWith('INV-123');
      expect(screen.getByTestId('invite-banner')).toHaveTextContent('Class A (INV-123)');
    });
    cleanup();

    previewInviteMock.mockRejectedValueOnce(new Error('down'));
    render(<WelcomeAuthScreen />);
    await waitFor(() => {
      expect(screen.getByTestId('invite-error')).toHaveTextContent(
        'Could not check invite code. Please check your connection and try again.',
      );
    });
    cleanup();

    // Unmount before in-flight route lookup settles
    let resolvePending: ((v: InvitePreview) => void) | null = null;
    previewInviteMock.mockReturnValueOnce(
      new Promise<InvitePreview>((resolve) => {
        resolvePending = resolve;
      }),
    );
    const { unmount } = render(<WelcomeAuthScreen />);
    unmount();
    resolvePending?.({ ok: true, className: 'Late', teacherDisplayName: 'T' });

    // Pre-populates from stored pendingInviteCode when no route param
    routeParams = {};
    platformState.pendingInviteCode = 'stored-9';
    render(<WelcomeAuthScreen />);
    expect(screen.getByTestId('auth-card')).toHaveAttribute('data-invite', 'STORED-9');
  });
});
