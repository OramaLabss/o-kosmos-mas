import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Flame, Volume2 } from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../../components/ui/MythPrimitives';
import type { VocabThemeKey } from '../../../core/islandQuests';
import {
  buildLetterBuilderRounds,
  calculateMiniGameStars,
  formatGreekWordWithArticle,
  MINI_GAME_LEVEL_META,
  type LetterTile,
  type MiniGameLevel,
} from '../../../core/miniGamesEngine';
import type { MiniGameResult, VocabularyWord } from '../../../core/types';
import {
  playGreekAudio,
  playGreekLetterAudio,
  playTactileSfx,
} from '../../../services/mythAudio';
import { showToast } from '../../../store/useToastStore';
import { FlyingLetterOverlay, useFlyingLetters } from './FlyingLetterOverlay';
import { getTileVariantClass, LetterBuilderBoard } from './LetterBuilderBoard';
import { MiniGameCompleteCard } from './MiniGameCompleteCard';
import { MiniGameLevelSelector } from './MiniGameLevelSelector';
import { useAutoAdvanceCountdown } from './useAutoAdvanceCountdown';
import { useLetterDragAndDrop } from './useLetterDragAndDrop';

interface GreekLetterBuilderGameProps {
  words: readonly VocabularyWord[];
  themeKey?: VocabThemeKey;
  levelId?: string;
  onComplete: (result: MiniGameResult) => void;
  onExit?: () => void;
  exitLabel?: string;
}

