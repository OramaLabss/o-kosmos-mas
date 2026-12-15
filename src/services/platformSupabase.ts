import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { AESOP_FABLES, CURRICULUM_LEVELS } from '../core/levelRelease';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../core/greekAudioCatalog';
import { WORD_IMAGE_MAP } from '../core/miniGamesEngine';
import type {
  AesopFable,
  ChildProfile,
  ClassLevelRelease,
  Classroom,
  ClassroomStudentSummary,
  ClassStoryPost,
  CurriculumLevel,
  FableChoice,
  FamilySettings,
  GreekWearable,
  LaurelPointEvent,
  LaurelSkill,
  MiniGameResult,
  MythicCompanion,
  ReleaseStatus,
  StoryChapterNode,
  StoryNodeChoice,
  VocabularyWord,
} from '../core/types';

/**
 * Mythiko Chorio EU Supabase Service (eu-west-3 Paris)
 * - 100% React-Native compatible (uses `@supabase/supabase-js` only; no DOM APIs).
 * - Domain A: Public Shared Multi-App Content (`stories`, `story_nodes`, `vocabulary_words`, `curriculum_levels`)
 * - Domain B: Authenticated EU GDPR-K Family, Classroom, Telemetry & Consent data
 */

export type AudienceTier = 'ages_4_7' | 'ages_8_12' | 'teen_adult';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(val: string | null | undefined): val is string {
  return typeof val === 'string' && UUID_RE.test(val);
}

export interface CloudCatalogBundle {
  levels: CurriculumLevel[];
  fables: AesopFable[];
  vocabularyWords: VocabularyWord[];
  wordCount: number;
}

const AUDIO_URL_TO_ID = new Map<string, GreekAudioId>(
  Object.values(GREEK_AUDIO_CATALOG).map((entry) => [entry.src, entry.id]),
);

function resolveAudioIdFromUrl(
  url: string | null | undefined,
  fallback: GreekAudioId,
): GreekAudioId {
  if (!url) return fallback;
  return AUDIO_URL_TO_ID.get(url) ?? fallback;
}

