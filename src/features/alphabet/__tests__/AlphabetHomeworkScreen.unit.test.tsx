// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekLetterCurriculum } from '../../../core/greekAlphabetCurriculum';
import type { DueAssignment } from '../../../core/levelRelease';
import type { ChildProfile, Classroom } from '../../../core/types';
import type { LetterAudioControls } from '../useLetterAudio';

const mockNavigate = vi.hoisted(() => vi.fn<(path: string) => void>());
const mockUseParams = vi.hoisted(() => vi.fn<() => { letterId?: string }>());
const mockGetGreekLetterById = vi.hoisted(() =>
  vi.fn<(id: string) => GreekLetterCurriculum | undefined>(),
);
const mockGetDueNextAssignments = vi.hoisted(() => vi.fn<() => DueAssignment[]>());
const mockToggleSoundMuted = vi.hoisted(() => vi.fn<() => void>());
const mockCompleteLevel = vi.hoisted(() => vi.fn<(childId: string, levelId: string, stars: number) => void>());
const mockAudio = vi.hoisted<LetterAudioControls>(() => ({
  stopLetterAudio: vi.fn<() => void>(),
  stopAllAudio: vi.fn<() => void>(),
  playLetterAudio: vi.fn<(path: string) => void>(),
  playWordAudio: vi.fn<LetterAudioControls['playWordAudio']>(),
}));

interface StoreSlice {
  children: ChildProfile[];
  activeChildId: string | null;
  classroom: Classroom | null;
  soundMuted: boolean;
  toggleSoundMuted: () => void;
  completeLevel: (childId: string, levelId: string, stars: number) => void;
}

const mockStoreState = vi.hoisted<{ current: StoreSlice }>(() => ({
  current: {
    children: [],
    activeChildId: null,
    classroom: null,
    soundMuted: false,
    toggleSoundMuted: mockToggleSoundMuted,
    completeLevel: mockCompleteLevel,
  },
}));

const mockCurriculum = vi.hoisted<GreekLetterCurriculum[]>(() => [
  {
    id: 'alpha-01',
    index: 1,
    upper: 'Α',
    lower: 'α',
    nameEl: 'Άλφα',
    nameEn: 'Alpha',
    phoneticHint: '"ah"',
    audioPath: '/audio/el/letters/alpha-01.mp3',
    guideStrokes: [],
    targetWords: [],
    distractorWords: [],
    spotInWords: [],
  },
  {
    id: 'alpha-02',
    index: 2,
    upper: 'Β',
    lower: 'β',
    nameEl: 'Βήτα',
    nameEn: 'Beta',
    phoneticHint: '"v"',
    audioPath: '/audio/el/letters/alpha-02.mp3',
    guideStrokes: [],
    targetWords: [],
    distractorWords: [],
    spotInWords: [],
  },
]);

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useParams: mockUseParams,
}));

vi.mock('../../../core/greekAlphabetCurriculum', () => ({
  GREEK_ALPHABET_CURRICULUM: mockCurriculum,
  getGreekLetterById: mockGetGreekLetterById,
  getOrderedAlphabetCurriculum: () => mockCurriculum,
}));

vi.mock('../../../core/levelRelease', () => ({
  getDueNextAssignments: mockGetDueNextAssignments,
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (selector: (s: StoreSlice) => unknown) => selector(mockStoreState.current),
}));

vi.mock('../useLetterAudio', () => ({
  useLetterAudio: () => mockAudio,
}));

vi.mock('../AlphabetTopBar', () => ({
  AlphabetTopBar: ({
    starBalance,
    onBack,
    onToggleSound,
  }: {
    starBalance: number;
    onBack: () => void;
    onToggleSound: () => void;
  }) => (
    <div data-testid="hub-topbar" data-stars={String(starBalance)}>
      <button type="button" onClick={onBack}>
        HubBack
      </button>
      <button type="button" onClick={onToggleSound}>
        HubMute
      </button>
    </div>
  ),
}));

vi.mock('../AlphabetOverviewGrid', () => ({
  AlphabetOverviewGrid: ({
    isSchoolLinked,
    pinnedDueLetters,
    nextFamilyLetter,
    onSelectLetter,
  }: {
    isSchoolLinked: boolean;
    pinnedDueLetters: DueAssignment[];
    nextFamilyLetter: GreekLetterCurriculum;
    onSelectLetter: (id: string) => void;
  }) => (
    <div
      data-testid="overview-grid"
      data-school={String(isSchoolLinked)}
      data-pinned={pinnedDueLetters.map((p) => p.level.id).join(',')}
      data-next={nextFamilyLetter.id}
    >
      <button type="button" onClick={() => onSelectLetter('alpha-02')}>
        SelectBeta
      </button>
    </div>
  ),
}));

