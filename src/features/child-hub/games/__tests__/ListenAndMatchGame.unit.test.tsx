// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ListenMatchRound } from '../../../../core/miniGamesEngine';
import type { MiniGameResult, VocabularyWord } from '../../../../core/types';

const mockPlayGreekAudio = vi.fn<(id: string) => void>();
const mockShowToast = vi.fn<(toast: unknown) => void>();
const mockBuildRounds = vi.fn<
  (words: readonly VocabularyWord[], count: number, seed: number) => ListenMatchRound[]
>();
const mockCalcStars = vi.fn<(acc: number, hints: number) => { stars: 1 | 2 | 3; score: number }>();
let mockAutoAdvanceSeconds: number | null = 5;
let lastAutoAdvanceCb: (() => void) | null = null;

const target1: VocabularyWord = {
  id: 'word_delfini',
  wordEl: 'δελφίνι',
  wordEn: 'Dolphin',
  phonetic: 'del-FEE-nee',
  category: 'animals',
  audioUrlEl: '/audio/word_delfini.mp3',
  imageUrl: '/images/dolphin.png',
};

const distractor1: VocabularyWord = {
  id: 'word_milo',
  wordEl: 'μήλο',
  wordEn: 'Apple',
  category: 'food',
  audioUrlEl: '/audio/word_milo.mp3',
  imageUrl: null,
};

const target2: VocabularyWord = {
  id: 'word_gata',
  wordEl: 'γάτα',
  wordEn: 'Cat',
  category: 'animals',
  audioUrlEl: '/audio/word_gata.mp3',
  imageUrl: null,
};

vi.mock('../../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({
    children,
    onClick,
    disabled,
  }: {
    children: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
  }) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../../../core/islandQuests', () => ({
  WORD_EMOJI_MAP: { word_milo: '🍎' },
}));

vi.mock('../../../../core/miniGamesEngine', () => ({
  buildListenMatchRounds: (...args: [readonly VocabularyWord[], number, number]) =>
    mockBuildRounds(...args),
  calculateMiniGameStars: (...args: [number, number]) => mockCalcStars(...args),
  formatGreekWordWithArticle: (_id: string, wordEl: string) => wordEl,
}));

vi.mock('../../../../store/useLearningPrefsStore', () => ({
  useLearningPrefsStore: (selector: (s: { showPhoneticHints: boolean }) => boolean) =>
    selector({ showPhoneticHints: true }),
}));

vi.mock('../../../../services/mythAudio', () => ({
  playGreekAudio: (...args: [string]) => mockPlayGreekAudio(...args),
}));

vi.mock('../../../../store/useToastStore', () => ({
  showToast: (...args: [unknown]) => mockShowToast(...args),
}));

vi.mock('../AudioPlayCircleButton', () => ({
  AudioPlayCircleButton: ({ audioId, disabled }: { audioId: string; disabled?: boolean }) => (
    <button
      type="button"
      data-testid="listen-circle"
      data-audio-id={audioId}
      disabled={disabled}
      onClick={() => mockPlayGreekAudio(audioId)}
    >
      Listen Circle
    </button>
  ),
}));

vi.mock('../MiniGameCompleteCard', () => ({
  MiniGameCompleteCard: ({
    result,
    statLabel,
    onPlayAgain,
  }: {
    result: MiniGameResult;
    statLabel: string;
    onPlayAgain: () => void;
  }) => (
    <div data-testid="complete-card">
      <span>stat:{statLabel}</span>
      <span>souvenir:{result.souvenir?.type ?? 'none'}</span>
      <button type="button" onClick={onPlayAgain}>
        Play Again
      </button>
    </div>
  ),
}));

vi.mock('../useAutoAdvanceCountdown', () => ({
  useAutoAdvanceCountdown: (_active: boolean, onAdvance: () => void) => {
    lastAutoAdvanceCb = onAdvance;
    return mockAutoAdvanceSeconds;
  },
}));

import { ListenAndMatchGame } from '../ListenAndMatchGame';

