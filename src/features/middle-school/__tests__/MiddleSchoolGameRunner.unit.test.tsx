// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  MsArticleItem,
  MsDialogueItem,
  MsSentenceItem,
} from '../../../core/middleSchoolCurriculum';
import type { ChildProfile, CurriculumLevel } from '../../../core/types';

type GameKind = 'articles' | 'sentences' | 'dialogue' | null;

const getGameKindMock = vi.fn<(id: string) => GameKind>();
const getArticlesMock = vi.fn<(id: string) => MsArticleItem[]>();
const getSentencesMock = vi.fn<(id: string) => MsSentenceItem[]>();
const getDialogueMock = vi.fn<(id: string) => MsDialogueItem[]>();
const trackEventMock = vi.fn<(payload: Record<string, unknown>) => void>();
const playSfxMock = vi.fn<(sfx: string) => void>();
const calculateStarsMock = vi.fn<(correct: number, total: number) => number>(() => 3);

vi.mock('lucide-react', () => ({
  BookOpen: () => <span data-testid="icon-book" />,
  Puzzle: () => <span data-testid="icon-puzzle" />,
  MessageCircle: () => <span data-testid="icon-message" />,
}));

vi.mock('../../../core/middleSchoolCurriculum', () => ({
  getMiddleSchoolGameKind: (id: string) => getGameKindMock(id),
  getArticleItemsForLevel: (id: string) => getArticlesMock(id),
  getSentenceItemsForLevel: (id: string) => getSentencesMock(id),
  getDialogueItemsForLevel: (id: string) => getDialogueMock(id),
}));

vi.mock('../../../services/analyticsTracker', () => ({
  trackChildLearningEvent: (payload: Record<string, unknown>) => trackEventMock(payload),
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (sfx: string) => playSfxMock(sfx),
}));

vi.mock('../middleSchoolHelpers', () => ({
  calculateStars: (correct: number, total: number) => calculateStarsMock(correct, total),
}));

vi.mock('../ArticlesGameModule', () => ({
  ArticlesGameModule: (p: {
    item: MsArticleItem;
    isLastQuestion: boolean;
    onCorrectAnswer: () => void;
    onWrongAnswer: () => void;
    onAdvance: () => void;
  }) => (
    <div data-testid="articles-mod" data-id={p.item.id} data-last={String(p.isLastQuestion)}>
      <button type="button" onClick={p.onWrongAnswer}>art-wrong</button>
      <button type="button" onClick={p.onCorrectAnswer}>art-correct</button>
      <button type="button" onClick={p.onAdvance}>art-advance</button>
    </div>
  ),
}));

vi.mock('../SentencesGameModule', () => ({
  SentencesGameModule: (p: {
    item: MsSentenceItem;
    isLastQuestion: boolean;
    onCorrectAnswer: () => void;
    onWrongAnswer: () => void;
    onAdvance: () => void;
  }) => (
    <div data-testid="sentences-mod" data-id={p.item.id} data-last={String(p.isLastQuestion)}>
      <button type="button" onClick={p.onWrongAnswer}>sent-wrong</button>
      <button type="button" onClick={p.onCorrectAnswer}>sent-correct</button>
      <button type="button" onClick={p.onAdvance}>sent-advance</button>
    </div>
  ),
}));

vi.mock('../DialogueGameModule', () => ({
  DialogueGameModule: (p: {
    item: MsDialogueItem;
    isLastQuestion: boolean;
    onCorrectAnswer: () => void;
    onWrongAnswer: () => void;
    onAdvance: () => void;
  }) => (
    <div data-testid="dialogue-mod" data-id={p.item.id} data-last={String(p.isLastQuestion)}>
      <button type="button" onClick={p.onCorrectAnswer}>dlg-correct</button>
      <button type="button" onClick={p.onAdvance}>dlg-advance</button>
    </div>
  ),
}));

vi.mock('../MiddleSchoolCompletionCard', () => ({
  MiddleSchoolCompletionCard: (p: {
    childDisplayName?: string;
    earnedStars: number;
    correctFirstTry: number;
    totalQuestions: number;
    onReplay: () => void;
    onNavigate: (path: string) => void;
  }) => (
    <div
      data-testid="completion-card"
      data-child={p.childDisplayName ?? ''}
      data-stars={String(p.earnedStars)}
      data-correct={String(p.correctFirstTry)}
      data-total={String(p.totalQuestions)}
    >
      <button type="button" onClick={p.onReplay}>replay</button>
      <button type="button" onClick={() => p.onNavigate('/next')}>go-next</button>
    </div>
  ),
}));

