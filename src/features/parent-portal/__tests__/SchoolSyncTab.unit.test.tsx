// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile, Classroom } from '../../../core/types';

const linkChildMock = vi.fn<
  (childId: string, code: string) => Promise<{ ok: boolean; error?: string }>
>();
const showToastMock = vi.fn<
  (t: { message: string; subMessage?: string; tone?: string }) => void
>();

const storeState = {
  classroom: null as Classroom | null,
  linkChildToClassCode: linkChildMock,
};

vi.mock('lucide-react', () => ({
  Link2: () => <span data-testid="icon-link" />,
  Plus: () => <span data-testid="icon-plus" />,
  Unlink: () => <span data-testid="icon-unlink" />,
}));

vi.mock('../../../components/ui/SchoolBrandBadge', () => ({
  SchoolLogoAvatar: ({ schoolName }: { schoolName: string }) => (
    <div data-testid="school-logo">{schoolName}</div>
  ),
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythAvatar: ({ name }: { name: string }) => <div data-testid={`avatar-${name}`} />,
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({
    children,
    type = 'button',
    disabled,
    onClick,
  }: {
    children: ReactNode;
    type?: 'button' | 'submit';
    disabled?: boolean;
    onClick?: () => void;
  }) => (
    <button type={type} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  getWearableLabel: (w: string) => `W:${w}`,
  getCompanionLabel: (c: string) => `C:${c}`,
  getCompanionLabelEl: (c: string) => `CEl:${c}`,
}));

vi.mock('../../../core/levelRelease', () => ({
  CURRICULUM_LEVELS: [
    {
      id: 'lvl-1',
      levelIndex: 1,
      termNumber: 1,
      title: 'Harbor',
      titleEl: 'Λιμάνι',
      skillTopic: 'Greetings',
      skillTopicEl: 'Χαιρετισμοί',
    },
    {
      id: 'lvl-2',
      levelIndex: 2,
      termNumber: 1,
      title: 'Agora',
      titleEl: 'Αγορά',
      skillTopic: 'Food',
      skillTopicEl: 'Φαγητό',
    },
    {
      id: 'lvl-3',
      levelIndex: 3,
      termNumber: 2,
      title: 'Grove',
      titleEl: 'Ελαιώνας',
      skillTopic: 'Animals',
      skillTopicEl: 'Ζώα',
    },
    {
      id: 'lvl-4',
      levelIndex: 4,
      termNumber: 3,
      title: 'Temple',
      titleEl: 'Ναός',
      skillTopic: 'Myths',
      skillTopicEl: 'Μύθοι',
    },
  ],
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: Object.assign(
    <T,>(selector: (s: typeof storeState) => T): T => selector(storeState),
    { getState: () => storeState },
  ),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (t: { message: string; subMessage?: string; tone?: string }) => showToastMock(t),
}));

vi.mock('../../../utils/dateFormatting', () => ({
  formatScheduledDate: (iso: string | null) => `Date(${iso ?? 'tbd'})`,
}));

vi.mock('../parentPortalConstants', () => ({
  WEARABLE_EL: {
    laurel_wreath: 'Δάφνινο Στεφάνι',
    hermes_cap: 'Καπέλο Ερμή',
    sun_crown: 'Στέμμα Ήλιου',
    aegean_cap: 'Ναύτης Αιγαίου',
  },
  getChildCurrentLevel: () => ({
    id: 'lvl-1',
    levelIndex: 1,
    title: 'Harbor',
    titleEl: 'Λιμάνι',
  }),
}));

import { SchoolSyncTab } from '../SchoolSyncTab';

const classroom: Classroom = {
  id: 'class-1',
  schoolName: 'St. Sophia School',
  schoolLogoUrl: 'https://example.com/logo.png',
  className: 'Year 1',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-4821',
  activeTerm: 1,
  totalStudents: 10,
  connectedFamilies: 8,
  releases: {
    'lvl-1': {
      levelId: 'lvl-1',
      status: 'unlocked',
      releaseAt: '2026-09-01T08:00:00Z',
      dueAt: null,
      completedCount: 5,
      playingCount: 2,
    },
    'lvl-2': {
      levelId: 'lvl-2',
      status: 'scheduled',
      releaseAt: '2026-10-15T08:00:00Z',
      dueAt: null,
      completedCount: 0,
      playingCount: 0,
    },
    'lvl-3': {
      levelId: 'lvl-3',
      status: 'scheduled',
      releaseAt: null,
      dueAt: null,
      completedCount: 0,
      playingCount: 0,
    },
  },
  students: [],
};

const linkedChild: ChildProfile = {
  id: 'child-linked',
  displayName: 'Elena',
  age: 6,
  classroomId: 'class-1',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  starBalance: 10,
  laurelPoints: 4,
  dailyMinutesToday: 12,
  completedLevelIds: [],
  levelStars: {},
  unlockedGifts: [],
};

const unlinkedChild: ChildProfile = {
  id: 'child-free',
  displayName: 'Nikos',
  age: 8,
  classroomId: null,
  wearable: 'hermes_cap',
  companion: 'baby_pegasus',
  starBalance: 2,
  laurelPoints: 0,
  dailyMinutesToday: 5,
  completedLevelIds: [],
  levelStars: {},
  unlockedGifts: [],
};

describe('SchoolSyncTab', () => {
  beforeEach(() => {
    linkChildMock.mockReset();
    showToastMock.mockReset();
    storeState.classroom = null;
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders empty child prompt with pending invite badge and opens add child modal', () => {
    const onOpenAddModal = vi.fn<() => void>();
    render(
      <SchoolSyncTab
        hasLinkedSchool={false}
        classroom={null}
        childrenList={[]}
        pendingInviteCode="INV-9K2P"
        onOpenAddModal={onOpenAddModal}
        onRequestUnlink={vi.fn<(id: string) => void>()}
      />,
    );

    expect(screen.getByText('School Class Sync & Release Mode')).toBeInTheDocument();
    expect(screen.getByText('Pending Invite: INV-9K2P')).toBeInTheDocument();
    expect(screen.getByText('Add a child profile first')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add Child Profile' }));
    expect(onOpenAddModal).toHaveBeenCalledTimes(1);
  });

  it('renders linked child card (with and without classroom), release schedule preview, and triggers unlink', () => {
    const onRequestUnlink = vi.fn<(id: string) => void>();
    const { rerender } = render(
      <SchoolSyncTab
        hasLinkedSchool={true}
        classroom={classroom}
        childrenList={[linkedChild]}
        pendingInviteCode={null}
        onOpenAddModal={vi.fn<() => void>()}
        onRequestUnlink={onRequestUnlink}
      />,
    );

    expect(screen.getByText('St. Sophia School • School Class Sync')).toBeInTheDocument();
    expect(screen.getByText('Linked: St. Sophia School • Year 1')).toBeInTheDocument();
    expect(screen.getByText('Unlocked')).toBeInTheDocument();
    expect(screen.getByText('Scheduled: Date(2026-10-15T08:00:00Z)')).toBeInTheDocument();
    expect(screen.getByText('Scheduled: Date(tbd)')).toBeInTheDocument();
    expect(screen.getByText('Locked • Term 3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Unlink to Family Mode' }));
    expect(onRequestUnlink).toHaveBeenCalledWith('child-linked');

    rerender(
      <SchoolSyncTab
        hasLinkedSchool={false}
        classroom={null}
        childrenList={[linkedChild]}
        pendingInviteCode={null}
        onOpenAddModal={vi.fn<() => void>()}
        onRequestUnlink={onRequestUnlink}
      />,
    );
    expect(screen.getByText('School Classroom Linked')).toBeInTheDocument();
    expect(screen.getByText(/Connected to your school classroom/i)).toBeInTheDocument();
  });

  it('validates class code input, prevents concurrent submissions, and handles happy, failed, and rejected links', async () => {
    let resolveLink: ((v: { ok: boolean; error?: string }) => void) | null = null;

    render(
      <SchoolSyncTab
        hasLinkedSchool={false}
        classroom={null}
        childrenList={[unlinkedChild]}
        pendingInviteCode={null}
        onOpenAddModal={vi.fn<() => void>()}
        onRequestUnlink={vi.fn<(id: string) => void>()}
      />,
    );

    const input = screen.getByLabelText('Class Code or Invite Code');
    const form = input.closest('form')!;

    // Empty code submission
    fireEvent.submit(form);
    expect(showToastMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ message: 'Class or invite code required', tone: 'danger' }),
    );
    expect(linkChildMock).not.toHaveBeenCalled();

    // Type code (uppercased) + in-flight duplicate guard + success with store classroom
    fireEvent.change(input, { target: { value: ' myt-4821 ' } });
    expect(input).toHaveValue(' MYT-4821 ');

    linkChildMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveLink = resolve;
      }),
    );
    fireEvent.submit(form);
    expect(screen.getByRole('button', { name: 'Linking...' })).toBeDisabled();
    fireEvent.submit(form);
    expect(linkChildMock).toHaveBeenCalledTimes(1);
    expect(linkChildMock).toHaveBeenCalledWith('child-free', 'MYT-4821');

    storeState.classroom = classroom;
    resolveLink?.({ ok: true });
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          message: 'Linked to St. Sophia School!',
          tone: 'olive',
        }),
      );
    });
    expect(input).toHaveValue('');

    // Success when store classroom is null
    storeState.classroom = null;
    fireEvent.change(input, { target: { value: 'INV-1234' } });
    linkChildMock.mockResolvedValueOnce({ ok: true });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          message: 'Linked to School!',
          subMessage: 'Linked using code INV-1234.',
        }),
      );
    });

    // Error results (custom and default message)
    fireEvent.change(input, { target: { value: 'BAD-1' } });
    linkChildMock.mockResolvedValueOnce({ ok: false, error: 'Invite already used' });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          message: 'Could not match class or invite code',
          subMessage: 'Invite already used',
          tone: 'danger',
        }),
      );
    });

    linkChildMock.mockResolvedValueOnce({ ok: false });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          subMessage: 'Check the code with your teacher and try again.',
        }),
      );
    });

    // Thrown rejections (Error and non-Error)
    linkChildMock.mockRejectedValueOnce(new Error('Network down'));
    fireEvent.submit(form);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          message: 'Could not match class or invite code',
          subMessage: 'Network down',
        }),
      );
    });

    linkChildMock.mockRejectedValueOnce('timeout');
    fireEvent.submit(form);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          subMessage: 'Check your connection and try again.',
        }),
      );
    });
  });
});