export function GreekLetterBuilderGame({
  words,
  themeKey,
  levelId,
  onComplete,
  onExit,
  exitLabel,
}: GreekLetterBuilderGameProps) {
  const [gameLevel, setGameLevel] = useState<MiniGameLevel>(1);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1);
  const rounds = useMemo(
    () => buildLetterBuilderRounds(words, 5, seed, gameLevel),
    [words, seed, gameLevel],
  );

  const [roundIndex, setRoundIndex] = useState(0);
  const [slots, setSlots] = useState<(LetterTile | null)[]>(() =>
    rounds[0] ? Array(rounds[0].targetLetters.length).fill(null) : [],
  );
  const [roundSolved, setRoundSolved] = useState(false);
  const [roundMismatch, setRoundMismatch] = useState(false);
  const [roundHadMistake, setRoundHadMistake] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [firstTryCorrect, setFirstTryCorrect] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [streak, setStreak] = useState(0);
  const [completedResult, setCompletedResult] = useState<MiniGameResult | null>(null);

  const startTimeRef = useRef<number>(0);
  const slotsRef = useRef<(LetterTile | null)[]>(slots);
  const tileRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map());
  const slotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const slotBoxRef = useRef<HTMLDivElement | null>(null);

  const {
    flyingLetters,
    inFlightTileIds,
    inFlightSlotIndices,
    startLetterFlight,
    clearInFlightAnimations,
  } = useFlyingLetters();

  useEffect(() => {
    slotsRef.current = slots;
  }, [slots]);

  useEffect(() => {
    startTimeRef.current = Date.now();
  }, []);

  const round = rounds[roundIndex];
  const isLastRound = roundIndex >= rounds.length - 1;
  const levelMeta = MINI_GAME_LEVEL_META[gameLevel];

  const usedTileIds = useMemo(() => {
    const ids = new Set<string>(inFlightTileIds);
    for (const item of slots) {
      if (item) ids.add(item.tileId);
    }
    return ids;
  }, [slots, inFlightTileIds]);

  const evaluateCompletedSlots = (nextSlots: (LetterTile | null)[]) => {
    if (!round || nextSlots.some((s) => s === null)) return;
    setAttempts((prev) => prev + 1);
    const built = nextSlots.map((s) => s?.letter ?? '').join('');
    const target = round.targetLetters.join('');

    if (built === target) {
      playGreekAudio('ui_bravo');
      setRoundSolved(true);
      setRoundMismatch(false);
      if (!roundHadMistake) {
        setFirstTryCorrect((prev) => prev + 1);
        setStreak((prev) => prev + 1);
      }
      const displayGreek = formatGreekWordWithArticle(round.word.id, round.word.wordEl);
      showToast({
        message: 'Μπράβο! +1 ★',
        subMessage: `«${displayGreek}» (${round.word.wordEn})`,
        tone: 'olive',
      });
    } else {
      playGreekAudio('ui_prospathise_xana');
      setRoundMismatch(true);
      setRoundHadMistake(true);
      setStreak(0);
    }
  };

  const launchLetterToSlot = (
    tile: LetterTile,
    targetSlotIdx: number,
    variantClass: string,
    withSparkle: boolean,
    baseSlotsOverride?: (LetterTile | null)[],
  ) => {
    playGreekLetterAudio(tile.letter);
    if (withSparkle) playTactileSfx('sparkle');

    if (baseSlotsOverride) {
      slotsRef.current = baseSlotsOverride;
      setSlots(baseSlotsOverride);
    }
    setRoundMismatch(false);

    startLetterFlight({
      tile,
      targetSlotIdx,
      variantClass,
      sourceEl: tileRefs.current.get(tile.tileId),
      targetEl: slotRefs.current[targetSlotIdx],
      onLand: () => {
        const nextSlots = [...slotsRef.current];
        nextSlots[targetSlotIdx] = tile;
        slotsRef.current = nextSlots;
        setSlots(nextSlots);
        playTactileSfx('pop');
        evaluateCompletedSlots(nextSlots);
      },
    });
  };

  const handleDropTileToSlot = (tile: LetterTile, targetSlotIdx: number) => {
    if (!round || roundSolved || usedTileIds.has(tile.tileId)) return;
    if (slotsRef.current[targetSlotIdx] !== null || inFlightSlotIndices.has(targetSlotIdx)) return;

    playGreekLetterAudio(tile.letter);
    playTactileSfx('pop');
    const nextSlots = [...slotsRef.current];
    nextSlots[targetSlotIdx] = tile;
    slotsRef.current = nextSlots;
    setSlots(nextSlots);
    setRoundMismatch(false);
    evaluateCompletedSlots(nextSlots);
  };

  const handleMoveSlotToSlot = (fromSlotIdx: number, toSlotIdx: number) => {
    if (!round || roundSolved) return;
    const movingTile = slotsRef.current[fromSlotIdx];
    if (!movingTile || slotsRef.current[toSlotIdx] !== null || inFlightSlotIndices.has(toSlotIdx)) {
      return;
    }

    playTactileSfx('pop');
    const nextSlots = [...slotsRef.current];
    nextSlots[fromSlotIdx] = null;
    nextSlots[toSlotIdx] = movingTile;
    slotsRef.current = nextSlots;
    setSlots(nextSlots);
    setRoundMismatch(false);
    evaluateCompletedSlots(nextSlots);
  };

  const handleRemoveFromSlot = (slotIdx: number) => {
    if (roundSolved || !slotsRef.current[slotIdx] || inFlightSlotIndices.has(slotIdx)) return;
    playTactileSfx('pop');
    const nextSlots = [...slotsRef.current];
    nextSlots[slotIdx] = null;
    slotsRef.current = nextSlots;
    setSlots(nextSlots);
    setRoundMismatch(false);
  };

  const { activeDrag, startTilePointerDown, startSlotPointerDown, cancelDrag } =
    useLetterDragAndDrop({
      disabled: roundSolved,
      slots,
      inFlightSlotIndices,
      slotBoxRef,
      slotRefs,
      onTapLetter: (letter) => {
        playGreekLetterAudio(letter);
      },
      onDropTileToSlot: handleDropTileToSlot,
      onMoveSlotToSlot: handleMoveSlotToSlot,
      onRemoveFromSlot: handleRemoveFromSlot,
    });

  const handleClear = () => {
    if (!round || roundSolved) return;
    cancelDrag();
    clearInFlightAnimations();
    playTactileSfx('pop');
    const cleared = Array(round.targetLetters.length).fill(null);
    slotsRef.current = cleared;
    setSlots(cleared);
    setRoundMismatch(false);
  };

  const handleHint = () => {
    if (!round || roundSolved) return;
    const targetIdx = round.targetLetters.findIndex(
      (expected, idx) => slots[idx]?.letter !== expected && !inFlightSlotIndices.has(idx),
    );
    if (targetIdx === -1) return;

    const neededLetter = round.targetLetters[targetIdx];
    const nextSlots = [...slots];

    let candidateIdx = round.tiles.findIndex(
      (t) => t.letter === neededLetter && !usedTileIds.has(t.tileId),
    );
    let candidateTile = candidateIdx !== -1 ? round.tiles[candidateIdx] : undefined;

    if (!candidateTile) {
      const wrongHolderIdx = nextSlots.findIndex(
        (s, idx) =>
          s !== null && s.letter === neededLetter && round.targetLetters[idx] !== neededLetter,
      );
      if (wrongHolderIdx !== -1) {
        candidateTile = nextSlots[wrongHolderIdx] ?? undefined;
        nextSlots[wrongHolderIdx] = null;
        candidateIdx = round.tiles.findIndex((t) => t.tileId === candidateTile?.tileId);
      }
    }
    if (!candidateTile) return;

    setHintsUsed((prev) => prev + 1);
    launchLetterToSlot(
      candidateTile,
      targetIdx,
      getTileVariantClass(candidateIdx),
      true,
      nextSlots,
    );
  };

  const resetForLevel = (nextLevel: MiniGameLevel) => {
    clearInFlightAnimations();
    const nextSeed = Math.floor(Math.random() * 1_000_000) + 1;
    const nextRounds = buildLetterBuilderRounds(words, 5, nextSeed, nextLevel);
    setGameLevel(nextLevel);
    setSeed(nextSeed);
    setRoundIndex(0);
    const initialSlots = nextRounds[0]
      ? Array(nextRounds[0].targetLetters.length).fill(null)
      : [];
    slotsRef.current = initialSlots;
    setSlots(initialSlots);
    setRoundSolved(false);
    setRoundMismatch(false);
    setRoundHadMistake(false);
    setAttempts(0);
    setFirstTryCorrect(0);
    setHintsUsed(0);
    setStreak(0);
    setCompletedResult(null);
    startTimeRef.current = Date.now();
    if (nextRounds[0]) playGreekAudio(nextRounds[0].word.id);
  };

  const handleNextOrFinish = () => {
    if (!round) return;
    clearInFlightAnimations();
    if (!isLastRound) {
      const nextIdx = roundIndex + 1;
      const nextRound = rounds[nextIdx];
      setRoundIndex(nextIdx);
      const nextSlots = nextRound ? Array(nextRound.targetLetters.length).fill(null) : [];
      slotsRef.current = nextSlots;
      setSlots(nextSlots);
      setRoundSolved(false);
      setRoundMismatch(false);
      setRoundHadMistake(false);
      if (nextRound) playGreekAudio(nextRound.word.id);
      return;
    }

    const timeSpentSecs = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    const accuracy = rounds.length > 0 ? firstTryCorrect / rounds.length : 1;
    const { stars, score } = calculateMiniGameStars(accuracy, hintsUsed);

    const result: MiniGameResult = {
      gameType: 'letter_builder',
      levelId,
      starsEarned: stars,
      score,
      accuracy,
      timeSpentSecs,
      hintsUsed,
      attempts,
      souvenir:
        stars === 3
          ? { type: 'olympus_scroll', labelEl: 'Πάπυρος Σοφίας', labelEn: 'Scroll of Wisdom' }
          : undefined,
    };

    playGreekAudio('ui_telos_paichnidiou');
    setCompletedResult(result);
    onComplete(result);
  };

  const autoAdvanceSeconds = useAutoAdvanceCountdown(roundSolved, handleNextOrFinish, 5);

  if (completedResult) {
    const nextLevel = gameLevel < 3 ? ((gameLevel + 1) as MiniGameLevel) : null;
    return (
      <MiniGameCompleteCard
        titleEl="Φτιάξε τη Λέξη"
        titleEn="Greek Letter Builder"
        result={completedResult}
        statLabel={`${firstTryCorrect}/${rounds.length} Words`}
        levelBadge={`${levelMeta.labelEl} • ${levelMeta.shortEn}`}
        onNextLevel={nextLevel ? () => resetForLevel(nextLevel) : undefined}
        nextLevelLabel={
          nextLevel
            ? `Επόμενο Επίπεδο (${MINI_GAME_LEVEL_META[nextLevel].shortEn}) • Level ${nextLevel}`
            : undefined
        }
        onPlayAgain={() => resetForLevel(gameLevel)}
        onExit={onExit}
        exitLabel={exitLabel}
      />
    );
  }

  if (!round) return null;

  return (
    <MythCard className="p-3 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className="flex items-center gap-1.5"
            aria-label={`Word ${roundIndex + 1} of ${rounds.length}`}
          >
            {rounds.map((r, idx) => {
              const isDone = idx < roundIndex || (idx === roundIndex && roundSolved);
              const isCurrent = idx === roundIndex && !roundSolved;
              return (
                <span
                  key={r.word.id + idx}
                  className={`h-3 rounded-full transition-all sm:h-3.5 ${
                    isCurrent
                      ? 'w-6 bg-aegean-cobalt sm:w-7'
                      : isDone
                        ? 'w-3 border border-olympus-gold-border bg-olympus-gold sm:w-3.5'
                        : 'w-3 bg-aegean-border sm:w-3.5'
                  }`}
                />
              );
            })}
          </div>
          <span className="text-[13px] font-black text-aegean-navy tabular-nums sm:text-[13.5px]">
            {roundIndex + 1} / {rounds.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <MiniGameLevelSelector gameLevel={gameLevel} onSelectLevel={resetForLevel} />

          <MythBadge tone={streak > 0 ? 'gold' : 'cobalt'} className="tabular-nums">
            <Flame className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
            Σερί • Streak: {streak}
          </MythBadge>
        </div>
      </div>

      <LetterBuilderBoard
        round={round}
        themeKey={themeKey}
        levelLabelEn={levelMeta.labelEn}
        slots={slots}
        usedTileIds={usedTileIds}
        inFlightSlotIndices={inFlightSlotIndices}
        hasActiveFlights={flyingLetters.length > 0}
        activeDrag={activeDrag}
        roundSolved={roundSolved}
        roundMismatch={roundMismatch}
        onTilePointerDown={startTilePointerDown}
        onSlotPointerDown={startSlotPointerDown}
        onClear={handleClear}
        onHint={handleHint}
        onRegisterSlotBoxRef={(el) => {
          slotBoxRef.current = el;
        }}
        onRegisterSlotRef={(idx, el) => {
          slotRefs.current[idx] = el;
        }}
        onRegisterTileRef={(tileId, el) => {
          tileRefs.current.set(tileId, el);
        }}
      />

      <FlyingLetterOverlay flyingLetters={flyingLetters} />

      <div
        role="status"
        aria-live="polite"
        className={`mt-3 flex min-h-[50px] flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-1.5 transition-colors sm:flex-nowrap sm:px-4 [@media(max-height:500px)]:mt-2.5 [@media(max-height:500px)]:min-h-[44px] ${
          roundSolved
            ? 'border-olive-green bg-olive-tint'
            : roundMismatch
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
              onClick={handleNextOrFinish}
            >
              {isLastRound ? 'Δες Αστέρια • Finish' : 'Επόμενη Λέξη • Next Word'}
              {autoAdvanceSeconds !== null && autoAdvanceSeconds > 0
                ? ` (${autoAdvanceSeconds}s)`
                : ''}
            </MythButton>
          </>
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
    </MythCard>
  );
}
