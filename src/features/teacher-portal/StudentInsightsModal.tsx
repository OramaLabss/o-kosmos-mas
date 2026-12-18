import { Award, Star, Trophy, X } from 'lucide-react';
import {
  MythAvatar,
  MythBadge,
  MythButton,
  MythModal,
  getCompanionLabelEl,
  getWearableLabel,
} from '../../components/ui/MythPrimitives';
import type { ClassroomStudentSummary } from '../../core/types';
import type { ClassroomAnalyticsBundle } from '../../services/platformSupabase';

type StudentAnalyticsSummary = ClassroomAnalyticsBundle['students'][number];

interface StudentInsightsModalProps {
  student: ClassroomStudentSummary | null;
  summary: StudentAnalyticsSummary | null;
  onClose: () => void;
  onAwardLaurel: (student: ClassroomStudentSummary) => void;
}

export function StudentInsightsModal({
  student,
  summary,
  onClose,
  onAwardLaurel,
}: StudentInsightsModalProps) {
  return (
    <MythModal
      open={Boolean(student)}
      onClose={onClose}
      ariaLabelledBy="student-insights-title"
      maxWidthClass="max-w-lg"
    >
      {student ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <MythAvatar
                name={student.displayName}
                wearable={student.wearable}
                companion={student.companion}
                size="md"
                preferCompanionArt={student.displayName !== 'Elena'}
              />
              <div>
                <h2 id="student-insights-title" className="text-xl font-black text-aegean-navy">
                  {student.displayName} • Learning Insights
                </h2>
                <p className="text-xs font-bold text-aegean-navy-muted">
                  {student.statusLabel} • {getCompanionLabelEl(student.companion)} •{' '}
                  {getWearableLabel(student.wearable)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close student insights"
              className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {summary ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="myth-panel-static rounded-2xl p-3.5 tabular-nums">
                  <p className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                    Levels Completed
                  </p>
                  <p className="mt-1 text-2xl font-black text-olive-green">
                    {summary.levelsCompleted}
                  </p>
                </div>
                <div className="myth-panel-static rounded-2xl p-3.5 tabular-nums">
                  <p className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                    Star Balance
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-2xl font-black text-aegean-navy">
                    <Star className="h-5 w-5 fill-olympus-gold text-olympus-gold-dark" />
                    {summary.totalStars} ★
                  </p>
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/55 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-black text-aegean-navy tabular-nums">
                  <span>Mini-Games Played: {summary.gamesPlayed}</span>
                  <span className="text-aegean-cobalt">Best Score: {summary.bestScore}%</span>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-aegean-navy-muted tabular-nums">
                    <span>Average Accuracy</span>
                    <span className="text-aegean-navy">{summary.avgAccuracyPct}%</span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-aegean-border bg-cycladic-white">
                    <div
                      className="h-full rounded-full bg-olive-green transition-all"
                      style={{
                        width: `${Math.max(0, Math.min(100, summary.avgAccuracyPct))}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="text-xs font-bold text-aegean-navy-muted">
                  Favorite Greek Mini-Game:{' '}
                  <span className="font-black text-aegean-navy">{summary.favoriteGame}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-aegean-border bg-cycladic-white px-4 py-3 text-sm font-bold text-aegean-navy tabular-nums">
                <span>
                  Aesop&apos;s Fables Completed:{' '}
                  <strong className="font-black text-aegean-cobalt">
                    {summary.storiesCompleted}
                  </strong>
                </span>
                <span className="text-xs font-extrabold text-aegean-navy-muted">
                  Last Active: {summary.lastActiveLabel}
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                  Earned Village Souvenirs ({summary.souvenirLabels.length})
                </p>
                {summary.souvenirLabels.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {summary.souvenirLabels.map((label) => (
                      <MythBadge key={label} tone="gold">
                        <Trophy className="h-3.5 w-3.5" />
                        {label}
                      </MythBadge>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-2xl border-2 border-dashed border-aegean-border bg-aegean-mist/40 px-4 py-3 text-xs font-bold text-aegean-navy-muted">
                    No Village Souvenirs earned yet — encourage {student.displayName} to explore the
                    Odyssey Islands!
                  </p>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm font-bold text-aegean-navy-muted">
              Loading analytics for {student.displayName}...
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2.5 pt-1">
            <MythButton variant="white" size="portal" onClick={onClose}>
              Close
            </MythButton>
            <MythButton
              variant="gold"
              size="portal"
              icon={<Award className="h-4 w-4" />}
              onClick={() => {
                onClose();
                onAwardLaurel(student);
              }}
            >
              Award Laurel Points (+1 ★)
            </MythButton>
          </div>
        </div>
      ) : null}
    </MythModal>
  );
}
