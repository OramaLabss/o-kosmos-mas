// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Classroom, ClassroomStudentSummary, CurriculumLevel, LevelRelease } from '../../../core/types';

const scheduleLevelReleaseMock = vi.fn<
  (id: string, releaseIso: string, dueIso: string | null) => void
>();
const unlockLevelMock = vi.fn<(id: string, dueIso: string | null) => void>();
const removeLevelReleaseMock = vi.fn<(id: string) => void>();
const playTactileSfxMock = vi.fn<(name: string) => void>();
const showToastMock = vi.fn<(payload: unknown) => void>();

const { alphaLvl, odyssey1, odyssey2, wordLvl, spellLvl, middleLvl, gcseLvl } = vi.hoisted(() => {
  const makeLvl = (
    id: string,
    title: string,
    titleEl: string,
    termNumber: 1 | 2 | 3,
    category: CurriculumLevel['category'],
  ): CurriculumLevel => ({
    id,
    levelIndex: 1,
    termNumber,
    title,
    titleEl,
    skillTopic: 'Topic',
    skillTopicEl: 'Θέμα',
    islandName: 'Naxos',
    category,
  });

  return {
    alphaLvl: makeLvl('a1', 'Alpha', 'Άλφα', 1, 'alphabet'),
    odyssey1: makeLvl('o1', 'Harbor', 'Λιμάνι', 1, 'odyssey'),
    odyssey2: makeLvl('o2', 'Tower', 'Πύργος', 2, 'odyssey'),
    wordLvl: makeLvl('w1', 'Words1', 'Λέξεις1', 1, 'words'),
    spellLvl: makeLvl('s1', 'Spell1', 'Ορθ1', 1, 'spelling'),
    middleLvl: makeLvl('m1', 'Mid1', 'Μεσ1', 1, 'middle_school'),
    gcseLvl: makeLvl('g1', 'Gcse1', 'GCSE1', 1, 'gcse'),
  };
});

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../../core/levelRelease', () => ({
  ALL_RELEASEABLE_LEVELS: [alphaLvl, odyssey1, odyssey2, wordLvl, spellLvl, middleLvl, gcseLvl],
  ALPHABET_LEVELS: [alphaLvl],
  CURRICULUM_LEVELS: [odyssey1, odyssey2],
  WORDS_LEVELS: [wordLvl],
  SPELLING_LEVELS: [spellLvl],
  MIDDLE_SCHOOL_LEVELS: [middleLvl],
  GCSE_LEVELS: [gcseLvl],
  isReleaseCurrentlyActive: (rel?: LevelRelease) => rel?.status === 'unlocked',
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (name: string) => playTactileSfxMock(name),
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (
    selector: (s: {
      scheduleLevelRelease: typeof scheduleLevelReleaseMock;
      unlockLevel: typeof unlockLevelMock;
      removeLevelRelease: typeof removeLevelReleaseMock;
    }) => unknown,
  ) =>
    selector({
      scheduleLevelRelease: scheduleLevelReleaseMock,
      unlockLevel: unlockLevelMock,
      removeLevelRelease: removeLevelReleaseMock,
    }),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

vi.mock('../AlphabetPairScheduler', () => ({
  AlphabetPairScheduler: () => <div data-testid="pair-scheduler" />,
}));

vi.mock('../ClassAvatarsPanel', () => ({
  ClassAvatarsPanel: () => <div data-testid="avatars-panel" />,
}));

vi.mock('../RelockLevelModal', () => ({
  RelockLevelModal: ({
    level,
    completedCount,
    onClose,
    onConfirm,
  }: {
    level: CurriculumLevel | null;
    completedCount: number;
    onClose: () => void;
    onConfirm: () => void;
  }) =>
    level ? (
      <div data-testid="relock-modal">
        <span>
          {level.id}:{completedCount}
        </span>
        <button type="button" onClick={onClose}>
          Cancel Relock
        </button>
        <button type="button" onClick={onConfirm}>
          Confirm Relock
        </button>
      </div>
    ) : null,
}));

vi.mock('../teacherPortalUtils', () => ({
  RELEASE_CATEGORIES: [
    { id: 'alphabet', labelEl: 'Α', labelEn: 'Alpha', count: 1 },
    { id: 'odyssey', labelEl: 'Ο', labelEn: 'Odyssey', count: 2 },
    { id: 'words', labelEl: 'Λ', labelEn: 'Words', count: 1 },
    { id: 'spelling', labelEl: 'Σ', labelEn: 'Spelling', count: 1 },
    { id: 'middle_school', labelEl: 'Μ', labelEn: 'Middle', count: 1 },
    { id: 'gcse', labelEl: 'Γ', labelEn: 'GCSE', count: 1 },
  ],
  dateInputToDueIso: (d: string) => (d ? '2099-01-10T23:59:59.000Z' : null),
  dateInputToReleaseIso: (d: string) =>
    d === '2099-01-01' ? '2099-01-01T00:00:00.000Z' : '2020-01-01T00:00:00.000Z',
  formatScheduledBadgeDate: (iso: string) => `FMT:${iso.slice(0, 10)}`,
  getIsoDateOffset: () => '2020-01-01',
  getLevelShortBadge: (lvl: CurriculumLevel) => lvl.id.toUpperCase(),
  toDateInputValue: (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : ''),
}));

import { ReleasesTab } from '../ReleasesTab';

