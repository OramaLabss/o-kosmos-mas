import { GreekWordChip, MythBadge, MythCard } from '../../components/ui/MythPrimitives';
import { CURRICULUM_LEVELS } from '../../core/levelRelease';
import type { Classroom } from '../../core/types';
import { TERM_VOCABULARY, formatScheduledBadgeDate } from './teacherPortalUtils';

interface CurriculumTabProps {
  classroom: Classroom;
}

export function CurriculumTab({ classroom }: CurriculumTabProps) {
  return (
    <section className="flex flex-col gap-5">
      <MythCard interactive={false} className="p-5 sm:p-6">
        <h2 className="text-[20px] font-black text-aegean-navy">
          Odyssey Curriculum Map ({CURRICULUM_LEVELS.length} Islands)
        </h2>
        <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
          Full Term 1–3 progression, bilingual Greek vocabulary previews, Village Gift milestones,
          and live release status.
        </p>
      </MythCard>

      <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6">
        <div>
          <h3 className="text-lg font-black text-aegean-navy">
            Greek Vocabulary Taught by Term (Tap to Hear)
          </h3>
          <p className="mt-0.5 text-sm font-bold text-aegean-navy-muted">
            Preview the native Greek audio words introduced to students during each term.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {TERM_VOCABULARY.map((group) => (
            <div
              key={group.term}
              className="flex flex-col gap-2.5 rounded-2xl border-2 border-aegean-border bg-aegean-mist/55 p-4"
            >
              <div>
                <p className="text-sm font-black text-aegean-navy">{group.title}</p>
                <p className="text-xs font-extrabold text-aegean-cobalt">{group.titleEl}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {group.wordIds.map((wordId) => (
                  <GreekWordChip key={wordId} audioId={wordId} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </MythCard>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {CURRICULUM_LEVELS.map((level) => {
          const rel = classroom.releases[level.id];
          const status = rel?.status ?? 'locked';
          return (
            <MythCard
              interactive={false}
              key={level.id}
              className="flex flex-col justify-between gap-3 p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-aegean-cobalt">
                    Term {level.termNumber} • Level {level.levelIndex}
                  </span>
                  <h3 className="mt-0.5 text-lg font-black text-aegean-navy">
                    {level.title}{' '}
                    <span className="text-sm font-extrabold text-aegean-cobalt">
                      • {level.titleEl}
                    </span>
                  </h3>
                  <p className="text-sm font-bold text-aegean-navy-muted">
                    {level.skillTopic} • {level.skillTopicEl} • {level.islandName}
                  </p>
                </div>

                {status === 'unlocked' ? (
                  <MythBadge tone="olive">Unlocked</MythBadge>
                ) : status === 'scheduled' ? (
                  <MythBadge tone="gold">
                    Scheduled: {formatScheduledBadgeDate(rel?.releaseAt ?? null)}
                  </MythBadge>
                ) : (
                  <MythBadge tone="locked">Term {level.termNumber}</MythBadge>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 px-3.5 py-2.5 text-xs font-extrabold">
                <span className="text-aegean-navy-muted tabular-nums">
                  Completed: {rel?.completedCount ?? 0}/{classroom.totalStudents} students
                </span>
                {level.rewardGiftLabel ? (
                  <span className="text-aegean-cobalt">
                    Gift: {level.rewardGiftLabel}
                    {level.rewardGiftLabelEl ? ` (${level.rewardGiftLabelEl})` : ''}
                  </span>
                ) : null}
              </div>
            </MythCard>
          );
        })}
      </div>
    </section>
  );
}
