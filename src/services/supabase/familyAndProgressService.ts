import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';
import type {
  FamilySettings,
  GreekWearable,
  LaurelSkill,
  MiniGameResult,
  MythicCompanion,
  ReleaseStatus,
} from '../../core/types';
import { reportAppError } from '../errorReporter';
import {
  enqueueOfflineProgress,
  flushOfflineProgressQueue,
} from '../offlineProgressQueue';
import { isUuid } from './shared';

export async function updateCloudFamilySettings(
  familyId: string,
  patch: Partial<FamilySettings>,
): Promise<boolean> {
  if (!supabase || !isUuid(familyId)) return false;
  const dbPatch: Record<string, unknown> = {};
  if (patch.parentName !== undefined) dbPatch.parent_name = patch.parentName;
  if (patch.dailyLimitMinutes !== undefined) dbPatch.daily_limit_minutes = patch.dailyLimitMinutes;
  if (patch.dailyLimitEnabled !== undefined) dbPatch.daily_limit_enabled = patch.dailyLimitEnabled;
  if (patch.bedtimeStoryTime !== undefined) dbPatch.bedtime_story_time = patch.bedtimeStoryTime;
  if (patch.bedtimeModeEnabled !== undefined) dbPatch.bedtime_mode_enabled = patch.bedtimeModeEnabled;
  if (Object.keys(dbPatch).length === 0) return true;

  const { error } = await supabase.from('families').update(dbPatch).eq('id', familyId);
  return !error;
}

export async function createCloudChildProfile(input: {
  familyId: string;
  displayName: string;
  age: number;
  wearable: GreekWearable;
  companion: MythicCompanion;
}): Promise<string | null> {
  if (!supabase || !isUuid(input.familyId)) return null;
  const cleanName = (typeof input.displayName === 'string' ? input.displayName : '').trim();
  if (!cleanName) return null;
  const { data, error } = await supabase
    .from('child_profiles')
    .insert({
      family_id: input.familyId,
      display_name: cleanName,
      age: input.age,
      greek_wearable: input.wearable,
      mythic_companion: input.companion,
    })
    .select('id')
    .single();
  if (error || !data?.id) {
    reportAppError({
      action: 'create_child_profile',
      error: error ?? 'Insert returned no child profile ID',
      severity: 'error',
      userRole: 'parent',
      context: { age: input.age, wearable: input.wearable, companion: input.companion },
    });
    return null;
  }
  return data.id as string;
}

export async function linkCloudChildByClassCode(
  childId: string,
  classCode: string,
): Promise<{
  ok: boolean;
  classroom?: {
    id: string;
    schoolName: string;
    className: string;
    teacherDisplayName: string;
    classCode: string;
    activeTerm: 1 | 2 | 3;
  };
  error?: string;
}> {
  if (!supabase || !isUuid(childId)) return { ok: false, error: 'Local demo profile' };
  const cleanCode = (typeof classCode === 'string' ? classCode : '').trim().toUpperCase();
  if (!cleanCode) return { ok: false, error: 'Please enter a valid class code.' };
  const { data, error } = await supabase.rpc('link_child_by_class_code', {
    p_child_id: childId,
    p_class_code: cleanCode,
    p_policy_version: 'v1.0',
  });
  if (error) {
    reportAppError({
      action: 'link_child_by_class_code',
      error,
      severity: 'error',
      userRole: 'parent',
      context: { codePrefix: cleanCode.slice(0, 4) },
    });
    return { ok: false, error: error.message };
  }
  const res = data as {
    ok?: boolean;
    error?: string;
    classroom?: {
      id: string;
      schoolName: string;
      className: string;
      teacherDisplayName: string;
      classCode: string;
      activeTerm: 1 | 2 | 3;
    };
  } | null;
  return { ok: Boolean(res?.ok), classroom: res?.classroom, error: res?.error };
}

export async function unlinkCloudChildFromClass(
  childId: string,
  familyId: string | null,
): Promise<boolean> {
  if (!supabase || !isUuid(childId)) return false;
  const { error } = await supabase
    .from('child_profiles')
    .update({ classroom_id: null })
    .eq('id', childId);

  if (!error && isUuid(familyId)) {
    await supabase
      .from('parent_consents')
      .update({ revoked_at: new Date().toISOString() })
      .eq('family_id', familyId)
      .eq('child_id', childId)
      .eq('consent_type', 'school_class_link')
      .is('revoked_at', null);
  }
  return !error;
}

