// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildLevelProgressRecord } from '../../../core/homeworkMatrix';
import type { ChildProfile, ClassroomStudentSummary } from '../../../core/types';
import type { ChildLearningEventRecord } from '../../../services/analyticsTracker';
import type { ClassroomAnalyticsBundle } from '../../../services/platformSupabase';

const fetchChildLearningEventsMock = vi.fn<(ids: string[]) => Promise<ChildLearningEventRecord[]>>();
const fetchClassroomAnalyticsMock = vi.fn<
  (args: {
    classroomId: string;
    students: ClassroomStudentSummary[];
    localChildren: ChildProfile[];
  }) => Promise<ClassroomAnalyticsBundle>
>();
const fetchClassroomHomeworkProgressMock = vi.fn<
  (classroomId: string) => Promise<ChildLevelProgressRecord[]>
>();
const showToastMock = vi.fn<(payload: unknown) => void>();

vi.mock('../../../services/analyticsTracker', () => ({
  fetchChildLearningEvents: (ids: string[]) => fetchChildLearningEventsMock(ids),
}));

vi.mock('../../../services/platformSupabase', () => ({
  fetchClassroomAnalytics: (args: {
    classroomId: string;
    students: ClassroomStudentSummary[];
    localChildren: ChildProfile[];
  }) => fetchClassroomAnalyticsMock(args),
  fetchClassroomHomeworkProgress: (classroomId: string) =>
    fetchClassroomHomeworkProgressMock(classroomId),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

import { useClassroomAnalytics } from '../useClassroomAnalytics';

const student1: ClassroomStudentSummary = {
  id: 's1',
  linkedChildId: 'c1',
  displayName: 'Elena',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  laurelPoints: 4,
  statusLabel: 'Active',
};

const student2: ClassroomStudentSummary = {
  id: 's2',
  displayName: 'Nikos',
  wearable: 'olive_pin',
  companion: 'pegasus_foal',
  laurelPoints: 2,
  statusLabel: 'Active',
};

const localChild1: ChildProfile = {
  id: 'c1',
  name: 'Elena',
  age: 6,
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  stars: 10,
  completedLevelIds: ['lvl-1', 'lvl-2'],
  levelStars: { 'lvl-1': 2 },
  storiesCompleted: [],
  unlockedSouvenirs: [],
  ownedWearables: [],
  ownedCompanions: [],
  laurelPoints: 4,
};

const cloudBundle: ClassroomAnalyticsBundle = {
  source: 'cloud',
  avgAccuracyPct: 88,
  totalLevelsCompleted: 5,
  totalGamesPlayed: 9,
  totalStoriesCompleted: 2,
  students: [],
};

const localBundle: ClassroomAnalyticsBundle = {
  source: 'local',
  avgAccuracyPct: 75,
  totalLevelsCompleted: 2,
  totalGamesPlayed: 3,
  totalStoriesCompleted: 1,
  students: [],
};

const hwRecord: ChildLevelProgressRecord = {
  childId: 'c1',
  levelId: 'lvl-1',
  completed: true,
  starsEarned: 3,
  bestScore: 95,
  completedAt: '2026-01-01T00:00:00Z',
};

const learningEvent: ChildLearningEventRecord = {
  id: 'ev-1',
  childId: 's1',
  eventType: 'word_tap',
  targetId: 'word_elia',
  createdAt: '2026-01-01T00:00:00Z',
};

const EMPTY_STUDENTS: ClassroomStudentSummary[] = [];
const STUDENTS_1: ClassroomStudentSummary[] = [student1];
const STUDENTS_1_2: ClassroomStudentSummary[] = [student1, student2];
const EMPTY_CHILDREN: ChildProfile[] = [];
const LOCAL_CHILDREN_1: ChildProfile[] = [localChild1];

describe('useClassroomAnalytics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchChildLearningEventsMock.mockResolvedValue([learningEvent]);
    fetchClassroomAnalyticsMock.mockResolvedValue(cloudBundle);
    fetchClassroomHomeworkProgressMock.mockResolvedValue([hwRecord]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('stays idle when classroomId is null and student list is empty', async () => {
    const { result } = renderHook(() =>
      useClassroomAnalytics(null, EMPTY_STUDENTS, EMPTY_CHILDREN),
    );
    expect(result.current.analytics).toBeNull();
    expect(result.current.effectiveHomeworkProgress).toEqual([]);
    expect(result.current.learningEvents).toEqual([]);
    expect(result.current.loadingAnalytics).toBe(false);
    expect(result.current.loadingWordMastery).toBe(false);

    await act(async () => {
      await result.current.loadAnalytics(true);
    });
    expect(fetchClassroomAnalyticsMock).not.toHaveBeenCalled();
  });

  it('loads analytics, homework progress, and learning events for an active classroom', async () => {
    const { result } = renderHook(() =>
      useClassroomAnalytics('cls-1', STUDENTS_1, LOCAL_CHILDREN_1),
    );
    expect(result.current.loadingAnalytics).toBe(true);
    expect(result.current.loadingWordMastery).toBe(true);

    await waitFor(() => {
      expect(result.current.loadingAnalytics).toBe(false);
      expect(result.current.loadingWordMastery).toBe(false);
    });

    expect(result.current.analytics).toEqual(cloudBundle);
    expect(result.current.effectiveHomeworkProgress).toEqual([hwRecord]);
    expect(result.current.learningEvents).toEqual([learningEvent]);
  });

  it('builds local fallback homework progress when source is local and remote progress is empty', async () => {
    fetchClassroomAnalyticsMock.mockResolvedValue(localBundle);
    fetchClassroomHomeworkProgressMock.mockResolvedValue([]);

    const { result } = renderHook(() =>
      useClassroomAnalytics('cls-1', STUDENTS_1_2, LOCAL_CHILDREN_1),
    );

    await waitFor(() => {
      expect(result.current.loadingAnalytics).toBe(false);
    });

    expect(result.current.effectiveHomeworkProgress).toEqual([
      {
        childId: 'c1',
        levelId: 'lvl-1',
        completed: true,
        starsEarned: 2,
        bestScore: null,
        completedAt: null,
      },
      {
        childId: 'c1',
        levelId: 'lvl-2',
        completed: true,
        starsEarned: 3,
        bestScore: null,
        completedAt: null,
      },
    ]);
  });

  it('shows refresh feedback toasts for cloud and local sources and handles empty students', async () => {
    const { result } = renderHook(() =>
      useClassroomAnalytics('cls-1', EMPTY_STUDENTS, EMPTY_CHILDREN),
    );
    await waitFor(() => expect(result.current.loadingAnalytics).toBe(false));

    await act(async () => {
      await result.current.loadAnalytics(true);
    });
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Classroom Insights Refreshed',
        subMessage: 'Synced live with your classroom.',
      }),
    );

    fetchClassroomAnalyticsMock.mockResolvedValueOnce(localBundle);
    await act(async () => {
      await result.current.loadAnalytics(true);
    });
    expect(showToastMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        subMessage: 'Updated from local student progress.',
      }),
    );

    showToastMock.mockClear();
    await act(async () => {
      await result.current.loadAnalytics(false);
    });
    expect(showToastMock).not.toHaveBeenCalled();
  });

  it('recovers gracefully when initial fetches or manual refresh reject', async () => {
    fetchChildLearningEventsMock.mockRejectedValueOnce(new Error('network'));
    fetchClassroomAnalyticsMock.mockRejectedValueOnce(new Error('network'));
    fetchClassroomHomeworkProgressMock.mockRejectedValueOnce(new Error('network'));

    const { result } = renderHook(() =>
      useClassroomAnalytics('cls-1', STUDENTS_1, LOCAL_CHILDREN_1),
    );

    await waitFor(() => {
      expect(result.current.loadingAnalytics).toBe(false);
      expect(result.current.loadingWordMastery).toBe(false);
    });
    expect(result.current.analytics?.source).toBe('local');
    expect(result.current.learningEvents).toEqual([]);

    fetchClassroomAnalyticsMock.mockRejectedValueOnce(new Error('offline'));
    await act(async () => {
      await result.current.loadAnalytics(true);
    });
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Could not refresh classroom insights',
        tone: 'danger',
      }),
    );
    expect(result.current.loadingAnalytics).toBe(false);
    expect(result.current.loadingWordMastery).toBe(false);

    showToastMock.mockClear();
    fetchClassroomAnalyticsMock.mockRejectedValueOnce(new Error('offline'));
    await act(async () => {
      await result.current.loadAnalytics(false);
    });
    expect(showToastMock).not.toHaveBeenCalled();
  });

  it('ignores stale responses after unmount', async () => {
    let resolveEvents!: (records: ChildLearningEventRecord[]) => void;
    let resolveAnalytics!: (bundle: ClassroomAnalyticsBundle) => void;
    fetchChildLearningEventsMock.mockReturnValueOnce(
      new Promise((r) => {
        resolveEvents = r;
      }),
    );
    fetchClassroomAnalyticsMock.mockReturnValueOnce(
      new Promise((r) => {
        resolveAnalytics = r;
      }),
    );

    const { unmount } = renderHook(() =>
      useClassroomAnalytics('cls-1', STUDENTS_1, EMPTY_CHILDREN),
    );
    unmount();

    await act(async () => {
      resolveEvents([learningEvent]);
      resolveAnalytics(cloudBundle);
      await Promise.resolve();
    });
    expect(fetchClassroomAnalyticsMock).toHaveBeenCalledTimes(1);
    expect(fetchChildLearningEventsMock).toHaveBeenCalledTimes(1);
  });
});