import { MiddleSchoolGameRunner } from '../MiddleSchoolGameRunner';

const level: CurriculumLevel = {
  id: 'ms-articles-1',
  islandId: 'agora',
  levelIndex: 1,
  termNumber: 1,
  title: 'Articles 1',
  titleEl: 'Άρθρα 1',
  skillTopic: 'ο / η / το',
  skillTopicEl: 'ο / η / το',
  category: 'middle_school',
};

const child: ChildProfile = {
  id: 'child-1',
  displayName: 'Elena',
  age: 9,
  classroomId: 'class-1',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  starBalance: 20,
  laurelPoints: 5,
  dailyMinutesToday: 10,
  completedLevelIds: [],
  levelStars: {},
  unlockedGifts: [],
};

const artItems: MsArticleItem[] = [
  { id: 'a1', levelId: 'ms-articles-1', article: 'ο', nounEl: 'ήλιος', wordEn: 'sun', emoji: '☀️', ruleHintEl: 'h', ruleHintEn: 'h' },
  { id: 'a2', levelId: 'ms-articles-1', article: 'η', nounEl: 'γίδα', wordEn: 'goat', emoji: '🐐', ruleHintEl: 'h', ruleHintEn: 'h' },
];

const sentItems: MsSentenceItem[] = [
  { id: 's1', levelId: 'ms-sent-1', english: 'The dog runs', tokensEl: ['Ο', 'σκύλος', 'τρέχει'], emoji: '🐕', grammarTipEn: 'tip' },
];

const dlgItems: MsDialogueItem[] = [
  {
    id: 'd1',
    levelId: 'ms-dlg-1',
    sceneTitleEn: 'Cafe',
    npcName: 'Kostas',
    npcEmoji: '🧑',
    npcLineEl: 'Γεια!',
    npcLineEn: 'Hi!',
    options: [],
    correctOptionId: 'o1',
  },
];

