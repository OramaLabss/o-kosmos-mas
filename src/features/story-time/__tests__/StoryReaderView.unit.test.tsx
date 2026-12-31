// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { AesopFable, StoryChapterNode, StoryNodeChoice } from '../../../core/types';
import type { StoryHighlightedTextProps } from '../StoryHighlightedText';

vi.mock('lucide-react', () => ({
  ArrowLeft: () => <span data-testid="icon-left" />,
  ArrowRight: () => <span data-testid="icon-right" />,
  Volume2: () => <span data-testid="icon-vol" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  GreekWordChip: ({ audioId, className }: { audioId: string; className?: string }) => (
    <button type="button" data-testid={`chip-${audioId}`} data-classname={className}>
      {audioId}
    </button>
  ),
  MythButton: ({ onClick, children }: { onClick?: () => void; children: ReactNode }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock('../../../core/greekAudioCatalog', () => ({
  GREEK_AUDIO_CATALOG: {
    word_liontari: { el: 'Λιοντάρι', en: 'Lion', phonetic: 'lee-on-TA-ree' },
  },
}));

vi.mock('../StoryChoicePanel', () => ({
  StoryChoicePanel: ({
    canGoBack,
    choices,
    onChooseBranch,
  }: {
    canGoBack: boolean;
    choices: StoryNodeChoice[];
    onChooseBranch: (c: StoryNodeChoice) => void;
  }) => (
    <div data-testid="choice-panel" data-can-go-back={String(canGoBack)}>
      <button type="button" onClick={() => onChooseBranch(choices[0])}>
        Mock Choice
      </button>
    </div>
  ),
}));

vi.mock('../StoryHighlightedText', () => ({
  StoryHighlightedText: () => <span data-testid="reader-highlighted">Κείμενο</span>,
}));

vi.mock('../StoryMoralPanel', () => ({
  StoryMoralPanel: ({ onReplayIntro }: { onReplayIntro: () => void }) => (
    <div data-testid="moral-panel">
      <button type="button" onClick={onReplayIntro}>
        Mock Replay
      </button>
    </div>
  ),
}));

import { StoryReaderView } from '../StoryReaderView';

const FABLE: AesopFable = {
  id: 'lion-and-mouse',
  title: 'Lion & Mouse',
  titleEl: 'Λιοντάρι & Ποντίκι',
  imageSrc: '/lion.webp',
  durationLabel: '10m',
  durationSeconds: 600,
  sceneCaption: 'Scene',
  sceneCaptionEl: 'Σκηνή',
  moral: 'Kindness',
  moralEl: 'Δίδαγμα',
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

const NARRATIVE_NODE: StoryChapterNode = {
  nodeKey: 'intro',
  nodeType: 'intro',
  chapterNumber: 1,
  totalChapters: 4,
  chapterTitleEl: 'Η Αρχή',
  textEl: 'Ελληνικά',
  textEn: 'English narrative',
  readPromptWordId: 'word_liontari' as GreekAudioId,
  audioId: 'story_lion_intro',
  nextNodeKey: 'ch2',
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

describe('StoryReaderView', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders narrative chapter with undiscovered/discovered read prompts, back/next buttons, penultimate moral label, and word strip', () => {
    const onPreviousChapter = vi.fn<() => void>();
    const onNextChapter = vi.fn<() => void>();
    const onReadingPromptClick = vi.fn<(id: GreekAudioId) => void>();
    const onWordChipActivated = vi.fn<(id: GreekAudioId) => void>();
    const onWordStripCapture = vi.fn<() => void>();

    const baseHandlers = {
      onChooseBranch: vi.fn<(c: StoryNodeChoice) => void>(),
      onPreviousChapter,
      onNextChapter,
      onReplayIntro: vi.fn<() => void>(),
      onGoToWelcome: vi.fn<() => void>(),
      onNextFable: vi.fn<() => void>(),
      onReadingPromptClick,
      onWordChipActivated,
      onWordStripCapture,
    };

    const { rerender } = render(
      <StoryReaderView
        activeFable={FABLE}
        activeNode={NARRATIVE_NODE}
        activeChild={undefined}
        guestPreview={false}
        navHidden
        chapterNumber={1}
        totalChapters={4}
        chapterBadgeText="Κεφ. 1/4"
        isMoralNode={false}
        nodeHistoryLength={0}
        chapterWords={['word_liontari' as GreekAudioId, 'word_pontiki' as GreekAudioId]}
        discoveredSet={new Set<GreekAudioId>()}
        discoveredHotspotCount={0}
        totalHotspotWordsCount={2}
        highlightedTextProps={TEXT_PROPS}
        {...baseHandlers}
      />,
    );

    expect(screen.getByText('Κεφ. 1/4 • Η Αρχή')).toBeInTheDocument();
    expect(screen.getByText('English narrative')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Πίσω/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Συνέχεια/ })).toBeInTheDocument();

    const promptBtn = screen.getByRole('button', {
      name: /Βρες & διάβασε στην εικόνα: «Λιοντάρι»/,
    });
    fireEvent.click(promptBtn);
    expect(onReadingPromptClick).toHaveBeenCalledWith('word_liontari');

    // Word strip capture + word chip activation
    fireEvent.click(screen.getByTestId('chip-word_liontari'));
    expect(onWordStripCapture).toHaveBeenCalledTimes(1);
    expect(onWordChipActivated).toHaveBeenCalledWith('word_liontari');

    fireEvent.click(screen.getByRole('button', { name: /Συνέχεια/ }));
    expect(onNextChapter).toHaveBeenCalledTimes(1);

    // Rerender on penultimate chapter with history, discovered word, and no chapterTitleEl
    rerender(
      <StoryReaderView
        activeFable={FABLE}
        activeNode={{
          ...NARRATIVE_NODE,
          chapterTitleEl: undefined,
          nextNodeKey: 'moral',
        }}
        activeChild={undefined}
        guestPreview={false}
        navHidden={false}
        chapterNumber={3}
        totalChapters={4}
        chapterBadgeText="Κεφ. 3/4"
        isMoralNode={false}
        nodeHistoryLength={2}
        chapterWords={['word_liontari' as GreekAudioId]}
        discoveredSet={new Set<GreekAudioId>(['word_liontari' as GreekAudioId])}
        discoveredHotspotCount={1}
        totalHotspotWordsCount={2}
        highlightedTextProps={TEXT_PROPS}
        {...baseHandlers}
      />,
    );

    expect(screen.getByText(/Μπράβο! Διάβασες: «Λιοντάρι»/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ηθικό Δίδαγμα/ })).toBeInTheDocument();
    expect(screen.getByTestId('chip-word_liontari').getAttribute('data-classname')).toContain(
      '!border-olympus-gold/80',
    );

    fireEvent.click(screen.getByRole('button', { name: /Πίσω/ }));
    expect(onPreviousChapter).toHaveBeenCalledTimes(1);
  });

  it('delegates to StoryChoicePanel when activeNode has choices and StoryMoralPanel when isMoralNode is true', () => {
    const onChooseBranch = vi.fn<(c: StoryNodeChoice) => void>();
    const onReplayIntro = vi.fn<() => void>();
    const choice: StoryNodeChoice = {
      id: 'c1',
      labelEl: 'Ναι',
      label: 'Yes',
      tone: 'gold',
      nextNodeKey: 'moral',
    };

    const { rerender } = render(
      <StoryReaderView
        activeFable={FABLE}
        activeNode={{ ...NARRATIVE_NODE, readPromptWordId: undefined, choices: [choice] }}
        activeChild={undefined}
        guestPreview={false}
        navHidden={false}
        chapterNumber={2}
        totalChapters={4}
        chapterBadgeText="Κεφ. 2/4"
        isMoralNode={false}
        nodeHistoryLength={1}
        chapterWords={[]}
        discoveredSet={new Set()}
        discoveredHotspotCount={0}
        totalHotspotWordsCount={0}
        highlightedTextProps={TEXT_PROPS}
        onChooseBranch={onChooseBranch}
        onPreviousChapter={vi.fn<() => void>()}
        onNextChapter={vi.fn<() => void>()}
        onReplayIntro={onReplayIntro}
        onGoToWelcome={vi.fn<() => void>()}
        onNextFable={vi.fn<() => void>()}
        onReadingPromptClick={vi.fn<(id: GreekAudioId) => void>()}
        onWordChipActivated={vi.fn<(id: GreekAudioId) => void>()}
        onWordStripCapture={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByTestId('choice-panel')).toHaveAttribute('data-can-go-back', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Mock Choice' }));
    expect(onChooseBranch).toHaveBeenCalledWith(choice);

    rerender(
      <StoryReaderView
        activeFable={FABLE}
        activeNode={{ ...NARRATIVE_NODE, readPromptWordId: undefined }}
        activeChild={undefined}
        guestPreview={false}
        navHidden={false}
        chapterNumber={4}
        totalChapters={4}
        chapterBadgeText="Δίδαγμα 4/4"
        isMoralNode
        nodeHistoryLength={3}
        chapterWords={[]}
        discoveredSet={new Set()}
        discoveredHotspotCount={0}
        totalHotspotWordsCount={0}
        highlightedTextProps={TEXT_PROPS}
        onChooseBranch={onChooseBranch}
        onPreviousChapter={vi.fn<() => void>()}
        onNextChapter={vi.fn<() => void>()}
        onReplayIntro={onReplayIntro}
        onGoToWelcome={vi.fn<() => void>()}
        onNextFable={vi.fn<() => void>()}
        onReadingPromptClick={vi.fn<(id: GreekAudioId) => void>()}
        onWordChipActivated={vi.fn<(id: GreekAudioId) => void>()}
        onWordStripCapture={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByTestId('moral-panel')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Mock Replay' }));
    expect(onReplayIntro).toHaveBeenCalledTimes(1);
  });
});
