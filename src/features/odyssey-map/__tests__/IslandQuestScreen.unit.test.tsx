// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile, CurriculumLevel } from '../../../core/types';

const mockPlayGreekAudio = vi.fn<(id: string) => void>();
const mockStopGreekAudio = vi.fn<() => void>();
const mockTrackEvent = vi.fn<(payload: Record<string, unknown>) => void>();
const mockShowToast = vi.fn<(toast: { message: string; subMessage?: string; tone?: string }) => void>();
let mockCountdownValue: number | null = null;
let capturedOnAdvance: (() => void) | null = null;

vi.mock('lucide-react', () => ({
  ArrowRight: () => <svg aria-hidden="true" />,
  CheckCircle2: () => <svg aria-hidden="true" />,
  HelpCircle: () => <svg aria-hidden="true" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  BilingualLabel: ({ el, en }: { el: string; en: string }) => (
    <span>
      {el} — {en}
    </span>
  ),
  MythButton: ({
    children,
    disabled,
    icon,
    onClick,
  }: {
    children: ReactNode;
    disabled?: boolean;
    icon?: ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {icon}
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div data-testid="myth-card">{children}</div>,
}));

vi.mock('../../../core/islandQuests', () => ({
  ISLAND_QUESTS: {
    'level-1': {
      levelId: 'level-1',
      themeKey: 'greetings',
      emoji: '👋',
      wordIds: ['word_kalimera', 'word_yia_sou'],
      recommendedMiniGame: 'listen_match',
      steps: [
        {
          id: 's1',
          promptEl: 'Ποια λέξη;',
          promptEn: 'Which word?',
          audioId: 'word_kalimera',
          hintEl: 'Πρωινός χαιρετισμός',
          hintEn: 'Morning greeting',
          options: [
            { el: 'Καληνύχτα', en: 'Good Night', emoji: '🌃', wordId: 'word_kalinichta', isCorrect: false },
            { el: 'Καλημέρα', en: 'Good Morning', emoji: '🌅', wordId: 'word_kalimera', isCorrect: true },
            { el: 'Παρακαλώ', en: 'Please', emoji: '💛', wordId: 'word_parakalo', isCorrect: false },
          ],
        },
        {
          id: 's2',
          promptEl: 'Δεύτερη;',
          promptEn: 'Second?',
          audioId: 'word_yia_sou',
          hintEl: 'Γεια',
          hintEn: 'Hello',
          options: [
            { el: 'Γεια σου', en: 'Hello', emoji: '👋', wordId: 'word_yia_sou', isCorrect: true },
            { el: 'Άλφα', en: 'Alpha', emoji: '🔤', wordId: 'word_alfa', isCorrect: false },
          ],
        },
        {
          id: 's3',
          promptEl: 'Τρίτη;',
          promptEn: 'Third?',
          audioId: 'word_efcharisto',
          hintEl: 'Ευχαριστώ',
          hintEn: 'Thank you',
          options: [
            { el: 'Ευχαριστώ', en: 'Thank You', emoji: '🙏', wordId: 'word_efcharisto', isCorrect: true },
            { el: 'Μαμά', en: 'Mum', emoji: '👩', wordId: 'word_mama', isCorrect: false },
          ],
        },
      ],
    },
    'level-empty': {
      levelId: 'level-empty',
      themeKey: 'greetings',
      emoji: '👋',
      wordIds: [],
      recommendedMiniGame: 'listen_match',
      steps: [],
    },
  },
}));

vi.mock('../../../services/analyticsTracker', () => ({
  trackChildLearningEvent: (payload: Record<string, unknown>) => mockTrackEvent(payload),
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: string) => mockPlayGreekAudio(id),
  stopGreekAudio: () => mockStopGreekAudio(),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (toast: { message: string; subMessage?: string; tone?: string }) =>
    mockShowToast(toast),
}));

vi.mock('../../child-hub/games/AudioPlayCircleButton', () => ({
  AudioPlayCircleButton: ({ audioId, disabled }: { audioId: string; disabled?: boolean }) => (
    <button
      type="button"
      data-testid="audio-circle-btn"
      data-audio-id={audioId}
      disabled={disabled}
    >
      Play Circle
    </button>
  ),
}));

vi.mock('../../child-hub/games/FocusedGameShell', () => ({
  FocusedGameShell: ({
    titleEl,
    onExit,
    children,
  }: {
    titleEl: string;
    onExit: () => void;
    children: ReactNode;
  }) => (
    <div data-testid="focused-shell">
      <h1>{titleEl}</h1>
      <button type="button" data-testid="shell-exit" onClick={onExit}>
        Exit
      </button>
      {children}
    </div>
  ),
}));

vi.mock('../../child-hub/games/useAutoAdvanceCountdown', () => ({
  useAutoAdvanceCountdown: (active: boolean, onAdvance: () => void) => {
    capturedOnAdvance = active ? onAdvance : null;
    return active ? mockCountdownValue : null;
  },
}));

vi.mock('../QuestCompletionView', () => ({
  QuestCompletionView: ({
    earnedStars,
    onPracticeMiniGames,
    onOpenVillage,
    onStayOnMap,
  }: {
    earnedStars: number;
    onPracticeMiniGames: (url: string) => void;
    onOpenVillage: () => void;
    onStayOnMap: () => void;
  }) => (
    <div data-testid="completion-view" data-stars={String(earnedStars)}>
      <button type="button" onClick={() => onPracticeMiniGames('/kid/games?theme=greetings')}>
        Practice
      </button>
      <button type="button" onClick={onOpenVillage}>
        Village
      </button>
      <button type="button" onClick={onStayOnMap}>
        Stay
      </button>
    </div>
  ),
}));

import { IslandQuestScreen } from '../IslandQuestScreen';

const MOCK_CHILD: ChildProfile = {
  id: 'child-1',
  displayName: 'Nikos',
  age: 7,
  classroomId: null,
  wearable: 'hermes_cap',
  companion: 'aegean_dolphin',
  starBalance: 12,
  laurelPoints: 3,
  dailyMinutesToday: 0,
  completedLevelIds: [],
  levelStars: {},
  unlockedGifts: [],
};

const MOCK_LEVEL: CurriculumLevel = {
  id: 'level-1',
  levelIndex: 1,
  termNumber: 1,
  islandName: 'Harbor',
  islandNameEl: 'Λιμάνι',
  title: 'Greetings',
  titleEl: 'Χαιρετισμοί',
  skillTopic: 'Hello',
  rewardGiftLabel: 'Dolphin Charm',
};

describe('IslandQuestScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockCountdownValue = 5;
    capturedOnAdvance = null;
    mockPlayGreekAudio.mockClear();
    mockStopGreekAudio.mockClear();
    mockTrackEvent.mockClear();
    mockShowToast.mockClear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('returns null when quest is missing or has empty steps', () => {
    const { container, rerender } = render(
      <IslandQuestScreen
        challengeLevel={{ ...MOCK_LEVEL, id: 'unknown' }}
        activeChild={MOCK_CHILD}
        soundMuted={false}
        onToggleSoundMuted={vi.fn<() => void>()}
        onCompleteLevel={vi.fn<(c: string, l: string, s: 1 | 2 | 3) => void>()}
        onNavigate={vi.fn<(url: string) => void>()}
        onExit={vi.fn<() => void>()}
      />,
    );
    expect(container).toBeEmptyDOMElement();

    rerender(
      <IslandQuestScreen
        challengeLevel={{ ...MOCK_LEVEL, id: 'level-empty' }}
        activeChild={MOCK_CHILD}
        soundMuted={false}
        onToggleSoundMuted={vi.fn<() => void>()}
        onCompleteLevel={vi.fn<(c: string, l: string, s: 1 | 2 | 3) => void>()}
        onNavigate={vi.fn<(url: string) => void>()}
        onExit={vi.fn<() => void>()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('handles full flow: autoplay, hint, wrong try, disabled audio button on solve, countdown auto-advance, and completion view', () => {
    const onCompleteLevel = vi.fn<(c: string, l: string, s: 1 | 2 | 3) => void>();
    const onNavigate = vi.fn<(url: string) => void>();
    const onExit = vi.fn<() => void>();

    render(
      <IslandQuestScreen
        challengeLevel={MOCK_LEVEL}
        activeChild={MOCK_CHILD}
        soundMuted={false}
        onToggleSoundMuted={vi.fn<() => void>()}
        onCompleteLevel={onCompleteLevel}
        onNavigate={onNavigate}
        onExit={onExit}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(180);
    });
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_kalimera');
    expect(screen.getByTestId('audio-circle-btn')).toBeEnabled();

    // Hint toggle
    fireEvent.click(screen.getByRole('button', { name: /Βοήθεια • Hint/i }));
    expect(screen.getByText(/Morning greeting/)).toBeInTheDocument();

    // Wrong tries count only once per step
    fireEvent.click(screen.getByRole('button', { name: /Καληνύχτα/i }));
    expect(screen.getByText(/Good try! Tap play/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Παρακαλώ/i }));
    expect(screen.getByText('2 ★ Pace')).toBeInTheDocument();

    // Correct answer disables audio circle button and shows countdown
    fireEvent.click(screen.getByRole('button', { name: /Καλημέρα/i }));
    expect(screen.getByTestId('audio-circle-btn')).toBeDisabled();
    expect(screen.getByRole('button', { name: /Επόμενο Βήμα • Next \(5s\)/i })).toBeInTheDocument();
    expect(mockTrackEvent).toHaveBeenCalledWith({
      childId: 'child-1',
      classroomId: null,
      eventType: 'island_step',
      targetId: 'word_kalimera',
      metadata: { levelId: 'level-1', stepId: 's1' },
    });

    // Re-clicking already solved winner option is safely ignored
    fireEvent.click(screen.getByRole('button', { name: /Καλημέρα/i }));
    expect(mockTrackEvent).toHaveBeenCalledTimes(1);

    // Trigger auto-advance callback directly
    act(() => {
      capturedOnAdvance?.();
    });
    expect(screen.getByText('Second?')).toBeInTheDocument();

    // Mistake on step 2 (2 mistakes total), then solve and advance
    fireEvent.click(screen.getByRole('button', { name: /Άλφα/i }));
    fireEvent.click(screen.getByRole('button', { name: /Γεια σου/i }));
    fireEvent.click(screen.getByRole('button', { name: /Επόμενο Βήμα • Next/i }));

    // Mistake on step 3 (3 mistakes total -> 1 star pace)
    fireEvent.click(screen.getByRole('button', { name: /Μαμά/i }));
    expect(screen.getByText('1 ★ Pace')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Ευχαριστώ/i }));
    fireEvent.click(screen.getByRole('button', { name: /Δες Αστέρια • Finish/i }));

    expect(onCompleteLevel).toHaveBeenCalledWith('child-1', 'level-1', 1);
    expect(mockShowToast).toHaveBeenCalledWith({
      message: 'Μπράβο! +1 ★',
      subMessage: 'Greetings • Gift Unlocked: Dolphin Charm',
      tone: 'olive',
    });
    expect(screen.getByTestId('completion-view')).toHaveAttribute('data-stars', '1');

    fireEvent.click(screen.getByRole('button', { name: 'Practice' }));
    expect(onNavigate).toHaveBeenCalledWith('/kid/games?theme=greetings');

    fireEvent.click(screen.getByRole('button', { name: 'Village' }));
    expect(onNavigate).toHaveBeenCalledWith('/kid/village');

    fireEvent.click(screen.getByRole('button', { name: 'Stay' }));
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('skips autoplay when muted, stops audio on shell exit, and awards 3 stars on zero mistakes', () => {
    const onCompleteLevel = vi.fn<(c: string, l: string, s: 1 | 2 | 3) => void>();
    const onExit = vi.fn<() => void>();
    mockCountdownValue = null;

    render(
      <IslandQuestScreen
        challengeLevel={{ ...MOCK_LEVEL, rewardGiftLabel: undefined }}
        activeChild={MOCK_CHILD}
        soundMuted
        onToggleSoundMuted={vi.fn<() => void>()}
        onCompleteLevel={onCompleteLevel}
        onNavigate={vi.fn<(url: string) => void>()}
        onExit={onExit}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(mockPlayGreekAudio).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('shell-exit'));
    expect(mockStopGreekAudio).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Καλημέρα/i }));
    fireEvent.click(screen.getByRole('button', { name: /Επόμενο Βήμα • Next$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Γεια σου/i }));
    fireEvent.click(screen.getByRole('button', { name: /Επόμενο Βήμα • Next$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ευχαριστώ/i }));
    fireEvent.click(screen.getByRole('button', { name: /Δες Αστέρια • Finish$/i }));

    expect(onCompleteLevel).toHaveBeenCalledWith('child-1', 'level-1', 3);
    expect(mockShowToast).toHaveBeenCalledWith({
      message: 'Μπράβο! +3 ★',
      subMessage: 'Greetings • Harbor',
      tone: 'olive',
    });
  });
});
