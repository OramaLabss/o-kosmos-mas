// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Classroom, WeeklyQuest } from '../../../core/types';

const createWeeklyQuestMock = vi.fn<
  (payload: unknown) => Promise<{ ok: boolean; error?: string }>
>();
const deleteWeeklyQuestMock = vi.fn<(id: string) => Promise<boolean>>();
const showToastMock = vi.fn<(payload: unknown) => void>();

let mockQuests: WeeklyQuest[] = [];
let mockFables: { id: string; title: string; titleEl: string }[] = [];

vi.mock('../../../components/ui/MythPrimitives', () => ({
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
}));

vi.mock('../../../core/levelRelease', () => ({
  CURRICULUM_LEVELS: [
    { id: 'lvl-1', levelIndex: 1, title: 'Olive Grove', titleEl: 'Ελαιώνας' },
  ],
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (
    selector: (s: {
      weeklyQuests: WeeklyQuest[];
      cloudFables: typeof mockFables;
      createWeeklyQuest: typeof createWeeklyQuestMock;
      deleteWeeklyQuest: typeof deleteWeeklyQuestMock;
    }) => unknown,
  ) =>
    selector({
      weeklyQuests: mockQuests,
      cloudFables: mockFables,
      createWeeklyQuest: createWeeklyQuestMock,
      deleteWeeklyQuest: deleteWeeklyQuestMock,
    }),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

vi.mock('../teacherPortalUtils', () => ({
  MINI_GAME_QUEST_OPTIONS: [{ id: 'listen_match', titleEl: 'Ακούω', titleEn: 'Listen & Match' }],
  getIsoDateOffset: (days = 0) => (days === 0 ? '2026-01-01' : '2026-01-07'),
}));

import { QuestsTab } from '../QuestsTab';

const classroom: Classroom = {
  id: 'cls-1',
  schoolName: 'St. Sophia',
  className: 'Year 1 Owls',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-1',
  activeTerm: 1,
  totalStudents: 5,
  connectedFamilies: 5,
  releases: {},
  students: [],
};

describe('QuestsTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockQuests = [];
    mockFables = [{ id: 'fable-1', title: 'Tortoise & Hare', titleEl: 'Χελώνα' }];
    createWeeklyQuestMock.mockResolvedValue({ ok: true });
    deleteWeeklyQuestMock.mockResolvedValue(true);
  });

  afterEach(() => {
    cleanup();
  });

  it('shows empty state, handles empty fable options gracefully, and switches quest types', async () => {
    mockFables = [];
    render(<QuestsTab classroom={classroom} />);
    expect(screen.getByText('No active weekly quests pinned')).toBeInTheDocument();

    const form = screen.getByLabelText('Quest Type').closest('form')!;
    fireEvent.submit(form);
    expect(createWeeklyQuestMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Quest Type'), { target: { value: 'mini_game' } });
    fireEvent.change(screen.getByLabelText('Teacher Note (Optional)'), {
      target: { value: 'Try together!' },
    });
    fireEvent.submit(form);

    await waitFor(() => {
      expect(createWeeklyQuestMock).toHaveBeenCalledWith({
        questType: 'mini_game',
        targetId: 'listen_match',
        titleEl: 'Ακούω',
        titleEn: 'Listen & Match',
        teacherNote: 'Try together!',
        startsOn: '2026-01-01',
        endsOn: '2026-01-07',
      });
    });

    fireEvent.change(screen.getByLabelText('Quest Type'), { target: { value: 'odyssey_level' } });
    fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '' } });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(createWeeklyQuestMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          questType: 'odyssey_level',
          targetId: 'lvl-1',
          endsOn: '2026-01-07',
        }),
      );
    });
  });

  it('handles story quest creation error and renders/removes all quest types', async () => {
    mockQuests = [
      {
        id: 'q1',
        questType: 'story',
        targetId: 'f1',
        titleEl: 'Χελώνα',
        titleEn: 'Tortoise',
        teacherNote: 'Read aloud',
        startsOn: '2026-01-01',
        endsOn: '2026-01-07',
      },
      {
        id: 'q2',
        questType: 'mini_game',
        targetId: 'listen_match',
        titleEl: 'Ακούω',
        titleEn: 'Listen',
        startsOn: '2026-01-01',
        endsOn: '2026-01-07',
      },
      {
        id: 'q3',
        questType: 'odyssey_level',
        targetId: 'lvl-1',
        titleEl: 'Ελαιώνας',
        titleEn: 'Olive Grove',
        startsOn: '2026-01-01',
        endsOn: '2026-01-07',
      },
    ];

    render(<QuestsTab classroom={classroom} />);
    expect(screen.getByText('Active Weekly Quests (3)')).toBeInTheDocument();
    expect(screen.getByText("Aesop's Fable")).toBeInTheDocument();
    expect(screen.getByText('Greek Mini-Game')).toBeInTheDocument();
    expect(screen.getByText('Odyssey Island')).toBeInTheDocument();
    expect(screen.getByText('“Read aloud”')).toBeInTheDocument();

    createWeeklyQuestMock.mockResolvedValueOnce({ ok: false });
    fireEvent.submit(screen.getByLabelText('Quest Type').closest('form')!);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Could not pin Weekly Quest',
          subMessage: 'Please try again.',
          tone: 'danger',
        }),
      );
    });

    const removeButtons = screen.getAllByRole('button', { name: 'Remove' });
    fireEvent.click(removeButtons[0]);
    await waitFor(() => {
      expect(deleteWeeklyQuestMock).toHaveBeenCalledWith('q1');
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Weekly Quest removed', tone: 'cobalt' }),
      );
    });

    deleteWeeklyQuestMock.mockResolvedValueOnce(false);
    fireEvent.click(removeButtons[1]);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ message: 'Could not remove quest', tone: 'danger' }),
      );
    });
  });
});
