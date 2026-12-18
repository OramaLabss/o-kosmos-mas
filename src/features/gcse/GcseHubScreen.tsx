import { useCallback, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, GraduationCap, Volume2, VolumeX } from 'lucide-react';
import { GCSE_ALL_LEVEL_IDS } from '../../core/gcseCurriculum';
import {
  getDueNextAssignments,
  isReleaseCurrentlyActive,
  type DueAssignment,
} from '../../core/levelRelease';
import type { HomeworkCategory } from '../../core/types';
import { trackChildLearningEvent } from '../../services/analyticsTracker';
import { playTactileSfx } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { GcseActiveModule } from './GcseActiveModule';
import { GcseCompletionSummary } from './GcseCompletionSummary';
import { GcseOverviewGrid } from './GcseOverviewGrid';
import {
  scoreToStars,
  type CompletionState,
  type ModuleCompletionPayload,
} from './gcseTypes';

// =========================================================================
// MAIN GCSE HUB & ACTIVE MODULE SCREEN
// =========================================================================

export function GcseHubScreen() {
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
      category: 'gcse' as HomeworkCategory,
    });
  }, [isSchoolLinked, classroom, completedLevelIds]);

  const dueMap = useMemo(() => {
    const map = new Map<string, DueAssignment>();
    for (const item of dueAssignments) {
      map.set(item.level.id, item);
    }
    return map;
  }, [dueAssignments]);

  const isModuleUnlocked = useCallback(
    (id: string): boolean => {
      if (completedLevelIds.has(id)) return true; // Permanent replay for completed modules
      if (!isSchoolLinked || !classroom) return true; // Family Mode: open study
      return isReleaseCurrentlyActive(classroom.releases[id]);
    },
    [completedLevelIds, isSchoolLinked, classroom],
  );

  const [completionState, setCompletionState] = useState<CompletionState | null>(null);
  const [replayNonce, setReplayNonce] = useState(0);

  const activeCompletion =
    completionState && levelId && completionState.levelId === levelId ? completionState : null;

  const navigateWithReset = useCallback(
    (path: string) => {
      setCompletionState(null);
      navigate(path);
    },
    [navigate],
  );

  const handleModuleComplete = useCallback(
    (payload: ModuleCompletionPayload) => {
      const accuracyPct =
        payload.totalCount > 0
          ? Math.round((payload.correctCount / payload.totalCount) * 100)
          : 100;
      const stars = scoreToStars(accuracyPct);

      playTactileSfx('sparkle');

      if (activeChild) {
        completeLevel(activeChild.id, payload.levelId, stars);
        trackChildLearningEvent({
          childId: activeChild.id,
          classroomId: activeChild.classroomId,
          eventType: 'mini_game_round',
          targetId: payload.levelId,
          metadata: {
            category: 'gcse',
            gameMode: payload.gameMode,
            correctCount: payload.correctCount,
            totalCount: payload.totalCount,
            accuracyPct,
            stars,
          },
        });
      }

      setCompletionState({
        levelId: payload.levelId,
        correctCount: payload.correctCount,
        totalCount: payload.totalCount,
        accuracyPct,
        stars,
        isHigher: Boolean(payload.isHigher),
      });
    },
    [activeChild, completeLevel],
  );

  const masteredCount = useMemo(
    () => GCSE_ALL_LEVEL_IDS.filter((id) => completedLevelIds.has(id)).length,
    [completedLevelIds],
  );

  const nextDueLevelId = useMemo(() => {
    const nextDue = dueAssignments.find((a) => !a.isCompleted && a.level.id !== levelId);
    if (nextDue) return nextDue.level.id;

    if (!levelId) return null;
    const currentIdx = GCSE_ALL_LEVEL_IDS.indexOf(levelId as (typeof GCSE_ALL_LEVEL_IDS)[number]);
    if (currentIdx >= 0) {
      for (let i = currentIdx + 1; i < GCSE_ALL_LEVEL_IDS.length; i += 1) {
        const candidate = GCSE_ALL_LEVEL_IDS[i];
        if (isModuleUnlocked(candidate)) return candidate;
      }
    }
    return null;
  }, [dueAssignments, levelId, isModuleUnlocked]);

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#091326] via-[#0E1C38] to-[#081021] text-slate-100">
      {/* Compact Academic Top Bar */}
      <header className="shrink-0 border-b border-amber-300/20 bg-[#0A162D]/95 px-3 py-2.5 backdrop-blur sm:px-5">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playTactileSfx('pop');
                if (levelId) {
                  navigateWithReset('/kid/gcse');
                } else {
                  navigateWithReset('/kid');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600/80 bg-slate-900/80 px-3 py-1.5 text-xs font-bold text-slate-100 transition hover:border-amber-300/60 hover:text-amber-200"
              aria-label={levelId ? 'Back to GCSE Hub' : 'Back to Kid Home'}
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{levelId ? 'GCSE Hub' : 'Home'}</span>
            </button>

            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-300/40 bg-amber-400/15 text-amber-300">
                <GraduationCap className="h-4 w-4" />
              </div>
              <div className="leading-tight">
                <p className="text-xs font-extrabold tracking-wide text-amber-300 uppercase">
                  GCSE Greek • Edexcel 1GK0
                </p>
                <p className="text-[11px] font-medium text-slate-300">
                  {activeChild ? activeChild.displayName : 'Student'} • Ages 12–16
                </p>
              </div>
            </div>
          </div>

          {/* Section Switcher: Lower / Middle Y3–6 / GCSE */}
          <div className="flex items-center gap-2">
            <nav
              aria-label="Age Section Switcher"
              className="inline-flex rounded-xl border border-slate-700 bg-slate-900/90 p-0.5 text-[11px] font-bold"
            >
              <button
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  navigateWithReset('/kid');
                }}
                className="rounded-lg px-2.5 py-1 text-slate-300 transition hover:text-white"
              >
                Lower
              </button>
              <button
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  navigateWithReset('/kid/middle');
                }}
                className="rounded-lg px-2.5 py-1 text-slate-300 transition hover:text-white"
              >
                Middle Y3–6
              </button>
              <button
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  navigateWithReset('/kid/gcse');
                }}
                className="rounded-lg bg-amber-400 px-2.5 py-1 text-slate-950 shadow"
              >
                GCSE
              </button>
            </nav>

            <button
              type="button"
              onClick={() => toggleSoundMuted()}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/80 text-slate-200 hover:border-amber-300/50"
              aria-label={soundMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            >
              {soundMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-5 sm:py-6">
        {activeCompletion ? (
          <GcseCompletionSummary
            completionState={activeCompletion}
            nextDueLevelId={nextDueLevelId}
            onReplay={() => {
              setCompletionState(null);
              setReplayNonce((n) => n + 1);
            }}
            onNextModule={(nextId) => navigateWithReset(`/kid/gcse/${nextId}`)}
            onBackToHub={() => navigateWithReset('/kid/gcse')}
          />
        ) : levelId ? (
          <GcseActiveModule
            levelId={levelId}
            replayNonce={replayNonce}
            isModuleUnlocked={isModuleUnlocked}
            onComplete={handleModuleComplete}
            onBackToHub={() => navigateWithReset('/kid/gcse')}
          />
        ) : (
          <GcseOverviewGrid
            isSchoolLinked={isSchoolLinked}
            classroom={classroom}
            masteredCount={masteredCount}
            dueAssignments={dueAssignments}
            dueMap={dueMap}
            completedLevelIds={completedLevelIds}
            levelStars={activeChild?.levelStars ?? {}}
            isModuleUnlocked={isModuleUnlocked}
            onSelectModule={(id) => navigateWithReset(`/kid/gcse/${id}`)}
          />
        )}
      </main>
    </div>
  );
}
