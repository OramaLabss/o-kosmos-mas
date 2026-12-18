import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Mic, Volume2 } from 'lucide-react';
import { MythBadge, MythButton } from '../../components/ui/MythPrimitives';
import type { AlphabetWordCard, GreekLetterCurriculum } from '../../core/greekAlphabetCurriculum';
import { playTactileSfx } from '../../services/mythAudio';
import { buildHuntCards, type HuntWordItem } from './alphabetHelpers';

interface LetterWordHuntStepProps {
  letter: GreekLetterCurriculum;
  onPlayWordAudio: (word: AlphabetWordCard, fallbackLetterPath?: string) => void;
  onComplete: () => void;
}

export function LetterWordHuntStep({
  letter,
  onPlayWordAudio,
  onComplete,
}: LetterWordHuntStepProps) {
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [activeSpeakWord, setActiveSpeakWord] = useState<AlphabetWordCard | null>(null);
  const [wiggleWord, setWiggleWord] = useState<string | null>(null);
  const [huntHint, setHuntHint] = useState<{ el: string; en: string } | null>(null);
  const advanceTimerRef = useRef<number | null>(null);

  const huntCards = useMemo<HuntWordItem[]>(() => buildHuntCards(letter), [letter]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const handleTapHuntCard = (card: HuntWordItem) => {
    if (activeSpeakWord) return;
    if (foundWords.includes(card.wordEl)) {
      onPlayWordAudio(card, letter.audioPath);
      return;
    }

    if (card.isTarget) {
      playTactileSfx('sparkle');
      setHuntHint(null);
      setActiveSpeakWord(card);
      onPlayWordAudio(card, letter.audioPath);
    } else {
      playTactileSfx('pop');
      setWiggleWord(card.wordEl);
      setHuntHint({
        el: `Δεν αρχίζει από ${letter.upper}!`,
        en: `${card.wordEn} doesn't start with ${letter.upper}!`,
      });
      window.setTimeout(() => {
        setWiggleWord((curr) => (curr === card.wordEl ? null : curr));
      }, 450);
    }
  };

  const handleConfirmSpokenWord = () => {
    if (!activeSpeakWord) return;
    playTactileSfx('sparkle');
    const nextFound = foundWords.includes(activeSpeakWord.wordEl)
      ? foundWords
      : [...foundWords, activeSpeakWord.wordEl];
    setFoundWords(nextFound);
    setActiveSpeakWord(null);
    setHuntHint(null);

    if (nextFound.length >= letter.targetWords.length) {
      advanceTimerRef.current = window.setTimeout(() => {
        onComplete();
      }, 550);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-3 pb-4">
      <div className="flex w-full items-center justify-between gap-2">
        <MythBadge tone="cobalt" className="text-[11.5px]">
          Στάδιο 4/5 • Βρες & Πες τις Λέξεις
        </MythBadge>
        <MythBadge tone="olive" className="text-[11.5px]">
          {foundWords.length}/3 ✓
        </MythBadge>
      </div>

      <div className="text-center">
        <h2 className="text-[17px] font-black text-aegean-navy sm:text-[19px]">
          Ποιες λέξεις αρχίζουν από{' '}
          <span className="inline-block rounded-lg bg-olympus-gold px-2 py-0.5 text-aegean-navy">
            {letter.upper}
          </span>
          ;
        </h2>
        <p className="text-[12px] font-bold text-aegean-navy-muted">
          Tap the 3 pictures that start with {letter.upper} ({letter.nameEn})
        </p>
      </div>

      {/* Friendly hint on distractor tap */}
      <div className="min-h-[28px] text-center">
        {huntHint ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-olympus-gold-border bg-olympus-cream px-3 py-1 text-[12px] font-extrabold text-aegean-navy">
            {huntHint.el} • {huntHint.en}
          </span>
        ) : null}
      </div>

      {/* 6 visual picture/emoji cards */}
      <div className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-3">
        {huntCards.map((card) => {
          const isFound = foundWords.includes(card.wordEl);
          const isWiggling = wiggleWord === card.wordEl;
          return (
            <button
              key={card.wordEl}
              type="button"
              onClick={() => handleTapHuntCard(card)}
              className={`myth-tactile relative flex flex-col items-center justify-center rounded-[20px] border-2 px-3 py-3 text-center transition-transform ${
                isFound
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-[0_4px_0_#10B981]'
                  : isWiggling
                    ? 'scale-95 border-olympus-gold-border bg-olympus-cream shadow-[0_3px_0_#D97706]'
                    : 'border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_5px_0_#9BC1EE]'
              }`}
            >
              {isFound ? (
                <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </span>
              ) : null}
              <span className="text-[36px] leading-none">{card.emoji}</span>
              <span className="mt-1.5 text-[15px] font-black leading-tight">{card.wordEl}</span>
              <span className="text-[11.5px] font-bold text-aegean-navy-muted">{card.wordEn}</span>
            </button>
          );
        })}
      </div>

      {/* "Listen & Say Aloud!" prompt card overlay */}
      {activeSpeakWord ? (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-aegean-navy/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Listen and say the Greek word aloud"
        >
          <div className="flex w-full max-w-sm flex-col items-center gap-3.5 rounded-[28px] border-[3px] border-olympus-gold-border bg-cycladic-white p-5 text-center shadow-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-aegean-navy px-3 py-1 text-[12px] font-black text-olympus-gold">
              <Mic className="h-3.5 w-3.5" />
              <span>Άκου & Πες το δυνατά! • Listen & Say Aloud!</span>
            </div>

            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-aegean-mist text-[48px]">
              {activeSpeakWord.emoji}
            </div>

            {/* Word with highlighted initial letter */}
            <div className="rounded-2xl bg-aegean-navy px-5 py-2.5 text-[28px] font-black tracking-wide text-cycladic-white">
              <span className="text-olympus-gold">{Array.from(activeSpeakWord.wordEl)[0]}</span>
              {Array.from(activeSpeakWord.wordEl).slice(1).join('')}
            </div>

            <p className="text-[14px] font-extrabold text-aegean-navy-muted">
              {activeSpeakWord.wordEn}
            </p>

            <div className="flex w-full flex-col gap-2.5">
              <MythButton
                variant="white"
                size="portal"
                className="w-full"
                icon={<Volume2 className="h-4 w-4 text-aegean-cobalt" />}
                onClick={() => onPlayWordAudio(activeSpeakWord, letter.audioPath)}
              >
                Άκου ξανά • Replay Audio
              </MythButton>
              <MythButton
                variant="olive"
                size="kid"
                className="w-full"
                icon={<Check className="h-5 w-5" />}
                onClick={handleConfirmSpokenWord}
              >
                Το είπα! • I said it!
              </MythButton>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
