import { ArrowLeft } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import type { StoryChapterNode, StoryNodeChoice } from '../../core/types';
import {
  StoryHighlightedText,
  type StoryHighlightedTextProps,
} from './StoryHighlightedText';

interface StoryChoicePanelProps {
  activeNode: StoryChapterNode;
  choices: StoryNodeChoice[];
  chapterBadgeText: string;
  navHidden: boolean;
  canGoBack: boolean;
  highlightedTextProps: StoryHighlightedTextProps;
  onPreviousChapter: () => void;
  onChooseBranch: (choice: StoryNodeChoice) => void;
}

export function StoryChoicePanel({
  activeNode,
  choices,
  chapterBadgeText,
  navHidden,
  canGoBack,
  highlightedTextProps,
  onPreviousChapter,
  onChooseBranch,
}: StoryChoicePanelProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-1.5 sm:gap-2">
      <div className="flex min-h-0 flex-1 flex-col text-center">
        {activeNode.chapterTitleEl ? (
          <div
            className={`shrink-0 truncate text-[11px] font-black tracking-wide text-olympus-gold sm:text-[12px] ${
              navHidden
                ? 'min-[700px]:max-lg:pr-24 [@media(horizontal-viewport-segments:2)]:pr-24'
                : ''
            }`}
          >
            {chapterBadgeText} • {activeNode.chapterTitleEl}
          </div>
        ) : null}
        <div className="mt-1 min-h-0 flex-1 overflow-y-auto px-1 pb-1.5 lg:max-h-[175px]">
          <p className="text-[14px] font-bold leading-snug text-[#F8FAFC] sm:text-[16.5px]">
            <StoryHighlightedText {...highlightedTextProps} />
          </p>
          <p className="mt-1 text-[11.5px] font-bold leading-snug text-moonlight-muted sm:text-[12.5px]">
            {activeNode.textEn}
          </p>
        </div>
      </div>

      {activeNode.promptEl || activeNode.promptEn ? (
        <div
          className={`flex shrink-0 items-center justify-between gap-2 rounded-xl border border-[#2A4684] bg-[#0D1B3E] px-2.5 py-1 transition-all sm:px-3 sm:py-1.5 ${
            highlightedTextProps.inPromptOrOutro
              ? 'ring-2 ring-olympus-gold shadow-[0_0_16px_rgba(251,191,36,0.45)]'
              : ''
          }`}
        >
          {canGoBack ? (
            <button
              type="button"
              onClick={onPreviousChapter}
              aria-label="Πίσω • Back"
              className="myth-tactile inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[#3B60A8] bg-[#162E63] px-2 text-[11px] font-black text-[#F8FAFC]"
            >
              <ArrowLeft className="h-3 w-3" />
              <span className="hidden sm:inline">Πίσω</span>
            </button>
          ) : (
            <span className="hidden w-7 sm:inline-block" aria-hidden="true" />
          )}
          <p className="min-w-0 flex-1 text-center text-[12.5px] font-black text-olympus-gold sm:text-[14px]">
            {activeNode.promptEl}
            {activeNode.promptEn ? (
              <span className="hidden font-bold text-moonlight-muted sm:inline">
                {' '}
                — {activeNode.promptEn}
              </span>
            ) : null}
          </p>
          <span className="hidden w-7 sm:inline-block" aria-hidden="true" />
        </div>
      ) : null}

      <div className="grid shrink-0 grid-cols-2 gap-2 sm:gap-3">
        {choices.map((choice) => {
          const isGold = choice.tone === 'gold';
          return (
            <MythButton
              key={choice.id}
              variant={isGold ? 'gold' : 'cobalt'}
              size="portal"
              onClick={() => onChooseBranch(choice)}
              className="!min-h-[42px] w-full !px-2.5 !py-1.5 sm:!min-h-[48px] sm:!px-4 sm:!py-2"
            >
              <span className="flex flex-col items-center text-center leading-tight">
                <span
                  className={`text-[12.5px] font-black sm:text-[15px] ${
                    isGold ? 'text-aegean-navy' : 'text-cycladic-white'
                  }`}
                >
                  {choice.labelEl}
                </span>
                <span
                  className={`mt-0.5 text-[10px] font-extrabold sm:text-[11.5px] ${
                    isGold ? 'text-aegean-navy/90' : 'text-moonlight-muted'
                  }`}
                >
                  {choice.label}
                </span>
              </span>
            </MythButton>
          );
        })}
      </div>
    </div>
  );
}
