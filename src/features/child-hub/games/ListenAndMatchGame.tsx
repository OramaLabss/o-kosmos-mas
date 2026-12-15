import { useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Flame, HelpCircle, Sparkles, Volume2 } from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../../components/ui/MythPrimitives';
import { buildListenMatchRounds, calculateMiniGameStars } from '../../../core/miniGamesEngine';
import type { MiniGameResult, VocabularyWord } from '../../../core/types';
import { playGreekAudio } from '../../../services/mythAudio';
import { showToast } from '../../../store/useToastStore';
import { MiniGameCompleteCard } from './MiniGameCompleteCard';

interface ListenAndMatchGameProps {
  words: readonly VocabularyWord[];
  levelId?: string;
  onComplete: (result: MiniGameResult) => void;
}

export function ListenAndMatchGame({ words, levelId, onComplete }: ListenAndMatchGameProps) {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1);
  const rounds = useMemo(() => buildListenMatchRounds(words, 5, seed), [words, seed]);

  const [roundIndex, setRoundIndex] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [firstTryCorrect, setFirstTryCorrect] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintRevealed, setHintRevealed] = useState(false);
  const [roundHadWrongTap, setRoundHadWrongTap] = useState(false);
  const [wrongTappedIds, setWrongTappedIds] = useState<string[]>([]);
  const [roundSolved, setRoundSolved] = useState(false);
  const [streak, setStreak] = useState(0);
  const [completedResult, setCompletedResult] = useState<MiniGameResult | null>(null);

  const startTimeRef = useRef<number>(Date.now());

  const round = rounds[roundIndex];
  const isLastRound = roundIndex >= rounds.length - 1;

  const handlePlayAgain = () => {
    const nextSeed = Math.floor(Math.random() * 1_000_000) + 1;
    const nextRounds = buildListenMatchRounds(words, 5, nextSeed);
    setSeed(nextSeed);
    setRoundIndex(0);
    setAttempts(0);
    setFirstTryCorrect(0);
    setHintsUsed(0);
    setHintRevealed(false);
    setRoundHadWrongTap(false);
    setWrongTappedIds([]);
    setRoundSolved(false);
    setStreak(0);
    setCompletedResult(null);
    startTimeRef.current = Date.now();
    if (nextRounds[0]) {
      playGreekAudio(nextRounds[0].target.id);
    }
  };

  const handleRevealHint = () => {
    if (!round || roundSolved) return;
    playGreekAudio(round.target.id);
    if (!hintRevealed) {
      setHintRevealed(true);
      setHintsUsed((prev) => prev + 1);
    }
  };

  const handleChoiceTap = (choice: VocabularyWord) => {
    if (!round || roundSolved || wrongTappedIds.includes(choice.id)) return;

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (choice.id === round.target.id) {
      playGreekAudio('ui_bravo');
      setRoundSolved(true);
      if (!roundHadWrongTap) {
        setFirstTryCorrect((prev) => prev + 1);
        setStreak((prev) => prev + 1);
      }
      showToast({
        message: 'Μπράβο! +1 ★',
        subMessage: `«${round.target.wordEl}» (${round.target.wordEn}${
          round.target.phonetic ? ` • ${round.target.phonetic}` : ''
        })`,
        tone: 'olive',
      });
    } else {
      playGreekAudio('ui_prospathise_xana');
      setRoundHadWrongTap(true);
      setStreak(0);
      setWrongTappedIds((prev) => [...prev, choice.id]);
    }
  };

  const handleNextOrFinish = () => {
    if (!round) return;
    if (!isLastRound) {
      const nextIdx = roundIndex + 1;
      setRoundIndex(nextIdx);
      setRoundSolved(false);
      setHintRevealed(false);
      setRoundHadWrongTap(false);
      setWrongTappedIds([]);
      const nextTarget = rounds[nextIdx]?.target;
      if (nextTarget) {
        playGreekAudio(nextTarget.id);
      }
      return;
    }

    const timeSpentSecs = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    const accuracy = rounds.length > 0 ? firstTryCorrect / rounds.length : 1;
    const { stars, score } = calculateMiniGameStars(accuracy, hintsUsed);

    const result: MiniGameResult = {
      gameType: 'listen_match',
      levelId,
      starsEarned: stars,
      score,
      accuracy,
      timeSpentSecs,
      hintsUsed,
      attempts,
      souvenir:
        stars === 3
          ? { type: 'agora_lyre', labelEl: 'Χρυσή Λύρα', labelEn: 'Golden Lyre' }
          : undefined,
    };

    playGreekAudio('ui_telos_paichnidiou');
    setCompletedResult(result);
    onComplete(result);
  };

  if (completedResult) {
    return (
      <MiniGameCompleteCard
        titleEl="Ακούω & Βρίσκω"
        titleEn="Listen & Match"
        result={completedResult}
        statLabel={`${firstTryCorrect}/${rounds.length} First Try`}
        onPlayAgain={handlePlayAgain}
      />
    );
  }

  if (!round) return null;

  return (
    <MythCard className="p-4 sm:p-6">
      {/* Progress Dots + Live Streak + Hint Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" aria-label={`Round ${roundIndex + 1} of ${rounds.length}`}>
            {rounds.map((r, idx) => {
              const isDone = idx < roundIndex || (idx === roundIndex && roundSolved);
              const isCurrent = idx === roundIndex && !roundSolved;
              return (
                <span
                  key={r.target.id + idx}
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

        <div className="flex items-center gap-2">
          <MythBadge tone={streak > 0 ? 'gold' : 'cobalt'} className="tabular-nums">
            <Flame className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
            Σερί • Streak: {streak}
          </MythBadge>
          <MythButton
            variant="white"
            size="sm"
            disabled={roundSolved}
            onClick={handleRevealHint}
            icon={<HelpCircle className="h-4 w-4 stroke-[2.6]" />}
          >
            Βοήθεια • Hint
          </MythButton>
        </div>
      </div>

      {/* Main Prompt + Big Cobalt Listen Button */}
      <div className="mt-4 flex flex-col gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[20px] font-black leading-tight text-aegean-navy sm:text-[24px]">
            Ακούω &amp; Βρίσκω • Listen &amp; Match
          </h2>
          <p className="mt-0.5 text-[14px] font-bold text-aegean-navy-muted">
            Tap the blue button, listen to the Greek word, and pick the matching picture!
          </p>
        </div>
        <MythButton
          variant="cobalt"
          size="kid"
          audioId={round.target.id}
          icon={<Volume2 className="h-6 w-6 stroke-[2.6]" />}
          className="shrink-0"
        >
          Άκουσε τη λέξη • Listen
        </MythButton>
      </div>

      {/* 3 Big Clickable Illustrated Choice Cards */}
      <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3 sm:gap-4">
        {round.choices.map((choice) => {
          const isTarget = choice.id === round.target.id;
          const isWinner = roundSolved && isTarget;
          const isTriedWrong = !roundSolved && wrongTappedIds.includes(choice.id);
          const isDisabled = (roundSolved && !isTarget) || isTriedWrong;

          return (
            <button
              key={choice.id}
              type="button"
              disabled={isDisabled}
              onClick={() => handleChoiceTap(choice)}
              aria-label={
                roundSolved
                  ? `${choice.wordEl} (${choice.wordEn})`
                  : 'Choice picture card'
              }
              className={`flex min-h-[210px] flex-col items-center justify-between gap-2.5 rounded-[22px] border-[2.5px] p-4 text-center ${
                isWinner
                  ? 'myth-tactile border-olympus-gold-border bg-olympus-gold text-aegean-navy shadow-[0_5px_0_#B45309]'
                  : isDisabled
                    ? 'myth-locked-flat opacity-60'
                    : 'myth-tactile myth-card-clickable'
              }`}
            >
              <img
                src={choice.imageUrl ?? '/images/mythiko/temple_crest.png'}
                alt={roundSolved ? choice.wordEn : 'Greek vocabulary illustration'}
                className="h-32 w-full max-w-[200px] rounded-2xl border-2 border-aegean-border bg-olympus-cream object-cover"
                draggable={false}
              />

              {/* Reserved Fixed-Height Label Area (0px layout shift on reveal) */}
              <div className="flex min-h-[60px] w-full flex-col items-center justify-center">
                {roundSolved ? (
                  <>
                    <span className="text-[19px] font-black leading-tight text-aegean-navy">
                      {choice.wordEl}
                    </span>
                    <span className="text-[13px] font-extrabold text-aegean-navy-muted">
                      {choice.wordEn}
                      {isTarget && choice.phonetic ? ` • ${choice.phonetic}` : ''}
                    </span>
                  </>
                ) : isTriedWrong ? (
                  <span className="text-[13px] font-extrabold text-locked-text">
                    Δοκίμασε άλλο • Try another
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-aegean-border bg-aegean-mist px-3 py-1 text-[13px] font-extrabold text-aegean-cobalt">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Πάτα με • Tap
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Reserved Fixed-Height Feedback Strip (0px layout shift) */}
      <div
        role="status"
        aria-live="polite"
        className={`mt-4 flex min-h-[52px] flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 px-4 py-1.5 transition-colors sm:flex-nowrap ${
          roundSolved
            ? 'border-olive-green bg-olive-tint'
            : hintRevealed || roundHadWrongTap
              ? 'border-olympus-gold-border bg-olympus-cream'
              : 'border-aegean-border/70 bg-aegean-mist/70'
        }`}
      >
        {roundSolved ? (
          <>
            <div className="flex min-w-0 flex-1 items-center gap-2 text-[14.5px] font-black text-aegean-navy">
              <CheckCircle2 className="h-5 w-5 shrink-0 stroke-[2.6] text-olive-green" aria-hidden="true" />
              <span className="truncate">
                Μπράβο! «{round.target.wordEl}» = {round.target.wordEn}
                {round.target.phonetic ? ` (${round.target.phonetic})` : ''}
              </span>
            </div>
            <MythButton
              variant="olive"
              size="sm"
              className="shrink-0"
              icon={<ArrowRight className="h-4 w-4 stroke-[2.6]" />}
              onClick={handleNextOrFinish}
            >
              {isLastRound ? 'Δες Αστέρια • Finish' : 'Επόμενη Λέξη • Next'}
            </MythButton>
          </>
        ) : hintRevealed ? (
          <div className="flex min-w-0 items-center gap-2.5 text-[14px] font-extrabold text-aegean-navy">
            <img
              src="/images/mythiko/owl.png"
              alt="Athena Owl"
              className="h-7 w-7 shrink-0 rounded-full border-2 border-olympus-gold-border object-cover"
              draggable={false}
            />
            <span>
              Αθηνά • Owl Hint: Άκου προσεκτικά «{round.target.phonetic ?? round.target.wordEl}»!
            </span>
          </div>
        ) : roundHadWrongTap ? (
          <div className="flex min-w-0 items-center gap-2.5 text-[14px] font-extrabold text-aegean-navy">
            <img
              src="/images/mythiko/owl.png"
              alt="Athena Owl"
              className="h-7 w-7 shrink-0 rounded-full border-2 border-olympus-gold-border object-cover"
              draggable={false}
            />
            <span>Καλή προσπάθεια! Πάτα «Άκουσε τη λέξη» και δοκίμασε ξανά.</span>
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-2 text-[13.5px] font-bold text-aegean-navy-muted">
            <Volume2 className="h-4 w-4 shrink-0 text-aegean-cobalt" aria-hidden="true" />
            <span>Διάλεξε την εικόνα που ταιριάζει • Pick the picture that matches the Greek word!</span>
          </div>
        )}
      </div>
    </MythCard>
  );
}
