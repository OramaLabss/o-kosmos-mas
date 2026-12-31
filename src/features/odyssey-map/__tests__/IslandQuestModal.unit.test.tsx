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

vi.mock('lucide-react', () => ({
  ArrowRight: () => <svg aria-hidden="true" />,
  CheckCircle2: () => <svg aria-hidden="true" />,
  Gamepad2: () => <svg aria-hidden="true" />,
  HelpCircle: () => <svg aria-hidden="true" />,
  Volume2: () => <svg aria-hidden="true" />,
  X: () => <svg aria-hidden="true" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  BilingualLabel: ({ el, en }: { el: string; en: string }) => (
    <span>
      {el} — {en}
    </span>
  ),
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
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
  MythModal: ({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) =>
    open ? (
      <div role="dialog">
        <button type="button" data-testid="modal-backdrop-close" onClick={onClose}>
          Modal Close
        </button>
        {children}
      </div>
    ) : null,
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
          hintEl: 'Σκέψου πρωί',
          hintEn: 'Think morning',
          options: [
            { el: 'Καληνύχτα', en: 'Good Night', emoji: '🌃', wordId: 'word_kalinichta', isCorrect: false },
            { el: 'Καλημέρα', en: 'Good Morning', emoji: '🌅', wordId: 'word_kalimera', isCorrect: true },
            { el: 'Παρακαλώ', en: 'Please', emoji: '💛', wordId: 'word_parakalo', isCorrect: false },
          ],
        },
        {
          id: 's2',
          promptEl: 'Δεύτερη ερώτηση;',
          promptEn: 'Second question?',
          audioId: 'word_yia_sou',
          hintEl: 'Φιλικός χαιρετισμός',
          hintEn: 'Friendly hello',
          options: [
            { el: 'Γεια σου', en: 'Hello', emoji: '👋', wordId: 'word_yia_sou', isCorrect: true },
            { el: 'Άλφα', en: 'Alpha', emoji: '🔤', wordId: 'word_alfa', isCorrect: false },
          ],
        },
        {
          id: 's3',
          promptEl: 'Τρίτη ερώτηση;',
          promptEn: 'Third question?',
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

import { IslandQuestModal } from '../IslandQuestModal';

const MOCK_CHILD: ChildProfile = {
  id: 'child-1',
  displayName: 'Elena',
  age: 6,
  classroomId: 'cls-1',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  starBalance: 5,
  laurelPoints: 1,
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
  rewardGiftLabel: 'Olive Wreath',
};

describe('IslandQuestModal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockPlayGreekAudio.mockClear();
    mockStopGreekAudio.mockClear();
    mockTrackEvent.mockClear();
    mockShowToast.mockClear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('does not open when challengeLevel is null, missing quest, or has empty steps', () => {
    const { rerender } = render(
      <IslandQuestModal
        challengeLevel={null}
        sessionKey={1}
        activeChild={MOCK_CHILD}
        soundMuted={false}
        onCompleteLevel={vi.fn<(c: string, l: string, s: 1 | 2 | 3) => void>()}
        onNavigate={vi.fn<(url: string) => void>()}
        onClose={vi.fn<() => void>()}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <IslandQuestModal
        challengeLevel={{ ...MOCK_LEVEL, id: 'missing' }}
        sessionKey={1}
        activeChild={MOCK_CHILD}
        soundMuted={false}
        onCompleteLevel={vi.fn<(c: string, l: string, s: 1 | 2 | 3) => void>()}
        onNavigate={vi.fn<(url: string) => void>()}
        onClose={vi.fn<() => void>()}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <IslandQuestModal
        challengeLevel={{ ...MOCK_LEVEL, id: 'level-empty' }}
        sessionKey={1}
        activeChild={MOCK_CHILD}
        soundMuted={false}
        onCompleteLevel={vi.fn<(c: string, l: string, s: 1 | 2 | 3) => void>()}
        onNavigate={vi.fn<(url: string) => void>()}
        onClose={vi.fn<() => void>()}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('runs a full quest session with hint toggle, wrong answer recovery, completion (2 stars), and reward actions', () => {
    const onCompleteLevel = vi.fn<(c: string, l: string, s: 1 | 2 | 3) => void>();
    const onNavigate = vi.fn<(url: string) => void>();
    const onClose = vi.fn<() => void>();

    render(
      <IslandQuestModal
        challengeLevel={MOCK_LEVEL}
        sessionKey={1}
        activeChild={MOCK_CHILD}
        soundMuted={false}
        onCompleteLevel={onCompleteLevel}
        onNavigate={onNavigate}
        onClose={onClose}
      />,
    );

    // Auto-play fires after 180ms
    act(() => {
      vi.advanceTimersByTime(180);
    });
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_kalimera');

    // Manual listen and hint toggle
    fireEvent.click(screen.getByRole('button', { name: /Άκουσε • Listen in Greek/i }));
    expect(mockPlayGreekAudio).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: /Βοήθεια • Hint/i }));
    expect(screen.getByText(/Think morning/)).toBeInTheDocument();

    // Two wrong answers on step 1 only count as 1 mistake
    fireEvent.click(screen.getByRole('button', { name: /Καληνύχτα/i }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_prospathise_xana');
    expect(screen.getByRole('button', { name: /Καληνύχτα/i })).toBeDisabled();
    expect(screen.getByText(/Good try! Listen/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Παρακαλώ/i }));
    expect(screen.getByText('2 ★ Pace')).toBeInTheDocument();

    // Correct answer on step 1
    fireEvent.click(screen.getByRole('button', { name: /Καλημέρα/i }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_bravo');
    expect(mockTrackEvent).toHaveBeenCalledWith({
      childId: 'child-1',
      classroomId: 'cls-1',
      eventType: 'island_step',
      targetId: 'word_kalimera',
      metadata: { levelId: 'level-1', stepId: 's1' },
    });

    // Clicking winning option again is safely ignored
    fireEvent.click(screen.getByRole('button', { name: /Καλημέρα/i }));
    expect(mockTrackEvent).toHaveBeenCalledTimes(1);

    // Advance to step 2
    fireEvent.click(screen.getByRole('button', { name: /Επόμενο Βήμα • Next/i }));
    expect(screen.getByText('Second question?')).toBeInTheDocument();

    // Wrong answer on step 2 (2 mistakes total), then solve
    fireEvent.click(screen.getByRole('button', { name: /Άλφα/i }));
    fireEvent.click(screen.getByRole('button', { name: /Γεια σου/i }));
    fireEvent.click(screen.getByRole('button', { name: /Επόμενο Βήμα • Next/i }));

    // Wrong answer on step 3 (3 mistakes total -> 1 star pace)
    fireEvent.click(screen.getByRole('button', { name: /Μαμά/i }));
    expect(screen.getByText('1 ★ Pace')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Ευχαριστώ/i }));
    fireEvent.click(screen.getByRole('button', { name: /Δες Αστέρια • Finish/i }));

    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_telos_paichnidiou');
    expect(onCompleteLevel).toHaveBeenCalledWith('child-1', 'level-1', 1);
    expect(mockShowToast).toHaveBeenCalledWith({
      message: 'Μπράβο! +1 ★',
      subMessage: 'Greetings • Gift Unlocked: Olive Wreath',
      tone: 'olive',
    });
    expect(screen.getByTestId('completion-view')).toHaveAttribute('data-stars', '1');

    // Completion callbacks
    fireEvent.click(screen.getByRole('button', { name: 'Practice' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledWith('/kid/games?theme=greetings');

    fireEvent.click(screen.getByRole('button', { name: 'Village' }));
    expect(onNavigate).toHaveBeenCalledWith('/kid/village');

    fireEvent.click(screen.getByRole('button', { name: 'Stay' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('awards 3 stars on zero mistakes, skips autoplay when muted, and closes/launches mini-game', () => {
    const onCompleteLevel = vi.fn<(c: string, l: string, s: 1 | 2 | 3) => void>();
    const onNavigate = vi.fn<(url: string) => void>();
    const onClose = vi.fn<() => void>();

    render(
      <IslandQuestModal
        challengeLevel={{ ...MOCK_LEVEL, rewardGiftLabel: undefined }}
        sessionKey={2}
        activeChild={MOCK_CHILD}
        soundMuted
        onCompleteLevel={onCompleteLevel}
        onNavigate={onNavigate}
        onClose={onClose}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(mockPlayGreekAudio).not.toHaveBeenCalled();

    // Launch mini-game button
    fireEvent.click(screen.getByRole('button', { name: /Play Full Greek Mini-Game Quest/i }));
    expect(mockStopGreekAudio).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledWith(
      '/kid/games?theme=greetings&game=listen_match&level=level-1',
    );

    // Close button
    fireEvent.click(screen.getByRole('button', { name: 'Close level quest' }));
    expect(mockStopGreekAudio).toHaveBeenCalledTimes(2);
    expect(onClose).toHaveBeenCalledTimes(2);

    // Modal backdrop close triggers stopGreekAudio + onClose
    fireEvent.click(screen.getByTestId('modal-backdrop-close'));
    expect(mockStopGreekAudio).toHaveBeenCalledTimes(3);
    expect(onClose).toHaveBeenCalledTimes(3);

    // Perfect run -> 3 stars + islandName fallback toast
    fireEvent.click(screen.getByRole('button', { name: /Καλημέρα/i }));
    fireEvent.click(screen.getByRole('button', { name: /Επόμενο Βήμα • Next/i }));
    fireEvent.click(screen.getByRole('button', { name: /Γεια σου/i }));
    fireEvent.click(screen.getByRole('button', { name: /Επόμενο Βήμα • Next/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ευχαριστώ/i }));
    fireEvent.click(screen.getByRole('button', { name: /Δες Αστέρια • Finish/i }));

    expect(onCompleteLevel).toHaveBeenCalledWith('child-1', 'level-1', 3);
    expect(mockShowToast).toHaveBeenCalledWith({
      message: 'Μπράβο! +3 ★',
      subMessage: 'Greetings • Harbor',
      tone: 'olive',
    });
  });
});
