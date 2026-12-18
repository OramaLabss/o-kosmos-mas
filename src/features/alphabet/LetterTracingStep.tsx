import { ArrowRight, Volume2 } from 'lucide-react';
import { MythBadge, MythButton } from '../../components/ui/MythPrimitives';
import type { GreekLetterCurriculum } from '../../core/greekAlphabetCurriculum';
import { LetterDrawingCanvas } from './LetterDrawingCanvas';

interface LetterTracingStepProps {
  letter: GreekLetterCurriculum;
  mode: 'guided' | 'freehand';
  completedReps: number;
  requiredReps?: number;
  onRepPassed: () => void;
  onPlayLetterAudio: (audioPath: string) => void;
  onNext: () => void;
}

export function LetterTracingStep({
  letter,
  mode,
  completedReps,
  requiredReps = 3,
  onRepPassed,
  onPlayLetterAudio,
  onNext,
}: LetterTracingStepProps) {
  const isGuided = mode === 'guided';

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-2.5 pb-4">
      <div className="flex w-full items-center justify-between gap-2">
        <MythBadge tone={isGuided ? 'cobalt' : 'gold'} className="text-[11.5px]">
          {isGuided ? 'Στάδιο 2/5 • Γράψε με Οδηγό' : 'Στάδιο 3/5 • Γράψε Μόνος σου'}
        </MythBadge>
        <button
          type="button"
          onClick={() => onPlayLetterAudio(letter.audioPath)}
          className="myth-tactile inline-flex items-center gap-1 rounded-full border-2 border-aegean-border bg-cycladic-white px-2.5 py-1 text-[11.5px] font-extrabold text-aegean-cobalt"
        >
          <Volume2 className="h-3.5 w-3.5" />
          <span>{isGuided ? letter.nameEl : letter.upper}</span>
        </button>
      </div>

      <LetterDrawingCanvas
        letter={letter}
        mode={mode}
        completedReps={completedReps}
        requiredReps={requiredReps}
        onRepPassed={onRepPassed}
      />

      {completedReps >= requiredReps ? (
        <MythButton
          variant={isGuided ? 'olive' : 'gold'}
          size="kid"
          className="mt-1 w-full max-w-[340px]"
          icon={<ArrowRight className="h-5 w-5" />}
          onClick={onNext}
        >
          {isGuided
            ? 'Συνέχεια χωρίς Οδηγό • Draw Freehand!'
            : 'Βρες τις Λέξεις • Find the Words!'}
        </MythButton>
      ) : null}
    </div>
  );
}
