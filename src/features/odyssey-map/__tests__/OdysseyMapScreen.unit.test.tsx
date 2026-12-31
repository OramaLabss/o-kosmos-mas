// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile, Classroom, CurriculumLevel } from '../../../core/types';
import type { ResolvedLevelItem } from '../archipelagoLayout';

interface MockStoreState {
  children: ChildProfile[];
  activeChildId: string;
  classroom: Classroom | null;
  completeLevel: (childId: string, levelId: string, stars: 1 | 2 | 3) => void;
  soundMuted: boolean;
  toggleSoundMuted: () => void;
}

const mockNavigate = vi.fn<(to: string) => void>();
let mockParams: { levelId?: string } = {};
const mockPlayGreekAudio = vi.fn<(id: string) => void>();
const mockStopGreekAudio = vi.fn<() => void>();
const mockShowToast = vi.fn<(toast: { message: string; subMessage?: string; tone?: string }) => void>();
const mockResolveOdysseyLevels = vi.fn<() => ResolvedLevelItem[]>();
const mockGetDefaultSelectedLevelId = vi.fn<() => string>();
const mockGetEarnedStarsTotal = vi.fn<() => number>();
const mockGetIslandQuest = vi.fn<() => null>();
const mockCompleteLevel = vi.fn<(c: string, l: string, s: 1 | 2 | 3) => void>();
const mockToggleSoundMuted = vi.fn<() => void>();

let mockState: MockStoreState;

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useParams: () => mockParams,
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: string) => mockPlayGreekAudio(id),
  stopGreekAudio: () => mockStopGreekAudio(),
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: <T,>(selector: (s: MockStoreState) => T): T => selector(mockState),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (toast: { message: string; subMessage?: string; tone?: string }) =>
    mockShowToast(toast),
}));

vi.mock('../archipelagoLayout', () => ({
  TOTAL_POSSIBLE_STARS: 24,
  getDefaultSelectedLevelId: () => mockGetDefaultSelectedLevelId(),
  getEarnedStarsTotal: () => mockGetEarnedStarsTotal(),
  getIslandQuest: () => mockGetIslandQuest(),
  resolveOdysseyLevels: () => mockResolveOdysseyLevels(),
}));

vi.mock('../ArchipelagoSvgMap', () => ({
  ArchipelagoBackdrop: () => <div data-testid="backdrop" />,
}));

vi.mock('../DesktopArchipelagoMap', () => ({
  DesktopArchipelagoMap: ({
    selectedItem,
    hasLockedTerm3,
    onSelectNode,
    onOpenChallenge,
  }: {
    selectedItem?: ResolvedLevelItem;
    hasLockedTerm3: boolean;
    onSelectNode: (item: ResolvedLevelItem) => void;
    onOpenChallenge: (level: CurriculumLevel) => void;
  }) => (
    <div
      data-testid="desktop-map"
      data-selected={selectedItem?.level.id ?? 'none'}
      data-locked-t3={String(hasLockedTerm3)}
    >
      <button type="button" data-testid="desktop-play" onClick={() => selectedItem && onOpenChallenge(selectedItem.level)}>
        Play
      </button>
      <button type="button" data-testid="desktop-select-l2" onClick={() => onSelectNode(MOCK_LEVELS[1])}>
        Select L2
      </button>
      <button type="button" data-testid="desktop-select-teacher-lock" onClick={() => onSelectNode(MOCK_LEVELS[2])}>
        Select Teacher Lock
      </button>
      <button type="button" data-testid="desktop-select-seq-lock" onClick={() => onSelectNode(MOCK_LEVELS[3])}>
        Select Seq Lock
      </button>
    </div>
  ),
}));

