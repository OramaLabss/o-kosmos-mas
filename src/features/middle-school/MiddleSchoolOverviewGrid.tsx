import { BookOpen, Calendar, Check, Lock, Play, Sparkles, Star } from 'lucide-react';
import { MythBadge } from '../../components/ui/MythPrimitives';
import { MIDDLE_SCHOOL_LEVELS, type DueAssignment } from '../../core/levelRelease';
import { getMiddleSchoolGameKind } from '../../core/middleSchoolCurriculum';
import type { ChildProfile, Classroom } from '../../core/types';
import { playTactileSfx } from '../../services/mythAudio';
import { formatShortDateEl, formatShortDateEn } from '../../utils/dateFormatting';
import { GAME_GROUPS, getModuleAvailability } from './middleSchoolHelpers';

interface MiddleSchoolOverviewGridProps {
  activeChild: ChildProfile | null;
  classroom: Classroom | null;
  isSchoolLinked: boolean;
  completedLevelIds: Set<string>;
  completedCount: number;
  pinnedDueModules: DueAssignment[];
  dueMap: Map<string, DueAssignment>;
  onNavigate: (path: string) => void;
}

export function MiddleSchoolOverviewGrid({
  activeChild,
  classroom,
  isSchoolLinked,
  completedLevelIds,
  completedCount,
  pinnedDueModules,
  dueMap,
  onNavigate,
}: MiddleSchoolOverviewGridProps) {
  return (
    <>
      {/* Hero Summary Banner */}
      <section className="myth-panel-static rounded-[24px] bg-gradient-to-r from-[#0F4C81] via-[#1765A5] to-[#237BC2] p-4 text-white sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-sky-100">
              <BookOpen className="h-3.5 w-3.5" />
              <span>KS2 • Years 3–6 Greek</span>
            </div>
            <h1 className="mt-2 text-[20px] font-black leading-tight sm:text-[24px]">
              Γεια σου, {activeChild?.displayName || 'Μικρέ Ήρωα'}!
            </h1>
            <p className="mt-0.5 text-[13px] font-semibold text-sky-100">
              Master Greek articles (ο, η, το), build real sentences &amp; practise everyday
              dialogues.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-white/15 px-3.5 py-2 backdrop-blur-sm">
            <Sparkles className="h-5 w-5 text-amber-300" />
            <div className="leading-tight">
              <div className="text-[16px] font-black">
                {completedCount}/{MIDDLE_SCHOOL_LEVELS.length}
              </div>
              <div className="text-[11px] font-bold text-sky-100">Modules Done</div>
            </div>
          </div>
        </div>
      </section>

      {/* Teacher-Released Due Next Banner (School-Linked Mode) */}
      {isSchoolLinked && (
        <section className="myth-panel-static rounded-[22px] border-2 border-olympus-gold-border/80 bg-olympus-cream/90 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-aegean-cobalt" />
              <div>
                <h2 className="text-[15px] font-black text-aegean-navy">
                  Εργασία Εβδομάδας • Due Next
                </h2>
                <p className="text-[11.5px] font-bold text-aegean-navy-muted">
                  {classroom?.className} • {classroom?.teacherDisplayName}
                </p>
              </div>
            </div>
            <MythBadge tone="gold">School Mode</MythBadge>
          </div>

          {pinnedDueModules.length > 0 ? (
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {pinnedDueModules.map((assignment) => {
                const dueEl = formatShortDateEl(assignment.dueAt ?? null);
                const dueEn = formatShortDateEn(assignment.dueAt ?? null);
                return (
                  <button
                    key={assignment.level.id}
                    type="button"
                    onClick={() => {
                      playTactileSfx('pop');
                      onNavigate(`/kid/middle-school/${assignment.level.id}`);
                    }}
                    className="myth-tactile myth-card-clickable flex items-center justify-between gap-3 rounded-2xl bg-white p-3 text-left"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {assignment.isCompleted ? (
                          <MythBadge tone="olive">Ολοκληρώθηκε • Done</MythBadge>
                        ) : assignment.isOverdue ? (
                          <MythBadge tone="gold">Εκπρόθεσμο • Overdue</MythBadge>
                        ) : (
                          <MythBadge tone="cobalt">Νέο • Due Next</MythBadge>
                        )}
                        {dueEl && dueEn && (
                          <span className="text-[11px] font-extrabold text-aegean-navy-muted">
                            Έως {dueEl} ({dueEn})
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 truncate text-[14px] font-black text-aegean-navy">
                        {assignment.level.titleEl}
                      </div>
                      <div className="truncate text-[11.5px] font-bold text-aegean-navy-muted">
                        {assignment.level.title}
                      </div>
                    </div>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-aegean-cobalt text-white">
                      <Play className="h-4 w-4 fill-current" />
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="mt-2.5 rounded-xl bg-white/80 px-3 py-2 text-[12.5px] font-bold text-aegean-navy-muted">
              Ο δάσκαλος δεν έχει ξεκλειδώσει ακόμα ενότητες Δ-ΣΤ Δημοτικού. • Your teacher
              hasn&apos;t released any Middle School modules yet.
            </p>
          )}
        </section>
      )}

      {/* 3 Year 3–6 Game Groups (6 Modules Total) */}
      {GAME_GROUPS.map((group) => {
        const groupLevels = MIDDLE_SCHOOL_LEVELS.filter(
          (lvl) => getMiddleSchoolGameKind(lvl.id) === group.kind,
        );
        return (
          <section key={group.kind} className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2 px-1">
              <span className="text-xl" aria-hidden="true">
                {group.emoji}
              </span>
              <div className="min-w-0 leading-tight">
                <h2 className="text-[16px] font-black text-aegean-navy">
                  {group.titleEl}{' '}
                  <span className="font-extrabold text-aegean-cobalt">
                    • {group.titleEn}
                  </span>
                </h2>
                <p className="text-[12px] font-semibold text-aegean-navy-muted">
                  {group.subtitleEn}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {groupLevels.map((lvl) => {
                const globalIdx = MIDDLE_SCHOOL_LEVELS.findIndex((m) => m.id === lvl.id);
                const availability = getModuleAvailability(
                  lvl,
                  globalIdx,
                  isSchoolLinked,
                  classroom,
                  completedLevelIds,
                );
                const release = isSchoolLinked ? classroom?.releases[lvl.id] : undefined;
                const dueInfo = dueMap.get(lvl.id);
                const isLocked =
                  availability === 'teacher_locked' || availability === 'sequence_locked';
                const stars = activeChild?.levelStars?.[lvl.id] ?? 0;

                const releaseDateEl = formatShortDateEl(release?.releaseAt ?? null);
                const releaseDateEn = formatShortDateEn(release?.releaseAt ?? null);
                const dueDateEl = formatShortDateEl(dueInfo?.dueAt ?? null);
                const dueDateEn = formatShortDateEn(dueInfo?.dueAt ?? null);

                return (
                  <button
                    key={lvl.id}
                    type="button"
                    aria-disabled={isLocked}
                    onClick={() => {
                      if (isLocked) {
                        playTactileSfx('lock');
                        return;
                      }
                      playTactileSfx('pop');
                      onNavigate(`/kid/middle-school/${lvl.id}`);
                    }}
                    className={`flex flex-col justify-between gap-3 rounded-[20px] border-2 p-4 text-left transition ${
                      isLocked
                        ? 'myth-locked-flat cursor-not-allowed border-slate-200 bg-slate-100/90 opacity-85'
                        : `myth-tactile myth-card-clickable ${group.accentBorder} bg-white`
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                              isLocked
                                ? 'bg-slate-200 text-slate-600'
                                : `${group.accentBg} ${group.accentText}`
                            }`}
                          >
                            Term {lvl.termNumber}
                          </span>
                          {availability === 'completed' && (
                            <MythBadge tone="olive">
                              <Check className="mr-0.5 inline h-3 w-3" /> Replayable
                            </MythBadge>
                          )}
                          {availability === 'current' && !isLocked && (
                            <MythBadge tone="cobalt">Play Now</MythBadge>
                          )}
                          {availability === 'teacher_locked' && (
                            <MythBadge tone="locked">
                              <Lock className="mr-0.5 inline h-3 w-3" /> Teacher Lock
                            </MythBadge>
                          )}
                          {availability === 'sequence_locked' && (
                            <MythBadge tone="locked">
                              <Lock className="mr-0.5 inline h-3 w-3" /> Complete Previous
                            </MythBadge>
                          )}
                        </div>

                        <h3 className="mt-2 text-[15px] font-black text-aegean-navy">
                          {lvl.titleEl}
                        </h3>
                        <p className="text-[12.5px] font-bold text-aegean-navy-muted">
                          {lvl.title}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1">
                        {isLocked ? (
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-200 text-slate-500">
                            <Lock className="h-4 w-4" />
                          </span>
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-aegean-cobalt text-white">
                            <Play className="h-4 w-4 fill-current" />
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11.5px] font-extrabold">
                      {availability === 'teacher_locked' &&
                      release?.status === 'scheduled' &&
                      releaseDateEl &&
                      releaseDateEn ? (
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <Calendar className="h-3.5 w-3.5" />
                          Ανοίγει {releaseDateEl} • Unlocks {releaseDateEn}
                        </span>
                      ) : availability === 'teacher_locked' ? (
                        <span className="text-slate-500">Waiting for teacher release</span>
                      ) : dueDateEl && dueDateEn ? (
                        <span
                          className={
                            dueInfo?.isOverdue ? 'text-amber-700' : 'text-aegean-cobalt'
                          }
                        >
                          Έως {dueDateEl} • Due {dueDateEn}
                        </span>
                      ) : (
                        <span className="text-aegean-navy-muted">{lvl.skillTopic}</span>
                      )}

                      {!isLocked && (
                        <div className="flex items-center gap-0.5" aria-label={`${stars} stars`}>
                          {[1, 2, 3].map((n) => (
                            <Star
                              key={n}
                              className={`h-4 w-4 ${
                                n <= stars
                                  ? 'fill-olympus-gold text-olympus-gold-border'
                                  : 'text-slate-200'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}
