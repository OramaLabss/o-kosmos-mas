import { ArrowRight, CheckCircle2, Eraser, Eye, EyeOff, HelpCircle, Volume2 } from 'lucide-react';
import { MythButton } from '../../../components/ui/MythPrimitives';
import type { VocabThemeKey } from '../../../core/islandQuests';
import {
  applyGreekTonos,
  formatGreekWordWithArticle,
  getArticleBadgeClasses,
  getGreekWordArticle,
  isGreekVowel,
  type LetterBuilderRound,
  type LetterTile,
} from '../../../core/miniGamesEngine';
import { useLearningPrefsStore } from '../../../store/useLearningPrefsStore';
import { FireworksCelebrationOverlay } from './FireworksCelebrationOverlay';
import { MemoryCardVisual } from './MemoryCardVisual';
import type { ActiveLetterDrag } from './useLetterDragAndDrop';

export function getSlotSizeClasses(wordLength: number): string {
  if (wordLength <= 5) {
    return 'h-12 w-12 rounded-2xl text-xl sm:h-16 sm:w-16 sm:rounded-[18px] sm:text-3xl';
  }
  if (wordLength <= 7) {
    return 'h-11 w-11 rounded-xl text-lg sm:h-14 sm:w-14 sm:rounded-2xl sm:text-2xl';
  }
  return 'flex-1 max-w-[56px] min-w-0 aspect-square rounded-xl text-[clamp(0.95rem,2.6vw,1.5rem)] sm:rounded-2xl';
}

export function getTileVariantClass(idx: number): string {
  return idx % 3 === 0 ? 'myth-btn-cobalt' : idx % 3 === 1 ? 'myth-btn-gold' : 'myth-btn-white';
}

export interface LetterBuilderBoardProps {
  round: LetterBuilderRound;
  themeKey?: VocabThemeKey;
  levelLabelEn: string;
  slots: readonly (LetterTile | null)[];
  usedTileIds: ReadonlySet<string>;
  inFlightSlotIndices: ReadonlySet<number>;
  hasActiveFlights: boolean;
  activeDrag: ActiveLetterDrag | null;
  awaitingTonos?: boolean;
  tonosPlacedIdx?: number | null;
  roundSolved: boolean;
  roundMismatch: boolean;
  mismatchCount?: number;
  onTilePointerDown: (
    e: React.PointerEvent<HTMLButtonElement>,
    tile: LetterTile,
    tileIdx: number,
    variantClass: string,
  ) => void;
  onSlotPointerDown: (
    e: React.PointerEvent<HTMLButtonElement>,
    tile: LetterTile,
    slotIdx: number,
  ) => void;
  onTonosTap?: (slotIdx: number) => void;
  onClear: () => void;
  onHint: () => void;
  onRegisterSlotBoxRef: (el: HTMLDivElement | null) => void;
  onRegisterSlotRef: (slotIdx: number, el: HTMLButtonElement | null) => void;
  onRegisterTileRef: (tileId: string, el: HTMLButtonElement | null) => void;
}

