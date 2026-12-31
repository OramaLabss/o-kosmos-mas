// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VocabThemeDef, VocabThemeKey } from '../../../core/islandQuests';
import type { ChildProfile, MiniGameResult, MiniGameType, VocabularyWord } from '../../../core/types';
import type { GameTypeDef } from '../MiniGamePickerView';

interface MockStoreState {
  children: ChildProfile[];
  activeChildId: string | null;
  cloudVocabularyWords: VocabularyWord[];
  recordMiniGameResult: (childId: string, result: MiniGameResult) => void;
  soundMuted: boolean;
  toggleSoundMuted: () => void;
}

const navigateMock = vi.hoisted(() => vi.fn<(path: string) => void>());
const setSearchParamsMock = vi.hoisted(() => vi.fn<(params: URLSearchParams) => void>());
const playGreekAudioMock = vi.hoisted(() => vi.fn<(id: string) => void>());
const playTactileSfxMock = vi.hoisted(() => vi.fn<(sfx: string) => void>());
const stopGreekAudioMock = vi.hoisted(() => vi.fn<() => void>());
const recordMiniGameResultMock = vi.hoisted(() =>
  vi.fn<(childId: string, result: MiniGameResult) => void>(),
);
const toggleSoundMutedMock = vi.hoisted(() => vi.fn<() => void>());
const showToastMock = vi.hoisted(() =>
  vi.fn<(payload: { message: string; subMessage?: string; tone?: string }) => void>(),
);
const filterWordsByThemeMock = vi.hoisted(() =>
  vi.fn<(words: VocabularyWord[], theme: VocabThemeKey) => VocabularyWord[]>((words) => words),
);

const mockThemes = vi.hoisted((): VocabThemeDef[] => [
  { key: 'all', labelEl: 'Όλα', labelEn: 'All', emoji: '✨', wordIds: [] },
  { key: 'colors', labelEl: 'Χρώματα', labelEn: 'Colors', emoji: '🎨', wordIds: ['word_ilios'] },
]);

const mockGameTypes = vi.hoisted((): GameTypeDef[] => [
  {
    id: 'listen_match',
    el: 'Ακούω & Βρίσκω',
    en: 'Listen & Match',
    description: 'desc',
    audioId: 'ui_akouo_vrisko',
    icon: (() => null) as unknown as GameTypeDef['icon'],
    accentBg: '',
  },
  {
    id: 'letter_builder',
    el: 'Φτιάξε τη Λέξη',
    en: 'Letter Builder',
    description: 'desc',
    audioId: 'ui_ftiaxe_lexi',
    icon: (() => null) as unknown as GameTypeDef['icon'],
    accentBg: '',
  },
  {
    id: 'agora_memory',
    el: 'Μνήμη',
    en: 'Memory',
    description: 'desc',
    audioId: 'ui_mnimi_agoras',
    icon: (() => null) as unknown as GameTypeDef['icon'],
    accentBg: '',
  },
]);

const mockDefaultWords = vi.hoisted((): VocabularyWord[] => [
  {
    id: 'word_ilios',
    wordEl: 'ήλιος',
    wordEn: 'sun',
    category: 'nature',
    audioUrlEl: '/audio/word_ilios.mp3',
  },
  {
    id: 'word_elia',
    wordEl: 'ελιά',
    wordEn: 'olive',
    category: 'nature',
    audioUrlEl: '/audio/word_elia.mp3',
  },
]);

let currentSearchParams = new URLSearchParams();
let storeState: MockStoreState = {
  children: [],
  activeChildId: null,
  cloudVocabularyWords: [],
  recordMiniGameResult: recordMiniGameResultMock,
  soundMuted: false,
  toggleSoundMuted: toggleSoundMutedMock,
};

let capturedStageProps: {
  onComplete?: (r: MiniGameResult) => void;
  onSwitchTheme?: (key: VocabThemeKey) => void;
  onExit?: () => void;
} = {};

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
  useSearchParams: () => [currentSearchParams, setSearchParamsMock] as const,
}));

