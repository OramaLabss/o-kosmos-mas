import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import {
  MIDDLE_SCHOOL_LEVELS,
  getDueNextAssignments,
  type DueAssignment,
} from '../../core/levelRelease';
import { usePlatformStore } from '../../store/usePlatformStore';
import { MiddleSchoolGameRunner } from './MiddleSchoolGameRunner';
import { MiddleSchoolHeader } from './MiddleSchoolHeader';
import {
  getModuleAvailability,
  getNextDueLevelAfterCurrent,
  getPinnedDueModules,
} from './middleSchoolHelpers';
import { MiddleSchoolOverviewGrid } from './MiddleSchoolOverviewGrid';

export function MiddleSchoolHubScreen() {
  const { levelId } = useParams<{ levelId?: string }>();
  const navigate = useNavigate();

  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const classroom = usePlatformStore((s) => s.classroom);
  const soundMuted = usePlatformStore((s) => s.soundMuted);
  const toggleSoundMuted = usePlatformStore((s) => s.toggleSoundMuted);
  const completeLevel = usePlatformStore((s) => s.completeLevel);

  const activeChild = useMemo(
    () => children.find((c) => c.id === activeChildId) ?? children[0] ?? null,
    [children, activeChildId],
  );

  const completedLevelIds = useMemo(
    () => new Set(activeChild?.completedLevelIds ?? []),
    [activeChild?.completedLevelIds],
  );

  const isSchoolLinked = Boolean(activeChild?.classroomId && classroom);

  const dueAssignments = useMemo<DueAssignment[]>(() => {
    if (!isSchoolLinked || !classroom) return [];
    return getDueNextAssignments({
      releases: classroom.releases,
      completedLevelIds,
      category: 'middle_school',
    });
  }, [isSchoolLinked, classroom, completedLevelIds]);

  const dueMap = useMemo(() => {
    const map = new Map<string, DueAssignment>();
    for (const item of dueAssignments) {
      map.set(item.level.id, item);
    }
    return map;
  }, [dueAssignments]);

  const pinnedDueModules = useMemo(
    () => getPinnedDueModules(isSchoolLinked, dueAssignments),
    [isSchoolLinked, dueAssignments],
  );

  const activeLevel = useMemo(
    () => (levelId ? MIDDLE_SCHOOL_LEVELS.find((l) => l.id === levelId) ?? null : null),
    [levelId],
  );

  const nextDueLevelAfterCurrent = useMemo(
    () => getNextDueLevelAfterCurrent(activeLevel, isSchoolLinked, dueAssignments),
    [activeLevel, isSchoolLinked, dueAssignments],
  );

  const completedCount = useMemo(
    () => MIDDLE_SCHOOL_LEVELS.filter((l) => completedLevelIds.has(l.id)).length,
    [completedLevelIds],
  );

  // If user navigates directly to a locked level in school mode, guard it gracefully
  const activeLevelLocked = useMemo(() => {
    if (!activeLevel) return false;
    const idx = MIDDLE_SCHOOL_LEVELS.findIndex((l) => l.id === activeLevel.id);
    if (idx < 0) return false;
    const state = getModuleAvailability(
      activeLevel,
      idx,
      isSchoolLinked,
      classroom,
      completedLevelIds,
    );
    return state === 'teacher_locked' || state === 'sequence_locked';
  }, [activeLevel, isSchoolLinked, classroom, completedLevelIds]);

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-gradient-to-b from-[#E6F4FE] via-[#F4F9FF] to-[#FFFDF6]">
      <MiddleSchoolHeader
        activeLevel={activeLevel}
        starBalance={activeChild?.starBalance ?? 0}
        soundMuted={soundMuted}
        onToggleSoundMuted={toggleSoundMuted}
        onNavigate={navigate}
      />

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-5">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 pb-6">
          {!activeLevel ? (
            <MiddleSchoolOverviewGrid
              activeChild={activeChild}
              classroom={classroom}
              isSchoolLinked={isSchoolLinked}
              completedLevelIds={completedLevelIds}
              completedCount={completedCount}
              pinnedDueModules={pinnedDueModules}
              dueMap={dueMap}
              onNavigate={navigate}
            />
          ) : activeLevelLocked ? (
            <section className="myth-panel-static mx-auto mt-6 flex max-w-md flex-col items-center gap-3 rounded-[24px] bg-white p-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <Lock className="h-7 w-7" />
              </div>
              <h2 className="text-[18px] font-black text-aegean-navy">
                Αυτή η ενότητα είναι κλειδωμένη
              </h2>
              <p className="text-[13.5px] font-semibold text-aegean-navy-muted">
                This module is locked until released by your teacher or unlocked in sequence.
              </p>
              <MythButton
                variant="cobalt"
                size="portal"
                onClick={() => navigate('/kid/middle-school')}
              >
                Back to Middle School Hub
              </MythButton>
            </section>
          ) : (
            <MiddleSchoolGameRunner
              key={activeLevel.id}
              activeLevel={activeLevel}
              activeChild={activeChild}
              nextDueLevelAfterCurrent={nextDueLevelAfterCurrent}
              onCompleteLevel={completeLevel}
              onNavigate={navigate}
            />
          )}
        </div>
      </main>
    </div>
  );
}
