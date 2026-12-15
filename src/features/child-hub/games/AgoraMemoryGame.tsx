import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Flame, Layers, Sparkles } from 'lucide-react';
import { MythBadge, MythCard } from '../../../components/ui/MythPrimitives';
import {
  buildAgoraMemoryDeck,
  calculateMiniGameStars,
  type AgoraMemoryCard,
} from '../../../core/miniGamesEngine';
import type { MiniGameResult, VocabularyWord } from '../../../core/types';
import { playGreekAudio, playTactileSfx } from '../../../services/mythAudio';
import { showToast } from '../../../store/useToastStore';
import { MiniGameCompleteCard } from './MiniGameCompleteCard';

interface AgoraMemoryGameProps {
  words: readonly VocabularyWord[];
  levelId?: string;
  onComplete: (result: MiniGameResult) => void;
}

const TOTAL_PAIRS = 6;

export function AgoraMemoryGame({ words, levelId, onComplete }: AgoraMemoryGameProps) {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1);
  const deck = useMemo(() => buildAgoraMemoryDeck(words, TOTAL_PAIRS, seed), [words, seed]);

  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [matchedKeys, setMatchedKeys] = useState<string[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lastMatchedWord, setLastMatchedWord] = useState<VocabularyWord | null>(null);
  const [hadRecentMismatch, setHadRecentMismatch] = useState(false);
  const [completedResult, setCompletedResult] = useState<MiniGameResult | null>(null);

  const startTimeRef = useRef<number>(Date.now());
  const timersRef = useRef<number[]>([]);

  const clearPendingTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearPendingTimers();
  }, []);

  const handlePlayAgain = () => {
    clearPendingTimers();
    setSeed(Math.floor(Math.random() * 1_000_000) + 1);
    setFlippedIds([]);
    setMatchedKeys([]);
    setIsChecking(false);
    setMoves(0);
    setStreak(0);
    setLastMatchedWord(null);
    setHadRecentMismatch(false);
    setCompletedResult(null);
    startTimeRef.current = Date.now();
  };

  const handleCardTap = (card: AgoraMemoryCard) => {
    if (isChecking || completedResult) return;
    if (flippedIds.includes(card.cardId) || matchedKeys.includes(card.pairKey)) return;

    // Immediately speak the Greek word on card flip!
    playGreekAudio(card.pairKey);
    setHadRecentMismatch(false);

    if (flippedIds.length === 0) {
      setFlippedIds([card.cardId]);
      return;
    }

    const firstId = flippedIds[0];
    const firstCard = deck.find((c) => c.cardId === firstId);
    if (!firstCard) return;

    const nextMoves = moves + 1;
    setMoves(nextMoves);
    setFlippedIds([firstId, card.cardId]);

    if (firstCard.pairKey === card.pairKey) {
      const nextMatched = [...matchedKeys, card.pairKey];
      setMatchedKeys(nextMatched);
      setFlippedIds([]);
      setStreak((prev) => prev + 1);
      setLastMatchedWord(card.word);
      playTactileSfx('sparkle');

      const bravoTimer = window.setTimeout(() => {
        playGreekAudio('ui_bravo');
      }, 650);
      timersRef.current.push(bravoTimer);

      if (nextMatched.length === TOTAL_PAIRS) {
        const timeSpentSecs = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        const accuracy = Math.min(1, TOTAL_PAIRS / Math.max(TOTAL_PAIRS, nextMoves));
        const { stars, score } = calculateMiniGameStars(accuracy, 0);

        const result: MiniGameResult = {
          gameType: 'agora_memory',
          levelId,
          starsEarned: stars,
          score,
          accuracy,
          timeSpentSecs,
          hintsUsed: 0,
          attempts: nextMoves,
          souvenir:
            stars === 3
              ? { type: 'aegean_amphora', labelEl: 'Αμφορέας Αγοράς', labelEn: 'Agora Amphora' }
              : undefined,
        };

        showToast({
          message: `Μπράβο! +${stars} ★`,
          subMessage: `Βρήκες όλα τα ζευγάρια σε ${nextMoves} κινήσεις!`,
          tone: 'olive',
        });

        const finishTimer = window.setTimeout(() => {
          playGreekAudio('ui_telos_paichnidiou');
          setCompletedResult(result);
          onComplete(result);
        }, 950);
        timersRef.current.push(finishTimer);
      }
    } else {
      setStreak(0);
      setIsChecking(true);
      setHadRecentMismatch(true);
      const flipBackTimer = window.setTimeout(() => {
        setFlippedIds([]);
        setIsChecking(false);
      }, 850);
      timersRef.current.push(flipBackTimer);
    }
  };

  if (completedResult) {
    return (
      <MiniGameCompleteCard
        titleEl="Μνήμη της Αγοράς"
        titleEn="Agora Memory Pairs"
        result={completedResult}
        statLabel={`${moves} Moves`}
        onPlayAgain={handlePlayAgain}
      />
    );
  }

  return (
    <MythCard className="p-4 sm:p-6">
      {/* Top Stats Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="text-[20px] font-black leading-tight text-aegean-navy sm:text-[24px]">
            Μνήμη της Αγοράς • Agora Memory Pairs
          </h2>
          <p className="mt-0.5 text-[13.5px] font-bold text-aegean-navy-muted">
            Flip cards to hear Greek words and match all {TOTAL_PAIRS} Aegean pairs!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <MythBadge tone="cobalt" className="tabular-nums">
            <Layers className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
            Ζευγάρια • {matchedKeys.length}/{TOTAL_PAIRS}
          </MythBadge>
          <MythBadge tone="gold" className="tabular-nums">
            Κινήσεις • {moves}
          </MythBadge>
          <MythBadge tone={streak > 0 ? 'olive' : 'locked'} className="tabular-nums">
            <Flame className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
            Σερί • {streak}
          </MythBadge>
        </div>
      </div>

      {/* 12-Card Responsive Memory Grid */}
      <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4">
        {deck.map((card) => {
          const isMatched = matchedKeys.includes(card.pairKey);
          const isFlipped = flippedIds.includes(card.cardId);
          const isOpen = isMatched || isFlipped;

          if (!isOpen) {
            return (
              <button
                key={card.cardId}
                type="button"
                disabled={isChecking}
                onClick={() => handleCardTap(card)}
                aria-label="Hidden Agora memory card"
                className={`flex min-h-[118px] flex-col items-center justify-center gap-2 rounded-[20px] p-3 sm:min-h-[136px] ${
                  isChecking
                    ? 'myth-btn-cobalt opacity-85'
                    : 'myth-tactile myth-btn-cobalt'
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-olympus-gold bg-cycladic-white p-1.5 sm:h-14 sm:w-14">
                  <img
                    src="/images/mythiko/temple_crest.png"
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full object-contain"
                    draggable={false}
                  />
                </div>
                <span className="text-[12px] font-extrabold tracking-wide text-olympus-cream">
                  Αγορά • Tap
                </span>
              </button>
            );
          }

          return (
            <div
              key={card.cardId}
              className={`flex min-h-[118px] flex-col items-center justify-between gap-1.5 rounded-[20px] border-[2.5px] p-2.5 text-center sm:min-h-[136px] sm:p-3 ${
                isMatched
                  ? 'border-olympus-gold-border bg-olympus-cream shadow-none'
                  : 'border-aegean-cobalt bg-cycladic-white shadow-none'
              }`}
            >
              <img
                src={card.word.imageUrl ?? '/images/mythiko/temple_crest.png'}
                alt={card.word.wordEn}
                className="h-16 w-full max-w-[120px] rounded-xl border border-aegean-border bg-cycladic-white object-cover sm:h-20"
                draggable={false}
              />
              <div className="leading-tight">
                <div className="text-[14px] font-black text-aegean-navy sm:text-[15px]">
                  {card.word.wordEl}
                </div>
                <div className="text-[11.5px] font-bold text-aegean-navy-muted">
                  {card.word.wordEn}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Reserved Fixed-Height Feedback Strip (0px layout shift) */}
      <div
        role="status"
        aria-live="polite"
        className={`mt-4 flex min-h-[48px] items-center gap-2.5 rounded-2xl border-2 px-4 py-1.5 transition-colors ${
          lastMatchedWord && !hadRecentMismatch
            ? 'border-olive-green bg-olive-tint'
            : hadRecentMismatch
              ? 'border-olympus-gold-border bg-olympus-cream'
              : 'border-aegean-border/70 bg-aegean-mist/70'
        }`}
      >
        {lastMatchedWord && !hadRecentMismatch ? (
          <div className="flex items-center gap-2 text-[14px] font-black text-aegean-navy">
            <CheckCircle2 className="h-5 w-5 shrink-0 stroke-[2.6] text-olive-green" aria-hidden="true" />
            <span>
              Μπράβο! Ταίριαξες «{lastMatchedWord.wordEl}» ({lastMatchedWord.wordEn})!
            </span>
          </div>
        ) : hadRecentMismatch ? (
          <div className="flex items-center gap-2.5 text-[14px] font-extrabold text-aegean-navy">
            <img
              src="/images/mythiko/owl.png"
              alt="Athena Owl"
              className="h-7 w-7 shrink-0 rounded-full border-2 border-olympus-gold-border object-cover"
              draggable={false}
            />
            <span>Συνέχισε την αναζήτηση • Keep looking for the matching pair!</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[13.5px] font-bold text-aegean-navy-muted">
            <Sparkles className="h-4 w-4 shrink-0 text-olympus-gold-border" aria-hidden="true" />
            <span>Πάτα δύο κάρτες για να ακούσεις και να βρεις τα ζευγάρια • Tap two cards to match!</span>
          </div>
        )}
      </div>
    </MythCard>
  );
}
