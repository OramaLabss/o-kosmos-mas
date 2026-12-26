import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Eraser, Flame, HelpCircle, Volume2 } from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../../components/ui/MythPrimitives';
import type { VocabThemeKey } from '../../../core/islandQuests';
import {
  buildLetterBuilderRounds,
  calculateMiniGameStars,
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
import { MemoryCardVisual } from './MemoryCardVisual';
import { MiniGameCompleteCard } from './MiniGameCompleteCard';

interface GreekLetterBuilderGameProps {
  words: readonly VocabularyWord[];
  themeKey?: VocabThemeKey;
  levelId?: string;
  onComplete: (result: MiniGameResult) => void;
  onExit?: () => void;
  exitLabel?: string;
}

interface FlyingLetter {
  id: string;
  tile: LetterTile;
  targetSlotIdx: number;
  variantClass: string;
  fromX: number;
  fromY: number;
  fromW: number;
  fromH: number;
  toX: number;
  toY: number;
  toW: number;
  toH: number;
  launched: boolean;
}

const LETTER_FLIGHT_DURATION_MS = 1000;
const LEVELS: readonly MiniGameLevel[] = [1, 2, 3];

function getSlotSizeClasses(wordLength: number): string {
  if (wordLength <= 5) {
    return 'h-12 w-12 rounded-2xl text-xl sm:h-16 sm:w-16 sm:rounded-[18px] sm:text-3xl';
  }
  if (wordLength <= 7) {
    return 'h-11 w-11 rounded-xl text-lg sm:h-14 sm:w-14 sm:rounded-2xl sm:text-2xl';
  }
  return 'flex-1 max-w-[56px] min-w-0 aspect-square rounded-xl text-[clamp(0.95rem,2.6vw,1.5rem)] sm:rounded-2xl';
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
  const [flyingLetters, setFlyingLetters] = useState<FlyingLetter[]>([]);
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
  const flightTimersRef = useRef<number[]>([]);
  const flightRafsRef = useRef<number[]>([]);

  useEffect(() => {
    slotsRef.current = slots;
  }, [slots]);

  useEffect(() => {
    startTimeRef.current = Date.now();
  }, []);

  const clearInFlightAnimations = () => {
    for (const id of flightTimersRef.current) {
      window.clearTimeout(id);
    }
    flightTimersRef.current = [];
    for (const id of flightRafsRef.current) {
      window.cancelAnimationFrame(id);
    }
    flightRafsRef.current = [];
    setFlyingLetters([]);
  };

  useEffect(() => {
    return () => clearInFlightAnimations();
  }, []);

  const round = rounds[roundIndex];
  const isLastRound = roundIndex >= rounds.length - 1;
  const levelMeta = MINI_GAME_LEVEL_META[gameLevel];

  const inFlightTileIds = useMemo(
    () => new Set(flyingLetters.map((f) => f.tile.tileId)),
    [flyingLetters],
  );
  const inFlightSlotIndices = useMemo(
    () => new Set(flyingLetters.map((f) => f.targetSlotIdx)),
    [flyingLetters],
  );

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
      showToast({
        message: 'Μπράβο! +1 ★',
        subMessage: `«${round.word.wordEl}» (${round.word.wordEn})`,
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
    playSound: 'letter' | 'sparkle',
    baseSlotsOverride?: (LetterTile | null)[],
  ) => {
    if (playSound === 'letter') {
      playGreekLetterAudio(tile.letter);
    } else {
      playGreekLetterAudio(tile.letter);
      playTactileSfx('sparkle');
    }

    if (baseSlotsOverride) {
      slotsRef.current = baseSlotsOverride;
      setSlots(baseSlotsOverride);
    }

    setRoundMismatch(false);

    const sourceEl = tileRefs.current.get(tile.tileId);
    const targetEl = slotRefs.current[targetSlotIdx];
    const sourceRect = sourceEl?.getBoundingClientRect();
    const targetRect = targetEl?.getBoundingClientRect();

    const hasMeasurableGeometry =
      Boolean(sourceRect && targetRect) &&
      (sourceRect!.width > 0 || targetRect!.width > 0);

    const flightId = `${tile.tileId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    if (hasMeasurableGeometry && sourceRect && targetRect) {
      const flight: FlyingLetter = {
        id: flightId,
        tile,
        targetSlotIdx,
        variantClass,
        fromX: sourceRect.left,
        fromY: sourceRect.top,
        fromW: sourceRect.width,
        fromH: sourceRect.height,
        toX: targetRect.left,
        toY: targetRect.top,
        toW: targetRect.width,
        toH: targetRect.height,
        launched: false,
      };
      setFlyingLetters((prev) => [...prev, flight]);

      const raf1 = window.requestAnimationFrame(() => {
        const raf2 = window.requestAnimationFrame(() => {
          setFlyingLetters((prev) =>
            prev.map((item) => (item.id === flightId ? { ...item, launched: true } : item)),
          );
        });
        flightRafsRef.current.push(raf2);
      });
      flightRafsRef.current.push(raf1);
    } else {
      // Fallback for non-layout test environments (e.g. jsdom) while preserving the 1s timing contract
      setFlyingLetters((prev) => [
        ...prev,
        {
          id: flightId,
          tile,
          targetSlotIdx,
          variantClass,
          fromX: 0,
          fromY: 0,
          fromW: 48,
          fromH: 48,
          toX: 0,
          toY: 0,
          toW: 48,
          toH: 48,
          launched: true,
        },
      ]);
    }

    const landTimer = window.setTimeout(() => {
      setFlyingLetters((prev) => prev.filter((item) => item.id !== flightId));
      const nextSlots = [...slotsRef.current];
      nextSlots[targetSlotIdx] = tile;
      slotsRef.current = nextSlots;
      setSlots(nextSlots);
      playTactileSfx('pop');
      evaluateCompletedSlots(nextSlots);
    }, LETTER_FLIGHT_DURATION_MS);

    flightTimersRef.current.push(landTimer);
  };

  const handleTileTap = (tile: LetterTile, tileIdx: number) => {
    if (!round || roundSolved || usedTileIds.has(tile.tileId)) return;
    const emptyIdx = slots.findIndex(
      (s, idx) => s === null && !inFlightSlotIndices.has(idx),
    );
    if (emptyIdx === -1) return;

    const variantClass =
      tileIdx % 3 === 0
        ? 'myth-btn-cobalt'
        : tileIdx % 3 === 1
          ? 'myth-btn-gold'
          : 'myth-btn-white';

    launchLetterToSlot(tile, emptyIdx, variantClass, 'letter');
  };

  const handleSlotTap = (slotIdx: number) => {
    if (roundSolved || !slots[slotIdx] || inFlightSlotIndices.has(slotIdx)) return;
    playTactileSfx('pop');
    const nextSlots = [...slots];
    nextSlots[slotIdx] = null;
    slotsRef.current = nextSlots;
    setSlots(nextSlots);
    setRoundMismatch(false);
  };

  const handleClear = () => {
    if (!round || roundSolved) return;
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
      (expected, idx) =>
        slots[idx]?.letter !== expected && !inFlightSlotIndices.has(idx),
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
          s !== null &&
          s.letter === neededLetter &&
          round.targetLetters[idx] !== neededLetter,
      );
      if (wrongHolderIdx !== -1) {
        candidateTile = nextSlots[wrongHolderIdx] ?? undefined;
        nextSlots[wrongHolderIdx] = null;
        candidateIdx = round.tiles.findIndex((t) => t.tileId === candidateTile?.tileId);
      }
    }
    if (!candidateTile) return;

    const variantClass =
      candidateIdx % 3 === 0
        ? 'myth-btn-cobalt'
        : candidateIdx % 3 === 1
          ? 'myth-btn-gold'
          : 'myth-btn-white';

    setHintsUsed((prev) => prev + 1);
    launchLetterToSlot(candidateTile, targetIdx, variantClass, 'sparkle', nextSlots);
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
    if (nextRounds[0]) {
      playGreekAudio(nextRounds[0].word.id);
    }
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
      if (nextRound) {
        playGreekAudio(nextRound.word.id);
      }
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

  const slotSizeClasses = getSlotSizeClasses(round.targetLetters.length);
  const slotGapClass =
    round.targetLetters.length >= 8 ? 'gap-1 sm:gap-2' : 'gap-1.5 sm:gap-2.5';

  return (
    <MythCard className="p-3 sm:p-5">
      {/* Progress Dots + Level Selector + Streak */}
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
          {/* Progressive Difficulty Level Switcher */}
          <div
            className="inline-flex items-center gap-1 rounded-full border-2 border-aegean-border bg-aegean-mist p-0.5"
            role="group"
            aria-label="Difficulty level"
          >
            {LEVELS.map((lvl) => {
              const meta = MINI_GAME_LEVEL_META[lvl];
              const isActive = lvl === gameLevel;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    if (lvl !== gameLevel) {
                      playTactileSfx('pop');
                      resetForLevel(lvl);
                    }
                  }}
                  aria-pressed={isActive}
                  className={`rounded-full px-2.5 py-1 text-[11.5px] font-black transition-colors sm:px-3 sm:text-[12px] ${
                    isActive
                      ? 'bg-aegean-cobalt text-cycladic-white'
                      : 'text-aegean-navy-muted hover:text-aegean-navy'
                  }`}
                >
                  {meta.shortEl} • {meta.shortEn}
                </button>
              );
            })}
          </div>

          <MythBadge tone={streak > 0 ? 'gold' : 'cobalt'} className="tabular-nums">
            <Flame className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
            Σερί • Streak: {streak}
          </MythBadge>
        </div>
      </div>

      {/* Wide Single-Column Word Builder Stage so every Greek word fits on ONE clean line */}
      <div className="mt-3 flex flex-col gap-3.5">
        {/* Top Word Clue Banner: Illustration + Meaning + Listen Button */}
        <div className="flex flex-col gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <MemoryCardVisual word={round.word} themeKey={themeKey} size="clue" />
            <div className="min-w-0">
              <div className="text-[11.5px] font-extrabold uppercase tracking-wide text-aegean-cobalt sm:text-[12.5px]">
                Φτιάξε τη Λέξη • {levelMeta.labelEn}
              </div>
              <div className="mt-0.5 truncate text-[22px] font-black leading-tight text-aegean-navy sm:text-[26px]">
                {round.word.wordEn}
              </div>
              {round.word.phonetic ? (
                <div className="mt-0.5 text-[13px] font-bold text-aegean-navy-muted sm:text-[14px]">
                  Ήχος • Sound:{' '}
                  <span className="italic text-aegean-cobalt">{round.word.phonetic}</span>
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

        {/* Full-Width Single-Line Word Slots Box */}
        <div className="flex w-full flex-col items-center rounded-2xl border-2 border-aegean-border/80 bg-cycladic-white px-2.5 py-4 sm:px-6 sm:py-5">
          <div
            className={`flex w-full flex-nowrap items-center justify-center ${slotGapClass}`}
            aria-label="Word letter slots"
          >
            {slots.map((placed, idx) => {
              const isFilled = placed !== null;
              const isIncoming = inFlightSlotIndices.has(idx);
              return (
                <button
                  key={`slot-${idx}`}
                  ref={(el) => {
                    slotRefs.current[idx] = el;
                  }}
                  type="button"
                  disabled={!isFilled || roundSolved || isIncoming}
                  onClick={() => handleSlotTap(idx)}
                  aria-label={
                    isFilled
                      ? `Slot ${idx + 1}: ${placed.letter}. Tap to remove`
                      : `Slot ${idx + 1}: empty`
                  }
                  className={`flex shrink-0 items-center justify-center border-[2.5px] font-black transition-colors ${slotSizeClasses} ${
                    roundSolved
                      ? 'border-olympus-gold-border bg-olympus-gold text-aegean-navy shadow-none'
                      : isFilled
                        ? roundMismatch
                          ? 'myth-tactile border-terracotta bg-olympus-cream text-aegean-navy shadow-[0_4px_0_#B45309]'
                          : 'myth-tactile myth-btn-white'
                        : isIncoming
                          ? 'border-dashed border-aegean-cobalt bg-aegean-sky-soft text-aegean-cobalt shadow-none'
                          : 'border-dashed border-aegean-cobalt/50 bg-aegean-mist text-aegean-navy-muted shadow-none'
                  }`}
                >
                  {placed ? placed.letter : '_'}
                </button>
              );
            })}
          </div>

          {/* Action Controls: Clear + Owl Hint */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <MythButton
              variant="white"
              size="sm"
              disabled={
                roundSolved ||
                (slots.every((s) => s === null) && flyingLetters.length === 0)
              }
              className="min-h-[44px]"
              icon={<Eraser className="h-4 w-4 stroke-[2.5]" />}
              onClick={handleClear}
            >
              Καθάρισε • Clear
            </MythButton>
            <MythButton
              variant="gold"
              size="sm"
              disabled={roundSolved}
              className="min-h-[44px]"
              icon={<HelpCircle className="h-4 w-4 stroke-[2.5]" />}
              onClick={handleHint}
            >
              Βοήθεια • Hint
            </MythButton>
          </div>
        </div>

        {/* Full-Width Chunky Tappable Greek Letter Tiles */}
        <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-3.5 sm:p-4">
          <div className="mb-2.5 text-center text-[12px] font-extrabold text-aegean-navy-muted sm:text-[13px]">
            Πάτα τα ελληνικά γράμματα για να ακούσεις τον ήχο τους • Tap a letter to hear its sound
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            {round.tiles.map((tile, idx) => {
              const isUsed = usedTileIds.has(tile.tileId);
              const variantClass =
                idx % 3 === 0
                  ? 'myth-btn-cobalt'
                  : idx % 3 === 1
                    ? 'myth-btn-gold'
                    : 'myth-btn-white';

              return (
                <button
                  key={tile.tileId}
                  ref={(el) => {
                    tileRefs.current.set(tile.tileId, el);
                  }}
                  type="button"
                  disabled={isUsed || roundSolved}
                  onClick={() => handleTileTap(tile, idx)}
                  aria-label={`Letter ${tile.letter}`}
                  className={`flex h-12 min-w-[48px] items-center justify-center rounded-2xl px-3 text-xl font-black sm:h-14 sm:min-w-[56px] sm:rounded-[16px] sm:px-3.5 sm:text-2xl ${
                    isUsed || roundSolved
                      ? 'myth-locked-flat opacity-35'
                      : `myth-tactile ${variantClass}`
                  }`}
                >
                  {tile.letter}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 1-Second Flying Letter Overlay */}
      {flyingLetters.map((flight) => {
        const dx = flight.launched ? flight.toX - flight.fromX : 0;
        const dy = flight.launched ? flight.toY - flight.fromY : 0;
        return (
          <div
            key={flight.id}
            aria-hidden="true"
            data-testid="flying-letter-tile"
            style={{
              position: 'fixed',
              left: `${flight.fromX}px`,
              top: `${flight.fromY}px`,
              width: `${flight.launched ? flight.toW : flight.fromW}px`,
              height: `${flight.launched ? flight.toH : flight.fromH}px`,
              transform: `translate3d(${dx}px, ${dy}px, 0) scale(${flight.launched ? 1 : 1.08})`,
              transition: `transform ${LETTER_FLIGHT_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), width ${LETTER_FLIGHT_DURATION_MS}ms ease, height ${LETTER_FLIGHT_DURATION_MS}ms ease`,
              zIndex: 60,
              pointerEvents: 'none',
            }}
            className={`flex items-center justify-center rounded-2xl text-xl font-black shadow-lg sm:text-2xl ${flight.variantClass}`}
          >
            {flight.tile.letter}
          </div>
        );
      })}

      {/* Reserved Fixed-Height Feedback Strip (0px layout shift) */}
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
                Μπράβο! «{round.word.wordEl}» = {round.word.wordEn}
              </span>
            </div>
            <MythButton
              variant="olive"
              size="sm"
              className="min-h-[44px] shrink-0"
              icon={<ArrowRight className="h-4 w-4 stroke-[2.6]" />}
              onClick={handleNextOrFinish}
            >
              {isLastRound ? 'Δες Αστέρια • Finish' : 'Επόμενη Λέξη • Next Word'}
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
              Αθηνά • Owl Hint: Σχεδόν έτοιμο! Πάτα ένα γράμμα από πάνω για αλλαγή ή Καθάρισε.
            </span>
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-2 text-[13px] font-bold text-aegean-navy-muted sm:text-[13.5px]">
            <Volume2 className="h-4 w-4 shrink-0 text-aegean-cobalt" aria-hidden="true" />
            <span>Πάτα γράμματα για να σχηματίσεις τη λέξη • Tap tiles in order!</span>
          </div>
        )}
      </div>
    </MythCard>
  );
}
