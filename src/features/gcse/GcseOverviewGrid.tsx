import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  FileText,
  Lock,
  Table2,
} from 'lucide-react';
import {
  GCSE_ALL_LEVEL_IDS,
  GCSE_EXAM_TASKS,
  GCSE_THEMES,
  GCSE_VERB_TENSES,
} from '../../core/gcseCurriculum';
import type { DueAssignment } from '../../core/levelRelease';
import { playTactileSfx } from '../../services/mythAudio';
import { formatShortDateEl, formatShortDateEn } from '../../utils/dateFormatting';

interface GcseOverviewGridProps {
  isSchoolLinked: boolean;
  classroom: { schoolName: string; className: string } | null;
  masteredCount: number;
  dueAssignments: DueAssignment[];
  dueMap: Map<string, DueAssignment>;
  completedLevelIds: Set<string>;
  levelStars: Record<string, number>;
  isModuleUnlocked: (id: string) => boolean;
  onSelectModule: (levelId: string) => void;
}

export function GcseOverviewGrid({
  isSchoolLinked,
  classroom,
  masteredCount,
  dueAssignments,
  dueMap,
  completedLevelIds,
  levelStars,
  isModuleUnlocked,
  onSelectModule,
}: GcseOverviewGridProps) {
  const renderLevelStatusBadge = (id: string) => {
    const done = completedLevelIds.has(id);
    const stars = levelStars[id] ?? 0;
    const due = dueMap.get(id);
    const unlocked = isModuleUnlocked(id);

    if (!unlocked) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900/90 px-2.5 py-0.5 text-[11px] font-bold text-slate-400">
          <Lock className="h-3 w-3" />
          Locked
        </span>
      );
    }

    if (done) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
          <CheckCircle2 className="h-3 w-3" />
          Done {stars > 0 ? `• ${'★'.repeat(stars)}` : ''}
        </span>
      );
    }

    if (due?.isOverdue) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/50 bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
          Overdue
        </span>
      );
    }

    if (due) {
      const dueStr = formatShortDateEn(due.dueAt ?? null);
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/50 bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
          <Calendar className="h-3 w-3" />
          {dueStr ? `Due ${dueStr}` : 'Assigned'}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-200">
        Open Study
      </span>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-8">
      {/* Academic Hero Summary */}
      <section className="rounded-3xl border border-amber-300/25 bg-gradient-to-br from-[#14294F] via-[#10203F] to-[#0C1830] p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-0.5 text-[11px] font-bold tracking-wider text-amber-200 uppercase">
              Pearson Edexcel GCSE Greek (1GK0)
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
              GCSE Study Hub{' '}
              <span className="font-semibold text-amber-200">• Κέντρο Μελέτης GCSE</span>
            </h1>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              {isSchoolLinked && classroom
                ? `${classroom.schoolName} • ${classroom.className} — Teacher-guided releases with permanent replay`
                : 'Open Study Mode — Master all 5 Edexcel themes, 3 verb tenses & Paper 3/4 exam practice.'}
            </p>
          </div>

          <div className="min-w-[180px] rounded-2xl border border-slate-700/80 bg-slate-950/70 px-4 py-3">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-300">GCSE Progress</span>
              <span className="text-amber-300">
                {masteredCount}/{GCSE_ALL_LEVEL_IDS.length}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
                style={{
                  width: `${Math.min(100, Math.max(0, (masteredCount / Math.max(1, GCSE_ALL_LEVEL_IDS.length)) * 100))}%`,
                }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">
              Foundation (G1–5) & Higher (G6–9)
            </p>
          </div>
        </div>
      </section>

      {/* Pinned Weekly Homework (School-Linked Mode) */}
      {isSchoolLinked && dueAssignments.length > 0 && (
        <section className="rounded-3xl border border-amber-300/40 bg-[#152A4E]/95 p-4 shadow-lg sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-amber-300" />
              <h2 className="text-base font-extrabold text-white sm:text-lg">
                Εργασία Εβδομάδας • Due Next
              </h2>
            </div>
            <span className="text-xs font-semibold text-amber-200">
              {dueAssignments.filter((d) => !d.isCompleted).length} pending
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {dueAssignments.slice(0, 6).map((item) => {
              const dueEl = formatShortDateEl(item.dueAt ?? null);
              const dueEn = formatShortDateEn(item.dueAt ?? null);
              return (
                <button
                  key={item.level.id}
                  type="button"
                  onClick={() => {
                    playTactileSfx('pop');
                    onSelectModule(item.level.id);
                  }}
                  className="flex flex-col justify-between rounded-2xl border border-amber-300/30 bg-slate-950/70 p-3.5 text-left transition hover:border-amber-300 hover:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-white">{item.level.titleEl}</p>
                      <p className="text-xs text-slate-300">{item.level.title}</p>
                    </div>
                    {renderLevelStatusBadge(item.level.id)}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-slate-400">
                    <span>
                      {dueEl && dueEn ? `Προθεσμία: ${dueEl} (${dueEn})` : 'Active assignment'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      {item.isCompleted ? 'Replay' : 'Start'}
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Section 1: Edexcel Theme Vocabulary */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-amber-300" />
            <h2 className="text-base font-extrabold text-white sm:text-lg">
              1. Edexcel Theme Vocabulary{' '}
              <span className="font-semibold text-slate-400">• Λεξιλόγιο Θεμάτων 1–5</span>
            </h2>
          </div>
          <span className="hidden text-xs font-semibold text-slate-400 sm:inline">
            80 terms • Basic (G1–3) to Extra (G8–9)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GCSE_THEMES.map((theme) => {
            const unlocked = isModuleUnlocked(theme.levelId);
            return (
              <button
                key={theme.levelId}
                type="button"
                onClick={() => {
                  playTactileSfx(unlocked ? 'pop' : 'lock');
                  onSelectModule(theme.levelId);
                }}
                className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                  unlocked
                    ? 'border-slate-700/90 bg-[#122342]/90 hover:border-amber-300/70 hover:bg-[#172C52]'
                    : 'border-slate-800 bg-slate-950/60 opacity-70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg border border-amber-300/30 bg-amber-400/10 px-2 py-0.5 text-[11px] font-extrabold text-amber-200">
                      Theme {theme.themeNumber}
                    </span>
                    {renderLevelStatusBadge(theme.levelId)}
                  </div>
                  <h3 className="mt-2.5 text-base font-extrabold text-white">{theme.titleEl}</h3>
                  <p className="text-xs font-semibold text-slate-300">{theme.titleEn}</p>
                  <p className="mt-1.5 text-[11px] text-slate-400">{theme.subtopicsEn}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-700/60 pt-2.5 text-xs font-bold">
                  <span className="text-slate-300">Quiz + Flashcards</span>
                  <span className="inline-flex items-center gap-1 text-amber-300 transition group-hover:translate-x-0.5">
                    Study <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: Verbs & Tenses */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Table2 className="h-5 w-5 text-sky-300" />
            <h2 className="text-base font-extrabold text-white sm:text-lg">
              2. Verbs & Tenses{' '}
              <span className="font-semibold text-slate-400">• Ρήματα & Χρόνοι</span>
            </h2>
          </div>
          <span className="hidden text-xs font-semibold text-slate-400 sm:inline">
            10 core verbs × 6 pronouns
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {GCSE_VERB_TENSES.map((tense) => {
            const unlocked = isModuleUnlocked(tense.levelId);
            return (
              <button
                key={tense.levelId}
                type="button"
                onClick={() => {
                  playTactileSfx(unlocked ? 'pop' : 'lock');
                  onSelectModule(tense.levelId);
                }}
                className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                  unlocked
                    ? 'border-slate-700/90 bg-[#122342]/90 hover:border-sky-300/70 hover:bg-[#172C52]'
                    : 'border-slate-800 bg-slate-950/60 opacity-70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[11px] font-extrabold text-sky-200 uppercase">
                      {tense.tense}
                    </span>
                    {renderLevelStatusBadge(tense.levelId)}
                  </div>
                  <h3 className="mt-2.5 text-base font-extrabold text-white">{tense.titleEl}</h3>
                  <p className="text-xs font-semibold text-slate-300">{tense.titleEn}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{tense.subtitleEn}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-700/60 pt-2.5 text-xs font-bold">
                  <span className="text-slate-300">Table + 10-Q Drill</span>
                  <span className="inline-flex items-center gap-1 text-sky-300 transition group-hover:translate-x-0.5">
                    Practise <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Exam Reading & Translation */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-emerald-300" />
            <h2 className="text-base font-extrabold text-white sm:text-lg">
              3. Exam Reading & Translation{' '}
              <span className="font-semibold text-slate-400">• Κατανόηση & Μετάφραση</span>
            </h2>
          </div>
          <span className="hidden text-xs font-semibold text-slate-400 sm:inline">
            Paper 3 & Paper 4 style
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(['gcse-exam-foundation', 'gcse-exam-higher'] as const).map((examId) => {
            const pack = GCSE_EXAM_TASKS[examId];
            if (!pack) return null;
            const unlocked = isModuleUnlocked(examId);
            const isHigher = examId === 'gcse-exam-higher';
            return (
              <button
                key={examId}
                type="button"
                onClick={() => {
                  playTactileSfx(unlocked ? 'pop' : 'lock');
                  onSelectModule(examId);
                }}
                className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                  unlocked
                    ? 'border-slate-700/90 bg-[#122342]/90 hover:border-amber-300/70 hover:bg-[#172C52]'
                    : 'border-slate-800 bg-slate-950/60 opacity-70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-extrabold ${
                        isHigher
                          ? 'border-violet-400/40 bg-violet-500/15 text-violet-200'
                          : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      }`}
                    >
                      {pack.gradeBand}
                    </span>
                    {renderLevelStatusBadge(examId)}
                  </div>
                  <h3 className="mt-2.5 text-base font-extrabold text-white">{pack.tierLabelEl}</h3>
                  <p className="text-xs font-semibold text-slate-300">
                    {pack.tierLabelEn} • {pack.paperRef}
                  </p>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    3 Reading passages (Σωστό / Λάθος / Δεν αναφέρεται) + 3 Greek Translation tile
                    sprints.
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-700/60 pt-2.5 text-xs font-bold">
                  <span className="text-slate-300">9 Exam Questions</span>
                  <span className="inline-flex items-center gap-1 text-amber-300 transition group-hover:translate-x-0.5">
                    Start Paper <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
