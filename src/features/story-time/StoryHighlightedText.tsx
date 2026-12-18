import type { MutableRefObject } from 'react';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../../core/greekAudioCatalog';
import type { StoryTextToken } from '../../core/storyReadAlong';
import { findMatchingWordId } from './storyTimeHelpers';

export interface StoryHighlightedTextProps {
  tokens: readonly StoryTextToken[];
  candidateIds: GreekAudioId[];
  activeWordIndex: number;
  spokenThroughIndex: number;
  inPromptOrOutro: boolean;
  activeWordRef: MutableRefObject<HTMLButtonElement | null>;
  onVocabWordClick: (wordId: GreekAudioId) => void;
  onSeekToWord: (wordIndex: number) => void;
}

export function StoryHighlightedText({
  tokens,
  candidateIds,
  activeWordIndex,
  spokenThroughIndex,
  inPromptOrOutro,
  activeWordRef,
  onVocabWordClick,
  onSeekToWord,
}: StoryHighlightedTextProps) {
  if (tokens.length === 0) return null;

  const isReadAlongActive =
    activeWordIndex >= 0 || spokenThroughIndex >= 0 || inPromptOrOutro;

  return (
    <>
      {tokens.map((tok, idx) => {
        if (!tok.isWord) {
          return tok.raw;
        }

        const isActiveWord = tok.wordIndex === activeWordIndex;
        const isUpcomingWord =
          isReadAlongActive &&
          !isActiveWord &&
          (activeWordIndex >= 0
            ? tok.wordIndex > activeWordIndex
            : tok.wordIndex > spokenThroughIndex);

        const matchedWordId =
          candidateIds.length > 0 ? findMatchingWordId(tok.raw, candidateIds) : null;

        if (matchedWordId) {
          const entry = GREEK_AUDIO_CATALOG[matchedWordId];
          return (
            <button
              key={`${idx}-${tok.wordIndex}-${matchedWordId}`}
              ref={isActiveWord ? activeWordRef : undefined}
              type="button"
              onClick={() => onVocabWordClick(matchedWordId)}
              aria-label={`Listen to ${entry?.el ?? tok.raw} (${entry?.en ?? ''})`}
              className={`m-0 inline cursor-pointer rounded-[3px] border-0 p-0 font-inherit underline decoration-2 underline-offset-4 transition-colors duration-75 focus-visible:outline-2 focus-visible:outline-olympus-gold ${
                isActiveWord
                  ? 'bg-olympus-gold text-aegean-navy decoration-aegean-navy/70 shadow-[0_0_0_3px_#FBBF24,0_0_14px_rgba(251,191,36,0.75)]'
                  : isUpcomingWord
                    ? 'bg-transparent text-[#CBD5E1] decoration-olympus-gold/85 hover:text-olympus-gold'
                    : 'bg-transparent text-[#FDE68A] decoration-olympus-gold/85 hover:text-olympus-gold'
              }`}
            >
              {tok.raw}
            </button>
          );
        }

        return (
          <button
            key={`${idx}-${tok.wordIndex}`}
            ref={isActiveWord ? activeWordRef : undefined}
            type="button"
            onClick={() => onSeekToWord(tok.wordIndex)}
            aria-label={`Jump narration to "${tok.raw}"`}
            className={`m-0 inline cursor-pointer rounded-[3px] border-0 p-0 font-inherit transition-colors duration-75 focus-visible:outline-2 focus-visible:outline-olympus-gold ${
              isActiveWord
                ? 'bg-olympus-gold text-aegean-navy shadow-[0_0_0_3px_#FBBF24,0_0_14px_rgba(251,191,36,0.75)]'
                : isUpcomingWord
                  ? 'bg-transparent text-[#CBD5E1] hover:text-[#F8FAFC]'
                  : 'bg-transparent text-[#F8FAFC] hover:text-olympus-gold/90'
            }`}
          >
            {tok.raw}
          </button>
        );
      })}
    </>
  );
}