export async function persistCloudLevelCompletion(params: {
  childId: string;
  levelId: string;
  islandId: string;
  starsEarned: number;
  newStarBalance: number;
  score?: number;
  accuracy?: number;
  souvenir?: { type: string; labelEl?: string; labelEn?: string };
  skipOfflineQueue?: boolean;
}): Promise<boolean> {
  if (!supabase || !isUuid(params.childId)) return false;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    if (!params.skipOfflineQueue) {
      enqueueOfflineProgress({ kind: 'level_completion', payload: params });
    }
    return false;
  }

  const nowIso = new Date().toISOString();
  const score = params.score ?? Math.round((params.starsEarned / 3) * 100);

  const ops: PromiseLike<unknown>[] = [
    supabase.from('child_level_progress').upsert(
      {
        child_id: params.childId,
        island_id: params.islandId,
        level_id: params.levelId,
        completed: true,
        stars_earned: params.starsEarned,
        best_score: score,
        completed_at: nowIso,
      },
      { onConflict: 'child_id,level_id' },
    ),
    supabase.from('game_scores').insert({
      child_id: params.childId,
      game_type: 'odyssey_island',
      island_id: params.islandId,
      level_id: params.levelId,
      score,
      accuracy: params.accuracy ?? 1,
      hints_used: 0,
      attempts: 1,
      device_type:
        typeof window !== 'undefined' && window.innerWidth < 768
          ? 'phone'
          : typeof window !== 'undefined' && window.innerWidth < 1024
            ? 'tablet'
            : 'desktop',
      completed_at: nowIso,
    }),
    supabase
      .from('child_profiles')
      .update({
        star_balance: params.newStarBalance,
        current_island: params.islandId,
        last_active: nowIso,
      })
      .eq('id', params.childId),
  ];

  if (params.souvenir) {
    ops.push(
      supabase.from('child_souvenirs').upsert(
        {
          child_id: params.childId,
          island_id: params.islandId,
          souvenir_type: params.souvenir.type,
          label_el: params.souvenir.labelEl ?? null,
          label_en: params.souvenir.labelEn ?? null,
        },
        { onConflict: 'child_id,island_id,souvenir_type' },
      ),
    );
  }

  try {
    const results = (await Promise.all(ops)) as Array<{ error?: unknown } | null>;
    if (results.some((r) => Boolean(r?.error))) {
      if (!params.skipOfflineQueue) {
        enqueueOfflineProgress({ kind: 'level_completion', payload: params });
      }
      return false;
    }
    return true;
  } catch {
    if (!params.skipOfflineQueue) {
      enqueueOfflineProgress({ kind: 'level_completion', payload: params });
    }
    return false;
  }
}

export async function persistCloudMiniGameScore(params: {
  childId: string;
  result: MiniGameResult;
  newStarBalance: number;
  skipOfflineQueue?: boolean;
}): Promise<boolean> {
  if (!supabase || !isUuid(params.childId)) return false;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    if (!params.skipOfflineQueue) {
      enqueueOfflineProgress({ kind: 'mini_game_score', payload: params });
    }
    return false;
  }

  const nowIso = new Date().toISOString();
  const { result } = params;
  const islandId = result.islandId ?? 'agora_games';
  const levelId = result.levelId ?? `mini_${result.gameType}`;

  const safeFinite = (val: number, fallback: number): number =>
    Number.isFinite(val) ? val : fallback;
  const ops: PromiseLike<unknown>[] = [
    supabase.from('game_scores').insert({
      child_id: params.childId,
      game_type: result.gameType,
      island_id: islandId,
      level_id: levelId,
      score: Math.max(0, Math.min(100, Math.round(safeFinite(result.score, 0)))),
      accuracy: Math.max(0, Math.min(1, safeFinite(result.accuracy, 0))),
      time_spent_secs: Math.max(0, Math.round(safeFinite(result.timeSpentSecs, 0))),
      hints_used: Math.max(0, Math.round(safeFinite(result.hintsUsed, 0))),
      attempts: Math.max(1, Math.round(safeFinite(result.attempts, 1))),
      device_type:
        typeof window !== 'undefined' && window.innerWidth < 768
          ? 'phone'
          : typeof window !== 'undefined' && window.innerWidth < 1024
            ? 'tablet'
            : 'desktop',
      details: { starsEarned: result.starsEarned },
      completed_at: nowIso,
    }),
    supabase
      .from('child_profiles')
      .update({
        star_balance: params.newStarBalance,
        last_active: nowIso,
      })
      .eq('id', params.childId),
  ];

  if (result.souvenir) {
    ops.push(
      supabase.from('child_souvenirs').upsert(
        {
          child_id: params.childId,
          island_id: islandId,
          souvenir_type: result.souvenir.type,
          label_el: result.souvenir.labelEl,
          label_en: result.souvenir.labelEn,
        },
        { onConflict: 'child_id,island_id,souvenir_type' },
      ),
    );
  }

  try {
    const results = (await Promise.all(ops)) as Array<{ error?: unknown } | null>;
    if (results.some((r) => Boolean(r?.error))) {
      if (!params.skipOfflineQueue) {
        enqueueOfflineProgress({ kind: 'mini_game_score', payload: params });
      }
      return false;
    }
    return true;
  } catch {
    if (!params.skipOfflineQueue) {
      enqueueOfflineProgress({ kind: 'mini_game_score', payload: params });
    }
    return false;
  }
}

