import { useMemo } from 'react';
import { BookOpen, CheckCircle2, Sparkles } from 'lucide-react';
import { MythButton } from '../../../components/ui/MythPrimitives';
import { getDueNextAssignments, type DueAssignment } from '../../../core/levelRelease';
import type { Classroom } from '../../../core/types';

const GREEK_SHORT_WEEKDAYS = ['Κυρ', 'Δευ', 'Τρί', 'Τετ', 'Πέμ', 'Παρ', 'Σάβ'];
const EN_SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatDueBadge(dueAt: string | null): string | null {
  if (!dueAt) return null;
  const d = new Date(dueAt);
  if (Number.isNaN(d.getTime())) return null;
  const dayIdx = d.getDay();
  const diffDays = (d.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  if (diffDays >= -1 && diffDays <= 7) {
    return `Μέχρι ${GREEK_SHORT_WEEKDAYS[dayIdx]} • Due ${EN_SHORT_WEEKDAYS[dayIdx]}`;
  }
  const elDate = new Intl.DateTimeFormat('el-GR', { day: 'numeric', month: 'short' }).format(d);
  const enDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(d);
  return `Μέχρι ${elDate} • Due ${enDate}`;
}

function getAssignmentChipLabel(item: DueAssignment): { primary: string; secondary?: string } {
  if (item.category === 'alphabet') {
    const pair = item.level.skillTopicEl.split('•')[1]?.trim() || item.level.titleEl;
    const nameEl = item.level.titleEl.split('•')[1]?.trim();
    return { primary: pair, secondary: nameEl };
  }
  return { primary: item.level.titleEl };
}

interface DueHomeworkStripProps {
  classroomId?: string;
  completedLevelIds: string[];
  releases?: Classroom['releases'];
  onOpenAssignment: (item: DueAssignment) => void;
  onReplayLetters: () => void;
}

export function DueHomeworkStrip({
  classroomId,
  completedLevelIds,
  releases,
  onOpenAssignment,
  onReplayLetters,
}: DueHomeworkStripProps) {
  const dueNextState = useMemo(() => {
    if (!classroomId) {
      return {
        hasAny: false,
        allLatestCompleted: false,
        highlightItems: [] as DueAssignment[],
      };
    }

    const completedSet = new Set(completedLevelIds);
    const dueAssignments = getDueNextAssignments({
      releases: releases ?? {},
      completedLevelIds: completedSet,
    });

    if (dueAssignments.length === 0) {
      return {
        hasAny: false,
        allLatestCompleted: false,
        highlightItems: [] as DueAssignment[],
      };
    }

    const latestUncompleted = dueAssignments.filter((a) => !a.isCompleted && a.isLatestRelease);
    const hasLatestCompleted = dueAssignments.some((a) => a.isCompleted && a.isLatestRelease);
    const otherUncompleted = dueAssignments.filter((a) => !a.isCompleted && !a.isLatestRelease);

    if (latestUncompleted.length > 0) {
      return {
        hasAny: true,
        allLatestCompleted: false,
        highlightItems: latestUncompleted.slice(0, 4),
      };
    }
    if (hasLatestCompleted || otherUncompleted.length === 0) {
      return {
        hasAny: true,
        allLatestCompleted: true,
        highlightItems: [] as DueAssignment[],
      };
    }
    return {
      hasAny: true,
      allLatestCompleted: false,
      highlightItems: otherUncompleted.slice(0, 4),
    };
  }, [classroomId, completedLevelIds, releases]);

  if (!dueNextState.hasAny) {
    return null;
  }

  return (
    <section
      aria-label="Εργασία Εβδομάδας — Due Next"
      className="rounded-[18px] border-[2.5px] border-olympus-gold-border bg-olympus-cream px-3 py-2 shadow-[0_3px_0_#B45309] sm:rounded-[22px] sm:border-[3px] sm:px-4 sm:py-2.5 sm:shadow-[0_4px_0_#B45309]"
    >
      {dueNextState.allLatestCompleted ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-olive-green bg-olive-green/15 text-olive-green sm:h-9 sm:w-9">
              <CheckCircle2 className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[13.5px] font-black leading-tight text-aegean-navy sm:text-[15.5px]">
                Μπράβο! Ολοκλήρωσες την εργασία της εβδομάδας! ★
              </p>
              <p className="text-[11px] font-bold text-aegean-navy-muted sm:text-[12px]">
                Well done! Replay any earlier letter anytime.
              </p>
            </div>
          </div>
          <MythButton
            variant="white"
            size="sm"
            icon={<BookOpen className="h-3.5 w-3.5" />}
            onClick={onReplayLetters}
          >
            Επανάληψη • Replay Letters
          </MythButton>
        </div>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy sm:h-8 sm:w-8">
              <Sparkles className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[12.5px] font-black uppercase tracking-wider text-terracotta-deep sm:text-[13px]">
                Εργασία Εβδομάδας • Due Next
              </p>
              <p className="hidden text-[11.5px] font-bold text-aegean-navy-muted sm:block">
                Πάτησε για να ξεκινήσεις • Tap to play now
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:justify-end sm:gap-2">
            {dueNextState.highlightItems.map((item) => {
              const chip = getAssignmentChipLabel(item);
              const dueLabel = formatDueBadge(item.dueAt);
              return (
                <button
                  key={item.level.id}
                  type="button"
                  onClick={() => onOpenAssignment(item)}
                  className="myth-tactile myth-btn-cobalt inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-2.5 py-1 text-left sm:min-h-[42px] sm:gap-2 sm:rounded-2xl sm:px-3.5 sm:py-1.5"
                >
                  <span className="text-[14px] font-black leading-none text-cycladic-white sm:text-[16px]">
                    {chip.primary}
                  </span>
                  {chip.secondary ? (
                    <span className="hidden text-[11.5px] font-bold text-aegean-sky-soft md:inline">
                      {chip.secondary}
                    </span>
                  ) : null}
                  {dueLabel ? (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-black sm:px-2 sm:text-[11px] ${
                        item.isOverdue
                          ? 'bg-terracotta-deep text-cycladic-white'
                          : 'bg-olympus-gold text-aegean-navy'
                      }`}
                    >
                      {dueLabel}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