export async function fetchSharedCatalog(
  audienceTier: AudienceTier = 'ages_4_7',
): Promise<CloudCatalogBundle | null> {
  if (!supabase) return null;

  const [levelsRes, storiesRes, nodesRes, wordsRes] = await Promise.all([
    supabase
      .from('curriculum_levels')
      .select(
        'id, level_index, term_number, island_id, title_el, title_en, skill_topic_el, skill_topic_en, island_name_el, island_name_en, reward_gift_label_el, reward_gift_label_en',
      )
      .eq('is_published', true)
      .order('level_index', { ascending: true }),
    supabase
      .from('stories')
      .select(
        'id, title_el, title_en, cover_image_url, duration_seconds, moral_el, moral_en, featured_word_ids',
      )
      .eq('is_published', true)
      .eq('audience_tier', audienceTier)
      .order('created_at', { ascending: true }),
    supabase
      .from('story_nodes')
      .select('story_id, node_key, node_type, sort_order, text_el, text_en, prompt_el, prompt_en, audio_url_el, choices')
      .order('sort_order', { ascending: true }),
    supabase
      .from('vocabulary_words')
      .select('id, word_el, word_en, phonetic, category, audio_url_el, image_url')
      .eq('is_published', true)
      .eq('audience_tier', audienceTier)
      .order('id', { ascending: true }),
  ]);

  if (levelsRes.error || storiesRes.error || nodesRes.error) {
    return null;
  }

  const levels: CurriculumLevel[] = (levelsRes.data ?? []).map((row) => ({
    id: row.id as string,
    levelIndex: row.level_index as number,
    termNumber: row.term_number as 1 | 2 | 3,
    title: row.title_en as string,
    titleEl: row.title_el as string,
    skillTopic: row.skill_topic_en as string,
    skillTopicEl: row.skill_topic_el as string,
    islandName: row.island_name_en as string,
    islandNameEl: row.island_name_el as string,
    rewardGiftLabel: (row.reward_gift_label_en as string | null) ?? undefined,
    rewardGiftLabelEl: (row.reward_gift_label_el as string | null) ?? undefined,
  }));

  const nodesByStory = new Map<string, Record<string, unknown>[]>();
  for (const node of nodesRes.data ?? []) {
    const sid = node.story_id as string;
    const list = nodesByStory.get(sid) ?? [];
    list.push(node as Record<string, unknown>);
    nodesByStory.set(sid, list);
  }

  const fallbackFableById = new Map(AESOP_FABLES.map((f) => [f.id, f]));

  const introAudioMap: Record<string, { intro: GreekAudioId; moral: GreekAudioId; accent: string }> = {
    'tortoise-and-hare': {
      intro: 'story_tortoise_intro',
      moral: 'story_tortoise_moral',
      accent: '#FBBF24',
    },
    'lion-and-mouse': {
      intro: 'story_lion_intro',
      moral: 'story_lion_moral',
      accent: '#60A5FA',
    },
    'fox-and-grapes': {
      intro: 'story_fox_intro',
      moral: 'story_fox_moral',
      accent: '#A78BFA',
    },
    'ant-and-grasshopper': {
      intro: 'story_ant_intro',
      moral: 'story_ant_moral',
      accent: '#34D399',
    },
  };

  const fables: AesopFable[] = (storiesRes.data ?? [])
    .map((story) => {
      const sid = story.id as string;
      const storyNodesRows = nodesByStory.get(sid) ?? [];
      const intro = storyNodesRows.find((n) => n.node_key === 'intro');
      const localFallback = fallbackFableById.get(sid);
      const rawChoices = (intro?.choices as FableChoice[] | undefined) ?? [];
      if (!intro && !localFallback) return null;
      const meta = introAudioMap[sid] ?? {
        intro: 'story_tortoise_intro' as GreekAudioId,
        moral: 'story_tortoise_moral' as GreekAudioId,
        accent: '#FBBF24',
      };
      const secs = Number(story.duration_seconds ?? 270);

      const assembledNodes: Record<string, StoryChapterNode> = {};
      for (const row of storyNodesRows) {
        const key = row.node_key as string;
        const nType = (row.node_type as StoryChapterNode['nodeType']) ?? 'choice_outcome';
        const sortOrder = Number(row.sort_order ?? 1);
        const fallbackNode = localFallback?.nodes[key];
        const chapterNumber =
          fallbackNode?.chapterNumber ??
          (nType === 'intro'
            ? 1
            : key === 'journey'
              ? 2
              : key.startsWith('branch')
                ? 3
                : key === 'turning_point'
                  ? 4
                  : key.startsWith('finale')
                    ? 5
                    : key === 'epilogue'
                      ? 6
                      : 7);
        const parsedChoices = ((row.choices as StoryNodeChoice[] | undefined) ?? []).filter(
          (c) => Boolean(c && c.nextNodeKey),
        );

        assembledNodes[key] = {
          nodeKey: key,
          nodeType: nType,
          chapterNumber,
          totalChapters: fallbackNode?.totalChapters ?? 7,
          chapterTitleEl: fallbackNode?.chapterTitleEl,
          chapterTitleEn: fallbackNode?.chapterTitleEn,
          sortOrder,
          textEl: (row.text_el as string) ?? fallbackNode?.textEl ?? '',
          textEn: (row.text_en as string) ?? fallbackNode?.textEn ?? '',
          promptEl: (row.prompt_el as string | null) ?? fallbackNode?.promptEl,
          promptEn: (row.prompt_en as string | null) ?? fallbackNode?.promptEn,
          readPromptWordId: fallbackNode?.readPromptWordId,
          imageSrc: fallbackNode?.imageSrc,
          hotspots: fallbackNode?.hotspots,
          audioId: resolveAudioIdFromUrl(
            row.audio_url_el as string | null,
            fallbackNode?.audioId ?? (nType === 'moral' ? meta.moral : meta.intro),
          ),
          wordIds: fallbackNode?.wordIds,
          choices: parsedChoices.length > 0 ? parsedChoices : fallbackNode?.choices,
          nextNodeKey:
            key === 'intro'
              ? 'journey'
              : key.startsWith('branch')
                ? 'turning_point'
                : key.startsWith('finale')
                  ? 'epilogue'
                  : key === 'epilogue'
                    ? 'moral'
                    : fallbackNode?.nextNodeKey,
        };
      }

      const nodes =
        Object.keys(assembledNodes).length >= 9
          ? assembledNodes
          : (localFallback?.nodes ?? assembledNodes);

      return {
        id: sid,
        title: story.title_en as string,
        titleEl: story.title_el as string,
        imageSrc: story.cover_image_url as string,
        durationLabel: `${Math.max(1, Math.round(secs / 60))}m`,
        durationSeconds: secs,
        sceneCaption: (intro?.text_en as string) ?? localFallback?.sceneCaption ?? '',
        sceneCaptionEl: (intro?.text_el as string) ?? localFallback?.sceneCaptionEl ?? '',
        moral: story.moral_en as string,
        moralEl: story.moral_el as string,
        paletteAccent: meta.accent,
        promptQuestion: (intro?.prompt_en as string) ?? localFallback?.promptQuestion ?? '',
        promptQuestionEl: (intro?.prompt_el as string) ?? localFallback?.promptQuestionEl ?? '',
        introAudioId: meta.intro,
        moralAudioId: meta.moral,
        featuredWordIds: ((story.featured_word_ids as string[] | null) ?? []) as GreekAudioId[],
        hotspots: localFallback?.hotspots ?? [],
        choices:
          rawChoices.length >= 2
            ? ([rawChoices[0], rawChoices[1]] as [FableChoice, FableChoice])
            : (localFallback?.choices as [FableChoice, FableChoice]),
        startNodeKey: 'intro',
        nodes,
      };
    })
    .filter((f): f is AesopFable => f !== null);

  const vocabularyWords: VocabularyWord[] = (wordsRes.data ?? [])
    .filter((w) => typeof w.id === 'string' && w.id in GREEK_AUDIO_CATALOG)
    .map((w) => {
      const id = w.id as GreekAudioId;
      return {
        id,
        wordEl: w.word_el as string,
        wordEn: w.word_en as string,
        phonetic: (w.phonetic as string | null) ?? undefined,
        category: ((w.category as VocabularyWord['category']) ?? 'word'),
        audioUrlEl: w.audio_url_el as string,
        imageUrl: (w.image_url as string | null) ?? WORD_IMAGE_MAP[id] ?? null,
      };
    });

  return {
    levels,
    fables,
    vocabularyWords,
    wordCount: vocabularyWords.length,
  };
}

