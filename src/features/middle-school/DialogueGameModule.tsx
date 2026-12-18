import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { MythBadge, MythButton } from '../../components/ui/MythPrimitives';
import type { MsDialogueItem } from '../../core/middleSchoolCurriculum';
import { playTactileSfx } from '../../services/mythAudio';
import type { GameAnswerStatus } from './middleSchoolHelpers';

interface DialogueGameModuleProps {
  item: MsDialogueItem;
  isLastQuestion: boolean;
  onCorrectAnswer: () => void;
  onWrongAnswer: () => void;
  onAdvance: () => void;
}

export function DialogueGameModule({
  item,
  isLastQuestion,
  onCorrectAnswer,
  onWrongAnswer,
  onAdvance,
}: DialogueGameModuleProps) {
  const [selectedDialogueIdx, setSelectedDialogueIdx] = useState<number | null>(null);
  const [dialogueStatus, setDialogueStatus] = useState<GameAnswerStatus>('idle');

  const handlePickDialogueOption = (optionIdx: number) => {
    if (dialogueStatus === 'correct') return;
    const chosen = item.options[optionIdx];
    if (!chosen) return;
    setSelectedDialogueIdx(optionIdx);
    if (chosen.correct) {
      playTactileSfx('sparkle');
      setDialogueStatus('correct');
      onCorrectAnswer();
    } else {
      playTactileSfx('pop');
      setDialogueStatus('wrong');
      onWrongAnswer();
    }
  };

  return (
    <div className="myth-panel-static flex flex-col gap-4 rounded-[26px] bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <MythBadge tone="cobalt">
          {item.scenarioEl} • {item.scenarioEn}
        </MythBadge>
      </div>

      {/* Illustrated Speaker Bubble */}
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-sky-200 bg-sky-50 text-2xl">
          🦉
        </div>
        <div className="relative flex-1 rounded-2xl rounded-tl-sm border-2 border-sky-200 bg-sky-50/90 p-4">
          <div className="text-[18px] font-black leading-snug text-aegean-navy sm:text-[20px]">
            «{item.speakerPromptEl}»
          </div>
          <div className="mt-1 text-[13px] font-bold text-aegean-navy-muted">
            {item.speakerPromptEn}
          </div>
        </div>
      </div>

      <div className="text-[12px] font-black uppercase tracking-wider text-aegean-cobalt">
        Διάλεξε τη σωστή απάντηση • Choose the natural Greek reply:
      </div>

      {/* 3 Reply Choices */}
      <div className="flex flex-col gap-2.5">
        {item.options.map((opt, idx) => {
          const isPicked = selectedDialogueIdx === idx;
          const isCorrectPicked = dialogueStatus === 'correct' && opt.correct;
          const isWrongPicked = dialogueStatus === 'wrong' && isPicked && !opt.correct;

          return (
            <button
              key={opt.textEl}
              type="button"
              onClick={() => handlePickDialogueOption(idx)}
              className={`myth-tactile flex items-center justify-between gap-3 rounded-2xl border-2 p-3.5 text-left transition ${
                isCorrectPicked
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                  : isWrongPicked
                    ? 'border-rose-400 bg-rose-50 text-rose-950'
                    : 'border-aegean-border bg-white text-aegean-navy hover:border-aegean-cobalt hover:bg-sky-50/40'
              }`}
            >
              <div className="min-w-0">
                <div className="text-[15.5px] font-black leading-snug">{opt.textEl}</div>
                <div className="mt-0.5 text-[12px] font-bold opacity-75">{opt.textEn}</div>
              </div>
              {isCorrectPicked && (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                  <Check className="h-4 w-4" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {dialogueStatus === 'wrong' && (
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-[13px] font-extrabold text-amber-900">
          Όχι ακριβώς! Διάβασε ξανά την ερώτηση και διάλεξε άλλη απάντηση. • Not quite!
          Re-read the question and try another reply.
        </div>
      )}

      {dialogueStatus === 'correct' && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4 text-center">
          <div className="text-[14.5px] font-black text-emerald-900">
            Μπράβο! • Great reply! ✓
          </div>
          <p className="text-[12.5px] font-bold text-emerald-800">{item.explanationEn}</p>
          <MythButton
            variant="olive"
            size="kid"
            className="w-full sm:w-auto"
            icon={<ArrowRight className="h-5 w-5" />}
            onClick={onAdvance}
          >
            {isLastQuestion ? 'Ολοκλήρωση • Finish' : 'Επόμενος Διάλογος • Next'}
          </MythButton>
        </div>
      )}
    </div>
  );
}
