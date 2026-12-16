import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, ClipboardList, GraduationCap } from 'lucide-react';
import { GCSE_DIFFICULTY_META, type GcseDifficulty } from '../../core/gcseCurriculum';
import {
  buildHomeworkMatrix,
  type ChildLevelProgressRecord,
  type HomeworkCellStatus,
} from '../../core/homeworkMatrix';
import type {
  ClassLevelRelease,
  ClassroomStudentSummary,
  CurriculumLevel,
  HomeworkCategory,
} from '../../core/types';
import type { ChildLearningEventRecord } from '../../services/analyticsTracker';
import { MythBadge, MythButton, MythCard } from './MythPrimitives';

export interface HomeworkMatrixPanelProps {
  students: ClassroomStudentSummary[];
  releases: Record<string, ClassLevelRelease>;
  progressRecords: ChildLevelProgressRecord[];
  learningEvents?: ChildLearningEventRecord[];
  loading?: boolean;
  onOpenReleases?: () => void;
  className?: string;
}

type MatrixCategoryFilter = 'all' | 'alphabet' | 'middle_school' | 'gcse' | 'odyssey';

const CATEGORY_FILTERS: { id: MatrixCategoryFilter; label: string }[] = [
  { id: 'all', label: 'All Released' },
  { id: 'alphabet', label: 'Alphabet' },
  { id: 'middle_school', label: 'Middle Y3–6' },
  { id: 'gcse', label: 'GCSE' },
  { id: 'odyssey', label: 'Odyssey' },
];

const STATUS_PILL_STYLES: Record<
  HomeworkCellStatus,
  { label: string; ariaLabel: string; className: string }
> = {
  done_on_time: {
    label: '✓ On Time',
    ariaLabel: 'Completed on time',
    className: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  },
  done_late: {
    label: '✓ Late',
    ariaLabel: 'Completed late',
    className: 'border-amber-300 bg-amber-50 text-amber-900',
  },
  overdue: {
    label: '! Overdue',
    ariaLabel: 'Overdue',
    className: 'border-rose-300 bg-rose-50 text-rose-900',
  },
  due_soon: {
    label: '• Due Soon',
    ariaLabel: 'Due soon',
    className: 'border-olympus-gold-border bg-olympus-cream text-aegean-navy',
  },
  open: {
    label: '• Open',
    ariaLabel: 'Open',
    className: 'border-sky-200 bg-sky-50 text-sky-900',
  },
  scheduled: {
    label: '◷ Opens',
    ariaLabel: 'Scheduled to open later',
    className: 'border-slate-200 bg-slate-100 text-slate-600',
  },
};

const GCSE_BAND_CARD_STYLES: Record<
  GcseDifficulty,
  { borderBg: string; badge: string; accent: string }
> = {
  basic: {
    borderBg: 'border-emerald-200 bg-emerald-50/70',
    badge: 'bg-emerald-600 text-white',
    accent: 'text-emerald-900',
  },
  intermediate: {
    borderBg: 'border-sky-200 bg-sky-50/70',
    badge: 'bg-sky-600 text-white',
    accent: 'text-sky-900',
  },
  advanced: {
    borderBg: 'border-amber-200 bg-amber-50/70',
    badge: 'bg-amber-600 text-white',
    accent: 'text-amber-900',
  },
  extra: {
    borderBg: 'border-violet-200 bg-violet-50/70',
    badge: 'bg-violet-600 text-white',
    accent: 'text-violet-900',
  },
};

function formatCompactDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
  }).format(d);
}

function getCompactLevelTitle(level: CurriculumLevel): string {
  if (level.category === 'alphabet') {
    const letter = level.skillTopicEl.split('•')[1]?.trim();
    const name = level.title.split('•')[1]?.trim();
    if (letter && name) return `${letter} ${name}`;
    return level.title;
  }
  if (level.category === 'gcse') {
    return level.title.replace(/^GCSE\s+/i, '');
  }
  return level.title;
}