vi.mock('../../../core/islandQuests', () => ({
  VOCAB_THEMES: mockThemes,
  filterWordsByTheme: filterWordsByThemeMock,
}));

vi.mock('../../../core/miniGamesEngine', () => ({
  DEFAULT_VOCABULARY_WORDS: mockDefaultWords,
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: playGreekAudioMock,
  playTactileSfx: playTactileSfxMock,
  stopGreekAudio: stopGreekAudioMock,
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: <T,>(selector: (state: MockStoreState) => T): T => selector(storeState),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: showToastMock,
}));

vi.mock('../MiniGamePickerView', () => ({
  GAME_TYPES: mockGameTypes,
  MiniGamePickerView: ({
    selectedGame,
    totalVocabularyCount,
    starBalance,
    gamesPlayed,
    averageScore,
    onSelectGame,
    onSelectTheme,
    onSelectRandomTheme,
    onBackToGames,
    onBackToHome,
  }: {
    selectedGame: MiniGameType | null;
    totalVocabularyCount: number;
    starBalance?: number;
    gamesPlayed: number;
    averageScore: number;
    onSelectGame: (g: GameTypeDef) => void;
    onSelectTheme: (t: VocabThemeDef) => void;
    onSelectRandomTheme: () => void;
    onBackToGames: () => void;
    onBackToHome: () => void;
  }) => (
    <div
      data-testid="picker-view"
      data-game={selectedGame ?? ''}
      data-vocab-count={String(totalVocabularyCount)}
      data-stars={starBalance === undefined ? '' : String(starBalance)}
      data-played={String(gamesPlayed)}
      data-avg={String(averageScore)}
    >
      <button type="button" onClick={() => onSelectGame(mockGameTypes[0])}>
        select-game
      </button>
      <button type="button" onClick={() => onSelectTheme(mockThemes[1])}>
        select-theme
      </button>
      <button type="button" onClick={onSelectRandomTheme}>
        random-theme
      </button>
      <button type="button" onClick={onBackToGames}>
        back-games
      </button>
      <button type="button" onClick={onBackToHome}>
        back-home
      </button>
    </div>
  ),
}));

vi.mock('../MiniGameStage', () => ({
  MiniGameStage: ({
    selectedGame,
    selectedTheme,
    levelParam,
    sessionEarnedStars,
    onComplete,
    onSwitchTheme,
    onExit,
  }: {
    selectedGame: MiniGameType;
    selectedTheme: VocabThemeKey;
    levelParam?: string;
    sessionEarnedStars: number;
    onComplete: (r: MiniGameResult) => void;
    onSwitchTheme: (key: VocabThemeKey) => void;
    onExit: () => void;
  }) => {
    capturedStageProps = { onComplete, onSwitchTheme, onExit };
    return (
      <div
        data-testid="stage-view"
        data-game={selectedGame}
        data-theme={selectedTheme}
        data-level={levelParam ?? ''}
        data-session-stars={String(sessionEarnedStars)}
      />
    );
  },
}));

import { MiniGamesScreen } from '../MiniGamesScreen';

function makeChild(overrides: Partial<ChildProfile> = {}): ChildProfile {
  return {
    id: 'child-1',
    displayName: 'Niko',
    age: 6,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'athena_owl',
    starBalance: 25,
    laurelPoints: 4,
    dailyMinutesToday: 10,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
    miniGameStats: { gamesPlayed: 4, totalScore: 360, averageScore: 90 },
    ...overrides,
  };
}