vi.mock('../LetterHomeworkSession', () => ({
  LetterHomeworkSession: ({
    letter,
    childName,
    nextDueLetter,
    onToggleSound,
    onNavigateLetter,
    onNavigateHub,
  }: {
    letter: GreekLetterCurriculum;
    childName: string;
    nextDueLetter: GreekLetterCurriculum | null;
    onToggleSound: () => void;
    onNavigateLetter: (id: string) => void;
    onNavigateHub: () => void;
  }) => (
    <div
      data-testid="homework-session"
      data-letter={letter.id}
      data-child={childName}
      data-next={nextDueLetter?.id ?? 'none'}
    >
      <button type="button" onClick={onToggleSound}>
        SessionMute
      </button>
      <button type="button" onClick={() => onNavigateLetter('alpha-02')}>
        GoNext
      </button>
      <button type="button" onClick={onNavigateHub}>
        GoHub
      </button>
    </div>
  ),
}));

import { AlphabetHomeworkScreen } from '../AlphabetHomeworkScreen';

function makeDue(id: string, isCompleted: boolean, isLatestRelease: boolean): DueAssignment {
  return {
    level: { id, levelIndex: 1, title: id, description: '', wordTarget: 3 } as DueAssignment['level'],
    release: { status: 'released', releaseAt: null, dueAt: null },
    category: 'alphabet',
    isLatestRelease,
    isCompleted,
    isOverdue: false,
    releaseAt: null,
    dueAt: null,
  };
}

