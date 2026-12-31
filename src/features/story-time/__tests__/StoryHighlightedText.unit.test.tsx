// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { StoryTextToken } from '../../../core/storyReadAlong';

const mockFindMatchingWordId =
  vi.fn<(token: string, candidates: GreekAudioId[]) => GreekAudioId | null>();

vi.mock('../../../core/greekAudioCatalog', () => ({
  GREEK_AUDIO_CATALOG: {
    word_liontari: { el: 'Λιοντάρι', en: 'Lion', phonetic: 'lee-on-TA-ree' },
  },
}));

vi.mock('../storyTimeHelpers', () => ({
  findMatchingWordId: (token: string, candidates: GreekAudioId[]) =>
    mockFindMatchingWordId(token, candidates),
}));

import { StoryHighlightedText } from '../StoryHighlightedText';

const TOKENS: StoryTextToken[] = [
  { raw: 'Μικρό', isWord: true, wordIndex: 0 },
  { raw: ' ', isWord: false, wordIndex: -1 },
  { raw: 'λιοντάρι', isWord: true, wordIndex: 1 },
  { raw: ' ', isWord: false, wordIndex: -1 },
  { raw: 'τρέχει', isWord: true, wordIndex: 2 },
];

describe('StoryHighlightedText', () => {
  beforeEach(() => {
    mockFindMatchingWordId.mockReset().mockImplementation((tok) => {
      if (tok === 'λιοντάρι') return 'word_liontari' as GreekAudioId;
      return null;
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('returns null when tokens array is empty', () => {
    const { container } = render(
      <StoryHighlightedText
        tokens={[]}
        candidateIds={[]}
        activeWordIndex={-1}
        spokenThroughIndex={-1}
        inPromptOrOutro={false}
        activeWordRef={{ current: null }}
        onVocabWordClick={vi.fn<(id: GreekAudioId) => void>()}
        onSeekToWord={vi.fn<(idx: number) => void>()}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('renders vocab and narration buttons across active, spoken, and upcoming states and wires click/ref callbacks', () => {
    const onVocabWordClick = vi.fn<(id: GreekAudioId) => void>();
    const onSeekToWord = vi.fn<(idx: number) => void>();
    const activeWordRef = { current: null as HTMLButtonElement | null };

    const { rerender } = render(
      <StoryHighlightedText
        tokens={TOKENS}
        candidateIds={['word_liontari' as GreekAudioId]}
        activeWordIndex={1}
        spokenThroughIndex={1}
        inPromptOrOutro={false}
        activeWordRef={activeWordRef}
        onVocabWordClick={onVocabWordClick}
        onSeekToWord={onSeekToWord}
      />,
    );

    const vocabBtn = screen.getByRole('button', { name: 'Listen to Λιοντάρι (Lion)' });
    const spokenBtn = screen.getByRole('button', { name: 'Jump narration to "Μικρό"' });
    const upcomingBtn = screen.getByRole('button', { name: 'Jump narration to "τρέχει"' });

    // Active word ref points to wordIndex 1 (vocab button)
    expect(activeWordRef.current).toBe(vocabBtn);
    expect(vocabBtn.className).toContain('bg-olympus-gold');
    expect(upcomingBtn.className).toContain('text-[#CBD5E1]');
    expect(spokenBtn.className).toContain('text-[#F8FAFC]');

    fireEvent.click(vocabBtn);
    expect(onVocabWordClick).toHaveBeenCalledWith('word_liontari');

    fireEvent.click(spokenBtn);
    expect(onSeekToWord).toHaveBeenCalledWith(0);

    // Rerender with activeWordIndex = 0 (regular word active, vocab word upcoming)
    rerender(
      <StoryHighlightedText
        tokens={TOKENS}
        candidateIds={['word_liontari' as GreekAudioId]}
        activeWordIndex={0}
        spokenThroughIndex={0}
        inPromptOrOutro={false}
        activeWordRef={activeWordRef}
        onVocabWordClick={onVocabWordClick}
        onSeekToWord={onSeekToWord}
      />,
    );
    expect(activeWordRef.current).toBe(spokenBtn);
    expect(vocabBtn.className).toContain('text-[#CBD5E1]');

    // Rerender paused mid-sentence (activeWordIndex = -1, spokenThroughIndex = 1) + fallback missing catalog entry
    mockFindMatchingWordId.mockImplementation((tok) =>
      tok === 'λιοντάρι' ? ('word_missing_entry' as GreekAudioId) : null,
    );
    rerender(
      <StoryHighlightedText
        tokens={TOKENS}
        candidateIds={['word_missing_entry' as GreekAudioId]}
        activeWordIndex={-1}
        spokenThroughIndex={1}
        inPromptOrOutro={false}
        activeWordRef={activeWordRef}
        onVocabWordClick={onVocabWordClick}
        onSeekToWord={onSeekToWord}
      />,
    );
    const fallbackVocabBtn = screen.getByRole('button', { name: 'Listen to λιοντάρι ()' });
    expect(fallbackVocabBtn.className).toContain('text-[#FDE68A]');

    // Rerender with empty candidateIds and inPromptOrOutro=true (skips findMatchingWordId)
    mockFindMatchingWordId.mockClear();
    rerender(
      <StoryHighlightedText
        tokens={TOKENS}
        candidateIds={[]}
        activeWordIndex={-1}
        spokenThroughIndex={-1}
        inPromptOrOutro
        activeWordRef={activeWordRef}
        onVocabWordClick={onVocabWordClick}
        onSeekToWord={onSeekToWord}
      />,
    );
    expect(mockFindMatchingWordId).not.toHaveBeenCalled();
  });
});
