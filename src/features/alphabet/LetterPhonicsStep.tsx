import { useState } from 'react';
import { ArrowRight, Volume2 } from 'lucide-react';
import { MythBadge, MythButton } from '../../components/ui/MythPrimitives';
import type { AlphabetWordCard, GreekLetterCurriculum } from '../../core/greekAlphabetCurriculum';

interface LetterPhonicsStepProps {
  letter: GreekLetterCurriculum;
  onPlayLetterAudio: (audioPath: string) => void;
  onPlayWordAudio: (word: AlphabetWordCard, fallbackLetterPath?: string) => void;
  onNext: () => void;
}

export function LetterPhonicsStep({
  letter,
  onPlayLetterAudio,
  onPlayWordAudio,
  onNext,
}: LetterPhonicsStepProps) {
  const [tilePulse, setTilePulse] = useState(false);

  return (
    <div className="mx-auto flex h-full w-full max-w-md flex-col items-center justify-between gap-3 py-1">
      <div className="text-center">
        <MythBadge tone="cobalt" className="text-[11.5px]">
          Στάδιο 1/5 • Άκου & Γνώρισε
        </MythBadge>
      </div>

      {/* Big tappable letter tile */}
      <div className="flex flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            onPlayLetterAudio(letter.audioPath);
            setTilePulse(true);
            window.setTimeout(() => setTilePulse(false), 550);
          }}
          aria-label={`Hear Greek letter ${letter.nameEl}`}
          className={`myth-tactile flex h-36 w-36 flex-col items-center justify-center rounded-[30px] border-[3px] border-olympus-gold-border bg-gradient-to-b from-[#FFFDF6] to-[#FEF3C7] shadow-[0_7px_0_#D97706] transition-transform sm:h-44 sm:w-44 ${
            tilePulse ? 'scale-105 ring-4 ring-olympus-gold' : ''
          }`}
        >
          <span
            className={`font-black leading-none tracking-tight text-aegean-navy ${
              letter.finalLower
                ? 'text-[44px] sm:text-[52px]'
                : 'text-[58px] sm:text-[68px]'
            }`}
          >
            {letter.upper} {letter.lower}
            {letter.finalLower ? ` ${letter.finalLower}` : ''}
          </span>
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-aegean-cobalt px-2.5 py-0.5 text-[11px] font-extrabold text-white">
            <Volume2 className="h-3.5 w-3.5" />
            <span>Άκου • Hear</span>
          </span>
        </button>

        <div className="text-center">
          <h1 className="text-[22px] font-black text-aegean-navy sm:text-[26px]">
            {letter.nameEl} <span className="text-aegean-cobalt">• {letter.nameEn}</span>
          </h1>
          <p className="text-[13px] font-bold text-aegean-navy-muted">
            Sound: {letter.phoneticHint}
          </p>
          {letter.teachingNoteEl ? (
            <div className="mt-2 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream px-3 py-2 text-left text-[12px] font-bold text-aegean-navy">
              <p className="font-extrabold">{letter.teachingNoteEl}</p>
              {letter.teachingNoteEn ? (
                <p className="mt-0.5 text-[11.5px] text-aegean-navy-muted">
                  {letter.teachingNoteEn}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Hero example word card */}
      {letter.targetWords[0] ? (
        <button
          type="button"
          onClick={() => onPlayWordAudio(letter.targetWords[0], letter.audioPath)}
          className="myth-tactile flex w-full items-center justify-between gap-3 rounded-[22px] border-2 border-aegean-border bg-cycladic-white px-4 py-3 text-left shadow-[0_5px_0_#9BC1EE]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-aegean-mist text-[30px]">
              {letter.targetWords[0].emoji}
            </span>
            <div>
              <div className="text-[19px] font-black leading-tight text-aegean-navy">
                <span className="text-aegean-cobalt">
                  {Array.from(letter.targetWords[0].wordEl)[0]}
                </span>
                {Array.from(letter.targetWords[0].wordEl).slice(1).join('')}
              </div>
              <div className="text-[13px] font-bold text-aegean-navy-muted">
                {letter.targetWords[0].wordEn}
              </div>
            </div>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-aegean-sky-soft text-aegean-cobalt">
            <Volume2 className="h-5 w-5" />
          </span>
        </button>
      ) : null}

      {/* Primary CTA */}
      <MythButton
        variant="gold"
        size="kid"
        className="w-full"
        icon={<ArrowRight className="h-5 w-5" />}
        onClick={onNext}
      >
        Ξεκινάμε! • Start Tracing
      </MythButton>
    </div>
  );
}
