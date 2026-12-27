// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { StoryChapterNode, StoryNodeChoice } from '../../../core/types';
import type { StoryHighlightedTextProps } from '../StoryHighlightedText';

vi.mock('lucide-react', () => ({
  ArrowLeft: () => <span data-testid="arrow-left" aria-hidden="true" />,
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
  StoryHighlightedText: ({ inPromptOrOutro }: StoryHighlightedTextProps) => (
    <span data-testid="highlighted-text" data-prompt={String(inPromptOrOutro)} />
  ),
}));

import { StoryChoicePanel } from '../StoryChoicePanel';

const CHOICES: StoryNodeChoice[] = [
  { id: 'c-gold', labelEl: 'Κόψε κόμπους', label: 'Nibble Knots', tone: 'gold', nextNodeKey: 'a' },
  { id: 'c-cobalt', labelEl: 'Ψιθύρισε', label: 'Whisper', tone: 'cobalt', nextNodeKey: 'b' },
];

const BASE_NODE: StoryChapterNode = {
  nodeKey: 'journey',
  nodeType: 'choice_outcome',
  chapterNumber: 2,
  totalChapters: 7,
  chapterTitleEl: 'Ο Στεναγμός',
  textEl: 'Ελληνικό κείμενο',
  textEn: 'English paragraph',
  promptEl: 'Τι να κάνει;',
  promptEn: 'What next?',
  audioId: 'story_lion_journey',
};

const BASE_TEXT_PROPS: StoryHighlightedTextProps = {
  tokens: [],
  candidateIds: [] as GreekAudioId[],
  activeWordIndex: -1,
  spokenThroughIndex: -1,
  inPromptOrOutro: true,
  activeWordRef: { current: null },
  onVocabWordClick: vi.fn<(id: GreekAudioId) => void>(),
  onSeekToWord: vi.fn<(idx: number) => void>(),
};

describe('StoryChoicePanel', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders chapter title, bilingual prompt with active ring, back button, and gold/cobalt choice buttons', () => {
    const onPreviousChapter = vi.fn<() => void>();
    const onChooseBranch = vi.fn<(c: StoryNodeChoice) => void>();

    render(
      <StoryChoicePanel
        activeNode={BASE_NODE}
        choices={CHOICES}
        chapterBadgeText="Κεφ. 2/7"
        navHidden
        canGoBack
        highlightedTextProps={BASE_TEXT_PROPS}
        onPreviousChapter={onPreviousChapter}
        onChooseBranch={onChooseBranch}
      />,
    );

    expect(screen.getByText('Κεφ. 2/7 • Ο Στεναγμός')).toBeInTheDocument();
    expect(screen.getByText('English paragraph')).toBeInTheDocument();
    expect(screen.getByText(/Τι να κάνει;/)).toBeInTheDocument();
    expect(screen.getByText(/— What next\?/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Πίσω • Back' }));
    expect(onPreviousChapter).toHaveBeenCalledTimes(1);

    const goldChoiceBtn = screen.getByRole('button', { name: /Κόψε κόμπους/ });
    const cobaltChoiceBtn = screen.getByRole('button', { name: /Ψιθύρισε/ });
    expect(goldChoiceBtn).toHaveAttribute('data-variant', 'gold');
    expect(cobaltChoiceBtn).toHaveAttribute('data-variant', 'cobalt');

    fireEvent.click(goldChoiceBtn);
    expect(onChooseBranch).toHaveBeenCalledWith(CHOICES[0]);

    fireEvent.click(cobaltChoiceBtn);
    expect(onChooseBranch).toHaveBeenCalledWith(CHOICES[1]);
  });

  it('handles optional chapterTitleEl, promptEn-less prompt without back button, and prompt-less node', () => {
    const { rerender } = render(
      <StoryChoicePanel
        activeNode={{
          ...BASE_NODE,
          chapterTitleEl: undefined,
          promptEn: undefined,
        }}
        choices={CHOICES}
        chapterBadgeText="Κεφ. 2/7"
        navHidden={false}
        canGoBack={false}
        highlightedTextProps={{ ...BASE_TEXT_PROPS, inPromptOrOutro: false }}
        onPreviousChapter={vi.fn<() => void>()}
        onChooseBranch={vi.fn<(c: StoryNodeChoice) => void>()}
      />,
    );

    expect(screen.queryByText(/Κεφ\. 2\/7 •/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Πίσω • Back' })).not.toBeInTheDocument();
    expect(screen.getByText('Τι να κάνει;')).toBeInTheDocument();

    rerender(
      <StoryChoicePanel
        activeNode={{
          ...BASE_NODE,
          chapterTitleEl: undefined,
          promptEl: undefined,
          promptEn: undefined,
        }}
        choices={CHOICES}
        chapterBadgeText="Κεφ. 2/7"
        navHidden={false}
        canGoBack={false}
        highlightedTextProps={{ ...BASE_TEXT_PROPS, inPromptOrOutro: false }}
        onPreviousChapter={vi.fn<() => void>()}
        onChooseBranch={vi.fn<(c: StoryNodeChoice) => void>()}
      />,
    );

    expect(screen.queryByText('Τι να κάνει;')).not.toBeInTheDocument();
  });
});
