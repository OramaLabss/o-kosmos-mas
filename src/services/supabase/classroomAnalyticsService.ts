import { supabase } from '../../lib/supabase';
import type { ChildLevelProgressRecord } from '../../core/homeworkMatrix';
import type { ChildProfile, ClassroomStudentSummary } from '../../core/types';
import { formatRelativeTime, isUuid } from './shared';

export interface StudentAnalyticsSummary {
  studentId: string;
  displayName: string;
  levelsCompleted: number;
  totalStars: number;
  gamesPlayed: number;
  avgAccuracyPct: number;
  bestScore: number;
  favoriteGame: string;
  storiesCompleted: number;
  souvenirLabels: string[];
  lastActiveLabel: string;
}

export interface ClassroomAnalyticsBundle {
  source: 'cloud' | 'local';
  avgAccuracyPct: number;
  totalLevelsCompleted: number;
  totalGamesPlayed: number;
  totalStoriesCompleted: number;
  students: StudentAnalyticsSummary[];
}

const GAME_TYPE_LABELS: Record<string, string> = {
  listen_match: 'Ακούω & Βρίσκω • Listen & Match',
  letter_builder: 'Φτιάξε τη Λέξη • Letter Builder',
  agora_memory: 'Μνήμη Αγοράς • Memory Pairs',
  odyssey_island: 'Χάρτης Οδύσσειας • Odyssey Map',
};

/**
 * Queries EU Supabase (`child_level_progress`, `game_scores`, `story_sessions`, `child_souvenirs`)
 * for live Teacher Portal analytics, with seamless local demo fallback when exploring offline.
 */
export async function fetchClassroomAnalytics(params: {
  classroomId: string;
  students: ClassroomStudentSummary[];
  localChildren: ChildProfile[];
}): Promise<ClassroomAnalyticsBundle> {
  const classroomId = params.classroomId;
  const students = Array.isArray(params.students) ? params.students : [];
  const localChildren = Array.isArray(params.localChildren) ? params.localChildren : [];

  // Live EU Supabase query when connected to a real cloud classroom
  if (supabase && isUuid(classroomId) && students.length > 0) {
    const childIds = students
      .map((s) => s.linkedChildId ?? s.id)
      .filter((id) => isUuid(id));

    if (childIds.length > 0) {
      try {
        const [progRes, scoresRes, storiesRes, souvRes] = await Promise.all([
          supabase
            .from('child_level_progress')
            .select('child_id, level_id, completed, stars_earned')
            .in('child_id', childIds),
          supabase
            .from('game_scores')
            .select('child_id, game_type, score, accuracy, completed_at')
            .in('child_id', childIds)
            .order('completed_at', { ascending: false })
            .limit(200),
          supabase
            .from('story_sessions')
            .select('child_id, story_id, completed, updated_at')
            .in('child_id', childIds),
          supabase
            .from('child_souvenirs')
            .select('child_id, label_en, souvenir_type')
            .in('child_id', childIds),
        ]);

        if (!progRes.error && !scoresRes.error && !storiesRes.error && !souvRes.error) {
          const summaries: StudentAnalyticsSummary[] = students.map((st) => {
            const cid = st.linkedChildId ?? st.id;
            const progs = (progRes.data ?? []).filter((r) => r.child_id === cid);
            const scores = (scoresRes.data ?? []).filter((r) => r.child_id === cid);
            const stories = (storiesRes.data ?? []).filter((r) => r.child_id === cid && r.completed);
            const souvs = (souvRes.data ?? []).filter((r) => r.child_id === cid);

            const levelsCompleted = progs.filter((p) => p.completed).length;
            const totalStars = progs.reduce((acc, p) => {
              const stVal = Number(p.stars_earned ?? 0);
              return acc + (Number.isFinite(stVal) ? stVal : 0);
            }, 0);
            const accVals = scores
              .map((s) => Number(s.accuracy))
              .filter((n) => Number.isFinite(n) && n >= 0);
            const avgAccuracyPct =
              accVals.length > 0
                ? Math.round((accVals.reduce((a, b) => a + b, 0) / accVals.length) * 100)
                : 0;
            const bestScore = scores.reduce((max, s) => {
              const scVal = Number(s.score ?? 0);
              return Math.max(max, Number.isFinite(scVal) ? scVal : 0);
            }, 0);

            const freq = new Map<string, number>();
            for (const sc of scores) {
              const gt = String(sc.game_type ?? 'listen_match');
              freq.set(gt, (freq.get(gt) ?? 0) + 1);
            }
            let topType = 'listen_match';
            let topCount = -1;
            for (const [k, v] of freq.entries()) {
              if (v > topCount) {
                topType = k;
                topCount = v;
              }
            }

            return {
              studentId: st.id,
              displayName: st.displayName,
              levelsCompleted,
              totalStars,
              gamesPlayed: scores.length,
              avgAccuracyPct,
              bestScore,
              favoriteGame:
                scores.length > 0 ? (GAME_TYPE_LABELS[topType] ?? topType) : 'Ready to explore',
              storiesCompleted: new Set(stories.map((s) => s.story_id as string)).size,
              souvenirLabels: souvs.map(
                (s) => (s.label_en as string) || (s.souvenir_type as string),
              ),
              lastActiveLabel: scores[0]?.completed_at
                ? formatRelativeTime(scores[0].completed_at as string)
                : 'Joined class',
            };
          });

          const accList = summaries.filter((s) => s.gamesPlayed > 0).map((s) => s.avgAccuracyPct);
          return {
            source: 'cloud',
            avgAccuracyPct:
              accList.length > 0
                ? Math.round(accList.reduce((a, b) => a + b, 0) / accList.length)
                : 0,
            totalLevelsCompleted: summaries.reduce((a, s) => a + s.levelsCompleted, 0),
            totalGamesPlayed: summaries.reduce((a, s) => a + s.gamesPlayed, 0),
            totalStoriesCompleted: summaries.reduce((a, s) => a + s.storiesCompleted, 0),
            students: summaries,
          };
        }
      } catch {
        // Degrade gracefully to local fallback below when offline
      }
    }
  }

  // Zero students connected yet — return clean empty analytics (no demo data)
  if (students.length === 0) {
    return {
      source: 'cloud',
      avgAccuracyPct: 0,
      totalLevelsCompleted: 0,
      totalGamesPlayed: 0,
      totalStoriesCompleted: 0,
      students: [],
    };
  }

  const summaries: StudentAnalyticsSummary[] = students.map((st) => {
    const linked = st.linkedChildId
      ? localChildren.find((c) => c.id === st.linkedChildId)
      : undefined;

    return {
      studentId: st.id,
      displayName: linked?.displayName ?? st.displayName,
      levelsCompleted: linked?.completedLevelIds.length ?? 0,
      totalStars: linked?.starBalance ?? 0,
      gamesPlayed: linked?.completedLevelIds.length ?? 0,
      avgAccuracyPct: 0,
      bestScore: 0,
      favoriteGame: 'Ready to explore',
      storiesCompleted: 0,
      souvenirLabels: linked?.unlockedGifts ?? [],
      lastActiveLabel: 'Joined class',
    };
  });

  const accList = summaries.filter((s) => s.gamesPlayed > 0).map((s) => s.avgAccuracyPct);
  return {
    source: 'local',
    avgAccuracyPct:
      accList.length > 0 ? Math.round(accList.reduce((a, b) => a + b, 0) / accList.length) : 0,
    totalLevelsCompleted: summaries.reduce((a, s) => a + s.levelsCompleted, 0),
    totalGamesPlayed: summaries.reduce((a, s) => a + s.gamesPlayed, 0),
    totalStoriesCompleted: summaries.reduce((a, s) => a + s.storiesCompleted, 0),
    students: summaries,
  };
}