function makeClassroom(releases: Classroom['releases'] = {}): Classroom {
  return {
    id: 'cls-1',
    schoolName: 'St. Sophia',
    className: 'Year 1',
    teacherDisplayName: 'Ms. Eleni',
    classCode: 'MYT-1',
    activeTerm: 1,
    totalStudents: 8,
    connectedFamilies: 8,
    students: [],
    releases,
  };
}

describe('ReleasesTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('switches across all categories and odyssey term filters', () => {
    render(
      <ReleasesTab
        classroom={makeClassroom()}
        onSelectTab={vi.fn<(tab: string) => void>()}
        onAwardLaurel={vi.fn<(s: ClassroomStudentSummary) => void>()}
        onOpenStoryModal={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByTestId('pair-scheduler')).toBeInTheDocument();
    expect(screen.getByTestId('avatars-panel')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Words/ }));
    expect(screen.getByText(/Words1/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Spelling/ }));
    expect(screen.getByText(/Spell1/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Middle/ }));
    expect(screen.getByText(/Mid1/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /GCSE/ }));
    expect(screen.getByText(/Gcse1/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Odyssey/ }));
    expect(screen.getByText(/Harbor/)).toBeInTheDocument();
    expect(screen.queryByText(/Tower/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All Terms' }));
    expect(screen.getByText(/Harbor/)).toBeInTheDocument();
    expect(screen.getByText(/Tower/)).toBeInTheDocument();
  });

  it('saves dates (now/future, with/without due) and unlocks levels immediately', () => {
    render(
      <ReleasesTab
        classroom={makeClassroom()}
        onSelectTab={vi.fn<(tab: string) => void>()}
        onAwardLaurel={vi.fn<(s: ClassroomStudentSummary) => void>()}
        onOpenStoryModal={vi.fn<() => void>()}
      />,
    );

    const relInput = screen.getByLabelText('Release date for Alpha');
    const dueInput = screen.getByLabelText('Due date for Alpha');

    fireEvent.change(relInput, { target: { value: '2020-01-01' } });
    fireEvent.change(dueInput, { target: { value: '2099-01-10' } });
    fireEvent.click(screen.getByRole('button', { name: /Set Dates/ }));
    expect(scheduleLevelReleaseMock).toHaveBeenCalledWith(
      'a1',
      '2020-01-01T00:00:00.000Z',
      '2099-01-10T23:59:59.000Z',
    );
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Άλφα • Open!',
        subMessage: 'Available now • Due FMT:2099-01-10',
      }),
    );

    fireEvent.change(relInput, { target: { value: '2099-01-01' } });
    fireEvent.change(dueInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /Set Dates/ }));
    expect(showToastMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        message: 'Άλφα • Scheduled!',
        subMessage: 'Opens FMT:2099-01-01.',
      }),
    );

    fireEvent.change(relInput, { target: { value: '2099-01-01' } });
    fireEvent.change(dueInput, { target: { value: '2099-01-10' } });
    fireEvent.click(screen.getByRole('button', { name: /Set Dates/ }));
    expect(showToastMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        subMessage: 'Opens FMT:2099-01-01 • Due FMT:2099-01-10',
      }),
    );

    fireEvent.change(relInput, { target: { value: '2020-01-01' } });
    fireEvent.change(dueInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /Set Dates/ }));
    expect(showToastMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        message: 'Άλφα • Open!',
        subMessage: 'Available now for all linked students.',
      }),
    );

    fireEvent.change(dueInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Open Now' }));
    expect(unlockLevelMock).toHaveBeenCalledWith('a1', null);
    expect(playTactileSfxMock).toHaveBeenCalledWith('sparkle');
  });

  it('removes zero-completion releases immediately and clears draft date when relocking completed release', () => {
    const { rerender } = render(
      <ReleasesTab
        classroom={makeClassroom({
          a1: {
            levelId: 'a1',
            status: 'scheduled',
            releaseAt: '2099-01-01T00:00:00Z',
            dueAt: '2099-01-10T23:59:59Z',
            completedCount: 0,
          },
        })}
        onSelectTab={vi.fn<(tab: string) => void>()}
        onAwardLaurel={vi.fn<(s: ClassroomStudentSummary) => void>()}
        onOpenStoryModal={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByText(/Opens FMT:2099-01-01/)).toBeInTheDocument();
    expect(screen.getByText(/Due FMT:2099-01-10/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Remove Release/ }));
    expect(removeLevelReleaseMock).toHaveBeenCalledWith('a1');

    // Completed release requires modal confirmation and clears edited draft dates
    rerender(
      <ReleasesTab
        classroom={makeClassroom({
          a1: {
            levelId: 'a1',
            status: 'unlocked',
            releaseAt: '2020-01-01T00:00:00Z',
            completedCount: 3,
          },
        })}
        onSelectTab={vi.fn<(tab: string) => void>()}
        onAwardLaurel={vi.fn<(s: ClassroomStudentSummary) => void>()}
        onOpenStoryModal={vi.fn<() => void>()}
      />,
    );

    const relInput = screen.getByLabelText('Release date for Alpha') as HTMLInputElement;
    fireEvent.change(relInput, { target: { value: '2099-05-05' } });
    fireEvent.click(screen.getByRole('button', { name: /Remove Release/ }));
    expect(screen.getByTestId('relock-modal')).toHaveTextContent('a1:3');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel Relock' }));
    expect(screen.queryByTestId('relock-modal')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Remove Release/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Relock' }));
    expect(removeLevelReleaseMock).toHaveBeenLastCalledWith('a1');
    expect(relInput.value).toBe('2020-01-01');
  });
});
