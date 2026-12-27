// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DueAssignment } from '../../../core/levelRelease';
import type { ChildProfile, Classroom } from '../../../core/types';
import type { CompletionState, ModuleCompletionPayload } from '../gcseTypes';

const navigateMock = vi.fn<(path: string) => void>();
let mockLevelId: string | undefined;
const toggleSoundMock = vi.fn<() => void>();
const completeLevelMock = vi.fn<(c: string, l: string, s: number) => void>();
const trackEventMock = vi.fn<(p: Record<string, unknown>) => void>();
const playSfxMock = vi.fn<(sfx: string) => void>();
const getDueMock = vi.fn<() => DueAssignment[]>(() => []);
const isUnlockedMock = vi.fn<() => boolean>(() => true);
const getNextDueMock = vi.fn<() => string | null>(() => null);

const storeState = {
  children: [] as ChildProfile[],
  activeChildId: '',
  classroom: null as Classroom | null,
  soundMuted: false,
  toggleSoundMuted: toggleSoundMock,
  completeLevel: completeLevelMock,
};

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
  useParams: () => ({ levelId: mockLevelId }),
}));

vi.mock('lucide-react', () => ({
  ArrowLeft: () => <span />,
  GraduationCap: () => <span />,
  Volume2: () => <span data-testid="vol-on" />,
  VolumeX: () => <span data-testid="vol-off" />,
}));

vi.mock('../../../services/analyticsTracker', () => ({
  trackChildLearningEvent: (p: Record<string, unknown>) => trackEventMock(p),
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (sfx: string) => playSfxMock(sfx),
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: <T,>(selector: (s: typeof storeState) => T): T => selector(storeState),
}));

vi.mock('../gcseTypes', () => ({
  buildGcseCompletionState: (p: ModuleCompletionPayload): CompletionState => ({
    levelId: p.levelId,
    correctCount: p.correctCount,
    totalCount: p.totalCount,
    accuracyPct: 100,
    stars: 3,
    isHigher: Boolean(p.isHigher),
  }),
  getGcseDueAssignments: () => getDueMock(),
  getMasteredGcseCount: (s: Set<string>) => s.size,
  getNextGcseDueLevelId: () => getNextDueMock(),
  isGcseModuleUnlocked: () => isUnlockedMock(),
}));

vi.mock('../GcseOverviewGrid', () => ({
  GcseOverviewGrid: (p: {
    isSchoolLinked: boolean;
    masteredCount: number;
    dueMap: Map<string, DueAssignment>;
    isModuleUnlocked: (id: string) => boolean;
    onSelectModule: (id: string) => void;
  }) => (
    <div
      data-testid="gcse-grid"
      data-linked={String(p.isSchoolLinked)}
      data-mastered={String(p.masteredCount)}
      data-due={String(p.dueMap.size)}
      data-unlocked={String(p.isModuleUnlocked('gcse-theme-1'))}
    >
      <button type="button" onClick={() => p.onSelectModule('gcse-theme-1')}>select-mod</button>
    </div>
  ),
}));

vi.mock('../GcseActiveModule', () => ({
  GcseActiveModule: (p: {
    levelId: string;
    replayNonce: number;
    onComplete: (x: ModuleCompletionPayload) => void;
    onBackToHub: () => void;
  }) => (
    <div data-testid="gcse-active" data-level={p.levelId} data-nonce={String(p.replayNonce)}>
      <button
        type="button"
        onClick={() => p.onComplete({ levelId: p.levelId, correctCount: 5, totalCount: 5, gameMode: 'vocab' })}
      >
        finish-mod
      </button>
      <button type="button" onClick={p.onBackToHub}>active-back</button>
    </div>
  ),
}));

vi.mock('../GcseCompletionSummary', () => ({
  GcseCompletionSummary: (p: {
    completionState: CompletionState;
    onReplay: () => void;
    onNextModule: (id: string) => void;
    onBackToHub: () => void;
  }) => (
    <div data-testid="gcse-summary" data-level={p.completionState.levelId}>
      <button type="button" onClick={p.onReplay}>summary-replay</button>
      <button type="button" onClick={() => p.onNextModule('gcse-theme-2')}>summary-next</button>
      <button type="button" onClick={p.onBackToHub}>summary-hub</button>
    </div>
  ),
}));

import { GcseHubScreen } from '../GcseHubScreen';

const student: ChildProfile = {
  id: 's1',
  displayName: 'Kostas',
  age: 14,
  classroomId: 'cls-1',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  starBalance: 50,
  laurelPoints: 10,
  dailyMinutesToday: 20,
  completedLevelIds: ['gcse-theme-1'],
  levelStars: { 'gcse-theme-1': 3 },
  unlockedGifts: [],
};