/**
 * Fetches per-child level progress records for all students linked to a classroom
 * (`child_profiles` -> `child_level_progress`) to power the Teacher Homework Completion Matrix.
 * Degrades gracefully to `[]` when offline, unconfigured, or empty.
 */
export async function fetchClassroomHomeworkProgress(
  classroomId: string,
): Promise<ChildLevelProgressRecord[]> {
  if (!supabase || !isUuid(classroomId)) {
    return [];
  }

  try {
    const { data: profiles, error: profilesError } = await supabase
      .from('child_profiles')
      .select('id')
      .eq('classroom_id', classroomId);

    if (profilesError || !Array.isArray(profiles) || profiles.length === 0) {
      return [];
    }

    const childIds = profiles
      .map((row) => String(row.id ?? ''))
      .filter((id) => isUuid(id));

    if (childIds.length === 0) {
      return [];
    }

    const { data: progressRows, error: progressError } = await supabase
      .from('child_level_progress')
      .select('child_id, level_id, completed, stars_earned, best_score, updated_at')
      .in('child_id', childIds);

    if (progressError || !Array.isArray(progressRows)) {
      return [];
    }

    return progressRows.map((row) => {
      const rawScore = row.best_score;
      const numericScore =
        rawScore !== null && rawScore !== undefined && Number.isFinite(Number(rawScore))
          ? Number(rawScore)
          : null;
      const completed = Boolean(row.completed);

      const rawStars = Number(row.stars_earned ?? 0);

      return {
        childId: String(row.child_id),
        levelId: String(row.level_id),
        completed,
        starsEarned: Number.isFinite(rawStars) ? rawStars : 0,
        bestScore: numericScore,
        completedAt: completed && row.updated_at ? String(row.updated_at) : null,
      };
    });
  } catch {
    return [];
  }
}

