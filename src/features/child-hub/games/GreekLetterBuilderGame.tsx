import { useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Eraser, Flame, HelpCircle, Volume2 } from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../../components/ui/MythPrimitives';
import {
  buildLetterBuilderRounds,
  calculateMiniGameStars,
  type LetterTile,
} from '../../../core/miniGamesEngine';
import type { MiniGameResult, VocabularyWord } from '../../../core/types';
import { playGreekAudio, playTactileSfx } from '../../../services/mythAudio';
import { showToast } from '../../../store/useToastStore';
import { MiniGameCompleteCard } from './MiniGameCompleteCard';

interface GreekLetterBuilderGameProps {
  words: readonly VocabularyWord[];
  levelId?: string;
  onComplete: (result: MiniGameResult) => void;
}

export function GreekLetterBuilderGame({ words, levelId, onComplete }: GreekLetterBuilderGameProps) {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1);
  const rounds = useMemo(() => buildLetterBuilderRounds(words, 5, seed), [words, seed]);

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

  const startTimeRef = useRef<number>(Date.now());
  const round = rounds[roundIndex];
  const isLastRound = roundIndex >= rounds.length - 1;

  const usedTileIds = useMemo(() => {
    const ids = new Set<string>();
    for (const item of slots) {
      if (item) ids.add(item.tileId);
    }
    return ids;
  }, [slots]);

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

  const handleTileTap = (tile: LetterTile) => {
    if (!round || roundSolved || usedTileIds.has(tile.tileId)) return;
    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;

    playTactileSfx('pop');
    const nextSlots = [...slots];
    nextSlots[emptyIdx] = tile;
    setSlots(nextSlots);
    setRoundMismatch(false);
    evaluateCompletedSlots(nextSlots);
  };

  const handleSlotTap = (slotIdx: number) => {
    if (roundSolved || !slots[slotIdx]) return;
    playTactileSfx('pop');
    const nextSlots = [...slots];
    nextSlots[slotIdx] = null;
    setSlots(nextSlots);
    setRoundMismatch(false);
  };

  const handleClear = () => {
    if (!round || roundSolved) return;
    playTactileSfx('pop');
    setSlots(Array(round.targetLetters.length).fill(null));
    setRoundMismatch(false);
  };

  const handleHint = () => {
    if (!round || roundSolved) return;
    // Find first slot that doesn't already hold the right letter
    const targetIdx = round.targetLetters.findIndex(
      (expected, idx) => slots[idx]?.letter !== expected,
    );
    if (targetIdx === -1) return;

    const neededLetter = round.targetLetters[targetIdx];
    const nextSlots = [...slots];

    // Prefer an unused tile with the needed letter; if all matching tiles sit in wrong slots, free one
    let candidateTile = round.tiles.find(
      (t) => t.letter === neededLetter && !usedTileIds.has(t.tileId),
    );
    if (!candidateTile) {
      const wrongHolderIdx = nextSlots.findIndex(
        (s, idx) => s !== null && s.letter === neededLetter && round.targetLetters[idx] !== neededLetter,
      );
      if (wrongHolderIdx !== -1) {
        candidateTile = nextSlots[wrongHolderIdx] ?? undefined;
        nextSlots[wrongHolderIdx] = null;
      }
    }
    if (!candidateTile) return;

    playTactileSfx('sparkle');
    nextSlots[targetIdx] = candidateTile;
    setSlots(nextSlots);
    setHintsUsed((prev) => prev + 1);
    setRoundMismatch(false);
    evaluateCompletedSlots(nextSlots);
  };

  const handleNextOrFinish = () => {
    if (!round) return;
    if (!isLastRound) {
      const nextIdx = roundIndex + 1;
      const nextRound = rounds[nextIdx];
      setRoundIndex(nextIdx);
      setSlots(nextRound ? Array(nextRound.targetLetters.length).fill(null) : []);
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

  const handlePlayAgain = () => {
    const nextSeed = Math.floor(Math.random() * 1_000_000) + 1;
    const nextRounds = buildLetterBuilderRounds(words, 5, nextSeed);
    setSeed(nextSeed);
    setRoundIndex(0);
    setSlots(nextRounds[0] ? Array(nextRounds[0].targetLetters.length).fill(null) : []);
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

  if (completedResult) {
    return (
      <MiniGameCompleteCard
        titleEl="Φτιάξε τη Λέξη"
        titleEn="Greek Letter Builder"
        result={completedResult}
        statLabel={`${firstTryCorrect}/${rounds.length} Words`}
        onPlayAgain={handlePlayAgain}
      />
    );
  }

  if (!round) return null;

  return (
    <MythCard className="p-4 sm:p-6">
      {/* Progress Dots + Streak */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" aria-label={`Word ${roundIndex + 1} of ${rounds.length}`}>
            {rounds.map((r, idx) => {
              const isDone = idx < roundIndex || (idx === roundIndex && roundSolved);
              const isCurrent = idx === roundIndex && !roundSolved;
              return (
                <span
                  key={r.word.id + idx}
                  className={`h-3.5 rounded-full transition-all ${
                    isCurrent
                      ? 'w-7 bg-aegean-cobalt'
                      : isDone
                        ? 'w-3.5 bg-olympus-gold border border-olympus-gold-border'
                        : 'w-3.5 bg-aegean-border'
                  }`}
                />
              );
            })}
          </div>
          <span className="text-[13.5px] font-black text-aegean-navy tabular-nums">
            {roundIndex + 1} / {rounds.length}
          </span>
        </div>

        <MythBadge tone={streak > 0 ? 'gold' : 'cobalt'} className="tabular-nums">
          <Flame className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
          Σερί • Streak: {streak}
        </MythBadge>
      </div>

      {/* Top Target Word Illustration + Meaning + Cobalt Speaker */}
      <div className="mt-4 flex flex-col items-center justify-between gap-4 rounded-2xl border-2 border-aegean-border bg-aegean-mist p-4 sm:flex-row">
        <div className="flex items-center gap-4">
          <img
            src={round.word.imageUrl ?? '/images/mythiko/temple_crest.png'}
            alt={round.word.wordEn}
            className="h-20 w-20 shrink-0 rounded-2xl border-2 border-aegean-border bg-olympus-cream object-cover sm:h-24 sm:w-24"
            draggable={false}
          />
          <div>
            <div className="text-[12.5px] font-extrabold uppercase tracking-wide text-aegean-cobalt">
              Φτιάξε τη Λέξη • Build the Greek Word
            </div>
            <div className="mt-0.5 text-[22px] font-black leading-tight text-aegean-navy sm:text-[26px]">
              {round.word.wordEn}
            </div>
            {round.word.phonetic ? (
              <div className="mt-0.5 text-[14px] font-bold text-aegean-navy-muted">
                Ήχος • Sound: <span className="italic text-aegean-cobalt">{round.word.phonetic}</span>
              </div>
            ) : null}
          </div>
        </div>

        <MythButton
          variant="cobalt"
          size="kid"
          audioId={round.word.id}
          icon={<Volume2 className="h-6 w-6 stroke-[2.6]" />}
          className="w-full shrink-0 sm:w-auto"
        >
          Άκουσε • Listen
        </MythButton>
      </div>

      {/* Middle: Chunky Greek Letter Slots */}
      <div className="mt-5 flex flex-col items-center">
        <div
          className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3"
          aria-label="Word letter slots"
        >
          {slots.map((placed, idx) => {
            const isFilled = placed !== null;
            return (
              <button
                key={`slot-${idx}`}
                type="button"
                disabled={!isFilled || roundSolved}
                onClick={() => handleSlotTap(idx)}
                aria-label={
                  isFilled
                    ? `Slot ${idx + 1}: ${placed.letter}. Tap to remove`
                    : `Slot ${idx + 1}: empty`
                }
                className={`flex h-14 w-13 items-center justify-center rounded-[16px] border-[2.5px] text-[24px] font-black sm:h-16 sm:w-15 sm:text-[26px] ${
                  roundSolved
                    ? 'border-olympus-gold-border bg-olympus-gold text-aegean-navy shadow-none'
                    : isFilled
                      ? roundMismatch
                        ? 'myth-tactile border-terracotta bg-olympus-cream text-aegean-navy shadow-[0_4px_0_#B45309]'
                        : 'myth-tactile myth-btn-white'
                      : 'border-dashed border-aegean-cobalt/50 bg-aegean-mist text-aegean-navy-muted shadow-none'
                }`}
              >
                {placed ? placed.letter : '_'}
              </button>
            );
          })}
        </div>

        {/* Action Controls: Clear + Owl Hint */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <MythButton
            variant="white"
            size="sm"
            disabled={roundSolved || slots.every((s) => s === null)}
            icon={<Eraser className="h-4 w-4 stroke-[2.5]" />}
            onClick={handleClear}
          >
            Καθάρισε • Clear
          </MythButton>
          <MythButton
            variant="gold"
            size="sm"
            disabled={roundSolved}
            icon={<HelpCircle className="h-4 w-4 stroke-[2.5]" />}
            onClick={handleHint}
          >
            Βοήθεια • Hint
          </MythButton>
        </div>
      </div>

      {/* Bottom: Chunky Tappable Greek Letter Tiles */}
      <div className="mt-5 rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-4">
        <div className="mb-2.5 text-center text-[13px] font-extrabold text-aegean-navy-muted">
          Πάτα τα ελληνικά γράμματα • Tap Greek letter tiles to fill the word
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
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
                type="button"
                disabled={isUsed || roundSolved}
                onClick={() => handleTileTap(tile)}
                aria-label={`Letter ${tile.letter}`}
                className={`flex h-14 min-w-[56px] items-center justify-center rounded-[18px] px-3 text-[22px] font-black ${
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

      {/* Reserved Fixed-Height Feedback Strip (0px layout shift) */}
      <div
        role="status"
        aria-live="polite"
        className={`mt-4 flex min-h-[52px] flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 px-4 py-1.5 transition-colors sm:flex-nowrap ${
          roundSolved
            ? 'border-olive-green bg-olive-tint'
            : roundMismatch
              ? 'border-olympus-gold-border bg-olympus-cream'
              : 'border-aegean-border/70 bg-aegean-mist/70'
        }`}
      >
        {roundSolved ? (
          <>
            <div className="flex min-w-0 flex-1 items-center gap-2 text-[14.5px] font-black text-aegean-navy">
              <CheckCircle2 className="h-5 w-5 shrink-0 stroke-[2.6] text-olive-green" aria-hidden="true" />
              <span className="truncate">
                Μπράβο! «{round.word.wordEl}» = {round.word.wordEn}
              </span>
            </div>
            <MythButton
              variant="olive"
              size="sm"
              className="shrink-0"
              icon={<ArrowRight className="h-4 w-4 stroke-[2.6]" />}
              onClick={handleNextOrFinish}
            >
              {isLastRound ? 'Δες Αστέρια • Finish' : 'Επόμενη Λέξη • Next Word'}
            </MythButton>
          </>
        ) : roundMismatch ? (
          <div className="flex min-w-0 items-center gap-2.5 text-[14px] font-extrabold text-aegean-navy">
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
          <div className="flex min-w-0 items-center gap-2 text-[13.5px] font-bold text-aegean-navy-muted">
            <Volume2 className="h-4 w-4 shrink-0 text-aegean-cobalt" aria-hidden="true" />
            <span>Πάτα γράμματα για να σχηματίσεις τη λέξη • Tap tiles in order!</span>
          </div>
        )}
      </div>
    </MythCard>
  );
}
