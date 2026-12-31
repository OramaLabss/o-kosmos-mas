import { useEffect, useMemo, useRef, useState } from 'react';
import { MythBadge } from '../../components/ui/MythPrimitives';
import type { GreekLetterCurriculum } from '../../core/greekAlphabetCurriculum';
import { playTactileSfx } from '../../services/mythAudio';
import { buildLowercaseChoices, stripGreekAccents } from './alphabetHelpers';

interface LetterSpotAndMatchStepProps {
  letter: GreekLetterCurriculum;
  onComplete: () => void;
}

export function LetterSpotAndMatchStep({ letter, onComplete }: LetterSpotAndMatchStepProps) {
  const [spotWordIdx, setSpotWordIdx] = useState(0);
  const [tappedSpotIndices, setTappedSpotIndices] = useState<number[]>([]);
  const [wrongSpotIndex, setWrongSpotIndex] = useState<number | null>(null);
  const [spotHint, setSpotHint] = useState<string | null>(null);
  const [inLowercaseStep, setInLowercaseStep] = useState(false);
  const [wrongLowercase, setWrongLowercase] = useState<string | null>(null);
  const advanceTimerRef = useRef<number | null>(null);

  const lowercaseChoices = useMemo(() => buildLowercaseChoices(letter), [letter]);
  const currentSpotWord = letter.spotInWords[spotWordIdx] ?? null;

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const normalizeForSpot = (ch: string) =>
    stripGreekAccents(ch).replace(/ς/g, 'σ').toUpperCase();

  const handleTapSpotTile = (char: string, tileIndex: number) => {
    if (!currentSpotWord || inLowercaseStep) return;
    if (tappedSpotIndices.includes(tileIndex)) return;

    const normalized = normalizeForSpot(char);
    if (normalized === letter.upper) {
      playTactileSfx('sparkle');
      setSpotHint(null);
      const nextTapped = [...tappedSpotIndices, tileIndex];
      setTappedSpotIndices(nextTapped);

      // Check if every matching letter in this word has been tapped
      const chars = Array.from(currentSpotWord.wordEl);
      const allMatchingIndices = chars
        .map((c, i) => (normalizeForSpot(c) === letter.upper ? i : -1))
        .filter((i) => i >= 0);

      const allFound = allMatchingIndices.every((i) => nextTapped.includes(i));
      if (allFound) {
        advanceTimerRef.current = window.setTimeout(() => {
          if (spotWordIdx + 1 < letter.spotInWords.length) {
            setSpotWordIdx((i) => i + 1);
            setTappedSpotIndices([]);
            setSpotHint(null);
          } else {
            setInLowercaseStep(true);
            setSpotHint(null);
          }
        }, 650);
      }
    } else {
      playTactileSfx('pop');
      setWrongSpotIndex(tileIndex);
      setSpotHint(`Ψάχνουμε το ${letter.upper}! • Find the letter ${letter.upper}!`);
      window.setTimeout(() => {
        setWrongSpotIndex((curr) => (curr === tileIndex ? null : curr));
      }, 420);
    }
  };

  const handlePickLowercase = (choice: string) => {
    if (choice === letter.lower) {
      onComplete();
    } else {
      playTactileSfx('pop');
      setWrongLowercase(choice);
      window.setTimeout(() => {
        setWrongLowercase((curr) => (curr === choice ? null : curr));
      }, 420);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 py-1">
      <div className="flex w-full items-center justify-between gap-2">
        <MythBadge tone="cobalt" className="text-[11.5px]">
          Στάδιο 5/5 • Ντετέκτιβ Γραμμάτων
        </MythBadge>
        <MythBadge tone="gold" className="text-[11.5px]">
          {inLowercaseStep ? 'Τελικό • Final!' : `${spotWordIdx + 1}/3`}
        </MythBadge>
      </div>

      {!inLowercaseStep && currentSpotWord ? (
        <>
          <div className="text-center">
            <h2 className="text-[18px] font-black text-aegean-navy">
              Πάτα όλα τα{' '}
              <span className="inline-block rounded-lg bg-olympus-gold px-2 py-0.5">
                {letter.lower}
                {letter.finalLower ? ` / ${letter.finalLower}` : ''}
              </span>{' '}
              στη λέξη!
            </h2>
            <p className="text-[12.5px] font-bold text-aegean-navy-muted">
              Tap every {letter.lower}
              {letter.finalLower ? ` or ${letter.finalLower}` : ''} hiding inside this word
            </p>
          </div>

          {/* Word clue card */}
          <div className="flex items-center gap-3 rounded-2xl border-2 border-aegean-border bg-cycladic-white px-5 py-3 shadow-sm">
            <span className="text-[36px] leading-none">{currentSpotWord.emoji}</span>
            <div className="text-left">
              <div className="text-[15px] font-black text-aegean-navy">
                {currentSpotWord.wordEn}
              </div>
              <div className="text-[11.5px] font-bold text-aegean-navy-muted">
                Λέξη {spotWordIdx + 1} από 3
              </div>
            </div>
          </div>

          {/* Tactile letter tiles */}
          <div className="flex flex-wrap items-center justify-center gap-2 py-2">
            {Array.from(currentSpotWord.wordEl).map((ch, idx) => {
              const isFound = tappedSpotIndices.includes(idx);
              const isWrong = wrongSpotIndex === idx;
              return (
                <button
                  key={`${currentSpotWord.wordEl}-${idx}`}
                  type="button"
                  onClick={() => handleTapSpotTile(ch, idx)}
                  className={`myth-tactile flex h-14 w-12 items-center justify-center rounded-2xl border-[2.5px] text-[26px] font-black transition-transform sm:h-16 sm:w-14 sm:text-[30px] ${
                    isFound
                      ? 'scale-105 border-emerald-500 bg-emerald-500 text-white shadow-[0_4px_0_#047857]'
                      : isWrong
                        ? 'scale-95 border-olympus-gold-border bg-olympus-cream text-aegean-navy'
                        : 'border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_5px_0_#9BC1EE]'
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>

          <div className="min-h-[26px] text-center">
            {spotHint ? (
              <span className="rounded-full bg-olympus-cream px-3 py-1 text-[12px] font-extrabold text-aegean-navy">
                {spotHint}
              </span>
            ) : null}
          </div>
        </>
      ) : (
        /* Final quick uppercase -> lowercase match */
        <div className="flex w-full flex-col items-center gap-4 py-2">
          <div className="text-center">
            <h2 className="text-[19px] font-black text-aegean-navy">Βρες το μικρό γράμμα!</h2>
            <p className="text-[12.5px] font-bold text-aegean-navy-muted">
              Match the uppercase letter to its lowercase twin
            </p>
          </div>

          <div className="flex h-28 w-28 items-center justify-center rounded-[26px] border-[3px] border-olympus-gold-border bg-olympus-cream text-[60px] font-black text-aegean-navy shadow-[0_6px_0_#D97706]">
            {letter.upper}
          </div>

          <div className="grid w-full max-w-[300px] grid-cols-3 gap-3">
            {lowercaseChoices.map((choice) => {
              const isWrong = wrongLowercase === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  onClick={() => handlePickLowercase(choice)}
                  className={`myth-tactile flex h-20 items-center justify-center rounded-[20px] border-[2.5px] text-[40px] font-black transition-transform ${
                    isWrong
                      ? 'scale-95 border-olympus-gold-border bg-olympus-cream text-aegean-navy-muted'
                      : 'border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_5px_0_#9BC1EE]'
                  }`}
                >
                  {choice}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