describe('AlphabetHomeworkScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseParams.mockReturnValue({});
    mockGetGreekLetterById.mockImplementation((id) => mockCurriculum.find((l) => l.id === id));
    mockGetDueNextAssignments.mockReturnValue([]);
    mockStoreState.current = {
      children: [
        {
          id: 'child-1',
          displayName: 'Νίκος',
          starBalance: 15,
          completedLevelIds: ['alpha-01'],
          classroomId: null,
        } as ChildProfile,
      ],
      activeChildId: 'child-1',
      classroom: null,
      soundMuted: false,
      toggleSoundMuted: mockToggleSoundMuted,
      completeLevel: mockCompleteLevel,
    };
  });

  afterEach(() => {
    cleanup();
  });

  it('renders family overview grid, handles navigation and sound toggle muting audio', () => {
    render(<AlphabetHomeworkScreen />);

    const grid = screen.getByTestId('overview-grid');
    expect(grid.getAttribute('data-school')).toBe('false');
    expect(grid.getAttribute('data-next')).toBe('alpha-02');
    expect(screen.getByTestId('hub-topbar').getAttribute('data-stars')).toBe('15');

    fireEvent.click(screen.getByRole('button', { name: 'SelectBeta' }));
    expect(mockNavigate).toHaveBeenCalledWith('/kid/alphabet/alpha-02');

    fireEvent.click(screen.getByRole('button', { name: 'HubMute' }));
    expect(mockToggleSoundMuted).toHaveBeenCalledTimes(1);
    expect(mockAudio.stopAllAudio).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'HubBack' }));
    expect(mockAudio.stopAllAudio).toHaveBeenCalledTimes(2);
    expect(mockNavigate).toHaveBeenCalledWith('/kid');
  });

  it('handles school-linked pinned due fallback branches and already-muted toggle', () => {
    mockStoreState.current = {
      ...mockStoreState.current,
      soundMuted: true,
      children: [
        {
          id: 'child-1',
          displayName: 'Ελένη',
          starBalance: 20,
          completedLevelIds: [],
          classroomId: 'class-1',
        } as ChildProfile,
      ],
      classroom: { id: 'class-1', name: 'A', releases: {} } as Classroom,
    };

    // Branch 1: uncompleted latest
    mockGetDueNextAssignments.mockReturnValue([
      makeDue('alpha-01', false, false),
      makeDue('alpha-02', false, true),
    ]);
    const { rerender } = render(<AlphabetHomeworkScreen />);
    expect(screen.getByTestId('overview-grid').getAttribute('data-pinned')).toBe('alpha-02');

    // Already muted -> toggleSoundMuted does NOT call stopAllAudio
    fireEvent.click(screen.getByRole('button', { name: 'HubMute' }));
    expect(mockToggleSoundMuted).toHaveBeenCalledTimes(1);
    expect(mockAudio.stopAllAudio).not.toHaveBeenCalled();

    // Branch 2: uncompleted non-latest (new classroom ref invalidates useMemo)
    mockStoreState.current = {
      ...mockStoreState.current,
      classroom: { id: 'class-1', name: 'A', releases: {} } as Classroom,
    };
    mockGetDueNextAssignments.mockReturnValue([makeDue('alpha-01', false, false)]);
    rerender(<AlphabetHomeworkScreen />);
    expect(screen.getByTestId('overview-grid').getAttribute('data-pinned')).toBe('alpha-01');

    // Branch 3: all completed, latest shown (new classroom ref invalidates useMemo)
    mockStoreState.current = {
      ...mockStoreState.current,
      classroom: { id: 'class-1', name: 'A', releases: {} } as Classroom,
    };
    mockGetDueNextAssignments.mockReturnValue([makeDue('alpha-02', true, true)]);
    rerender(<AlphabetHomeworkScreen />);
    expect(screen.getByTestId('overview-grid').getAttribute('data-pinned')).toBe('alpha-02');
  });

  it('renders homework session for valid letterId and resolves next due letter in family and school modes', () => {
    mockUseParams.mockReturnValue({ letterId: 'alpha-01' });

    const { rerender } = render(<AlphabetHomeworkScreen />);
    expect(screen.getByTestId('homework-session').getAttribute('data-letter')).toBe('alpha-01');
    expect(screen.getByTestId('homework-session').getAttribute('data-child')).toBe('Νίκος');
    expect(screen.getByTestId('homework-session').getAttribute('data-next')).toBe('alpha-02');

    fireEvent.click(screen.getByRole('button', { name: 'GoNext' }));
    expect(mockNavigate).toHaveBeenCalledWith('/kid/alphabet/alpha-02');

    fireEvent.click(screen.getByRole('button', { name: 'GoHub' }));
    expect(mockNavigate).toHaveBeenCalledWith('/kid/alphabet');

    // School mode with no other uncompleted due letter
    mockStoreState.current = {
      ...mockStoreState.current,
      children: [
        {
          id: 'child-1',
          displayName: '',
          starBalance: 0,
          completedLevelIds: [],
          classroomId: 'class-1',
        } as ChildProfile,
      ],
      classroom: { id: 'class-1', name: 'A', releases: {} } as Classroom,
    };
    mockGetDueNextAssignments.mockReturnValue([makeDue('alpha-01', false, true)]);
    rerender(<AlphabetHomeworkScreen />);
    expect(screen.getByTestId('homework-session').getAttribute('data-next')).toBe('none');
    expect(screen.getByTestId('homework-session').getAttribute('data-child')).toBe('Μικρέ Ήρωα');

    // School mode with another uncompleted due letter (new classroom ref invalidates useMemo)
    mockStoreState.current = {
      ...mockStoreState.current,
      classroom: { id: 'class-1', name: 'A', releases: {} } as Classroom,
    };
    mockGetDueNextAssignments.mockReturnValue([
      makeDue('alpha-01', false, true),
      makeDue('alpha-02', false, true),
    ]);
    rerender(<AlphabetHomeworkScreen />);
    expect(screen.getByTestId('homework-session').getAttribute('data-next')).toBe('alpha-02');
  });

  it('falls back to overview grid when letterId is unknown or no children exist', () => {
    mockUseParams.mockReturnValue({ letterId: 'does-not-exist' });
    mockStoreState.current = {
      ...mockStoreState.current,
      children: [],
      activeChildId: null,
    };

    render(<AlphabetHomeworkScreen />);
    expect(screen.getByTestId('overview-grid')).toBeTruthy();
    expect(screen.getByTestId('hub-topbar').getAttribute('data-stars')).toBe('0');
  });

  it('handles all-completed family fallback, last family letter, and unknown next due letter id', () => {
    // Family mode with all letters completed -> nextFamilyLetter falls back to first letter
    mockStoreState.current = {
      ...mockStoreState.current,
      children: [
        {
          id: 'child-1',
          displayName: 'Νίκος',
          starBalance: 30,
          completedLevelIds: ['alpha-01', 'alpha-02'],
          classroomId: null,
        } as ChildProfile,
      ],
    };
    const { rerender } = render(<AlphabetHomeworkScreen />);
    expect(screen.getByTestId('overview-grid').getAttribute('data-next')).toBe('alpha-01');

    // Family mode on last letter -> nextDueLetter is null
    mockUseParams.mockReturnValue({ letterId: 'alpha-02' });
    rerender(<AlphabetHomeworkScreen />);
    expect(screen.getByTestId('homework-session').getAttribute('data-next')).toBe('none');

    // School mode with nextDue pointing to an unknown letter id -> resolves to null
    mockUseParams.mockReturnValue({ letterId: 'alpha-01' });
    mockStoreState.current = {
      ...mockStoreState.current,
      children: [
        {
          id: 'child-1',
          displayName: 'Νίκος',
          starBalance: 30,
          completedLevelIds: [],
          classroomId: 'class-1',
        } as ChildProfile,
      ],
      classroom: { id: 'class-1', name: 'A', releases: {} } as Classroom,
    };
    mockGetDueNextAssignments.mockReturnValue([
      makeDue('alpha-01', false, true),
      makeDue('unknown-id', false, true),
    ]);
    rerender(<AlphabetHomeworkScreen />);
    expect(screen.getByTestId('homework-session').getAttribute('data-next')).toBe('none');
  });
});