const classroom: Classroom = {
  id: 'cls-1',
  schoolName: 'London Greek School',
  className: 'GCSE Year 10',
  teacherDisplayName: 'Mrs. Maria',
  classCode: 'MYT-9999',
  activeTerm: 1,
  totalStudents: 14,
  connectedFamilies: 11,
  releases: {},
  students: [],
};

describe('GcseHubScreen', () => {
  beforeEach(() => {
    mockLevelId = undefined;
    navigateMock.mockReset();
    toggleSoundMock.mockReset();
    completeLevelMock.mockReset();
    trackEventMock.mockReset();
    playSfxMock.mockReset();
    getDueMock.mockReset().mockReturnValue([]);
    isUnlockedMock.mockReset().mockReturnValue(true);
    getNextDueMock.mockReset().mockReturnValue(null);
    storeState.children = [];
    storeState.activeChildId = '';
    storeState.classroom = null;
    storeState.soundMuted = false;
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders hub overview with fallback student label, mute toggle, and profiles back button', () => {
    storeState.soundMuted = true;
    render(<GcseHubScreen />);

    expect(screen.getByText(/Student • Ages 12–16/i)).toBeInTheDocument();
    expect(screen.getByTestId('vol-off')).toBeInTheDocument();
    expect(screen.getByTestId('gcse-grid')).toHaveAttribute('data-linked', 'false');
    expect(screen.getByTestId('gcse-grid')).toHaveAttribute('data-unlocked', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Unmute sound effects' }));
    expect(toggleSoundMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Switch Explorer Profile' }));
    expect(playSfxMock).toHaveBeenCalledWith('pop');
    expect(navigateMock).toHaveBeenCalledWith('/profiles');

    fireEvent.click(screen.getByText('select-mod'));
    expect(navigateMock).toHaveBeenCalledWith('/kid/gcse/gcse-theme-1');
  });

  it('runs school-linked active module -> completion -> replay -> next -> hub flow', () => {
    mockLevelId = 'gcse-theme-1';
    storeState.children = [student];
    storeState.activeChildId = 'missing-falls-back';
    storeState.classroom = classroom;
    getDueMock.mockReturnValue([
      {
        level: { id: 'gcse-theme-2', islandId: 'agora', levelIndex: 2, termNumber: 1, title: 'T2', titleEl: 'T2', skillTopic: 't', skillTopicEl: 't', category: 'gcse' },
        release: { levelId: 'gcse-theme-2', status: 'unlocked', releaseAt: null, dueAt: null },
        isCompleted: false,
        isOverdue: false,
      },
    ]);

    render(<GcseHubScreen />);
    expect(screen.getByText(/Kostas • Ages 12–16/i)).toBeInTheDocument();
    expect(screen.getByTestId('vol-on')).toBeInTheDocument();
    expect(screen.getByTestId('gcse-active')).toHaveAttribute('data-nonce', '0');

    // Back button when inside a module navigates to /kid/gcse
    fireEvent.click(screen.getByRole('button', { name: 'Back to GCSE Hub' }));
    expect(navigateMock).toHaveBeenCalledWith('/kid/gcse');
    fireEvent.click(screen.getByText('active-back'));
    expect(navigateMock).toHaveBeenCalledWith('/kid/gcse');

    // Complete module records stars + analytics and shows summary
    fireEvent.click(screen.getByText('finish-mod'));
    expect(completeLevelMock).toHaveBeenCalledWith('s1', 'gcse-theme-1', 3);
    expect(trackEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        childId: 's1',
        classroomId: 'cls-1',
        eventType: 'mini_game_round',
        targetId: 'gcse-theme-1',
      }),
    );
    expect(playSfxMock).toHaveBeenCalledWith('sparkle');
    expect(screen.getByTestId('gcse-summary')).toHaveAttribute('data-level', 'gcse-theme-1');

    // Replay increments nonce and clears completion
    fireEvent.click(screen.getByText('summary-replay'));
    expect(screen.getByTestId('gcse-active')).toHaveAttribute('data-nonce', '1');

    // Complete again and test next + back-to-hub
    fireEvent.click(screen.getByText('finish-mod'));
    fireEvent.click(screen.getByText('summary-next'));
    expect(navigateMock).toHaveBeenCalledWith('/kid/gcse/gcse-theme-2');

    fireEvent.click(screen.getByText('finish-mod'));
    fireEvent.click(screen.getByText('summary-hub'));
    expect(navigateMock).toHaveBeenCalledWith('/kid/gcse');
  });

  it('skips store/analytics calls when completing without an active child', () => {
    mockLevelId = 'gcse-theme-1';
    render(<GcseHubScreen />);
    fireEvent.click(screen.getByText('finish-mod'));
    expect(completeLevelMock).not.toHaveBeenCalled();
    expect(trackEventMock).not.toHaveBeenCalled();
    expect(screen.getByTestId('gcse-summary')).toBeInTheDocument();
  });
});
