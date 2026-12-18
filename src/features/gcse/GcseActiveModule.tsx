import { ArrowLeft, Lock } from 'lucide-react';
import {
  getGcseExamPackByLevelId,
  getGcseThemeByLevelId,
  getGcseVerbTenseByLevelId,
} from '../../core/gcseCurriculum';
import { ExamSprintModule } from './ExamSprintModule';
import type { ModuleCompletionPayload } from './gcseTypes';
import { VerbTrainerModule } from './VerbTrainerModule';
import { VocabTrainerModule } from './VocabTrainerModule';

interface GcseActiveModuleProps {
  levelId: string;
  replayNonce: number;
  isModuleUnlocked: (id: string) => boolean;
  onComplete: (payload: ModuleCompletionPayload) => void;
  onBackToHub: () => void;
}

export function GcseActiveModule({
  levelId,
  replayNonce,
  isModuleUnlocked,
  onComplete,
  onBackToHub,
}: GcseActiveModuleProps) {
  const activeTheme = getGcseThemeByLevelId(levelId);
  const activeVerbTense = getGcseVerbTenseByLevelId(levelId);
  const activeExamPack = getGcseExamPackByLevelId(levelId);
  const activeModuleExists = Boolean(activeTheme || activeVerbTense || activeExamPack);
  const activeModuleLocked = Boolean(activeModuleExists && !isModuleUnlocked(levelId));

  if (activeModuleLocked) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-700 bg-[#112242] p-6 text-center shadow-xl">
        <Lock className="mx-auto h-10 w-10 text-amber-300" />
        <h2 className="mt-3 text-xl font-extrabold text-white">Scheduled by Your Teacher</h2>
        <p className="mt-1.5 text-sm text-slate-300">
          This GCSE module hasn’t been released to your class yet. Check your{' '}
          <strong className="text-amber-200">Due Next</strong> assignments on the GCSE Hub!
        </p>
        <button
          type="button"
          onClick={onBackToHub}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to GCSE Hub
        </button>
      </div>
    );
  }

  if (activeTheme) {
    return (
      <VocabTrainerModule
        key={`${activeTheme.levelId}-${replayNonce}`}
        theme={activeTheme}
        onComplete={onComplete}
      />
    );
  }

  if (activeVerbTense) {
    return (
      <VerbTrainerModule
        key={`${activeVerbTense.levelId}-${replayNonce}`}
        tenseMeta={activeVerbTense}
        onComplete={onComplete}
      />
    );
  }

  if (activeExamPack) {
    return (
      <ExamSprintModule
        key={`${activeExamPack.levelId}-${replayNonce}`}
        examPack={activeExamPack}
        onComplete={onComplete}
      />
    );
  }

  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-slate-700 bg-[#112242] p-6 text-center">
      <p className="text-lg font-extrabold text-white">GCSE module not found</p>
      <button
        type="button"
        onClick={onBackToHub}
        className="mt-4 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950"
      >
        Return to GCSE Hub
      </button>
    </div>
  );
}