export interface AuthSessionSummary {
  userId: string;
  email: string;
}

export async function getCurrentAuthSession(): Promise<AuthSessionSummary | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  return { userId: user.id, email: user.email ?? '' };
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<{ ok: boolean; user?: AuthSessionSummary; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error || !data.user) {
    return { ok: false, error: error?.message ?? 'Sign-in failed.' };
  }
  return { ok: true, user: { userId: data.user.id, email: data.user.email ?? email.trim() } };
}

export async function signUpAdultAccount(params: {
  email: string;
  password: string;
  displayName: string;
  role: 'parent' | 'teacher';
  gdprConsentAccepted: boolean;
}): Promise<{ ok: boolean; needsConfirmation?: boolean; user?: AuthSessionSummary; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  if (!params.gdprConsentAccepted) {
    return { ok: false, error: 'EU GDPR parental/educator consent is required.' };
  }

  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
  });

  if (error) return { ok: false, error: error.message };
  if (!data.user) return { ok: false, error: 'Could not create account.' };

  if (!data.session) {
    return {
      ok: true,
      needsConfirmation: true,
      user: { userId: data.user.id, email: data.user.email ?? params.email.trim() },
    };
  }

  await ensureAdultBootstrap(data.user.id, params.displayName, params.role);
  return {
    ok: true,
    user: { userId: data.user.id, email: data.user.email ?? params.email.trim() },
  };
}

