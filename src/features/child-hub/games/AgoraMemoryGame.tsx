import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Flame, Layers, Sparkles } from 'lucide-react';
import { MythBadge, MythCard } from '../../../components/ui/MythPrimitives';
import type { VocabThemeKey } from '../../../core/islandQuests';
import {
  buildAgoraMemoryDeck,
  calculateMiniGameStars,
  MINI_GAME_LEVEL_META,
  type AgoraMemoryCard,
  type MiniGameLevel,
} from '../../../core/miniGamesEngine';
import type { MiniGameResult, VocabularyWord } from '../../../core/types';
import { playGreekAudio, playTactileSfx } from '../../../services/mythAudio';
import { showToast } from '../../../store/useToastStore';
import { MemoryCardVisual } from './MemoryCardVisual';
import { MiniGameCompleteCard } from './MiniGameCompleteCard';

interface AgoraMemoryGameProps {
  words: readonly VocabularyWord[];
  themeKey?: VocabThemeKey;
  levelId?: string;
  onComplete: (result: MiniGameResult) => void;
  onSwitchTheme?: (nextTheme: VocabThemeKey) => void;
  onExit?: () => void;
  exitLabel?: string;
}

const LEVELS: readonly MiniGameLevel[] = [1, 2, 3];

export function AgoraMemoryGame({
  words,
  themeKey,
  levelId,
  onComplete,
  onSwitchTheme,
  onExit,
  exitLabel,
}: AgoraMemoryGameProps) {
  const [gameLevel, setGameLevel] = useState<MiniGameLevel>(1);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1);

  const levelMeta = MINI_GAME_LEVEL_META[gameLevel];
  const deck = useMemo(
    () => buildAgoraMemoryDeck(words, levelMeta.memoryPairs, seed, gameLevel),
    [words, levelMeta.memoryPairs, seed, gameLevel],
  );
  const totalPairs = Math.floor(deck.length / 2);

  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [matchedKeys, setMatchedKeys] = useState<string[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lastMatchedWord, setLastMatchedWord] = useState<VocabularyWord | null>(null);
  const [hadRecentMismatch, setHadRecentMismatch] = useState(false);
  const [completedResult, setCompletedResult] = useState<MiniGameResult | null>(null);

  const startTimeRef = useRef<number>(0);
  useEffect(() => {
    startTimeRef.current = Date.now();
  }, []);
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

  const resetForLevel = (nextLevel: MiniGameLevel) => {
    clearPendingTimers();
    setGameLevel(nextLevel);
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

      if (nextMatched.length === totalPairs) {
        const timeSpentSecs = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        const accuracy = Math.min(1, totalPairs / Math.max(totalPairs, nextMoves));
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
    const nextLevel = gameLevel < 3 ? ((gameLevel + 1) as MiniGameLevel) : null;
    let onNextProgression: (() => void) | undefined;
    let nextProgressionLabel: string | undefined;

    if (nextLevel) {
      onNextProgression = () => resetForLevel(nextLevel);
      nextProgressionLabel = `Επόμενο Επίπεδο (${MINI_GAME_LEVEL_META[nextLevel].shortEn}) • Level ${nextLevel}`;
    } else if (themeKey === 'colors' && onSwitchTheme) {
      onNextProgression = () => onSwitchTheme('shapes');
      nextProgressionLabel = 'Επόμενο: Σχήματα • Next: Shapes';
    } else if (themeKey === 'shapes' && onSwitchTheme) {
      onNextProgression = () => onSwitchTheme('colors_shapes');
      nextProgressionLabel = 'Μικτό: Χρώματα & Σχήματα • Play Mixed!';
    }

    return (
      <MiniGameCompleteCard
        titleEl="Μνήμη της Αγοράς"
        titleEn="Agora Memory Pairs"
        result={completedResult}
        statLabel={`${moves} Moves`}
        levelBadge={`${levelMeta.labelEl} • ${levelMeta.shortEn}`}
        onNextLevel={onNextProgression}
        nextLevelLabel={nextProgressionLabel}
        onPlayAgain={() => resetForLevel(gameLevel)}
        onExit={onExit}
        exitLabel={exitLabel}
      />
    );
  }

  const gridColsClass =
    totalPairs <= 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : totalPairs <= 6
        ? 'grid-cols-3 sm:grid-cols-4'
        : 'grid-cols-4';

  return (
    <MythCard className="p-3 sm:p-5">
      {/* Top Stats & Level Progression Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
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
          <span className="hidden text-[12.5px] font-bold text-aegean-navy-muted md:inline">
            Match all {totalPairs} pairs!
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <MythBadge tone="cobalt" className="tabular-nums">
            <Layers className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
            Ζευγάρια • {matchedKeys.length}/{totalPairs}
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

      {/* Responsive Memory Grid (8 cards Easy, 12 cards Medium, 16 cards Challenge) */}
      <div
        className={`mt-3 grid ${gridColsClass} gap-2.5 sm:gap-3 [@media(max-height:520px)]:mt-2 [@media(max-height:520px)]:gap-2`}
      >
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
                className={`flex h-[84px] flex-col items-center justify-center gap-1 rounded-[18px] p-2 sm:h-[112px] sm:gap-1.5 sm:rounded-[20px] sm:p-2.5 [@media(max-height:520px)]:h-[74px] [@media(max-height:520px)]:p-1.5 ${
                  isChecking
                    ? 'cursor-wait border-2 border-aegean-cobalt bg-aegean-cobalt text-cycladic-white opacity-80 shadow-none'
                    : 'myth-tactile myth-btn-cobalt'
                }`}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-olympus-gold bg-cycladic-white p-1 sm:h-12 sm:w-12 sm:rounded-2xl sm:p-1.5 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8">
                  <img
                    src="/images/mythiko/temple_crest.png"
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full object-contain"
                    draggable={false}
                  />
                </div>
                <span className="text-[11px] font-extrabold leading-none tracking-wide text-olympus-cream sm:text-[12px]">
                  Αγορά • Tap
                </span>
              </button>
            );
          }

          return (
            <div
              key={card.cardId}
              className={`flex h-[84px] flex-col items-center justify-between gap-1 overflow-hidden rounded-[18px] border-[2.5px] p-1.5 text-center sm:h-[112px] sm:rounded-[20px] sm:p-2 [@media(max-height:520px)]:h-[74px] [@media(max-height:520px)]:p-1.5 ${
                isMatched
                  ? 'border-olympus-gold-border bg-olympus-cream shadow-none'
                  : 'border-aegean-cobalt bg-cycladic-white shadow-none'
              }`}
            >
              <MemoryCardVisual word={card.word} themeKey={themeKey} size="card" />
              <div className="w-full min-w-0 leading-tight">
                <div className="truncate text-[12px] font-black text-aegean-navy sm:text-[14px] [@media(max-height:520px)]:text-[11.5px]">
                  {card.word.wordEl}
                </div>
                <div className="truncate text-[10.5px] font-bold text-aegean-navy-muted sm:text-[11.5px] [@media(max-height:520px)]:hidden">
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
        className={`mt-3 flex min-h-[48px] items-center gap-2.5 rounded-2xl border-2 px-3.5 py-1.5 transition-colors sm:px-4 [@media(max-height:520px)]:mt-2 [@media(max-height:520px)]:min-h-[40px] ${
          lastMatchedWord && !hadRecentMismatch
            ? 'border-olive-green bg-olive-tint'
            : hadRecentMismatch
              ? 'border-olympus-gold-border bg-olympus-cream'
              : 'border-aegean-border/70 bg-aegean-mist/70'
        }`}
      >
        {lastMatchedWord && !hadRecentMismatch ? (
          <div className="flex min-w-0 items-center gap-2 text-[13.5px] font-black text-aegean-navy sm:text-[14px]">
            <CheckCircle2 className="h-5 w-5 shrink-0 stroke-[2.6] text-olive-green" aria-hidden="true" />
            <span className="truncate">
              Μπράβο! Ταίριαξες «{lastMatchedWord.wordEl}» ({lastMatchedWord.wordEn})!
            </span>
          </div>
        ) : hadRecentMismatch ? (
          <div className="flex min-w-0 items-center gap-2.5 text-[13.5px] font-extrabold text-aegean-navy sm:text-[14px]">
            <img
              src="/images/mythiko/owl.png"
              alt="Athena Owl"
              className="h-7 w-7 shrink-0 rounded-full border-2 border-olympus-gold-border object-cover"
              draggable={false}
            />
            <span>Συνέχισε την αναζήτηση • Keep looking for the matching pair!</span>
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-2 text-[13px] font-bold text-aegean-navy-muted sm:text-[13.5px]">
            <Sparkles className="h-4 w-4 shrink-0 text-olympus-gold-border" aria-hidden="true" />
            <span>Πάτα δύο κάρτες για να ακούσεις και να βρεις τα ζευγάρια • Tap two cards to match!</span>
          </div>
        )}
      </div>
    </MythCard>
  );
}
