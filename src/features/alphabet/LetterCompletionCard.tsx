import { ArrowRight, Sparkles } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import type { GreekLetterCurriculum } from '../../core/greekAlphabetCurriculum';

interface LetterCompletionCardProps {
  letter: GreekLetterCurriculum;
  childName: string;
  nextLetter: GreekLetterCurriculum | null;
  onPlayNext: (letterId: string) => void;
  onBackToHub: () => void;
}

export function LetterCompletionCard({
  letter,
  childName,
  nextLetter,
  onPlayNext,
  onBackToHub,
}: LetterCompletionCardProps) {
  return (
    <div className="mx-auto flex h-full w-full max-w-md flex-col items-center justify-center gap-4 py-4 text-center">
      <div className="flex flex-col items-center gap-3 rounded-[30px] border-[3px] border-olympus-gold-border bg-cycladic-white p-6 shadow-[0_8px_0_#D97706]">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-olympus-gold px-3.5 py-1 text-[14px] font-black text-aegean-navy">
          <Sparkles className="h-4 w-4" />
          <span>+3 ★ Αστέρια! • +3 Stars!</span>
        </div>

        <div className="flex h-24 w-24 items-center justify-center rounded-[26px] border-2 border-emerald-400 bg-emerald-50 text-[46px] font-black text-aegean-navy">
          {letter.upper} {letter.lower}
        </div>

        <h1 className="text-[22px] font-black leading-snug text-aegean-navy">
          Μπράβο, {childName}! Έμαθες το γράμμα {letter.upper} {letter.lower}!
        </h1>
        <p className="text-[13.5px] font-bold text-aegean-navy-muted">
          Amazing work! You mastered {letter.nameEl} ({letter.nameEn})!
        </p>

        <div className="mt-2 flex w-full flex-col gap-2.5">
          {nextLetter ? (
            <MythButton
              variant="gold"
              size="kid"
              className="w-full"
              icon={<ArrowRight className="h-5 w-5" />}
              onClick={() => onPlayNext(nextLetter.id)}
            >
              Επόμενο: {nextLetter.upper} {nextLetter.lower} • Play Next
            </MythButton>
          ) : null}

          <MythButton
            variant={nextLetter ? 'white' : 'cobalt'}
            size="portal"
            className="w-full"
            onClick={onBackToHub}
          >
            Πίσω στο Αλφάβητο • Back to Alphabet Hub
          </MythButton>
        </div>
      </div>
    </div>
  );
}