vi.mock('../IslandQuestScreen', () => ({
  IslandQuestScreen: ({
    challengeLevel,
    onToggleSoundMuted,
    onNavigate,
    onExit,
  }: {
    challengeLevel: CurriculumLevel;
    onToggleSoundMuted: () => void;
    onNavigate: (url: string) => void;
    onExit: () => void;
  }) => (
    <div data-testid="island-quest-screen" data-level={challengeLevel.id}>
      <button type="button" onClick={onToggleSoundMuted}>
        Quest Mute
      </button>
      <button type="button" onClick={() => onNavigate('/kid/village')}>
        Quest Village
      </button>
      <button type="button" onClick={onExit}>
        Quest Exit
      </button>
    </div>
  ),
}));

vi.mock('../MobileIslandClimb', () => ({
  MobileIslandClimb: () => <div data-testid="mobile-climb" />,
  MobileIslandActionBar: ({ selectedItem }: { selectedItem: ResolvedLevelItem }) => (
    <div data-testid="mobile-action-bar" data-selected={selectedItem.level.id} />
  ),
}));

vi.mock('../OdysseyHeaderBar', () => ({
  OdysseyHeaderBar: ({
    earnedStars,
    onNavigateHome,
    onToggleMute,
  }: {
    earnedStars: number;
    onNavigateHome: () => void;
    onToggleMute: () => void;
  }) => (
    <div data-testid="header-bar" data-stars={String(earnedStars)}>
      <button type="button" onClick={onNavigateHome}>
        Home
      </button>
      <button type="button" onClick={onToggleMute}>
        Mute
      </button>
    </div>
  ),
}));

import { OdysseyMapScreen } from '../OdysseyMapScreen';

const MOCK_CHILD: ChildProfile = {
  id: 'child-1',
  displayName: 'Elena',
  age: 6,
  classroomId: null,
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  starBalance: 5,
  laurelPoints: 1,
  dailyMinutesToday: 0,
  completedLevelIds: [],
  levelStars: {},
  unlockedGifts: [],
};

const MOCK_LEVELS: ResolvedLevelItem[] = [
  {
    level: {
      id: 'level-1',
      levelIndex: 1,
      termNumber: 1,
      islandName: 'Harbor',
      islandNameEl: 'Λιμάνι',
      title: 'Greetings',
      titleEl: 'Χαιρετισμοί',
      skillTopic: 'Hello',
    },
    state: 'current',
    starsEarned: 0,
    lockedReason: null,
  },
  {
    level: {
      id: 'level-2',
      levelIndex: 2,
      termNumber: 1,
      islandName: 'Grove',
      islandNameEl: 'Ελαιώνας',
      title: 'Numbers',
      titleEl: 'Αριθμοί',
      skillTopic: '1-10',
    },
    state: 'unlocked',
    starsEarned: 0,
    lockedReason: null,
  },
  {
    level: {
      id: 'level-3',
      levelIndex: 3,
      termNumber: 3,
      islandName: 'Olympus',
      islandNameEl: 'Όλυμπος',
      title: 'Myths',
      titleEl: 'Μύθοι',
      skillTopic: 'Gods',
    },
    state: 'teacher_locked',
    starsEarned: 0,
    lockedReason: { el: 'Κλειστό', en: 'Closed' },
  },
  {
    level: {
      id: 'level-4',
      levelIndex: 4,
      termNumber: 2,
      islandName: 'Crete',
      islandNameEl: 'Κρήτη',
      title: 'Animals',
      titleEl: 'Ζώα',
      skillTopic: 'Sea',
    },
    state: 'sequence_locked',
    starsEarned: 0,
    lockedReason: null,
  },
];