describe('MiniGamesScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedStageProps = {};
    currentSearchParams = new URLSearchParams();
    storeState = {
      children: [makeChild()],
      activeChildId: 'child-1',
      cloudVocabularyWords: [
        {
          id: 'word_ilios',
          wordEl: 'ΉΛΙΟΣ (cloud)',
          wordEn: 'sun',
          category: 'nature',
          audioUrlEl: '/audio/word_ilios.mp3',
        },
        {
          id: 'word_thalassa',
          wordEl: 'θάλασσα',
          wordEn: 'sea',
          category: 'nature',
          audioUrlEl: '/audio/word_thalassa.mp3',
        },
      ],
      recordMiniGameResult: recordMiniGameResultMock,
      soundMuted: false,
      toggleSoundMuted: toggleSoundMutedMock,
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it('shows picker step 1 for invalid/missing game params, merges vocabulary words, and handles game/home actions', () => {
    currentSearchParams = new URLSearchParams('game=unknown_game&theme=colors');
    render(<MiniGamesScreen />);

    const picker = screen.getByTestId('picker-view');
    expect(picker.getAttribute('data-game')).toBe('');
    expect(picker.getAttribute('data-vocab-count')).toBe('3');
    expect(picker.getAttribute('data-stars')).toBe('25');
    expect(picker.getAttribute('data-played')).toBe('4');
    expect(picker.getAttribute('data-avg')).toBe('90');

    // Selecting random/theme when no game is selected is a safe no-op
    fireEvent.click(screen.getByRole('button', { name: 'random-theme' }));
    fireEvent.click(screen.getByRole('button', { name: 'select-theme' }));
    expect(setSearchParamsMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'select-game' }));
    expect(playGreekAudioMock).toHaveBeenCalledWith('ui_akouo_vrisko');
    expect(setSearchParamsMock.mock.calls[0][0].toString()).toBe('game=listen_match');

    fireEvent.click(screen.getByRole('button', { name: 'back-games' }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(setSearchParamsMock.mock.calls[1][0].toString()).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'back-home' }));
    expect(stopGreekAudioMock).toHaveBeenCalledTimes(1);
    expect(playGreekAudioMock).toHaveBeenCalledWith('ui_kalos_irthes');
    expect(navigateMock).toHaveBeenCalledWith('/kid/home');
  });

  it('handles step 2 theme selection including random theme and invalid theme param', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.2);
    currentSearchParams = new URLSearchParams('game=letter_builder&theme=not_a_theme');

    render(<MiniGamesScreen />);

    expect(screen.getByTestId('picker-view').getAttribute('data-game')).toBe('letter_builder');

    fireEvent.click(screen.getByRole('button', { name: 'select-theme' }));
    expect(setSearchParamsMock.mock.calls[0][0].toString()).toBe(
      'game=letter_builder&theme=colors',
    );

    fireEvent.click(screen.getByRole('button', { name: 'random-theme' }));
    expect(setSearchParamsMock.mock.calls[1][0].toString()).toBe(
      'game=letter_builder&theme=colors',
    );
  });

  it('renders MiniGameStage for valid game+theme, records results with and without souvenir, and tracks session stars', () => {
    currentSearchParams = new URLSearchParams('game=agora_memory&theme=colors&level=level-5');
    render(<MiniGamesScreen />);

    const stage = screen.getByTestId('stage-view');
    expect(stage.getAttribute('data-game')).toBe('agora_memory');
    expect(stage.getAttribute('data-theme')).toBe('colors');
    expect(stage.getAttribute('data-level')).toBe('level-5');
    expect(stage.getAttribute('data-session-stars')).toBe('0');

    // Switch theme preserves levelParam
    capturedStageProps.onSwitchTheme?.('all');
    expect(setSearchParamsMock.mock.calls[0][0].toString()).toBe(
      'game=agora_memory&theme=all&level=level-5',
    );

    // Complete without souvenir
    const noSouvenirResult: MiniGameResult = {
      gameType: 'agora_memory',
      starsEarned: 2,
      score: 88,
      accuracy: 0.875,
      timeSpentSecs: 30,
      hintsUsed: 0,
      attempts: 1,
    };
    capturedStageProps.onComplete?.(noSouvenirResult);
    expect(recordMiniGameResultMock).toHaveBeenCalledWith('child-1', {
      ...noSouvenirResult,
      levelId: 'level-5',
    });
    expect(showToastMock).toHaveBeenCalledWith({
      message: '+2 ★ Μπράβο!',
      subMessage: 'Score 88% • 88% Accuracy',
      tone: 'olive',
    });

    // Complete with souvenir
    const souvenirResult: MiniGameResult = {
      gameType: 'agora_memory',
      starsEarned: 3,
      score: 100,
      accuracy: 1,
      timeSpentSecs: 25,
      hintsUsed: 0,
      attempts: 1,
      souvenir: { type: 'vase', labelEl: 'Αμφορέας', labelEn: 'Amphora' },
    };
    capturedStageProps.onComplete?.(souvenirResult);
    expect(showToastMock).toHaveBeenLastCalledWith({
      message: '+3 ★ • Νέο Ενθύμιο!',
      subMessage: 'Αμφορέας (Amphora) unlocked!',
      tone: 'gold',
    });

    // Exit with levelParam navigates back to map
    capturedStageProps.onExit?.();
    expect(stopGreekAudioMock).toHaveBeenCalledTimes(1);
    expect(navigateMock).toHaveBeenCalledWith('/kid/map');
  });

  it('handles guest/no-active-child state safely and resets params on exit without levelParam', () => {
    storeState = {
      ...storeState,
      children: [],
      activeChildId: null,
    };
    currentSearchParams = new URLSearchParams('game=listen_match&theme=all');

    render(<MiniGamesScreen />);

    capturedStageProps.onComplete?.({
      gameType: 'listen_match',
      starsEarned: 1,
      score: 60,
      accuracy: 0.6,
      timeSpentSecs: 15,
      hintsUsed: 2,
      attempts: 3,
    });
    expect(recordMiniGameResultMock).not.toHaveBeenCalled();
    expect(showToastMock).toHaveBeenCalledTimes(1);

    capturedStageProps.onExit?.();
    expect(navigateMock).not.toHaveBeenCalled();
    expect(setSearchParamsMock.mock.calls[0][0].toString()).toBe('');
  });

  it('defaults missing miniGameStats to zero, preserves results without levelId when levelParam is absent, and falls back safely on random-theme edge cases', () => {
    storeState = {
      ...storeState,
      children: [makeChild({ id: 'fallback-child', miniGameStats: undefined })],
      activeChildId: 'missing-id',
      cloudVocabularyWords: [],
    };
    currentSearchParams = new URLSearchParams('game=listen_match');

    const { rerender } = render(<MiniGamesScreen />);
    const picker = screen.getByTestId('picker-view');
    expect(picker.getAttribute('data-played')).toBe('0');
    expect(picker.getAttribute('data-avg')).toBe('0');
    expect(picker.getAttribute('data-vocab-count')).toBe('2');

    // Out-of-range Math.random() falls back to VOCAB_THEMES[0]
    vi.spyOn(Math, 'random').mockReturnValue(1);
    fireEvent.click(screen.getByRole('button', { name: 'random-theme' }));
    expect(setSearchParamsMock.mock.calls[0][0].toString()).toBe('game=listen_match&theme=all');

    // Only 'all' theme present in VOCAB_THEMES falls back to full VOCAB_THEMES pool
    const removed = mockThemes.splice(1);
    try {
      vi.spyOn(Math, 'random').mockReturnValue(0);
      fireEvent.click(screen.getByRole('button', { name: 'random-theme' }));
    } finally {
      mockThemes.push(...removed);
    }
    expect(setSearchParamsMock.mock.calls[1][0].toString()).toBe('game=listen_match&theme=all');

    // Complete without levelParam does not attach levelId
    currentSearchParams = new URLSearchParams('game=listen_match&theme=all');
    rerender(<MiniGamesScreen />);
    const result: MiniGameResult = {
      gameType: 'listen_match',
      starsEarned: 2,
      score: 90,
      accuracy: 0.9,
      timeSpentSecs: 12,
      hintsUsed: 0,
      attempts: 1,
    };
    act(() => {
      capturedStageProps.onComplete?.(result);
    });
    expect(recordMiniGameResultMock).toHaveBeenCalledWith('fallback-child', result);
    expect(screen.getByTestId('stage-view').getAttribute('data-session-stars')).toBe('2');
  });
});