export function HomeworkMatrixPanel({
  students,
  releases,
  progressRecords,
  learningEvents = [],
  loading = false,
  onOpenReleases,
  className = '',
}: HomeworkMatrixPanelProps) {
  const [selectedCategory, setSelectedCategory] = useState<MatrixCategoryFilter>('all');

  const matrix = useMemo(
    () =>
      buildHomeworkMatrix({
        students,
        releases,
        progressRecords,
        learningEvents,
        category: selectedCategory as HomeworkCategory | 'all',
      }),
    [students, releases, progressRecords, learningEvents, selectedCategory],
  );

  const totalReleasedAcrossAll = useMemo(
    () => Object.values(releases).filter((rel) => rel && rel.status !== 'locked').length,
    [releases],
  );

  const showGcseGradeBands = selectedCategory === 'gcse' || matrix.hasGcseActivity;

  return (
    <MythCard interactive={false} className={`flex flex-col gap-4 p-4 sm:p-6 ${className}`}>
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-aegean-border bg-aegean-mist text-aegean-cobalt"
            >
              <ClipboardList className="h-4 w-4" strokeWidth={2.6} />
            </span>
            <h2 className="text-[18px] sm:text-[21px] font-black text-aegean-navy leading-tight">
              Πίνακας Εργασιών • Homework Completion Matrix
            </h2>
          </div>
          <p className="mt-1 text-xs sm:text-sm font-bold text-aegean-navy-muted">
            Παρακολούθηση προόδου ανά μαθητή &amp; προθεσμία • Track on-time, late, and overdue homework across released lessons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <MythBadge tone="cobalt" className="tabular-nums">
            {matrix.columns.length}{' '}
            {matrix.columns.length === 1 ? 'Assignment' : 'Assignments'}
          </MythBadge>
          {loading ? <MythBadge tone="gold">Syncing…</MythBadge> : null}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="Filter homework matrix by curriculum category"
      >
        {CATEGORY_FILTERS.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedCategory(cat.id)}
              className={`min-h-[34px] rounded-full border-2 px-3 py-1 text-xs sm:text-[13px] font-black transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-aegean-cobalt ${
                isSelected
                  ? 'border-aegean-cobalt bg-aegean-cobalt text-cycladic-white'
                  : 'border-aegean-border bg-cycladic-white text-aegean-navy hover:bg-aegean-mist'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <div className="myth-panel-static rounded-[16px] p-3 sm:p-4 tabular-nums">
          <p className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Class Completion %
          </p>
          <p className="mt-1 text-xl sm:text-2xl font-black text-aegean-cobalt">
            {loading ? '—' : `${matrix.overallCompletionPercent}%`}
          </p>
        </div>

        <div className="myth-panel-static rounded-[16px] p-3 sm:p-4 tabular-nums">
          <p className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            On Time
          </p>
          <p className="mt-1 text-xl sm:text-2xl font-black text-emerald-700">
            {loading ? '—' : matrix.totalOnTime}
          </p>
        </div>

        <div className="myth-panel-static rounded-[16px] p-3 sm:p-4 tabular-nums">
          <p className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Overdue
          </p>
          <p
            className={`mt-1 text-xl sm:text-2xl font-black ${
              matrix.totalOverdue > 0 ? 'text-rose-700' : 'text-aegean-navy'
            }`}
          >
            {loading ? '—' : matrix.totalOverdue}
          </p>
        </div>
      </div>

      {/* Matrix Table or Friendly Empty State */}
      {totalReleasedAcrossAll === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[16px] border-2 border-dashed border-aegean-border bg-olympus-cream/65 p-6 text-center">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy"
          >
            <Calendar className="h-5 w-5" />
          </span>
          <div>
            <p className="text-base font-black text-aegean-navy">
              Δεν έχουν ανοίξει ακόμη εργασίες • No homework released yet
            </p>
            <p className="mt-1 max-w-md text-xs sm:text-sm font-bold text-aegean-navy-muted">
              Schedule or open Alphabet pairs, Odyssey islands, Middle School Y3–6, or GCSE lessons in the{' '}
              <strong className="text-aegean-navy">Lesson Releases</strong> tab to track student completion here.
            </p>
          </div>
          {onOpenReleases ? (
            <MythButton
              variant="cobalt"
              size="sm"
              icon={<Calendar className="h-3.5 w-3.5" />}
              onClick={onOpenReleases}
            >
              Go to Lesson Releases
            </MythButton>
          ) : null}
        </div>
      ) : matrix.columns.length === 0 ? (
        <div className="rounded-[16px] border-2 border-dashed border-aegean-border bg-aegean-mist/50 p-5 text-center">
          <p className="text-sm font-black text-aegean-navy">
            No released lessons in this category yet
          </p>
          <p className="mt-1 text-xs font-bold text-aegean-navy-muted">
            Switch to <strong className="text-aegean-navy">All Released</strong> or schedule lessons for this category in Lesson Releases.
          </p>
        </div>
      ) : students.length === 0 ? (
        <div className="rounded-[16px] border-2 border-dashed border-aegean-border bg-aegean-mist/50 p-5 text-center">
          <p className="text-sm font-black text-aegean-navy">
            {matrix.columns.length} released{' '}
            {matrix.columns.length === 1 ? 'assignment' : 'assignments'} ready — waiting for students to join
          </p>
          <p className="mt-1 text-xs font-bold text-aegean-navy-muted">
            Once families link their explorers, each student&apos;s completion status will appear row by row.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[16px] border-2 border-aegean-border bg-cycladic-white">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-aegean-border bg-aegean-mist/70">
                <th
                  scope="col"
                  className="sticky left-0 z-10 min-w-[140px] border-r-2 border-aegean-border bg-aegean-mist px-3 py-2.5 text-xs font-black uppercase tracking-wider text-aegean-navy"
                >
                  Μαθητής • Student
                </th>
                {matrix.columns.map((col) => {
                  const dueLabel = formatCompactDate(col.release.dueAt);
                  const openLabel = formatCompactDate(col.release.releaseAt);
                  return (
                    <th
                      key={col.level.id}
                      scope="col"
                      className="min-w-[116px] border-r border-aegean-border/60 px-2.5 py-2 align-top last:border-r-0"
                    >
                      <div className="flex flex-col gap-1">
                        <span
                          className="line-clamp-2 text-[11.5px] font-black leading-tight text-aegean-navy"
                          title={`${col.level.titleEl} • ${col.level.title}`}
                        >
                          {getCompactLevelTitle(col.level)}
                        </span>
                        <div className="flex flex-wrap items-center gap-1 text-[10px] font-extrabold tabular-nums">
                          {!col.isActive && openLabel ? (
                            <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-slate-700">
                              Opens {openLabel}
                            </span>
                          ) : dueLabel ? (
                            <span className="rounded-md bg-olympus-cream px-1.5 py-0.5 text-aegean-navy border border-olympus-gold-border/60">
                              Due {dueLabel}
                            </span>
                          ) : (
                            <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-sky-800">
                              Open
                            </span>
                          )}
                          <span className="text-aegean-navy-muted">
                            {col.completionPercent}%
                          </span>
                        </div>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-aegean-border/60">
              {matrix.rows.map((row) => (
                <tr key={row.student.id} className="hover:bg-aegean-mist/30">
                  <th
                    scope="row"
                    className="sticky left-0 z-10 min-w-[140px] border-r-2 border-aegean-border bg-cycladic-white px-3 py-2.5 align-middle font-normal"
                  >
                    <div className="flex flex-col">
                      <span className="truncate text-[13px] font-black text-aegean-navy">
                        {row.student.displayName}
                      </span>
                      <span className="text-[11px] font-bold text-aegean-navy-muted tabular-nums">
                        {row.completedCount}/{row.activeCount} done • {row.completionPercent}%
                      </span>
                    </div>
                  </th>
                  {matrix.columns.map((col) => {
                    const cell = row.cells[col.level.id];
                    const pill = STATUS_PILL_STYLES[cell.status];
                    const opensDate =
                      cell.status === 'scheduled'
                        ? formatCompactDate(col.release.releaseAt)
                        : null;
                    const pillText =
                      cell.status === 'scheduled' && opensDate
                        ? `◷ ${opensDate}`
                        : pill.label;

                    return (
                      <td
                        key={col.level.id}
                        className="border-r border-aegean-border/40 px-2 py-2 text-center align-middle last:border-r-0"
                      >
                        <span
                          aria-label={`${row.student.displayName} — ${col.level.title}: ${pill.ariaLabel}`}
                          title={
                            cell.bestScore !== null
                              ? `${pill.ariaLabel} • Score ${cell.bestScore}%`
                              : pill.ariaLabel
                          }
                          className={`inline-flex items-center justify-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-black tabular-nums ${pill.className}`}
                        >
                          {pillText}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* GCSE Grade-Band Tracker */}
      {showGcseGradeBands ? (
        <section
          aria-labelledby="gcse-grade-bands-heading"
          className="flex flex-col gap-2.5 border-t-2 border-aegean-border/70 pt-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-aegean-border bg-aegean-mist text-aegean-cobalt"
              >
                <GraduationCap className="h-4 w-4" strokeWidth={2.5} />
              </span>
              <h3
                id="gcse-grade-bands-heading"
                className="text-[14.5px] sm:text-[16px] font-black text-aegean-navy"
              >
                Βαθμολογικές Ζώνες GCSE • GCSE Grade Bands
              </h3>
            </div>
            <span className="text-[11px] font-bold text-aegean-navy-muted">
              Edexcel Greek (Grades 1–9)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {matrix.gcseGradeBands.map((bandSummary) => {
              const meta = GCSE_DIFFICULTY_META[bandSummary.band];
              const style = GCSE_BAND_CARD_STYLES[bandSummary.band];
              const shortLabel =
                bandSummary.band === 'extra' ? 'Extra' : bandSummary.labelEn;

              return (
                <div
                  key={bandSummary.band}
                  className={`flex flex-col justify-between gap-2 rounded-[14px] border-2 p-3 tabular-nums ${style.borderBg}`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-black ${style.badge}`}
                    >
                      {bandSummary.gradeRange} {shortLabel}
                    </span>
                    <span className="text-[10.5px] font-extrabold text-aegean-navy-muted">
                      {meta.labelEl}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <p className={`text-lg sm:text-xl font-black ${style.accent}`}>
                        {bandSummary.averageScore !== null
                          ? `${bandSummary.averageScore}%`
                          : '—'}
                      </p>
                      <p className="text-[10.5px] font-bold text-aegean-navy-muted">
                        Avg Score
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="inline-flex items-center gap-1 text-xs font-black text-aegean-navy">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        {bandSummary.completedModules}
                      </p>
                      <p className="text-[10.5px] font-bold text-aegean-navy-muted">
                        {bandSummary.attempts}{' '}
                        {bandSummary.attempts === 1 ? 'attempt' : 'attempts'}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </MythCard>
  );
}
