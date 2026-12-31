import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ChildLevelProgressRecord } from '../../core/homeworkMatrix';
import type { ChildProfile, ClassroomStudentSummary } from '../../core/types';
import {
  fetchChildLearningEvents,
  type ChildLearningEventRecord,
} from '../../services/analyticsTracker';
import {
  fetchClassroomAnalytics,
  fetchClassroomHomeworkProgress,
  type ClassroomAnalyticsBundle,
} from '../../services/platformSupabase';
import { showToast } from '../../store/useToastStore';

interface AnalyticsCache {
  classroomId: string;
  bundle: ClassroomAnalyticsBundle;
  homeworkProgress: ChildLevelProgressRecord[];
}

interface LearningEventsCache {
  studentIdsKey: string;
  records: ChildLearningEventRecord[];
}

export function useClassroomAnalytics(
  activeClassroomId: string | null,
  activeStudents: ClassroomStudentSummary[],
  localChildren: ChildProfile[],
) {
  const [analyticsCache, setAnalyticsCache] = useState<AnalyticsCache | null>(null);
  const [eventsCache, setEventsCache] = useState<LearningEventsCache | null>(null);
  const [refreshingAnalytics, setRefreshingAnalytics] = useState(false);
  const [refreshingEvents, setRefreshingEvents] = useState(false);

  const activeStudentIdsKey = useMemo(
    () => activeStudents.map((s) => s.id).join(','),
    [activeStudents],
  );

  useEffect(() => {
    const ids = activeStudentIdsKey ? activeStudentIdsKey.split(',') : [];
    if (ids.length === 0) return;

    let cancelled = false;
    void fetchChildLearningEvents(ids)
      .then((records) => {
        if (!cancelled) {
          setEventsCache({ studentIdsKey: activeStudentIdsKey, records });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEventsCache({ studentIdsKey: activeStudentIdsKey, records: [] });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeStudentIdsKey]);

  useEffect(() => {
    if (!activeClassroomId) return;

    let cancelled = false;
    void Promise.all([
      fetchClassroomAnalytics({
        classroomId: activeClassroomId,
        students: activeStudents,
        localChildren,
      }),
      fetchClassroomHomeworkProgress(activeClassroomId),
    ])
      .then(([bundle, hwProgress]) => {
        if (!cancelled) {
          setAnalyticsCache({
            classroomId: activeClassroomId,
            bundle,
            homeworkProgress: hwProgress,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAnalyticsCache({
            classroomId: activeClassroomId,
            bundle: {
              source: 'local',
              avgAccuracyPct: 0,
              totalLevelsCompleted: 0,
              totalGamesPlayed: 0,
              totalStoriesCompleted: 0,
              students: [],
            },
            homeworkProgress: [],
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeClassroomId, activeStudents, localChildren]);

  const analytics =
    activeClassroomId && analyticsCache?.classroomId === activeClassroomId
      ? analyticsCache.bundle
      : null;

  const homeworkProgress = useMemo(
    () =>
      activeClassroomId && analyticsCache?.classroomId === activeClassroomId
        ? analyticsCache.homeworkProgress
        : [],
    [activeClassroomId, analyticsCache],
  );

  const learningEvents = useMemo(
    () =>
      activeStudentIdsKey && eventsCache?.studentIdsKey === activeStudentIdsKey
        ? eventsCache.records
        : [],
    [activeStudentIdsKey, eventsCache],
  );

  const loadingAnalytics =
    refreshingAnalytics ||
    (Boolean(activeClassroomId) && analyticsCache?.classroomId !== activeClassroomId);

  const loadingWordMastery =
    refreshingEvents ||
    (Boolean(activeStudentIdsKey) && eventsCache?.studentIdsKey !== activeStudentIdsKey);

  const loadAnalytics = useCallback(
    async (showFeedback = false) => {
      if (!activeClassroomId) return;
      setRefreshingAnalytics(true);
      setRefreshingEvents(true);
      try {
        const studentIds = activeStudents.map((s) => s.id);
        const [bundle, events, hwProgress] = await Promise.all([
          fetchClassroomAnalytics({
            classroomId: activeClassroomId,
            students: activeStudents,
            localChildren,
          }),
          studentIds.length > 0 ? fetchChildLearningEvents(studentIds) : Promise.resolve([]),
          fetchClassroomHomeworkProgress(activeClassroomId),
        ]);
        setAnalyticsCache({
          classroomId: activeClassroomId,
          bundle,
          homeworkProgress: hwProgress,
        });
        setEventsCache({ studentIdsKey: activeStudentIdsKey, records: events });
        if (showFeedback) {
          showToast({
            message: 'Classroom Insights Refreshed',
            subMessage:
              bundle.source === 'cloud'
                ? 'Synced live with your classroom.'
                : 'Updated from local student progress.',
            tone: 'olive',
          });
        }
      } catch {
        if (showFeedback) {
          showToast({
            message: 'Could not refresh classroom insights',
            subMessage: 'Please try again.',
            tone: 'danger',
          });
        }
      } finally {
        setRefreshingAnalytics(false);
        setRefreshingEvents(false);
      }
    },
    [activeClassroomId, activeStudentIdsKey, activeStudents, localChildren],
  );

  const effectiveHomeworkProgress = useMemo<ChildLevelProgressRecord[]>(() => {
    if (homeworkProgress.length > 0) return homeworkProgress;
    if (analytics?.source !== 'local') return [];
    const localRecords: ChildLevelProgressRecord[] = [];
    for (const student of activeStudents) {
      const childKey = student.linkedChildId ?? student.id;
      const localChild = localChildren.find((c) => c.id === childKey);
      if (!localChild) continue;
      for (const levelId of localChild.completedLevelIds) {
        localRecords.push({
          childId: childKey,
          levelId,
          completed: true,
          starsEarned: localChild.levelStars[levelId] ?? 3,
          bestScore: null,
          completedAt: null,
        });
      }
    }
    return localRecords;
  }, [homeworkProgress, analytics?.source, activeStudents, localChildren]);

  return {
    analytics,
    effectiveHomeworkProgress,
    learningEvents,
    loadingAnalytics,
    loadingWordMastery,
    loadAnalytics,
  };
}
