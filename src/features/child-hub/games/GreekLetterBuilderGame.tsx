import { useEffect, useMemo, useRef, useState } from 'react';
import { Flame } from 'lucide-react';
import { MythBadge, MythCard } from '../../../components/ui/MythPrimitives';
import type { VocabThemeKey } from '../../../core/islandQuests';
import {
  buildLetterBuilderRounds,
  calculateMiniGameStars,
  formatGreekWordWithArticle,
  getTonosTargetIndex,
  MINI_GAME_LEVEL_META,
  type LetterTile,
  type MiniGameLevel,
} from '../../../core/miniGamesEngine';
import type { MiniGameResult, VocabularyWord } from '../../../core/types';
import {
  pickHintAudioId,
  pickPraiseAudioId,
  pickStreakAudioId,
  pickTryAgainAudioId,
  playGreekAudio,
  playGreekAudioSequence,
  playGreekLetterAudio,
  playTactileSfx,
  stopGreekAudio,
} from '../../../services/mythAudio';
import { showToast } from '../../../store/useToastStore';
import { FlyingLetterOverlay, useFlyingLetters } from './FlyingLetterOverlay';
import {
  getTileVariantClass,
  LetterBuilderBoard,
  LetterBuilderStatusBanner,
} from './LetterBuilderBoard';
import { MiniGameCompleteCard } from './MiniGameCompleteCard';
import { MiniGameLevelSelector } from './MiniGameLevelSelector';
import { useAutoAdvanceCountdown } from './useAutoAdvanceCountdown';
import { useLetterDragAndDrop } from './useLetterDragAndDrop';

interface GreekLetterBuilderGameProps {
  words: readonly VocabularyWord[];
  themeKey?: VocabThemeKey;
  levelId?: string;
  requireTonos?: boolean;
  onComplete: (result: MiniGameResult) => void;
  onExit?: () => void;
  exitLabel?: string;
}