export async function signOutAccount(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function ensureAdultBootstrap(
  userId: string,
  displayName: string,
  role: 'parent' | 'teacher',
): Promise<{ familyId: string | null }> {
  if (!supabase) return { familyId: null };

  await supabase.from('app_memberships').upsert(
    {
      user_id: userId,
      app_id: role === 'teacher' ? 'teacher_portal' : 'mythiko_chorio',
      role,
      display_name: displayName.trim() || (role === 'teacher' ? 'Teacher' : 'Parent'),
    },
    { onConflict: 'user_id,app_id,role' },
  );

  if (role === 'parent') {
    const { data: existingFamily } = await supabase
      .from('families')
      .select('id')
      .eq('owner_user_id', userId)
      .maybeSingle();

    if (existingFamily?.id) {
      return { familyId: existingFamily.id as string };
    }

    const { data: created } = await supabase
      .from('families')
      .insert({
        owner_user_id: userId,
        parent_name: displayName.trim() || 'Parent',
      })
      .select('id')
      .single();

    if (created?.id) {
      await supabase.from('parent_consents').insert({
        family_id: created.id,
        consent_type: 'family_account',
        policy_version: 'v1.0',
      });
      return { familyId: created.id as string };
    }
  }

  return { familyId: null };
}

export async function createCloudTeacherClassroom(params: {
  teacherUserId: string;
  schoolName: string;
  className: string;
  teacherDisplayName: string;
  classCode?: string;
}): Promise<{ ok: boolean; classroom?: Classroom; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };

  const randomSuffix = Math.floor(100 + Math.random() * 899);
  const code = (params.classCode?.trim() || `MYT-${randomSuffix}`).toUpperCase();

  const { data: created, error } = await supabase
    .from('classrooms')
    .insert({
      teacher_user_id: params.teacherUserId,
      school_name: params.schoolName.trim() || 'Oakwood Primary',
      class_name: params.className.trim() || 'Year 2',
      teacher_display_name: params.teacherDisplayName.trim() || 'Ms. Patel',
      class_code: code,
      active_term: 1,
    })
    .select('*')
    .single();

  if (error || !created) {
    return { ok: false, error: error?.message ?? 'Failed to create classroom' };
  }

  const releaseRows = CURRICULUM_LEVELS.map((lvl) => ({
    classroom_id: created.id as string,
    level_id: lvl.id,
    status: lvl.termNumber === 1 ? 'unlocked' : 'locked',
    release_at: null,
  }));
  await supabase.from('class_level_releases').insert(releaseRows);

  const releases: Record<string, ClassLevelRelease> = {};
  for (const r of releaseRows) {
    releases[r.level_id] = {
      levelId: r.level_id,
      status: r.status as ReleaseStatus,
      releaseAt: null,
      completedCount: 0,
      playingCount: 0,
    };
  }

  return {
    ok: true,
    classroom: {
      id: created.id as string,
      schoolName: created.school_name as string,
      className: created.class_name as string,
      teacherDisplayName: created.teacher_display_name as string,
      classCode: created.class_code as string,
      activeTerm: (created.active_term as 1 | 2 | 3) ?? 1,
      totalStudents: 0,
      connectedFamilies: 0,
      releases,
      students: [],
    },
  };
}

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
  const { data, error } = await supabase
    .from('child_profiles')
    .insert({
      family_id: input.familyId,
      display_name: input.displayName.trim(),
      age: input.age,
      greek_wearable: input.wearable,
      mythic_companion: input.companion,
    })
    .select('id')
    .single();
  if (error || !data?.id) return null;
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
  const { data, error } = await supabase.rpc('link_child_by_class_code', {
    p_child_id: childId,
    p_class_code: classCode.trim().toUpperCase(),
    p_policy_version: 'v1.0',
  });
  if (error) return { ok: false, error: error.message };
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
}): Promise<boolean> {
  if (!supabase || !isUuid(params.childId)) return false;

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

  await Promise.all(ops);
  return true;
}

