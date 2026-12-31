import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Flame, HelpCircle, Sparkles, Volume2 } from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../../components/ui/MythPrimitives';
import { WORD_EMOJI_MAP } from '../../../core/islandQuests';
import {
  buildListenMatchRounds,
  calculateMiniGameStars,
  formatGreekWordWithArticle,
} from '../../../core/miniGamesEngine';
import type { MiniGameResult, VocabularyWord } from '../../../core/types';
import { playGreekAudio } from '../../../services/mythAudio';
import { useLearningPrefsStore } from '../../../store/useLearningPrefsStore';
import { showToast } from '../../../store/useToastStore';
import { AudioPlayCircleButton } from './AudioPlayCircleButton';
import { MiniGameCompleteCard } from './MiniGameCompleteCard';
import { useAutoAdvanceCountdown } from './useAutoAdvanceCountdown';

interface ListenAndMatchGameProps {
  words: readonly VocabularyWord[];
  levelId?: string;
  onComplete: (result: MiniGameResult) => void;
  onExit?: () => void;
  exitLabel?: string;
}

export function ListenAndMatchGame({
  words,
  levelId,
  onComplete,
  onExit,
  exitLabel,
}: ListenAndMatchGameProps) {
  const showPhoneticHints = useLearningPrefsStore((s) => s.showPhoneticHints);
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

  const startTimeRef = useRef<number>(0);
  useEffect(() => {
    startTimeRef.current = Date.now();
  }, []);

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
      const displayGreek = formatGreekWordWithArticle(round.target.id, round.target.wordEl);
      showToast({
        message: 'Μπράβο! +1 ★',
        subMessage: `«${displayGreek}» (${round.target.wordEn}${
          showPhoneticHints && round.target.phonetic ? ` • ${round.target.phonetic}` : ''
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

  const autoAdvanceSeconds = useAutoAdvanceCountdown(roundSolved, handleNextOrFinish, 5);

  if (completedResult) {
    return (
      <MiniGameCompleteCard
        titleEl="Ακούω & Βρίσκω"
        titleEn="Listen & Match"
        result={completedResult}
        statLabel={`${firstTryCorrect}/${rounds.length} First Try`}
        onPlayAgain={handlePlayAgain}
        onExit={onExit}
        exitLabel={exitLabel}
      />
    );
  }

  if (!round) return null;

  return (
    <MythCard className="p-3 sm:p-5">
      {/* Progress Dots + Live Streak + Hint Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5" aria-label={`Round ${roundIndex + 1} of ${rounds.length}`}>
            {rounds.map((r, idx) => {
              const isDone = idx < roundIndex || (idx === roundIndex && roundSolved);
              const isCurrent = idx === roundIndex && !roundSolved;
              return (
                <span
                  key={r.target.id + idx}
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

        <div className="flex items-center gap-2">
          <MythBadge tone={streak > 0 ? 'gold' : 'cobalt'} className="tabular-nums">
            <Flame className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
            Σερί • {streak}
          </MythBadge>
          <MythButton
            variant="white"
            size="sm"
            disabled={roundSolved}
            onClick={handleRevealHint}
            className="min-h-[44px]"
            icon={<HelpCircle className="h-4 w-4 stroke-[2.6]" />}
          >
            Βοήθεια • Hint
          </MythButton>
        </div>
      </div>

      {/* Fold-Aware 2-Pane Game Stage: Left = Prompt & Speaker, Right = 3 Illustrated Cards */}
      <div className="myth-game-split mt-2.5 sm:mt-3">
        {/* Main Prompt + Centered Yellow Circular Play Button */}
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist p-4 text-center sm:p-5">
          <div className="hidden sm:block">
            <h2 className="text-[18px] font-black leading-tight text-aegean-navy sm:text-[21px]">
              Ακούω &amp; Βρίσκω • Listen &amp; Match
            </h2>
            <p className="mt-1 text-[13px] font-bold leading-snug text-aegean-navy-muted">
              Tap play to hear the Greek word, then pick the matching picture!
            </p>
          </div>
          <AudioPlayCircleButton
            audioId={round.target.id}
            label="Άκουσε τη λέξη • Listen"
            ariaLabel="Play Greek word"
            disabled={roundSolved}
          />
        </div>

        {/* 3 Clickable Illustrated Choice Cards */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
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
                className={`flex min-h-[96px] flex-row items-center gap-3 rounded-[20px] border-[2.5px] p-2.5 text-left sm:min-h-[180px] sm:flex-col sm:justify-between sm:gap-2 sm:p-3 sm:text-center [@media(max-height:500px)]:min-h-[148px] [@media(max-height:500px)]:p-2 ${
                  isWinner
                    ? 'myth-tactile border-olympus-gold-border bg-olympus-gold text-aegean-navy shadow-[0_5px_0_#B45309]'
                    : isDisabled
                      ? 'myth-locked-flat opacity-60'
                      : 'myth-tactile myth-card-clickable'
                }`}
              >
                {choice.imageUrl ? (
                  <img
                    src={choice.imageUrl}
                    alt={roundSolved ? choice.wordEn : 'Greek vocabulary illustration'}
                    className="h-20 w-24 shrink-0 rounded-xl border-2 border-aegean-border bg-olympus-cream object-cover sm:h-28 sm:w-full sm:max-w-[180px] sm:rounded-2xl [@media(max-height:500px)]:h-20"
                    draggable={false}
                  />
                ) : (
                  <div className="flex h-20 w-24 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-olympus-gold-border/70 bg-gradient-to-br from-[#FFFBEB] via-[#FFFFFF] to-[#E6F4FE] px-2 text-center sm:h-28 sm:w-full sm:max-w-[180px] sm:gap-1 sm:rounded-2xl [@media(max-height:500px)]:h-20">
                    <span
                      className="text-[34px] leading-none sm:text-[46px] [@media(max-height:500px)]:text-[28px]"
                      aria-hidden="true"
                    >
                      {WORD_EMOJI_MAP[choice.id] ?? '🏛️'}
                    </span>
                    <span className="line-clamp-1 w-full text-[11px] font-extrabold text-aegean-navy-muted sm:text-[12px]">
                      {choice.wordEn}
                    </span>
                  </div>
                )}

                {/* Reserved Fixed-Height Label Area (0px layout shift on reveal) */}
                <div className="flex h-[56px] min-w-0 flex-1 flex-col items-start justify-center sm:w-full sm:flex-none sm:items-center [@media(max-height:500px)]:h-[48px]">
                  {roundSolved ? (
                    <>
                      <span className="w-full truncate text-[16px] font-black leading-tight text-aegean-navy sm:text-[17px]">
                        {formatGreekWordWithArticle(choice.id, choice.wordEl)}
                      </span>
                      <span className="line-clamp-2 w-full text-[12px] font-extrabold leading-tight text-aegean-navy-muted sm:text-[12.5px]">
                        {choice.wordEn}
                        {showPhoneticHints && isTarget && choice.phonetic
                          ? ` • ${choice.phonetic}`
                          : ''}
                      </span>
                    </>
                  ) : isTriedWrong ? (
                    <span className="text-[12px] font-extrabold leading-tight text-locked-text sm:text-[12.5px]">
                      Δοκίμασε άλλο • Try another
                    </span>
                  ) : (
                    <span className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-aegean-border bg-aegean-mist px-2.5 py-1 text-[12px] font-extrabold text-aegean-cobalt sm:text-[12.5px]">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Πάτα με • Tap
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reserved Fixed-Height Feedback Strip (0px layout shift) */}
      <div
        role="status"
        aria-live="polite"
        className={`mt-3 flex min-h-[52px] flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-1.5 transition-colors sm:flex-nowrap sm:px-4 [@media(max-height:500px)]:mt-2.5 [@media(max-height:500px)]:min-h-[46px] ${
          roundSolved
            ? 'border-olive-green bg-olive-tint'
            : hintRevealed || roundHadWrongTap
              ? 'border-olympus-gold-border bg-olympus-cream'
              : 'border-aegean-border/70 bg-aegean-mist/70'
        }`}
      >
        {roundSolved ? (
          <>
            <div className="flex min-w-0 flex-1 items-center gap-2 text-[13.5px] font-black text-aegean-navy sm:text-[14.5px]">
              <CheckCircle2 className="h-5 w-5 shrink-0 stroke-[2.6] text-olive-green" aria-hidden="true" />
              <span className="truncate">
                Μπράβο! «{round.target.wordEl}» = {round.target.wordEn}
                {round.target.phonetic ? ` (${round.target.phonetic})` : ''}
              </span>
            </div>
            <MythButton
              variant="olive"
              size="sm"
              className="min-h-[44px] shrink-0 tabular-nums"
              icon={<ArrowRight className="h-4 w-4 stroke-[2.6]" />}
              onClick={handleNextOrFinish}
            >
              {isLastRound ? 'Δες Αστέρια • Finish' : 'Επόμενη Λέξη • Next'}
              {autoAdvanceSeconds !== null && autoAdvanceSeconds > 0
                ? ` (${autoAdvanceSeconds}s)`
                : ''}
            </MythButton>
          </>
        ) : hintRevealed ? (
          <div className="flex min-w-0 items-center gap-2.5 text-[13.5px] font-extrabold text-aegean-navy sm:text-[14px]">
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
          <div className="flex min-w-0 items-center gap-2.5 text-[13.5px] font-extrabold text-aegean-navy sm:text-[14px]">
            <img
              src="/images/mythiko/owl.png"
              alt="Athena Owl"
              className="h-7 w-7 shrink-0 rounded-full border-2 border-olympus-gold-border object-cover"
              draggable={false}
            />
            <span>Καλή προσπάθεια! Πάτα «Άκουσε τη λέξη» και δοκίμασε ξανά.</span>
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-2 text-[13px] font-bold text-aegean-navy-muted sm:text-[13.5px]">
            <Volume2 className="h-4 w-4 shrink-0 text-aegean-cobalt" aria-hidden="true" />
            <span>Διάλεξε την εικόνα που ταιριάζει • Pick the picture that matches the Greek word!</span>
          </div>
        )}
      </div>
    </MythCard>
  );
}