export function LetterBuilderBoard({
  round,
  themeKey,
  levelLabelEn,
  slots,
  usedTileIds,
  inFlightSlotIndices,
  hasActiveFlights,
  activeDrag,
  awaitingTonos = false,
  tonosPlacedIdx = null,
  roundSolved,
  roundMismatch,
  mismatchCount = 0,
  onTilePointerDown,
  onSlotPointerDown,
  onTonosTap,
  onClear,
  onHint,
  onRegisterSlotBoxRef,
  onRegisterSlotRef,
  onRegisterTileRef,
}: LetterBuilderBoardProps) {
  const showPhoneticHints = useLearningPrefsStore((s) => s.showPhoneticHints);
  const toggleShowPhoneticHints = useLearningPrefsStore((s) => s.toggleShowPhoneticHints);

  const slotSizeClasses = getSlotSizeClasses(round.targetLetters.length);
  const slotGapClass = round.targetLetters.length >= 8 ? 'gap-1 sm:gap-2' : 'gap-1.5 sm:gap-2.5';
  const article = getGreekWordArticle(round.word.id);
  const isDraggingTileIntoZone = Boolean(
    activeDrag?.isDragging && activeDrag.source === 'tile' && activeDrag.isOverDropZone,
  );
  const isDraggingSlotOutside = Boolean(
    activeDrag?.isDragging && activeDrag.source === 'slot' && !activeDrag.isOverDropZone,
  );

  return (
    <div className="relative mt-3 flex flex-col gap-3.5">
      <FireworksCelebrationOverlay active={roundSolved} burstKey={round.word.id} />
      <div className="flex flex-col gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <MemoryCardVisual word={round.word} themeKey={themeKey} size="clue" />
          <div className="min-w-0">
            <div className="text-[11.5px] font-extrabold uppercase tracking-wide text-aegean-cobalt sm:text-[12.5px]">
              Φτιάξε τη Λέξη • {levelLabelEn}
            </div>
            <div className="mt-0.5 truncate text-[22px] font-black leading-tight text-aegean-navy sm:text-[26px]">
              {round.word.wordEn}
            </div>
            {round.word.phonetic ? (
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {showPhoneticHints ? (
                  <span className="text-[13px] font-bold text-aegean-navy-muted sm:text-[14px]">
                    Ήχος • Sound:{' '}
                    <span className="italic text-aegean-cobalt">{round.word.phonetic}</span>
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={toggleShowPhoneticHints}
                  aria-pressed={showPhoneticHints}
                  aria-label={
                    showPhoneticHints ? 'Hide parent phonetic hint' : 'Show parent phonetic hint'
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-aegean-border bg-cycladic-white/90 px-2 py-0.5 text-[11px] font-extrabold text-aegean-navy-muted transition-colors hover:border-aegean-cobalt hover:text-aegean-cobalt"
                >
                  {showPhoneticHints ? (
                    <EyeOff className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{showPhoneticHints ? 'Hide phonetics' : 'Parent phonetic hint'}</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <MythButton
          variant="cobalt"
          size="kid"
          audioId={round.word.id}
          icon={<Volume2 className="h-5 w-5 stroke-[2.6] sm:h-6 sm:w-6" />}
          className="min-h-[48px] w-full shrink-0 sm:min-h-[52px] sm:w-auto sm:min-w-[200px]"
        >
          Άκουσε • Listen
        </MythButton>
      </div>

      {/* Full-Width Single-Line Word Slots Box (Generous Drop Zone) */}
      <div
        ref={onRegisterSlotBoxRef}
        data-testid="letter-builder-drop-zone"
        className={`flex w-full flex-col items-center rounded-2xl border-2 px-2.5 py-4 transition-colors sm:px-6 sm:py-5 ${
          isDraggingTileIntoZone
            ? 'border-aegean-cobalt bg-aegean-sky-soft/60 ring-2 ring-aegean-cobalt/30'
            : isDraggingSlotOutside
              ? 'border-terracotta/60 bg-olympus-cream/50'
              : 'border-aegean-border/80 bg-cycladic-white'
        }`}
      >
        <div
          key={roundMismatch ? `slots-shake-${mismatchCount}` : 'slots-steady'}
          className={`flex w-full flex-nowrap items-center justify-center ${slotGapClass} ${
            roundMismatch ? 'myth-shake-x' : ''
          }`}
          aria-label="Word letter slots"
        >
          {article ? (
            <span
              data-testid="word-article-badge"
              aria-label={`Article ${article}`}
              className={`mr-1 flex shrink-0 items-center justify-center rounded-xl border-2 px-2.5 py-1 text-base font-black sm:mr-1.5 sm:px-3 sm:text-xl ${getArticleBadgeClasses(article)}`}
            >
              {article}
            </span>
          ) : null}
          {slots.map((placed, idx) => {
            const isFilled = placed !== null;
            const isIncoming = inFlightSlotIndices.has(idx);
            const isDropTarget =
              Boolean(activeDrag?.isDragging) && activeDrag?.targetSlotIdx === idx;
            const isBeingDragged =
              Boolean(activeDrag?.isDragging) &&
              activeDrag?.source === 'slot' &&
              activeDrag.slotIdx === idx;
            const isTonosCandidate = awaitingTonos && isFilled && isGreekVowel(placed.letter);
            const displayLetter =
              placed && tonosPlacedIdx === idx ? applyGreekTonos(placed.letter) : placed?.letter;

            return (
              <button
                key={`slot-${idx}`}
                ref={(el) => {
                  onRegisterSlotRef(idx, el);
                }}
                type="button"
                disabled={
                  awaitingTonos
                    ? !isTonosCandidate
                    : !isFilled || roundSolved || isIncoming
                }
                onClick={() => {
                  if (isTonosCandidate) {
                    onTonosTap?.(idx);
                  }
                }}
                onPointerDown={(e) => {
                  if (!awaitingTonos && placed && !roundSolved && !isIncoming) {
                    onSlotPointerDown(e, placed, idx);
                  }
                }}
                aria-label={
                  isTonosCandidate
                    ? `Place tonos on slot ${idx + 1}: ${placed.letter}`
                    : isFilled
                      ? `Slot ${idx + 1}: ${displayLetter}. Tap to hear, drag out to remove`
                      : `Slot ${idx + 1}: empty`
                }
                className={`flex shrink-0 select-none items-center justify-center border-[2.5px] font-black transition-colors ${
                  !awaitingTonos && isFilled && !roundSolved
                    ? 'touch-none cursor-grab active:cursor-grabbing'
                    : ''
                } ${slotSizeClasses} ${
                  roundSolved
                    ? 'border-olympus-gold-border bg-olympus-gold text-aegean-navy shadow-none'
                    : isTonosCandidate
                      ? 'myth-tactile border-olympus-gold-border bg-olympus-cream text-aegean-navy ring-2 ring-olympus-gold/70 shadow-[0_4px_0_#D97706]'
                      : isBeingDragged
                        ? 'border-dashed border-aegean-cobalt/60 bg-aegean-mist/60 text-aegean-navy-muted opacity-40 shadow-none'
                        : isFilled
                          ? roundMismatch
                            ? placed.letter === round.targetLetters[idx]
                              ? 'myth-tactile border-olive-green bg-olive-tint text-aegean-navy shadow-[0_4px_0_#15803D]'
                              : 'myth-tactile border-terracotta bg-olympus-cream text-aegean-navy shadow-[0_4px_0_#B45309]'
                            : 'myth-tactile myth-btn-white'
                          : isDropTarget
                            ? 'scale-105 border-aegean-cobalt bg-aegean-sky-soft text-aegean-cobalt ring-2 ring-aegean-cobalt/40 shadow-none'
                            : isIncoming
                              ? 'border-dashed border-aegean-cobalt bg-aegean-sky-soft text-aegean-cobalt shadow-none'
                              : 'border-dashed border-aegean-cobalt/50 bg-aegean-mist text-aegean-navy-muted shadow-none'
                }`}
              >
                {displayLetter ?? '_'}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <MythButton
            variant="white"
            size="sm"
            disabled={
              roundSolved || awaitingTonos || (slots.every((s) => s === null) && !hasActiveFlights)
            }
            className="min-h-[44px]"
            icon={<Eraser className="h-4 w-4 stroke-[2.5]" />}
            onClick={onClear}
          >
            Καθάρισε • Clear
          </MythButton>
          <MythButton
            variant="gold"
            size="sm"
            disabled={roundSolved || awaitingTonos}
            className="min-h-[44px]"
            icon={<HelpCircle className="h-4 w-4 stroke-[2.5]" />}
            onClick={onHint}
          >
            Βοήθεια • Hint
          </MythButton>
        </div>
      </div>

      {/* Full-Width Chunky Draggable & Tappable Greek Letter Tiles */}
      <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-3.5 sm:p-4">
        <div className="mb-2.5 text-center text-[12px] font-extrabold text-aegean-navy-muted sm:text-[13px]">
          Πάτα για ήχο • Σύρε τα γράμματα στη θέση τους! • Tap to hear, drag into place!
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {round.tiles.map((tile, idx) => {
            const isUsed = usedTileIds.has(tile.tileId);
            const isDraggingThis =
              Boolean(activeDrag?.isDragging) &&
              activeDrag?.source === 'tile' &&
              activeDrag.tile.tileId === tile.tileId;
            const variantClass = getTileVariantClass(idx);

            return (
              <button
                key={tile.tileId}
                ref={(el) => {
                  onRegisterTileRef(tile.tileId, el);
                }}
                type="button"
                disabled={isUsed || roundSolved}
                onPointerDown={(e) => {
                  if (!isUsed && !roundSolved) {
                    onTilePointerDown(e, tile, idx, variantClass);
                  }
                }}
                aria-label={`Letter ${tile.letter}`}
                className={`flex h-12 min-w-[48px] select-none items-center justify-center rounded-2xl px-3 text-xl font-black sm:h-14 sm:min-w-[56px] sm:rounded-[16px] sm:px-3.5 sm:text-2xl ${
                  isUsed || roundSolved
                    ? 'myth-locked-flat opacity-35'
                    : isDraggingThis
                      ? 'touch-none border-2 border-dashed border-aegean-cobalt/60 bg-aegean-mist text-aegean-navy-muted opacity-35'
                      : `touch-none cursor-grab active:cursor-grabbing myth-tactile ${variantClass}`
                }`}
              >
                {tile.letter}
              </button>
            );
          })}
        </div>
      </div>

      {/* Floating Dragged Letter Ghost */}
      {activeDrag?.isDragging ? (
        <div
          aria-hidden="true"
          data-testid="dragging-letter-ghost"
          style={{
            position: 'fixed',
            left: `${activeDrag.currentX - activeDrag.width / 2}px`,
            top: `${activeDrag.currentY - activeDrag.height / 2}px`,
            width: `${activeDrag.width}px`,
            height: `${activeDrag.height}px`,
            zIndex: 70,
            pointerEvents: 'none',
            transform: 'scale(1.12)',
          }}
          className={`flex items-center justify-center rounded-2xl text-2xl font-black shadow-xl ${activeDrag.variantClass}`}
        >
          {activeDrag.tile.letter}
        </div>
      ) : null}
    </div>
  );
}

export interface LetterBuilderStatusBannerProps {
  round: LetterBuilderRound;
  roundSolved: boolean;
  awaitingTonos: boolean;
  roundMismatch: boolean;
  isLastRound: boolean;
  autoAdvanceSeconds: number | null;
  onNextOrFinish: () => void;
}

export function LetterBuilderStatusBanner({
  round,
  roundSolved,
  awaitingTonos,
  roundMismatch,
  isLastRound,
  autoAdvanceSeconds,
  onNextOrFinish,
}: LetterBuilderStatusBannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`mt-3 flex min-h-[50px] flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-1.5 transition-colors sm:flex-nowrap sm:px-4 [@media(max-height:500px)]:mt-2.5 [@media(max-height:500px)]:min-h-[44px] ${
        roundSolved
          ? 'border-olive-green bg-olive-tint'
          : awaitingTonos || roundMismatch
            ? 'border-olympus-gold-border bg-olympus-cream'
            : 'border-aegean-border/70 bg-aegean-mist/70'
      }`}
    >
      {roundSolved ? (
        <>
          <div className="flex min-w-0 flex-1 items-center gap-2 text-[13.5px] font-black text-aegean-navy sm:text-[14.5px]">
            <CheckCircle2
              className="h-5 w-5 shrink-0 stroke-[2.6] text-olive-green"
              aria-hidden="true"
            />
            <span className="truncate">
              Μπράβο! «{formatGreekWordWithArticle(round.word.id, round.word.wordEl)}» ={' '}
              {round.word.wordEn}
            </span>
          </div>
          <MythButton
            variant="olive"
            size="sm"
            className="min-h-[44px] shrink-0 tabular-nums"
            icon={<ArrowRight className="h-4 w-4 stroke-[2.6]" />}
            onClick={onNextOrFinish}
          >
            {isLastRound ? 'Δες Αστέρια • Finish' : 'Επόμενη Λέξη • Next Word'}
            {autoAdvanceSeconds !== null && autoAdvanceSeconds > 0
              ? ` (${autoAdvanceSeconds}s)`
              : ''}
          </MythButton>
        </>
      ) : awaitingTonos ? (
        <div className="flex min-w-0 items-center gap-2 text-[13.5px] font-black text-aegean-navy sm:text-[14px]">
          <Volume2 className="h-4 w-4 shrink-0 text-aegean-cobalt" aria-hidden="true" />
          <span>Βάλε τον τόνο! Πάτα το φωνήεν που τονίζεται • Tap the stressed vowel!</span>
        </div>
      ) : roundMismatch ? (
        <div className="flex min-w-0 items-center gap-2.5 text-[13.5px] font-extrabold text-aegean-navy sm:text-[14px]">
          <img
            src="/images/mythiko/owl.png"
            alt="Athena Owl"
            className="h-7 w-7 shrink-0 rounded-full border-2 border-olympus-gold-border object-cover"
            draggable={false}
          />
          <span>
            Αθηνά • Owl Hint: Σχεδόν έτοιμο! Σύρε ένα γράμμα έξω για αλλαγή ή πάτα Καθάρισε.
          </span>
        </div>
      ) : (
        <div className="flex min-w-0 items-center gap-2 text-[13px] font-bold text-aegean-navy-muted sm:text-[13.5px]">
          <Volume2 className="h-4 w-4 shrink-0 text-aegean-cobalt" aria-hidden="true" />
          <span>Σύρε τα γράμματα στις θέσεις τους • Drag letters into the word slots!</span>
        </div>
      )}
    </div>
  );
}
