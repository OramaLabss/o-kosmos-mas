import { ArrowLeft, ArrowRight, Volume2 } from 'lucide-react';
import { GreekWordChip, MythButton } from '../../components/ui/MythPrimitives';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../../core/greekAudioCatalog';
import type {
  AesopFable,
  ChildProfile,
  StoryChapterNode,
  StoryNodeChoice,
} from '../../core/types';
import { StoryChoicePanel } from './StoryChoicePanel';
import {
  StoryHighlightedText,
  type StoryHighlightedTextProps,
} from './StoryHighlightedText';
import { StoryMoralPanel } from './StoryMoralPanel';

interface StoryReaderViewProps {
  activeFable: AesopFable;
  activeNode: StoryChapterNode;
  activeChild: ChildProfile | undefined;
  guestPreview: boolean;
  navHidden: boolean;
  chapterNumber: number;
  totalChapters: number;
  chapterBadgeText: string;
  isMoralNode: boolean;
  nodeHistoryLength: number;
  chapterWords: GreekAudioId[];
  discoveredSet: Set<GreekAudioId>;
  discoveredHotspotCount: number;
  totalHotspotWordsCount: number;
  highlightedTextProps: StoryHighlightedTextProps;
  onChooseBranch: (choice: StoryNodeChoice) => void;
  onPreviousChapter: () => void;
  onNextChapter: () => void;
  onReplayIntro: () => void;
  onGoToWelcome: () => void;
  onNextFable: () => void;
  onReadingPromptClick: (wordId: GreekAudioId) => void;
  onWordChipActivated: (wordId: GreekAudioId) => void;
  onWordStripCapture: () => void;
}

