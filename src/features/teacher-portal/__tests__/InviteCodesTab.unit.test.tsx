// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Classroom, ParentInvite } from '../../../core/types';
import type { QrFlyerTarget } from '../teacherPortalUtils';

const createParentInviteMock = vi.fn<
  (payload: { invitedEmail?: string; childHintName?: string }) => Promise<{
    ok: boolean;
    invite?: ParentInvite;
    error?: string;
  }>
>();
const copyTextToClipboardMock = vi.fn<(text: string) => Promise<boolean>>(async () => true);
const showToastMock = vi.fn<(payload: unknown) => void>();
let mockInvites: ParentInvite[] = [];

vi.mock('../../../components/ui/CloudAccountGdprPanel', () => ({
  CloudAccountGdprPanel: ({ role }: { role: string }) => (
    <div data-testid="gdpr-panel">{role}</div>
  ),
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythAvatar: ({ name }: { name: string }) => <div data-testid={`avatar-${name}`} />,
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({
    children,
    onClick,
    type = 'button',
    disabled,
  }: {
    children: ReactNode;
    onClick?: () => void;
    type?: 'button' | 'submit';
    disabled?: boolean;
  }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  getCompanionLabel: (c: string) => c,
  getWearableLabel: (w: string) => w,
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (
    selector: (s: {
      parentInvites: ParentInvite[];
      createParentInvite: typeof createParentInviteMock;
    }) => unknown,
  ) =>
    selector({
      parentInvites: mockInvites,
      createParentInvite: createParentInviteMock,
    }),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

vi.mock('../teacherPortalUtils', () => ({
  buildInviteUrl: (code: string) => `https://myth.app/invite/${code}`,
  copyTextToClipboard: (text: string) => copyTextToClipboardMock(text),
  formatExpiryLabel: (iso: string) => `EXP:${iso.slice(0, 10)}`,
}));

import { InviteCodesTab } from '../InviteCodesTab';

function makeClassroom(overrides: Partial<Classroom> = {}): Classroom {
  return {
    id: 'cls-1',
    schoolName: 'St. Sophia',
    className: 'Year 1',
    teacherDisplayName: 'Ms. Eleni',
    classCode: 'MYT-42',
    activeTerm: 1,
    totalStudents: 1,
    connectedFamilies: 1,
    releases: {},
    students: [
      {
        id: 's1',
        displayName: 'Elena',
        wearable: 'laurel_wreath',
        companion: 'athena_owl',
        laurelPoints: 3,
        statusLabel: 'Active',
      },
    ],
    ...overrides,
  };
}

describe('InviteCodesTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInvites = [];
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('renders empty invites and students states and opens class QR flyer', () => {
    const onOpenQr = vi.fn<(t: QrFlyerTarget) => void>();
    const onCopyCode = vi.fn<() => void>();
    const onCopyLink = vi.fn<() => void>();

    render(
      <InviteCodesTab
        classroom={makeClassroom({ students: [], totalStudents: 0, connectedFamilies: 0 })}
        shareableClassUrl="https://myth.app/invite/MYT-42"
        copiedCode
        copiedInviteLink
        onCopyClassCode={onCopyCode}
        onCopyClassInviteLink={onCopyLink}
        onOpenQrFlyer={onOpenQr}
      />,
    );

    expect(screen.getByText('No personal tracked invites created yet')).toBeInTheDocument();
    expect(screen.getByText('No families linked to Year 1 yet.')).toBeInTheDocument();
    expect(screen.getByTestId('gdpr-panel')).toHaveTextContent('teacher');

    fireEvent.click(screen.getByRole('button', { name: 'Link Copied!' }));
    fireEvent.click(screen.getByRole('button', { name: 'Copied MYT-42' }));
    expect(onCopyLink).toHaveBeenCalledTimes(1);
    expect(onCopyCode).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Print QR Flyer' }));
    expect(onOpenQr).toHaveBeenCalledWith({
      inviteCode: 'MYT-42',
      inviteUrl: 'https://myth.app/invite/MYT-42',
      childHintName: null,
    });
  });

  it('creates tracked parent invites (error, with hint, without hint)', async () => {
    render(
      <InviteCodesTab
        classroom={makeClassroom()}
        shareableClassUrl="https://myth.app/invite/MYT-42"
        copiedCode={false}
        copiedInviteLink={false}
        onCopyClassCode={vi.fn<() => void>()}
        onCopyClassInviteLink={vi.fn<() => void>()}
        onOpenQrFlyer={vi.fn<(t: QrFlyerTarget) => void>()}
      />,
    );

    const form = screen.getByLabelText('Child Name Hint (Optional)').closest('form')!;
    createParentInviteMock.mockResolvedValueOnce({ ok: false });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Could not create invite',
          subMessage: 'Please try again.',
          tone: 'danger',
        }),
      );
    });

    fireEvent.change(screen.getByLabelText('Child Name Hint (Optional)'), {
      target: { value: 'Sophia M.' },
    });
    fireEvent.change(screen.getByLabelText('Parent Email (Optional)'), {
      target: { value: 'mom@example.com' },
    });
    createParentInviteMock.mockResolvedValueOnce({
      ok: true,
      invite: {
        id: 'i1',
        classroomId: 'cls-1',
        inviteCode: 'INV-AAA',
        childHintName: 'Sophia M.',
      },
    });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith({
        message: 'Invite INV-AAA created!',
        subMessage: "Ready for Sophia M.'s family.",
        tone: 'olive',
      });
    });

    createParentInviteMock.mockResolvedValueOnce({
      ok: true,
      invite: {
        id: 'i2',
        classroomId: 'cls-1',
        inviteCode: 'INV-BBB',
      },
    });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith({
        message: 'Invite INV-BBB created!',
        subMessage: 'Copy the tracked invite link below to share with parents.',
        tone: 'olive',
      });
    });
  });

  it('lists active tracked invites, copies personal links, resets copy state, and opens personal QR flyer', async () => {
    vi.useFakeTimers();
    mockInvites = [
      {
        id: 'inv-1',
        classroomId: 'cls-1',
        inviteCode: 'INV-111',
        childHintName: 'Elena',
        invitedEmail: 'elena@example.com',
        redeemedAt: '2026-02-01T00:00:00Z',
        expiresAt: '2026-06-01T00:00:00Z',
      },
      {
        id: 'inv-2',
        classroomId: 'cls-1',
        inviteCode: 'INV-222',
      },
      {
        id: 'inv-other',
        classroomId: 'cls-other',
        inviteCode: 'INV-999',
      },
    ];
    const onOpenQr = vi.fn<(t: QrFlyerTarget) => void>();

    render(
      <InviteCodesTab
        classroom={makeClassroom()}
        shareableClassUrl="https://myth.app/invite/MYT-42"
        copiedCode={false}
        copiedInviteLink={false}
        onCopyClassCode={vi.fn<() => void>()}
        onCopyClassInviteLink={vi.fn<() => void>()}
        onOpenQrFlyer={onOpenQr}
      />,
    );

    expect(screen.getByText('Active Tracked Invites (2)')).toBeInTheDocument();
    expect(screen.getByText('Joined ✓')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText(/EXP:2026-06-01/)).toBeInTheDocument();
    expect(screen.queryByText('INV-999')).not.toBeInTheDocument();

    const copyButtons = screen.getAllByRole('button', { name: 'Copy /invite Link' });
    await act(async () => {
      fireEvent.click(copyButtons[0]);
      await Promise.resolve();
    });
    expect(copyTextToClipboardMock).toHaveBeenCalledWith('https://myth.app/invite/INV-111');
    expect(screen.getByRole('button', { name: 'Copied!' })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2200);
    });
    expect(screen.queryByRole('button', { name: 'Copied!' })).not.toBeInTheDocument();

    const qrButtons = screen.getAllByRole('button', { name: 'Print QR Flyer' });
    fireEvent.click(qrButtons[1]);
    expect(onOpenQr).toHaveBeenCalledWith({
      inviteCode: 'INV-111',
      inviteUrl: 'https://myth.app/invite/INV-111',
      childHintName: 'Elena',
    });
  });
});