export async function persistCloudMiniGameScore(params: {
  childId: string;
  result: MiniGameResult;
  newStarBalance: number;
}): Promise<boolean> {
  if (!supabase || !isUuid(params.childId)) return false;

  const nowIso = new Date().toISOString();
  const { result } = params;
  const islandId = result.islandId ?? 'agora_games';
  const levelId = result.levelId ?? `mini_${result.gameType}`;

  const ops: PromiseLike<unknown>[] = [
    supabase.from('game_scores').insert({
      child_id: params.childId,
      game_type: result.gameType,
      island_id: islandId,
      level_id: levelId,
      score: Math.max(0, Math.min(100, Math.round(result.score))),
      accuracy: Math.max(0, Math.min(1, result.accuracy)),
      time_spent_secs: Math.max(0, Math.round(result.timeSpentSecs)),
      hints_used: Math.max(0, Math.round(result.hintsUsed)),
      attempts: Math.max(1, Math.round(result.attempts)),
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

  await Promise.all(ops);
  return true;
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

export async function upsertCloudLevelRelease(
  classroomId: string,
  levelId: string,
  status: ReleaseStatus,
  releaseAt: string | null,
): Promise<boolean> {
  if (!supabase || !isUuid(classroomId)) return false;
  const { error } = await supabase.from('class_level_releases').upsert(
    {
      classroom_id: classroomId,
      level_id: levelId,
      status,
      release_at: releaseAt,
    },
    { onConflict: 'classroom_id,level_id' },
  );
  return !error;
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
  const { error } = await supabase.from('class_story_posts').insert({
    classroom_id: classroomId,
    author_name: authorName,
    message: message.trim(),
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

export interface HydratedCloudState {
  familyId: string | null;
  familyPatch: Partial<FamilySettings> | null;
  children: ChildProfile[] | null;
  classroom: Classroom | null;
  teacherOwnsClassroom: boolean;
  laurelEvents: LaurelPointEvent[] | null;
  classStoryPosts: ClassStoryPost[] | null;
}

function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return 'Recently';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recently';
  return d.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
}

export async function hydrateCloudAccountState(userId: string): Promise<HydratedCloudState | null> {
  if (!supabase || !isUuid(userId)) return null;

  const [famRes, ownedClassRes] = await Promise.all([
    supabase.from('families').select('*').eq('owner_user_id', userId).maybeSingle(),
    supabase
      .from('classrooms')
      .select('*')
      .eq('teacher_user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const fam = famRes.data;
  let children: ChildProfile[] | null = null;
  let linkedClassroomId: string | null = null;

  if (fam) {
    const { data: kids } = await supabase
      .from('child_profiles')
      .select('*')
      .eq('family_id', fam.id)
      .order('created_at', { ascending: true });

    const kidIds = (kids ?? []).map((k) => k.id as string);
    const [progRes, souvRes] =
      kidIds.length > 0
        ? await Promise.all([
            supabase.from('child_level_progress').select('*').in('child_id', kidIds),
            supabase.from('child_souvenirs').select('*').in('child_id', kidIds),
          ])
        : [{ data: [] }, { data: [] }];

    const progByChild = new Map<string, { completed: string[]; stars: Record<string, number> }>();
    for (const row of progRes.data ?? []) {
      const cid = row.child_id as string;
      const bucket = progByChild.get(cid) ?? { completed: [], stars: {} };
      if (row.completed) bucket.completed.push(row.level_id as string);
      bucket.stars[row.level_id as string] = (row.stars_earned as number) ?? 0;
      progByChild.set(cid, bucket);
    }

    const souvByChild = new Map<string, string[]>();
    for (const row of souvRes.data ?? []) {
      const cid = row.child_id as string;
      const list = souvByChild.get(cid) ?? [];
      list.push((row.label_en as string) || (row.souvenir_type as string));
      souvByChild.set(cid, list);
    }

    children = (kids ?? []).map((k) => {
      const cid = k.id as string;
      if (!linkedClassroomId && k.classroom_id) linkedClassroomId = k.classroom_id as string;
      const p = progByChild.get(cid);
      return {
        id: cid,
        displayName: k.display_name as string,
        age: k.age as number,
        classroomId: (k.classroom_id as string | null) ?? null,
        wearable: k.greek_wearable as GreekWearable,
        companion: k.mythic_companion as MythicCompanion,
        starBalance: (k.star_balance as number) ?? 0,
        laurelPoints: (k.laurel_points as number) ?? 0,
        dailyMinutesToday: (k.daily_minutes_today as number) ?? 0,
        completedLevelIds: p?.completed ?? [],
        levelStars: p?.stars ?? {},
        unlockedGifts: souvByChild.get(cid) ?? [],
      };
    });
  }

  // Hydrate owned teacher classroom OR parent's linked classroom
  const targetClassroomRow =
    ownedClassRes.data ??
    (linkedClassroomId
      ? (await supabase.from('classrooms').select('*').eq('id', linkedClassroomId).maybeSingle())
          .data
      : null);

  let classroom: Classroom | null = null;
  let laurelEvents: LaurelPointEvent[] | null = null;
  let classStoryPosts: ClassStoryPost[] | null = null;

  if (targetClassroomRow) {
    const cid = targetClassroomRow.id as string;
    const [relRes, stuRes, postsRes, evRes] = await Promise.all([
      supabase.from('class_level_releases').select('*').eq('classroom_id', cid),
      supabase.from('child_profiles').select('*').eq('classroom_id', cid),
      supabase
        .from('class_story_posts')
        .select('*')
        .eq('classroom_id', cid)
        .order('created_at', { ascending: false })
        .limit(25),
      supabase
        .from('laurel_point_events')
        .select('*')
        .eq('classroom_id', cid)
        .order('created_at', { ascending: false })
        .limit(25),
    ]);

    const releases: Record<string, ClassLevelRelease> = {};
    for (const r of relRes.data ?? []) {
      releases[r.level_id as string] = {
        levelId: r.level_id as string,
        status: r.status as ReleaseStatus,
        releaseAt: (r.release_at as string | null) ?? null,
        completedCount: 0,
        playingCount: 0,
      };
    }

    const studentMap = new Map<string, string>();
    const students: ClassroomStudentSummary[] = (stuRes.data ?? []).map((st) => {
      studentMap.set(st.id as string, st.display_name as string);
      return {
        id: st.id as string,
        displayName: st.display_name as string,
        companion: st.mythic_companion as MythicCompanion,
        wearable: st.greek_wearable as GreekWearable,
        laurelPoints: (st.laurel_points as number) ?? 0,
        statusLabel: (st.current_island as string) || 'Explorer',
        linkedChildId: st.id as string,
      };
    });

    classroom = {
      id: cid,
      schoolName: targetClassroomRow.school_name as string,
      className: targetClassroomRow.class_name as string,
      teacherDisplayName: targetClassroomRow.teacher_display_name as string,
      classCode: targetClassroomRow.class_code as string,
      activeTerm: (targetClassroomRow.active_term as 1 | 2 | 3) ?? 1,
      totalStudents: students.length,
      connectedFamilies: students.length,
      releases,
      students,
    };

    classStoryPosts = (postsRes.data ?? []).map((p) => ({
      id: p.id as string,
      classroomId: cid,
      authorName: p.author_name as string,
      schoolName: targetClassroomRow.school_name as string,
      message: p.message as string,
      createdAtLabel: formatRelativeTime(p.created_at as string),
      childName: p.child_id ? studentMap.get(p.child_id as string) : undefined,
    }));

    laurelEvents = (evRes.data ?? []).map((ev) => ({
      id: ev.id as string,
      childId: ev.child_id as string,
      childName: studentMap.get(ev.child_id as string) ?? 'Explorer',
      skillName: ev.skill_name as LaurelSkill,
      points: (ev.points as number) ?? 1,
      note: (ev.note as string) ?? '',
      createdAtLabel: formatRelativeTime(ev.created_at as string),
    }));
  }

  return {
    familyId: (fam?.id as string | undefined) ?? null,
    familyPatch: fam
      ? {
          parentName: (fam.parent_name as string) ?? 'Parent',
          dailyLimitMinutes: (fam.daily_limit_minutes as number) ?? 45,
          dailyLimitEnabled: Boolean(fam.daily_limit_enabled ?? true),
          bedtimeStoryTime: (fam.bedtime_story_time as string) ?? '19:30',
          bedtimeModeEnabled: Boolean(fam.bedtime_mode_enabled ?? true),
        }
      : null,
    children,
    classroom,
    teacherOwnsClassroom: Boolean(ownedClassRes.data),
    laurelEvents,
    classStoryPosts,
  };
}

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
  const { classroomId, students, localChildren } = params;

  // Live EU Supabase query when connected to a real cloud classroom
  if (supabase && isUuid(classroomId) && students.length > 0) {
    const childIds = students
      .map((s) => s.linkedChildId ?? s.id)
      .filter((id) => isUuid(id));

    if (childIds.length > 0) {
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
          const totalStars = progs.reduce((acc, p) => acc + Number(p.stars_earned ?? 0), 0);
          const accVals = scores
            .map((s) => Number(s.accuracy))
            .filter((n) => Number.isFinite(n) && n >= 0);
          const avgAccuracyPct =
            accVals.length > 0
              ? Math.round((accVals.reduce((a, b) => a + b, 0) / accVals.length) * 100)
              : 0;
          const bestScore = scores.reduce((max, s) => Math.max(max, Number(s.score ?? 0)), 0);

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
    }
  }

  // Local / Demo Classroom Analytics (live-reactive with localChildren progress!)
  const demoBaselines: Record<
    string,
    { gamesPlayed: number; avgAcc: number; best: number; fav: string; stories: number; souvs: string[]; levels: number }
  > = {
    'stu-noah': {
      gamesPlayed: 7,
      avgAcc: 86,
      best: 96,
      fav: GAME_TYPE_LABELS.letter_builder,
      stories: 2,
      souvs: ['Scroll of Wisdom'],
      levels: 4,
    },
    'stu-priya': {
      gamesPlayed: 9,
      avgAcc: 92,
      best: 100,
      fav: GAME_TYPE_LABELS.agora_memory,
      stories: 3,
      souvs: ['Agora Amphora', 'Cycladic Amphora Chest'],
      levels: 5,
    },
    'stu-sam': {
      gamesPlayed: 5,
      avgAcc: 81,
      best: 90,
      fav: GAME_TYPE_LABELS.listen_match,
      stories: 2,
      souvs: ['Golden Lyre'],
      levels: 3,
    },
  };

  const summaries: StudentAnalyticsSummary[] = students.map((st) => {
    const linked = st.linkedChildId
      ? localChildren.find((c) => c.id === st.linkedChildId)
      : undefined;

    if (linked) {
      return {
        studentId: st.id,
        displayName: linked.displayName,
        levelsCompleted: linked.completedLevelIds.length,
        totalStars: linked.starBalance,
        gamesPlayed: Math.max(4, linked.completedLevelIds.length + linked.unlockedGifts.length + 2),
        avgAccuracyPct: 91,
        bestScore: 100,
        favoriteGame: GAME_TYPE_LABELS.letter_builder,
        storiesCompleted: Math.max(2, Math.min(4, Math.floor(linked.starBalance / 8))),
        souvenirLabels: linked.unlockedGifts,
        lastActiveLabel: 'Today',
      };
    }

    const base = demoBaselines[st.id] ?? {
      gamesPlayed: 4,
      avgAcc: 84,
      best: 92,
      fav: GAME_TYPE_LABELS.listen_match,
      stories: 1,
      souvs: [],
      levels: 3,
    };
    return {
      studentId: st.id,
      displayName: st.displayName,
      levelsCompleted: base.levels,
      totalStars: base.levels * 3 + 4,
      gamesPlayed: base.gamesPlayed,
      avgAccuracyPct: base.avgAcc,
      bestScore: base.best,
      favoriteGame: base.fav,
      storiesCompleted: base.stories,
      souvenirLabels: base.souvs,
      lastActiveLabel: 'This week',
    };
  });

  const accList = summaries.map((s) => s.avgAccuracyPct);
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