describe('ListenAndMatchGame', () => {
  beforeEach(() => {
    mockPlayGreekAudio.mockReset();
    mockShowToast.mockReset();
    mockCalcStars.mockReset().mockReturnValue({ stars: 3, score: 100 });
    mockBuildRounds.mockReset().mockReturnValue([
      { roundIndex: 0, target: target1, choices: [target1, distractor1] },
      { roundIndex: 1, target: target2, choices: [target2, distractor1] },
    ]);
    mockAutoAdvanceSeconds = 5;
    lastAutoAdvanceCb = null;
  });

  afterEach(() => {
    cleanup();
  });

  it('returns null when rounds array is empty', () => {
    mockBuildRounds.mockReturnValue([]);
    const { container } = render(
      <ListenAndMatchGame words={[]} onComplete={vi.fn<(r: MiniGameResult) => void>()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('handles wrong tap, hint reveal, correct answer, listen disable, countdown advance, and completion', () => {
    const onComplete = vi.fn<(r: MiniGameResult) => void>();
    render(<ListenAndMatchGame words={[target1, distractor1, target2]} levelId="lm-1" onComplete={onComplete} />);

    // Reveal hint once (plays audio + shows owl hint with phonetic)
    fireEvent.click(screen.getByRole('button', { name: 'Βοήθεια • Hint' }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_delfini');
    expect(screen.getByText(/del-FEE-nee/)).toBeTruthy();

    // Pressing hint again replays audio without double counting hintsUsed
    fireEvent.click(screen.getByRole('button', { name: 'Βοήθεια • Hint' }));
    expect(mockPlayGreekAudio).toHaveBeenCalledTimes(2);

    // Tap wrong choice (index 1 = distractor1, emoji card)
    const choiceButtons = screen.getAllByRole('button', { name: 'Choice picture card' });
    expect(screen.getByText('🍎')).toBeTruthy();
    fireEvent.click(choiceButtons[1]!);
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_prospathise_xana');
    expect(screen.getByText(/Δοκίμασε άλλο/)).toBeTruthy();
    expect((screen.getAllByRole('button', { name: 'Choice picture card' })[1] as HTMLButtonElement).disabled).toBe(
      true,
    );

    // Tap correct choice (index 0 = target1, image card)
    fireEvent.click(screen.getAllByRole('button', { name: 'Choice picture card' })[0]!);
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_bravo');
    expect(mockShowToast).toHaveBeenCalledTimes(1);
    expect((screen.getByTestId('listen-circle') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Επόμενη Λέξη • Next (5s)' })).toBeTruthy();

    // Advance to round 2
    fireEvent.click(screen.getByRole('button', { name: /Next \(5s\)/ }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_gata');

    // Solve round 2 first-try (no phonetic, fallback emoji 🏛️)
    expect(screen.getByText('🏛️')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Choice picture card' })[0]!);
    expect(screen.getByRole('button', { name: 'Δες Αστέρια • Finish (5s)' })).toBeTruthy();

    act(() => {
      lastAutoAdvanceCb?.();
    });

    expect(mockCalcStars).toHaveBeenCalledWith(0.5, 1);
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_telos_paichnidiou');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('complete-card').textContent).toContain('stat:1/2 First Try');
    expect(screen.getByTestId('complete-card').textContent).toContain('souvenir:agora_lyre');

    // Play Again resets cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Play Again' }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_delfini');
    expect(screen.getByText('1 / 2')).toBeTruthy();
  });

  it('shows wrong-tap encouragement banner when hint is not revealed and omits souvenir below 3 stars', () => {
    mockCalcStars.mockReturnValue({ stars: 2, score: 80 });
    mockAutoAdvanceSeconds = 0;

    render(<ListenAndMatchGame words={[target1, distractor1]} onComplete={vi.fn<(r: MiniGameResult) => void>()} />);

    fireEvent.click(screen.getAllByRole('button', { name: 'Choice picture card' })[1]!);
    expect(screen.getByText(/Καλή προσπάθεια!/)).toBeTruthy();

    // Tapping an already-wrong card is ignored
    const callsBeforeRepeat = mockPlayGreekAudio.mock.calls.length;
    fireEvent.click(screen.getAllByRole('button', { name: 'Choice picture card' })[1]!);
    expect(mockPlayGreekAudio.mock.calls.length).toBe(callsBeforeRepeat);

    // Solve round 1 & move to round 2 where target2 has no phonetic
    fireEvent.click(screen.getAllByRole('button', { name: 'Choice picture card' })[0]!);
    fireEvent.click(screen.getByRole('button', { name: 'Επόμενη Λέξη • Next' }));

    // Hint without phonetic falls back to Greek wordEl
    fireEvent.click(screen.getByRole('button', { name: 'Βοήθεια • Hint' }));
    expect(screen.getByText(/«γάτα»!/)).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: 'Choice picture card' })[0]!);
    fireEvent.click(screen.getByRole('button', { name: 'Δες Αστέρια • Finish' }));

    expect(screen.getByTestId('complete-card').textContent).toContain('souvenir:none');
  });
});
