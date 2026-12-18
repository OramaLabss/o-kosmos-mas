import { ArrowRight, RotateCcw, Star } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import type { CurriculumLevel } from '../../core/types';
import { playTactileSfx } from '../../services/mythAudio';

interface MiddleSchoolCompletionCardProps {
  childDisplayName: string | undefined;
  activeLevel: CurriculumLevel;
  earnedStars: number;
  correctFirstTry: number;
  totalQuestions: number;
  nextDueLevelAfterCurrent: CurriculumLevel | null;
  onReplay: () => void;
  onNavigate: (path: string) => void;
}

export function MiddleSchoolCompletionCard({
  childDisplayName,
  activeLevel,
  earnedStars,
  correctFirstTry,
  totalQuestions,
  nextDueLevelAfterCurrent,
  onReplay,
  onNavigate,
}: MiddleSchoolCompletionCardProps) {
  return (
    <section className="myth-panel-static mx-auto mt-3 flex w-full max-w-lg flex-col items-center gap-4 rounded-[28px] border-2 border-olympus-gold-border bg-white p-6 text-center">
      <div className="flex items-center gap-2">
        {[1, 2, 3].map((n) => (
          <Star
            key={n}
            className={`h-11 w-11 transition-transform ${
              n <= earnedStars
                ? 'scale-110 fill-olympus-gold text-olympus-gold-border drop-shadow-sm'
                : 'text-slate-200'
            }`}
          />
        ))}
      </div>

      <div>
        <h2 className="text-[24px] font-black text-aegean-navy">
          Μπράβο, {childDisplayName || 'Ήρωα'}! 🎉
        </h2>
        <p className="mt-1 text-[14px] font-bold text-aegean-cobalt">
          {activeLevel.titleEl} • {activeLevel.title}
        </p>
      </div>

      <div className="grid w-full grid-cols-2 gap-3 rounded-2xl bg-aegean-surface p-3.5">
        <div>
          <div className="text-[20px] font-black text-aegean-navy">
            {correctFirstTry}/{totalQuestions}
          </div>
          <div className="text-[11.5px] font-bold text-aegean-navy-muted">
            First-Try Accuracy
          </div>
        </div>
        <div>
          <div className="text-[20px] font-black text-amber-600">+{earnedStars} ★</div>
          <div className="text-[11.5px] font-bold text-aegean-navy-muted">
            Stars Awarded
          </div>
        </div>
      </div>

      <div className="flex w-full flex-col gap-2.5 sm:flex-row">
        {nextDueLevelAfterCurrent && (
          <MythButton
            variant="gold"
            size="kid"
            className="w-full flex-1"
            icon={<ArrowRight className="h-5 w-5" />}
            onClick={() => onNavigate(`/kid/middle-school/${nextDueLevelAfterCurrent.id}`)}
          >
            Next Due Activity
          </MythButton>
        )}
        <MythButton
          variant="cobalt"
          size="portal"
          className="w-full flex-1"
          icon={<RotateCcw className="h-4 w-4" />}
          onClick={onReplay}
        >
          Replay
        </MythButton>
      </div>

      <button
        type="button"
        onClick={() => {
          playTactileSfx('pop');
          onNavigate('/kid/middle-school');
        }}
        className="text-[13px] font-extrabold text-aegean-cobalt underline-offset-4 hover:underline"
      >
        Επιστροφή στην Ενότητα • Back to Middle School Hub
      </button>
    </section>
  );
}
