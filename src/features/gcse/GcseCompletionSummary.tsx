import { ArrowRight, Award, RotateCcw, Sparkles, Star } from 'lucide-react';
import { estimateGcseBand } from '../../core/gcseCurriculum';
import { playTactileSfx } from '../../services/mythAudio';
import type { CompletionState } from './gcseTypes';

interface GcseCompletionSummaryProps {
  completionState: CompletionState;
  nextDueLevelId: string | null;
  onReplay: () => void;
  onNextModule: (nextLevelId: string) => void;
  onBackToHub: () => void;
}

export function GcseCompletionSummary({
  completionState,
  nextDueLevelId,
  onReplay,
  onNextModule,
  onBackToHub,
}: GcseCompletionSummaryProps) {
  const band = estimateGcseBand(completionState.accuracyPct, completionState.isHigher);

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-amber-300/35 bg-[#112242] p-6 text-center shadow-2xl">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/50 bg-amber-400/20 text-amber-300">
        <Award className="h-8 w-8" />
      </div>

      <p className="mt-3 text-xs font-extrabold tracking-wider text-amber-300 uppercase">
        Module Complete • Ολοκληρώθηκε
      </p>
      <h2 className="mt-1 text-2xl font-extrabold text-white">
        {completionState.accuracyPct}% Accuracy ({completionState.correctCount}/
        {completionState.totalCount})
      </h2>

      {/* Stars */}
      <div className="mt-3 flex items-center justify-center gap-2">
        {[1, 2, 3].map((n) => (
          <Star
            key={n}
            className={`h-7 w-7 ${
              n <= completionState.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
            }`}
          />
        ))}
      </div>

      <div className="mt-5 rounded-2xl border border-slate-700 bg-slate-950/75 p-4">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-0.5 text-xs font-extrabold text-amber-200">
          <Sparkles className="h-3.5 w-3.5" />
          Estimated Band: {band.gradeLabel}
        </span>
        <p className="mt-2 text-sm font-bold text-white">{band.feedbackEl}</p>
        <p className="mt-0.5 text-xs text-slate-300">{band.feedbackEn}</p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onReplay();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:border-amber-300/60"
        >
          <RotateCcw className="h-4 w-4" />
          Replay Module
        </button>

        {nextDueLevelId && (
          <button
            type="button"
            onClick={() => {
              playTactileSfx('sparkle');
              onNextModule(nextDueLevelId);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow hover:bg-amber-300"
          >
            Next Module
            <ArrowRight className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onBackToHub();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-400/10 px-4 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-400/20"
        >
          GCSE Study Hub
        </button>
      </div>
    </div>
  );
}