describe('OdysseyMapScreen', () => {
  beforeEach(() => {
    mockParams = {};
    mockNavigate.mockReset();
    mockPlayGreekAudio.mockReset();
    mockStopGreekAudio.mockReset();
    mockShowToast.mockReset();
    mockCompleteLevel.mockReset();
    mockToggleSoundMuted.mockReset();
    mockResolveOdysseyLevels.mockReturnValue(MOCK_LEVELS);
    mockGetDefaultSelectedLevelId.mockReturnValue('level-1');
    mockGetEarnedStarsTotal.mockReturnValue(6);
    mockGetIslandQuest.mockReturnValue(null);

    mockState = {
      children: [MOCK_CHILD],
      activeChildId: 'child-1',
      classroom: null,
      completeLevel: mockCompleteLevel,
      soundMuted: false,
      toggleSoundMuted: mockToggleSoundMuted,
    };
  });

  afterEach(() => {
    cleanup();
  });

  it('returns null when no active child exists', () => {
    mockState.children = [];
    const { container } = render(<OdysseyMapScreen />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders map view, selects unlocked node, handles locked node toasts, toggles mute, opens challenge, and stops audio on unmount', () => {
    const { unmount } = render(<OdysseyMapScreen />);

    expect(screen.getByTestId('desktop-map')).toHaveAttribute('data-selected', 'level-1');
    expect(screen.getByTestId('desktop-map')).toHaveAttribute('data-locked-t3', 'true');
    expect(screen.getByTestId('mobile-action-bar')).toHaveAttribute('data-selected', 'level-1');
    expect(screen.getByTestId('header-bar')).toHaveAttribute('data-stars', '6');

    fireEvent.click(screen.getByTestId('desktop-select-l2'));
    expect(screen.getByTestId('desktop-map')).toHaveAttribute('data-selected', 'level-2');

    fireEvent.click(screen.getByTestId('desktop-select-teacher-lock'));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_kleidomeno_daskala');
    expect(mockShowToast).toHaveBeenCalledWith({
      message: 'Θα το ξεκλειδώσει η δασκάλα σου!',
      subMessage: 'Unlocks in Term 3 • Teacher Controlled',
      tone: 'cobalt',
    });

    fireEvent.click(screen.getByTestId('desktop-select-seq-lock'));
    expect(mockShowToast).toHaveBeenCalledWith({
      message: 'Αυτό το νησί θα ανοίξει σύντομα!',
      subMessage: 'This island will open soon!',
      tone: 'cobalt',
    });

    fireEvent.click(screen.getByRole('button', { name: 'Mute' }));
    expect(mockStopGreekAudio).toHaveBeenCalledTimes(1);
    expect(mockToggleSoundMuted).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('desktop-play'));
    expect(mockNavigate).toHaveBeenCalledWith('/kid/map/level-2');

    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(mockNavigate).toHaveBeenCalledWith('/kid/home');

    const callsBeforeUnmount = mockStopGreekAudio.mock.calls.length;
    unmount();
    expect(mockStopGreekAudio).toHaveBeenCalledTimes(callsBeforeUnmount + 1);
  });

  it('renders dedicated IslandQuestScreen when route param levelId is unlocked, and falls back to map when locked', () => {
    mockParams = { levelId: 'level-1' };
    mockState.soundMuted = true;
    const { rerender } = render(<OdysseyMapScreen />);

    expect(screen.getByTestId('island-quest-screen')).toHaveAttribute('data-level', 'level-1');

    // Muting toggle when already muted must not call stopGreekAudio
    fireEvent.click(screen.getByRole('button', { name: 'Quest Mute' }));
    expect(mockStopGreekAudio).not.toHaveBeenCalled();
    expect(mockToggleSoundMuted).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Quest Village' }));
    expect(mockNavigate).toHaveBeenCalledWith('/kid/village');

    fireEvent.click(screen.getByRole('button', { name: 'Quest Exit' }));
    expect(mockNavigate).toHaveBeenCalledWith('/kid/map');

    // Locked level param falls back to map view
    mockParams = { levelId: 'level-3' };
    rerender(<OdysseyMapScreen />);
    expect(screen.queryByTestId('island-quest-screen')).not.toBeInTheDocument();
    expect(screen.getByTestId('desktop-map')).toBeInTheDocument();
  });

  it('falls back to first child and omits MobileIslandActionBar when resolvedLevels is empty', () => {
    mockState.activeChildId = 'non-existent';
    mockResolveOdysseyLevels.mockReturnValue([]);
    render(<OdysseyMapScreen />);

    expect(screen.getByTestId('desktop-map')).toHaveAttribute('data-selected', 'none');
    expect(screen.queryByTestId('mobile-action-bar')).not.toBeInTheDocument();
  });
});