export function GreekLetterBuilderGame({
  words,
  themeKey,
  levelId,
  requireTonos = false,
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
  const [celebrationAudioDone, setCelebrationAudioDone] = useState(false);
  const [awaitingTonos, setAwaitingTonos] = useState(false);
  const [tonosPlacedIdx, setTonosPlacedIdx] = useState<number | null>(null);
  const [roundMismatch, setRoundMismatch] = useState(false);
  const [mismatchCount, setMismatchCount] = useState(0);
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

  const { flyingLetters, inFlightTileIds, inFlightSlotIndices, startLetterFlight, clearInFlightAnimations } =
    useFlyingLetters();

  useEffect(() => { slotsRef.current = slots; }, [slots]);
  useEffect(() => { startTimeRef.current = Date.now(); }, []);

  const round = rounds[roundIndex];
  const roundWordId = round?.word.id;
  const isLastRound = roundIndex >= rounds.length - 1;
  const levelMeta = MINI_GAME_LEVEL_META[gameLevel];

  useEffect(() => {
    if (completedResult || !roundWordId) return;
    playGreekAudio(roundWordId);
    return () => {
      stopGreekAudio();
    };
  }, [roundWordId, roundIndex, seed, gameLevel, completedResult]);

  const usedTileIds = useMemo(() => {
    const ids = new Set<string>(inFlightTileIds);
    for (const item of slots) {
      if (item) ids.add(item.tileId);
    }
    return ids;
  }, [slots, inFlightTileIds]);

  const markRoundSolved = (initialDelayMs = 0) => {
    if (!round) return;
    const nextStreak = !roundHadMistake ? streak + 1 : streak;
    const praiseId = !roundHadMistake && nextStreak >= 3 ? pickStreakAudioId() : pickPraiseAudioId();
    setAwaitingTonos(false);
    setRoundSolved(true);
    setCelebrationAudioDone(false);
    setRoundMismatch(false);
    if (!roundHadMistake) {
      setFirstTryCorrect((prev) => prev + 1);
      setStreak(nextStreak);
    }
    playGreekAudioSequence([praiseId, round.word.id], {
      initialDelayMs,
      onComplete: () => setCelebrationAudioDone(true),
    });
    const displayGreek = formatGreekWordWithArticle(round.word.id, round.word.wordEl);
    showToast({
      message: 'Μπράβο! +1 ★',
      subMessage: `«${displayGreek}» (${round.word.wordEn})`,
      tone: 'olive',
    });
  };

  const evaluateCompletedSlots = (nextSlots: (LetterTile | null)[]) => {
    if (!round || nextSlots.some((s) => s === null)) return;
    setAttempts((prev) => prev + 1);
    const built = nextSlots.map((s) => s?.letter ?? '').join('');
    const target = round.targetLetters.join('');

    if (built === target) {
      const tonosIdx = requireTonos ? getTonosTargetIndex(round.word.wordEl) : null;
      if (tonosIdx !== null) {
        setAwaitingTonos(true);
        setRoundMismatch(false);
        playTactileSfx('sparkle');
        playGreekAudioSequence(['ui_tonos_prompt', round.word.id], { initialDelayMs: 320 });
      } else {
        markRoundSolved(320);
      }
    } else {
      playGreekAudioSequence([pickTryAgainAudioId(), round.word.id], { initialDelayMs: 320 });
      setRoundMismatch(true);
      setMismatchCount((prev) => prev + 1);
      setRoundHadMistake(true);
      setStreak(0);
    }
  };

  const handleTonosTap = (slotIdx: number) => {
    if (!round || !awaitingTonos) return;
    const tonosIdx = getTonosTargetIndex(round.word.wordEl);
    if (slotIdx === tonosIdx) {
      setTonosPlacedIdx(slotIdx);
      markRoundSolved(0);
    } else {
      setAttempts((prev) => prev + 1);
      setRoundHadMistake(true);
      setStreak(0);
      playGreekAudioSequence([pickTryAgainAudioId(), round.word.id]);
    }
  };

  const resetRoundFlags = () => {
    setRoundSolved(false);
    setCelebrationAudioDone(false);
    setAwaitingTonos(false);
    setTonosPlacedIdx(null);
    setRoundMismatch(false);
    setMismatchCount(0);
    setRoundHadMistake(false);
  };

  const launchLetterToSlot = (
    tile: LetterTile,
    targetSlotIdx: number,
    variantClass: string,
    withSparkle: boolean,
    baseSlotsOverride?: (LetterTile | null)[],
  ) => {
    if (withSparkle) {
      playTactileSfx('sparkle');
      playGreekAudio(pickHintAudioId());
    } else {
      playGreekLetterAudio(tile.letter);
    }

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
      disabled: roundSolved || awaitingTonos,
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
    launchLetterToSlot(candidateTile, targetIdx, getTileVariantClass(candidateIdx), true, nextSlots);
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
    resetRoundFlags();
    setAttempts(0);
    setFirstTryCorrect(0);
    setHintsUsed(0);
    setStreak(0);
    setCompletedResult(null);
    startTimeRef.current = Date.now();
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
      resetRoundFlags();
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

  const autoAdvanceSeconds = useAutoAdvanceCountdown(roundSolved && celebrationAudioDone, handleNextOrFinish, 4);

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
        awaitingTonos={awaitingTonos}
        tonosPlacedIdx={tonosPlacedIdx}
        roundSolved={roundSolved}
        roundMismatch={roundMismatch}
        mismatchCount={mismatchCount}
        onTilePointerDown={startTilePointerDown}
        onSlotPointerDown={startSlotPointerDown}
        onTonosTap={handleTonosTap}
        onClear={handleClear}
        onHint={handleHint}
        onRegisterSlotBoxRef={(el) => { slotBoxRef.current = el; }}
        onRegisterSlotRef={(idx, el) => { slotRefs.current[idx] = el; }}
        onRegisterTileRef={(tileId, el) => { tileRefs.current.set(tileId, el); }}
      />

      <FlyingLetterOverlay flyingLetters={flyingLetters} />

      <LetterBuilderStatusBanner
        round={round}
        roundSolved={roundSolved}
        awaitingTonos={awaitingTonos}
        roundMismatch={roundMismatch}
        isLastRound={isLastRound}
        autoAdvanceSeconds={autoAdvanceSeconds}
        onNextOrFinish={handleNextOrFinish}
      />
    </MythCard>
  );
}