export async function syncQueuedOfflineProgress(): Promise<{
  flushed: number;
  remaining: number;
}> {
  return flushOfflineProgressQueue({
    persistLevelCompletion: (payload) =>
      persistCloudLevelCompletion({ ...payload, skipOfflineQueue: true }),
    persistMiniGameScore: (payload) =>
      persistCloudMiniGameScore({ ...payload, skipOfflineQueue: true }),
  });
}

export async function recordCloudStorySession(params: {
  childId?: string | null;
  userId?: string | null;
  storyId: string;
  lastNodeKey?: string;
  lastChoice?: string | null;
  completed?: boolean;
  sleepTimerMinutes?: number | null;
}): Promise<void> {
  if (!supabase) return;
  const validChild = isUuid(params.childId) ? params.childId : null;
  const validUser = isUuid(params.userId) ? params.userId : null;
  if (!validChild && !validUser) return;

  await supabase.from('story_sessions').insert({
    child_id: validChild,
    user_id: validChild ? null : validUser,
    story_id: params.storyId,
    last_node_key: params.lastNodeKey ?? (params.completed ? 'moral' : 'choice_outcome'),
    last_choice: params.lastChoice ?? null,
    completed: Boolean(params.completed),
    sleep_timer_minutes: params.sleepTimerMinutes ?? null,
  });
}

export async function upsertClassLevelRelease(
  classroomId: string,
  levelId: string,
  status: ReleaseStatus,
  releaseAt: string | null,
  dueAt?: string | null,
): Promise<boolean> {
  if (!supabase || !isUuid(classroomId)) return false;
  const { error } = await supabase.from('class_level_releases').upsert(
    {
      classroom_id: classroomId,
      level_id: levelId,
      status,
      release_at: releaseAt,
      due_at: dueAt ?? null,
    },
    { onConflict: 'classroom_id,level_id' },
  );
  return !error;
}

export const upsertCloudLevelRelease = upsertClassLevelRelease;

export async function deleteClassLevelRelease(
  classroomId: string,
  levelId: string,
): Promise<void> {
  if (!supabase || !isUuid(classroomId)) return;
  await supabase
    .from('class_level_releases')
    .delete()
    .eq('classroom_id', classroomId)
    .eq('level_id', levelId);
}

export async function recordCloudLaurelAward(input: {
  classroomId: string;
  childId: string;
  skillName: LaurelSkill;
  points: number;
  note: string;
  authorName: string;
}): Promise<boolean> {
  if (!supabase || !isUuid(input.classroomId) || !isUuid(input.childId)) {
    return false;
  }
  const [evRes, postRes] = await Promise.all([
    supabase.from('laurel_point_events').insert({
      classroom_id: input.classroomId,
      child_id: input.childId,
      skill_name: input.skillName,
      points: input.points,
      note: input.note,
    }),
    supabase.from('class_story_posts').insert({
      classroom_id: input.classroomId,
      child_id: input.childId,
      author_name: input.authorName,
      message: input.note,
    }),
  ]);
  return !evRes.error && !postRes.error;
}

export async function postCloudClassStory(
  classroomId: string,
  authorName: string,
  message: string,
): Promise<boolean> {
  if (!supabase || !isUuid(classroomId)) return false;
  const cleanMessage = (typeof message === 'string' ? message : '').trim();
  if (!cleanMessage) return false;
  const { error } = await supabase.from('class_story_posts').insert({
    classroom_id: classroomId,
    author_name: authorName,
    message: cleanMessage,
  });
  return !error;
}

export async function exportCloudFamilyData(): Promise<{
  ok: boolean;
  payload?: unknown;
  error?: string;
}> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('export_family_data');
  if (error) return { ok: false, error: error.message };
  return { ok: true, payload: data };
}

export async function deleteCloudFamilyData(): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { error } = await supabase.rpc('delete_family_data');
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export function subscribeClassroomRealtime(
  classroomId: string,
  onRemoteChange: () => void,
): (() => void) | null {
  if (!supabase || !isUuid(classroomId)) return null;
  const channel: RealtimeChannel = supabase
    .channel(`classroom-${classroomId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'class_level_releases',
        filter: `classroom_id=eq.${classroomId}`,
      },
      () => onRemoteChange(),
    )
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'class_story_posts',
        filter: `classroom_id=eq.${classroomId}`,
      },
      () => onRemoteChange(),
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}
