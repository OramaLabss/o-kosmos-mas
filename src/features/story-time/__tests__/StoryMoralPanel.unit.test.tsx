// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { AesopFable, ChildProfile } from '../../../core/types';
import type { StoryHighlightedTextProps } from '../StoryHighlightedText';

vi.mock('lucide-react', () => ({
  ArrowRight: () => <span data-testid="arrow-right" aria-hidden="true" />,
  RotateCcw: () => <span data-testid="rotate-ccw" aria-hidden="true" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({
    variant,
    onClick,
    children,
  }: {
    variant?: string;
    onClick?: () => void;
    children: ReactNode;
  }) => (
    <button type="button" data-variant={variant} onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock('../StoryHighlightedText', () => ({
  StoryHighlightedText: () => <span data-testid="moral-highlighted">Καμία καλή πράξη</span>,
}));

import { StoryMoralPanel } from '../StoryMoralPanel';

const FABLE: AesopFable = {
  id: 'lion-and-mouse',
  title: 'Lion & Mouse',
  titleEl: 'Λιοντάρι & Ποντίκι',
  imageSrc: '/lion.webp',
  durationLabel: '10m',
  durationSeconds: 600,
  sceneCaption: 'Scene',
  sceneCaptionEl: 'Σκηνή',
  moral: 'No act of kindness is wasted.',
  moralEl: 'Καμία καλή πράξη δεν πάει χαμένη.',
  paletteAccent: '#60A5FA',
  promptQuestion: 'Q?',
  promptQuestionEl: 'Ε;',
  introAudioId: 'story_lion_intro',
  moralAudioId: 'story_lion_moral',
  featuredWordIds: [],
  choices: [],
  startNodeKey: 'intro',
  nodes: {},
};

const CHILD: ChildProfile = {
  id: 'child-1',
  displayName: 'Daphne',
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

const TEXT_PROPS: StoryHighlightedTextProps = {
  tokens: [],
  candidateIds: [] as GreekAudioId[],
  activeWordIndex: -1,
  spokenThroughIndex: -1,
  inPromptOrOutro: false,
  activeWordRef: { current: null },
  onVocabWordClick: vi.fn<(id: GreekAudioId) => void>(),
  onSeekToWord: vi.fn<(idx: number) => void>(),
};

describe('StoryMoralPanel', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders child goodnight message, word count badge, replay button, and Next Fable action in family mode', () => {
    const onReplayIntro = vi.fn<() => void>();
    const onNextFable = vi.fn<() => void>();

    render(
      <StoryMoralPanel
        activeFable={FABLE}
        activeChild={CHILD}
        guestPreview={false}
        navHidden
        discoveredHotspotCount={3}
        totalHotspotWordsCount={4}
        highlightedTextProps={TEXT_PROPS}
        onReplayIntro={onReplayIntro}
        onGoToWelcome={vi.fn<() => void>()}
        onNextFable={onNextFable}
      />,
    );

    expect(screen.getByText('★ Διάβασες 3/4 λέξεις!')).toBeInTheDocument();
    expect(screen.getByText(/No act of kindness is wasted\./)).toBeInTheDocument();
    expect(screen.getByText('Καληνύχτα, Daphne! • Sweet dreams, Daphne!')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ξανά από την αρχή/ }));
    expect(onReplayIntro).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Επόμενος Μύθος/ }));
    expect(onNextFable).toHaveBeenCalledTimes(1);
  });

  it('renders guest sign-up CTA in guestPreview and omits goodnight greeting when activeChild is undefined', () => {
    const onGoToWelcome = vi.fn<() => void>();

    const { rerender } = render(
      <StoryMoralPanel
        activeFable={FABLE}
        activeChild={CHILD}
        guestPreview
        navHidden={false}
        discoveredHotspotCount={1}
        totalHotspotWordsCount={4}
        highlightedTextProps={TEXT_PROPS}
        onReplayIntro={vi.fn<() => void>()}
        onGoToWelcome={onGoToWelcome}
        onNextFable={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByText(/Create a free account to unlock all 4 fables/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Sign Up Free/ }));
    expect(onGoToWelcome).toHaveBeenCalledTimes(1);

    rerender(
      <StoryMoralPanel
        activeFable={FABLE}
        activeChild={undefined}
        guestPreview={false}
        navHidden={false}
        discoveredHotspotCount={0}
        totalHotspotWordsCount={4}
        highlightedTextProps={TEXT_PROPS}
        onReplayIntro={vi.fn<() => void>()}
        onGoToWelcome={onGoToWelcome}
        onNextFable={vi.fn<() => void>()}
      />,
    );

    expect(screen.queryByText(/Καληνύχτα/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Create a free account/)).not.toBeInTheDocument();
  });
});