export function StoryReaderView({
  activeFable,
  activeNode,
  activeChild,
  guestPreview,
  navHidden,
  chapterNumber,
  totalChapters,
  chapterBadgeText,
  isMoralNode,
  nodeHistoryLength,
  chapterWords,
  discoveredSet,
  discoveredHotspotCount,
  totalHotspotWordsCount,
  highlightedTextProps,
  onChooseBranch,
  onPreviousChapter,
  onNextChapter,
  onReplayIntro,
  onGoToWelcome,
  onNextFable,
  onReadingPromptClick,
  onWordChipActivated,
  onWordStripCapture,
}: StoryReaderViewProps) {
  const hasChoices = Boolean(activeNode.choices && activeNode.choices.length > 0);
  const isPenultimateChapter =
    activeNode.nextNodeKey === 'moral' || chapterNumber === totalChapters - 1;
  const readPromptWordId = activeNode.readPromptWordId;
  const readPromptEntry = readPromptWordId ? GREEK_AUDIO_CATALOG[readPromptWordId] : undefined;
  const isReadPromptDiscovered = readPromptWordId ? discoveredSet.has(readPromptWordId) : false;

  return (
    <div
      className={`myth-book-content ${
        navHidden
          ? '[@media(min-width:700px)_and_(max-width:1023px)]:pt-11 [@media(orientation:landscape)_and_(max-height:540px)]:pt-11'
          : ''
      }`}
    >
      <div className="flex min-h-0 flex-1 flex-col justify-between overflow-hidden px-2.5 py-1.5 sm:px-5 sm:py-2.5">
        {hasChoices && activeNode.choices ? (
          <StoryChoicePanel
            activeNode={activeNode}
            choices={activeNode.choices}
            chapterBadgeText={chapterBadgeText}
            navHidden={navHidden}
            canGoBack={nodeHistoryLength > 0}
            highlightedTextProps={highlightedTextProps}
            onPreviousChapter={onPreviousChapter}
            onChooseBranch={onChooseBranch}
          />
        ) : isMoralNode ? (
          <StoryMoralPanel
            activeFable={activeFable}
            activeChild={activeChild}
            guestPreview={guestPreview}
            navHidden={navHidden}
            discoveredHotspotCount={discoveredHotspotCount}
            totalHotspotWordsCount={totalHotspotWordsCount}
            highlightedTextProps={highlightedTextProps}
            onReplayIntro={onReplayIntro}
            onGoToWelcome={onGoToWelcome}
            onNextFable={onNextFable}
          />
        ) : (
          <div className="flex min-h-0 flex-1 flex-col justify-between gap-1.5 sm:gap-2">
            <div className="flex min-h-0 flex-1 flex-col rounded-2xl border-2 border-[#3B60A8] bg-[#0D1B3E] px-3 py-2 text-center sm:px-4 sm:py-2.5">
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
              <div className="mt-1 min-h-0 flex-1 overflow-y-auto px-0.5 pb-1.5 lg:max-h-[175px]">
                <p className="text-[14px] font-bold leading-snug text-[#F8FAFC] sm:text-[16.5px]">
                  <StoryHighlightedText {...highlightedTextProps} />
                </p>
                <p className="mt-1 text-[11.5px] font-bold leading-snug text-moonlight-muted sm:text-[12.5px]">
                  {activeNode.textEn}
                </p>
              </div>
            </div>

            {readPromptWordId && readPromptEntry ? (
              <button
                type="button"
                onClick={() => onReadingPromptClick(readPromptWordId)}
                className={`myth-tactile flex w-full shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 py-1 text-center text-[11px] font-black transition-colors sm:text-[12.5px] ${
                  isReadPromptDiscovered
                    ? 'border-olympus-gold bg-[#123D32] text-[#FDE68A]'
                    : 'border-olympus-gold/75 bg-[#1B3670] text-[#FDE68A] hover:border-olympus-gold'
                }`}
              >
                <Volume2 className="h-3.5 w-3.5 shrink-0 text-olympus-gold" />
                <span className="truncate">
                  {isReadPromptDiscovered
                    ? `✨ Μπράβο! Διάβασες: «${readPromptEntry.el}» (${readPromptEntry.en})`
                    : `🔍 Βρες & διάβασε στην εικόνα: «${readPromptEntry.el}» • Tap & read aloud!`}
                </span>
              </button>
            ) : null}

            <div
              className={`grid shrink-0 gap-2 sm:gap-3 ${
                chapterNumber > 1 && nodeHistoryLength > 0 ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {chapterNumber > 1 && nodeHistoryLength > 0 ? (
                <MythButton
                  variant="night"
                  size="portal"
                  icon={<ArrowLeft className="h-4 w-4 text-olympus-gold" />}
                  onClick={onPreviousChapter}
                  className="!min-h-[42px] w-full !px-2.5 !py-1.5 sm:!min-h-[48px] sm:!px-4"
                >
                  <span className="flex flex-col items-center text-center leading-tight">
                    <span className="text-[12.5px] font-black text-[#F8FAFC] sm:text-[14.5px]">
                      Πίσω
                    </span>
                    <span className="text-[10px] font-bold text-moonlight-muted sm:text-[11.5px]">
                      Back
                    </span>
                  </span>
                </MythButton>
              ) : null}

              <MythButton
                variant="gold"
                size="portal"
                onClick={onNextChapter}
                className="!min-h-[42px] w-full !px-2.5 !py-1.5 sm:!min-h-[48px] sm:!px-4"
              >
                <span className="inline-flex items-center gap-1.5">
                  <span className="flex flex-col items-center text-center leading-tight">
                    <span className="text-[12.5px] font-black text-aegean-navy sm:text-[14.5px]">
                      {isPenultimateChapter ? 'Ηθικό Δίδαγμα' : 'Συνέχεια'}
                    </span>
                    <span className="text-[10px] font-extrabold text-aegean-navy/90 sm:text-[11.5px]">
                      {isPenultimateChapter ? "Aesop's Moral" : 'Next Page'}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-aegean-navy" />
                </span>
              </MythButton>
            </div>
          </div>
        )}
      </div>

      <div
        className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-t-2 border-[#2A4684] bg-[#0F1E42] px-2.5 py-1 sm:gap-2 sm:px-4 sm:py-1.5"
        onClickCapture={onWordStripCapture}
      >
        <span className="hidden shrink-0 text-[11.5px] font-black uppercase tracking-wide text-olympus-gold sm:inline">
          Λέξεις:
        </span>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {chapterWords.map((wordId) => {
            const discovered = discoveredSet.has(wordId);
            return (
              <span
                key={wordId}
                onClick={() => onWordChipActivated(wordId)}
                className="inline-flex shrink-0"
              >
                <GreekWordChip
                  audioId={wordId}
                  dark
                  className={`!px-2 !py-0.5 !text-[11.5px] sm:!px-2.5 sm:!py-1 sm:!text-[12.5px] ${
                    discovered ? '!border-olympus-gold/80' : ''
                  }`}
                />
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