describe('MiddleSchoolGameRunner', () => {
  beforeEach(() => {
    getGameKindMock.mockReset();
    getArticlesMock.mockReset().mockReturnValue([]);
    getSentencesMock.mockReset().mockReturnValue([]);
    getDialogueMock.mockReset().mockReturnValue([]);
    trackEventMock.mockReset();
    playSfxMock.mockReset();
    calculateStarsMock.mockReset().mockReturnValue(3);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders empty state when game kind is unknown or has zero items', () => {
    const onNavigate = vi.fn<(path: string) => void>();
    getGameKindMock.mockReturnValueOnce(null);

    const { unmount } = render(
      <MiddleSchoolGameRunner
        activeLevel={level}
        activeChild={child}
        nextDueLevelAfterCurrent={null}
        onCompleteLevel={vi.fn<(c: string, l: string, s: number) => void>()}
        onNavigate={onNavigate}
      />,
    );

    expect(screen.getByText(/No activities are available for this module yet/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Back to Middle School Hub/i }));
    expect(onNavigate).toHaveBeenCalledWith('/kid/middle-school');
    unmount();

    getGameKindMock.mockReturnValueOnce('articles');
    getArticlesMock.mockReturnValueOnce([]);
    render(
      <MiddleSchoolGameRunner
        activeLevel={level}
        activeChild={null}
        nextDueLevelAfterCurrent={null}
        onCompleteLevel={vi.fn<(c: string, l: string, s: number) => void>()}
        onNavigate={onNavigate}
      />,
    );
    expect(screen.getByText(/Δεν βρέθηκαν δραστηριότητες/i)).toBeInTheDocument();
  });

  it('runs articles module, tracks first-try score, finishes, records analytics, and replays', () => {
    getGameKindMock.mockReturnValue('articles');
    getArticlesMock.mockReturnValue(artItems);
    calculateStarsMock.mockReturnValue(2);
    const onCompleteLevel = vi.fn<(c: string, l: string, s: number) => void>();
    const onNavigate = vi.fn<(path: string) => void>();

    render(
      <MiddleSchoolGameRunner
        activeLevel={level}
        activeChild={child}
        nextDueLevelAfterCurrent={null}
        onCompleteLevel={onCompleteLevel}
        onNavigate={onNavigate}
      />,
    );

    expect(screen.getByTestId('icon-book')).toBeInTheDocument();
    expect(screen.getByText('1/2')).toBeInTheDocument();
    expect(screen.getByTestId('articles-mod')).toHaveAttribute('data-last', 'false');

    // First question: correct first try, duplicate correct ignored
    fireEvent.click(screen.getByText('art-correct'));
    fireEvent.click(screen.getByText('art-correct'));
    expect(screen.getByText('★ 1')).toBeInTheDocument();
    fireEvent.click(screen.getByText('art-advance'));

    // Second question: wrong then correct -> no extra first-try star
    expect(screen.getByText('2/2')).toBeInTheDocument();
    expect(screen.getByTestId('articles-mod')).toHaveAttribute('data-last', 'true');
    fireEvent.click(screen.getByText('art-wrong'));
    fireEvent.click(screen.getByText('art-correct'));
    expect(screen.getByText('★ 1')).toBeInTheDocument();
    fireEvent.click(screen.getByText('art-advance'));

    expect(calculateStarsMock).toHaveBeenCalledWith(1, 2);
    expect(onCompleteLevel).toHaveBeenCalledWith('child-1', 'ms-articles-1', 2);
    expect(trackEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        childId: 'child-1',
        classroomId: 'class-1',
        eventType: 'mini_game_round',
        targetId: 'ms-articles-1',
        metadata: expect.objectContaining({
          gameKind: 'articles',
          stars: 2,
          correctFirstTry: 1,
          totalQuestions: 2,
        }),
      }),
    );
    expect(playSfxMock).toHaveBeenCalledWith('sparkle');
    expect(screen.getByTestId('completion-card')).toHaveAttribute('data-child', 'Elena');
    expect(screen.getByTestId('completion-card')).toHaveAttribute('data-stars', '2');

    // Replay resets session cleanly
    fireEvent.click(screen.getByText('replay'));
    expect(screen.getByText('1/2')).toBeInTheDocument();
    expect(screen.getByText('★ 0')).toBeInTheDocument();
  });

  it('runs sentences and dialogue modules and handles null activeChild on completion', () => {
    getGameKindMock.mockReturnValue('sentences');
    getSentencesMock.mockReturnValue(sentItems);
    const onCompleteLevel = vi.fn<(c: string, l: string, s: number) => void>();

    const r1 = render(
      <MiddleSchoolGameRunner
        activeLevel={{ ...level, id: 'ms-sent-1' }}
        activeChild={null}
        nextDueLevelAfterCurrent={null}
        onCompleteLevel={onCompleteLevel}
        onNavigate={vi.fn<(path: string) => void>()}
      />,
    );
    expect(screen.getByTestId('icon-puzzle')).toBeInTheDocument();
    fireEvent.click(screen.getByText('sent-correct'));
    fireEvent.click(screen.getByText('sent-advance'));
    expect(onCompleteLevel).not.toHaveBeenCalled();
    expect(trackEventMock).toHaveBeenCalledWith(
      expect.objectContaining({ childId: undefined, classroomId: undefined }),
    );
    expect(screen.getByTestId('completion-card')).toHaveAttribute('data-child', '');
    r1.unmount();

    getGameKindMock.mockReturnValue('dialogue');
    getDialogueMock.mockReturnValue(dlgItems);
    render(
      <MiddleSchoolGameRunner
        activeLevel={{ ...level, id: 'ms-dlg-1' }}
        activeChild={child}
        nextDueLevelAfterCurrent={null}
        onCompleteLevel={onCompleteLevel}
        onNavigate={vi.fn<(path: string) => void>()}
      />,
    );
    expect(screen.getByTestId('icon-message')).toBeInTheDocument();
    expect(screen.getByTestId('dialogue-mod')).toHaveAttribute('data-id', 'd1');
    fireEvent.click(screen.getByText('dlg-correct'));
    fireEvent.click(screen.getByText('dlg-advance'));
    expect(screen.getByTestId('completion-card')).toBeInTheDocument();
  });
});
