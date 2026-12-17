import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { reportAppError } from './errorReporter';
import { checkPlatformAdmin, resolveTeacherSchoolAccess } from './platformAdmin';
import { AESOP_FABLES, CURRICULUM_LEVELS } from '../core/levelRelease';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../core/greekAudioCatalog';
import { WORD_IMAGE_MAP } from '../core/miniGamesEngine';
import type { ChildLevelProgressRecord } from '../core/homeworkMatrix';
import type {
  AccountRole,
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
  InvitePreview,
  LaurelPointEvent,
  LaurelSkill,
  MiniGameResult,
  MythicCompanion,
  ParentInviteSummary,
  ReleaseStatus,
  SchoolOnboardingRequest,
  SchoolSummary,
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
    'crow-and-pitcher': {
      intro: 'story_crow_intro',
      moral: 'story_crow_moral',
      accent: '#38BDF8',
    },
    'shepherd-and-wolf': {
      intro: 'story_shepherd_intro',
      moral: 'story_shepherd_moral',
      accent: '#F59E0B',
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

function getAuthCallbackUrl(): string | undefined {
  if (typeof window === 'undefined' || !window.location?.origin) return undefined;
  return `${window.location.origin}/auth/callback`;
}

export async function signUpAdultAccount(params: {
  email: string;
  password: string;
  displayName: string;
  role: AccountRole;
  gdprConsentAccepted: boolean;
  pendingInviteCode?: string | null;
}): Promise<{ ok: boolean; needsConfirmation?: boolean; user?: AuthSessionSummary; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  if (!params.gdprConsentAccepted) {
    return { ok: false, error: 'EU GDPR parental/educator consent is required.' };
  }

  const cleanName = params.displayName.trim() || (params.role === 'teacher' ? 'Teacher' : 'Parent');
  const cleanInvite = params.pendingInviteCode?.trim().toUpperCase() || null;

  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      emailRedirectTo: getAuthCallbackUrl(),
      data: {
        role: params.role,
        display_name: cleanName,
        pending_invite_code: cleanInvite,
        gdpr_consent_accepted: true,
        gdpr_policy_version: 'v1.0',
      },
    },
  });

  if (error) return { ok: false, error: error.message };
  if (!data.user) return { ok: false, error: 'Could not create account.' };

  // Supabase returns an empty identities array when the email is already registered (anti-enumeration)
  if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return {
      ok: false,
      error: 'An account with this email already exists. Please sign in or use a separate email.',
    };
  }

  if (!data.session) {
    return {
      ok: true,
      needsConfirmation: true,
      user: { userId: data.user.id, email: data.user.email ?? params.email.trim() },
    };
  }

  const boot = await ensureAdultBootstrap(data.user.id, cleanName, params.role);
  if (!boot.ok) {
    return { ok: false, error: boot.error };
  }

  return {
    ok: true,
    user: { userId: data.user.id, email: data.user.email ?? params.email.trim() },
  };
}

export async function resendVerificationEmail(
  email: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const clean = email.trim();
  if (!clean) return { ok: false, error: 'Please enter your email address.' };
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: clean,
    options: {
      emailRedirectTo: getAuthCallbackUrl(),
    },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signOutAccount(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function ensureAdultBootstrap(
  userId: string,
  displayName: string,
  role: AccountRole,
): Promise<{ ok: boolean; familyId: string | null; role: AccountRole; error?: string }> {
  if (!supabase) return { ok: false, familyId: null, role, error: 'Supabase not configured.' };

  const { error: memError } = await supabase.from('app_memberships').upsert(
    {
      user_id: userId,
      app_id: role === 'teacher' ? 'teacher_portal' : 'mythiko_chorio',
      role,
      display_name: displayName.trim() || (role === 'teacher' ? 'Teacher' : 'Parent'),
    },
    { onConflict: 'user_id,app_id,role' },
  );

  if (memError) {
    if (memError.message.includes('SEPARATE_ACCOUNT_REQUIRED')) {
      return {
        ok: false,
        familyId: null,
        role,
        error:
          'This email is already registered under the other account type. Please use a separate email (school email for Teacher, personal email for Parent).',
      };
    }
    return { ok: false, familyId: null, role, error: memError.message };
  }

  if (role === 'parent') {
    const { data: existingFamily } = await supabase
      .from('families')
      .select('id')
      .eq('owner_user_id', userId)
      .maybeSingle();

    if (existingFamily?.id) {
      return { ok: true, familyId: existingFamily.id as string, role };
    }

    const { data: created, error: famErr } = await supabase
      .from('families')
      .insert({
        owner_user_id: userId,
        parent_name: displayName.trim() || 'Parent',
      })
      .select('id')
      .single();

    if (famErr) {
      return { ok: false, familyId: null, role, error: famErr.message };
    }

    if (created?.id) {
      await supabase.from('parent_consents').insert({
        family_id: created.id,
        consent_type: 'family_account',
        policy_version: 'v1.0',
      });
      return { ok: true, familyId: created.id as string, role };
    }
  }

  return { ok: true, familyId: null, role };
}

const ALLOWED_SCHOOL_LOGO_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_SCHOOL_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB

export async function uploadSchoolLogoFile(
  userId: string,
  file: File,
): Promise<{ ok: boolean; publicUrl?: string; error?: string }> {
  if (!supabase || !isUuid(userId)) {
    return { ok: false, error: 'Sign in to an EU Teacher account to upload a school logo.' };
  }
  if (!ALLOWED_SCHOOL_LOGO_MIME.has(file.type)) {
    return { ok: false, error: 'Please upload a PNG, JPG, or WebP image.' };
  }
  if (file.size > MAX_SCHOOL_LOGO_BYTES) {
    return { ok: false, error: 'School logo must be 2 MB or smaller.' };
  }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const filePath = `${userId}/school-logo-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('school-logos')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type,
    });

  if (uploadError) {
    return { ok: false, error: uploadError.message };
  }

  const { data } = supabase.storage.from('school-logos').getPublicUrl(filePath);
  if (!data?.publicUrl) {
    return { ok: false, error: 'Logo uploaded, but public URL could not be resolved.' };
  }
  return { ok: true, publicUrl: data.publicUrl };
}

export async function createCloudSchool(params: {
  schoolName: string;
  countryCode?: string;
  logoUrl?: string | null;
}): Promise<{ ok: boolean; school?: SchoolSummary; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('create_school_and_membership', {
    p_school_name: params.schoolName.trim(),
    p_country_code: (params.countryCode ?? 'GB').trim().toUpperCase() || 'GB',
    p_logo_url: params.logoUrl?.trim() || null,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; school?: SchoolSummary; error?: string } | null;
  if (!res?.ok || !res.school) {
    return { ok: false, error: res?.error ?? 'Could not create school.' };
  }
  return { ok: true, school: res.school };
}

export async function updateCloudSchoolBranding(params: {
  schoolId: string;
  schoolName?: string;
  logoUrl?: string | null;
  clearLogo?: boolean;
}): Promise<{ ok: boolean; school?: SchoolSummary; error?: string }> {
  if (!supabase || !isUuid(params.schoolId)) {
    return { ok: false, error: 'Active school required.' };
  }
  const { data, error } = await supabase.rpc('update_school_branding', {
    p_school_id: params.schoolId,
    p_school_name: params.schoolName?.trim() || null,
    p_logo_url: params.logoUrl?.trim() || null,
    p_clear_logo: Boolean(params.clearLogo),
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; school?: SchoolSummary; error?: string } | null;
  if (!res?.ok || !res.school) {
    return { ok: false, error: res?.error ?? 'Could not update school branding.' };
  }
  return { ok: true, school: res.school };
}

export async function joinCloudSchoolByCode(
  joinCode: string,
): Promise<{ ok: boolean; school?: SchoolSummary; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('join_school_by_code', {
    p_join_code: joinCode.trim().toUpperCase(),
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; school?: SchoolSummary; error?: string } | null;
  if (!res?.ok || !res.school) {
    return { ok: false, error: res?.error ?? 'School join code not found.' };
  }
  return { ok: true, school: res.school };
}

export async function previewCloudClassInvite(code: string): Promise<InvitePreview> {
  if (!supabase) return { ok: false, error: 'Cloud service unavailable.' };
  const clean = code.trim().toUpperCase();
  if (clean.length < 3) return { ok: false, error: 'Please enter a valid class or invite code.' };
  const { data, error } = await supabase.rpc('preview_class_invite', {
    p_code: clean,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as InvitePreview | null;
  return res ?? { ok: false, error: 'Invite code not found.' };
}

export async function createCloudParentInvite(params: {
  classroomId: string;
  schoolId?: string | null;
  createdByUserId: string;
  invitedEmail?: string;
  childHintName?: string;
}): Promise<{ ok: boolean; invite?: ParentInviteSummary; error?: string }> {
  if (!supabase || !isUuid(params.classroomId) || !isUuid(params.createdByUserId)) {
    return { ok: false, error: 'Active cloud classroom required.' };
  }

  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 5; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  const inviteCode = `INV-${suffix}`;

  const { data, error } = await supabase
    .from('parent_invites')
    .insert({
      classroom_id: params.classroomId,
      school_id: params.schoolId && isUuid(params.schoolId) ? params.schoolId : null,
      invite_code: inviteCode,
      invited_email: params.invitedEmail?.trim() || null,
      child_hint_name: params.childHintName?.trim() || null,
      created_by_user_id: params.createdByUserId,
    })
    .select('*')
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Could not create parent invite.' };
  }

  return {
    ok: true,
    invite: {
      id: data.id as string,
      classroomId: data.classroom_id as string,
      schoolId: (data.school_id as string | null) ?? null,
      inviteCode: data.invite_code as string,
      invitedEmail: (data.invited_email as string | null) ?? null,
      childHintName: (data.child_hint_name as string | null) ?? null,
      expiresAt: data.expires_at as string,
      redeemedAt: (data.redeemed_at as string | null) ?? null,
      redeemedChildId: (data.redeemed_child_id as string | null) ?? null,
    },
  };
}

export async function createCloudTeacherClassroom(params: {
  teacherUserId: string;
  schoolId?: string | null;
  schoolName: string;
  schoolLogoUrl?: string | null;
  className: string;
  teacherDisplayName: string;
  classCode?: string;
}): Promise<{ ok: boolean; classroom?: Classroom; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };

  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i += 1) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  const code = (params.classCode?.trim() || `MYT-${rand}`).toUpperCase();

  const { data: created, error } = await supabase
    .from('classrooms')
    .insert({
      teacher_user_id: params.teacherUserId,
      school_id: params.schoolId && isUuid(params.schoolId) ? params.schoolId : null,
      school_name: params.schoolName.trim() || 'My Greek School',
      class_name: params.className.trim() || 'Year 1',
      teacher_display_name: params.teacherDisplayName.trim() || 'Teacher',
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
      dueAt: null,
      completedCount: 0,
      playingCount: 0,
    };
  }

  return {
    ok: true,
    classroom: {
      id: created.id as string,
      schoolId: (created.school_id as string | null) ?? null,
      schoolName: created.school_name as string,
      schoolLogoUrl: params.schoolLogoUrl ?? null,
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
  const { data, error } = await supabase.rpc('link_child_by_class_code', {
    p_child_id: childId,
    p_class_code: classCode.trim().toUpperCase(),
    p_policy_version: 'v1.0',
  });
  if (error) {
    reportAppError({
      action: 'link_child_by_class_code',
      error,
      severity: 'error',
      userRole: 'parent',
      context: { codePrefix: classCode.trim().toUpperCase().slice(0, 4) },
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
  accountRole: AccountRole | null;
  isPlatformAdmin: boolean;
  displayName: string;
  pendingInviteCode: string | null;
  pendingSchoolRequest: SchoolOnboardingRequest | null;
  familyId: string | null;
  familyPatch: Partial<FamilySettings> | null;
  children: ChildProfile[];
  school: SchoolSummary | null;
  classrooms: Classroom[];
  classroom: Classroom | null;
  parentInvites: ParentInviteSummary[];
  teacherOwnsClassroom: boolean;
  laurelEvents: LaurelPointEvent[];
  classStoryPosts: ClassStoryPost[];
}

function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return 'Recently';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recently';
  return d.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
}

export async function hydrateCloudAccountState(
  userId: string,
  preferredClassroomId?: string | null,
): Promise<HydratedCloudState | null> {
  if (!supabase || !isUuid(userId)) return null;

  // 1. Resolve strict role from app_memberships (or auto-bootstrap once from verified auth metadata)
  const [{ data: memberships }, { data: authUserRes }, adminCheck] = await Promise.all([
    supabase.from('app_memberships').select('role, display_name').eq('user_id', userId),
    supabase.auth.getUser(),
    checkPlatformAdmin(),
  ]);
  const isPlatformAdmin = adminCheck.isAdmin;

  const userMeta = (authUserRes?.user?.user_metadata ?? {}) as {
    role?: string;
    display_name?: string;
    pending_invite_code?: string | null;
  };
  const pendingInviteCode =
    typeof userMeta.pending_invite_code === 'string' && userMeta.pending_invite_code.trim()
      ? userMeta.pending_invite_code.trim().toUpperCase()
      : null;

  let accountRole: AccountRole | null = null;
  let displayName =
    (typeof userMeta.display_name === 'string' && userMeta.display_name.trim()) || '';

  const memList = memberships ?? [];
  const teacherMem = memList.find((m) => m.role === 'teacher');
  const parentMem = memList.find((m) => m.role === 'parent');

  if (teacherMem) {
    accountRole = 'teacher';
    displayName = (teacherMem.display_name as string) || displayName || 'Teacher';
  } else if (parentMem) {
    accountRole = 'parent';
    displayName = (parentMem.display_name as string) || displayName || 'Parent';
  } else {
    // Brand-new email-verified user landing for the first time: bootstrap from signup metadata
    const metaRole: AccountRole = userMeta.role === 'teacher' ? 'teacher' : 'parent';
    const fallbackName = displayName || (metaRole === 'teacher' ? 'Teacher' : 'Parent');
    const boot = await ensureAdultBootstrap(userId, fallbackName, metaRole);
    if (boot.ok) {
      accountRole = metaRole;
      displayName = fallbackName;
    }
  }

  // 2. Teacher account hydration: auto-resolve school (domain / allowlist / membership) + multi-classrooms
  if (accountRole === 'teacher') {
    const [schoolAccessRes, ownedClassesRes] = await Promise.all([
      resolveTeacherSchoolAccess(),
      supabase
        .from('classrooms')
        .select('*')
        .eq('teacher_user_id', userId)
        .order('created_at', { ascending: false }),
    ]);

    const school: SchoolSummary | null =
      schoolAccessRes.ok && schoolAccessRes.matched && schoolAccessRes.school
        ? schoolAccessRes.school
        : null;
    const pendingSchoolRequest: SchoolOnboardingRequest | null =
      schoolAccessRes.ok && !schoolAccessRes.matched
        ? (schoolAccessRes.pendingRequest ?? null)
        : null;

    const ownedRows = ownedClassesRes.data ?? [];
    const classIds = ownedRows.map((c) => c.id as string);

    const [allRelRes, allStuRes] =
      classIds.length > 0
        ? await Promise.all([
            supabase.from('class_level_releases').select('*').in('classroom_id', classIds),
            supabase.from('child_profiles').select('*').in('classroom_id', classIds),
          ])
        : [{ data: [] }, { data: [] }];

    const relByClass = new Map<string, Record<string, ClassLevelRelease>>();
    for (const r of allRelRes.data ?? []) {
      const cid = r.classroom_id as string;
      const bucket = relByClass.get(cid) ?? {};
      bucket[r.level_id as string] = {
        levelId: r.level_id as string,
        status: r.status as ReleaseStatus,
        releaseAt: (r.release_at as string | null) ?? null,
        dueAt: (r.due_at as string | null) ?? null,
        completedCount: 0,
        playingCount: 0,
      };
      relByClass.set(cid, bucket);
    }

    const stuByClass = new Map<string, ClassroomStudentSummary[]>();
    const studentNameById = new Map<string, string>();
    for (const st of allStuRes.data ?? []) {
      const cid = st.classroom_id as string;
      studentNameById.set(st.id as string, st.display_name as string);
      const list = stuByClass.get(cid) ?? [];
      list.push({
        id: st.id as string,
        displayName: st.display_name as string,
        companion: st.mythic_companion as MythicCompanion,
        wearable: st.greek_wearable as GreekWearable,
        laurelPoints: (st.laurel_points as number) ?? 0,
        statusLabel: (st.current_island as string) || 'Explorer',
        linkedChildId: st.id as string,
      });
      stuByClass.set(cid, list);
    }

    const classrooms: Classroom[] = ownedRows.map((row) => {
      const cid = row.id as string;
      const students = stuByClass.get(cid) ?? [];
      return {
        id: cid,
        schoolId: (row.school_id as string | null) ?? school?.id ?? null,
        schoolName: school?.name || (row.school_name as string),
        schoolLogoUrl: school?.logoUrl ?? null,
        className: row.class_name as string,
        teacherDisplayName: row.teacher_display_name as string,
        classCode: row.class_code as string,
        activeTerm: (row.active_term as 1 | 2 | 3) ?? 1,
        totalStudents: students.length,
        connectedFamilies: students.length,
        releases: relByClass.get(cid) ?? {},
        students,
      };
    });

    const activeClassroom =
      (preferredClassroomId && classrooms.find((c) => c.id === preferredClassroomId)) ||
      classrooms[0] ||
      null;

    let parentInvites: ParentInviteSummary[] = [];
    let laurelEvents: LaurelPointEvent[] = [];
    let classStoryPosts: ClassStoryPost[] = [];

    if (activeClassroom) {
      const cid = activeClassroom.id;
      const [invRes, postsRes, evRes] = await Promise.all([
        supabase
          .from('parent_invites')
          .select('*')
          .eq('classroom_id', cid)
          .order('created_at', { ascending: false })
          .limit(50),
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

      parentInvites = (invRes.data ?? []).map((inv) => ({
        id: inv.id as string,
        classroomId: inv.classroom_id as string,
        schoolId: (inv.school_id as string | null) ?? null,
        inviteCode: inv.invite_code as string,
        invitedEmail: (inv.invited_email as string | null) ?? null,
        childHintName: (inv.child_hint_name as string | null) ?? null,
        expiresAt: inv.expires_at as string,
        redeemedAt: (inv.redeemed_at as string | null) ?? null,
        redeemedChildId: (inv.redeemed_child_id as string | null) ?? null,
      }));

      classStoryPosts = (postsRes.data ?? []).map((p) => ({
        id: p.id as string,
        classroomId: cid,
        authorName: p.author_name as string,
        schoolName: activeClassroom.schoolName,
        message: p.message as string,
        createdAtLabel: formatRelativeTime(p.created_at as string),
        childName: p.child_id ? studentNameById.get(p.child_id as string) : undefined,
      }));

      laurelEvents = (evRes.data ?? []).map((ev) => ({
        id: ev.id as string,
        childId: ev.child_id as string,
        childName: studentNameById.get(ev.child_id as string) ?? 'Explorer',
        skillName: ev.skill_name as LaurelSkill,
        points: (ev.points as number) ?? 1,
        note: (ev.note as string) ?? '',
        createdAtLabel: formatRelativeTime(ev.created_at as string),
      }));
    }

    return {
      accountRole: 'teacher',
      isPlatformAdmin,
      displayName,
      pendingInviteCode: null,
      pendingSchoolRequest,
      familyId: null,
      familyPatch: null,
      children: [],
      school,
      classrooms,
      classroom: activeClassroom,
      parentInvites,
      teacherOwnsClassroom: classrooms.length > 0,
      laurelEvents,
      classStoryPosts,
    };
  }

  // 3. Parent account hydration: family + child_profiles + linked classroom (if any)
  const { data: fam } = await supabase
    .from('families')
    .select('*')
    .eq('owner_user_id', userId)
    .maybeSingle();

  let children: ChildProfile[] = [];
  let linkedClassroomId: string | null = null;

  if (fam) {
    const { data: kids, error: kidsError } = await supabase
      .from('child_profiles')
      .select('*')
      .eq('family_id', fam.id)
      .order('created_at', { ascending: true });

    if (kidsError) {
      reportAppError({
        action: 'load_child_profiles',
        error: kidsError,
        severity: 'error',
        userRole: 'parent',
      });
    }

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

  let classroom: Classroom | null = null;
  let laurelEvents: LaurelPointEvent[] = [];
  let classStoryPosts: ClassStoryPost[] = [];

  if (linkedClassroomId) {
    const { data: targetClassroomRow } = await supabase
      .from('classrooms')
      .select('*')
      .eq('id', linkedClassroomId)
      .maybeSingle();

    if (targetClassroomRow) {
      const cid = targetClassroomRow.id as string;
      const targetSchoolId = (targetClassroomRow.school_id as string | null) ?? null;
      const [relRes, postsRes, evRes, schoolRes] = await Promise.all([
        supabase.from('class_level_releases').select('*').eq('classroom_id', cid),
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
        targetSchoolId
          ? supabase
              .from('schools')
              .select('id, name, logo_url')
              .eq('id', targetSchoolId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      const releases: Record<string, ClassLevelRelease> = {};
      for (const r of relRes.data ?? []) {
        releases[r.level_id as string] = {
          levelId: r.level_id as string,
          status: r.status as ReleaseStatus,
          releaseAt: (r.release_at as string | null) ?? null,
          dueAt: (r.due_at as string | null) ?? null,
          completedCount: 0,
          playingCount: 0,
        };
      }

      const childNameById = new Map(children.map((c) => [c.id, c.displayName]));
      const resolvedSchoolName =
        (schoolRes.data?.name as string | undefined) || (targetClassroomRow.school_name as string);
      const resolvedSchoolLogoUrl = (schoolRes.data?.logo_url as string | null | undefined) ?? null;

      classroom = {
        id: cid,
        schoolId: targetSchoolId,
        schoolName: resolvedSchoolName,
        schoolLogoUrl: resolvedSchoolLogoUrl,
        className: targetClassroomRow.class_name as string,
        teacherDisplayName: targetClassroomRow.teacher_display_name as string,
        classCode: targetClassroomRow.class_code as string,
        activeTerm: (targetClassroomRow.active_term as 1 | 2 | 3) ?? 1,
        totalStudents: children.filter((c) => c.classroomId === cid).length,
        connectedFamilies: 1,
        releases,
        students: [],
      };

      classStoryPosts = (postsRes.data ?? []).map((p) => ({
        id: p.id as string,
        classroomId: cid,
        authorName: p.author_name as string,
        schoolName: resolvedSchoolName,
        message: p.message as string,
        createdAtLabel: formatRelativeTime(p.created_at as string),
        childName: p.child_id ? childNameById.get(p.child_id as string) : undefined,
      }));

      laurelEvents = (evRes.data ?? []).map((ev) => ({
        id: ev.id as string,
        childId: ev.child_id as string,
        childName: childNameById.get(ev.child_id as string) ?? 'Explorer',
        skillName: ev.skill_name as LaurelSkill,
        points: (ev.points as number) ?? 1,
        note: (ev.note as string) ?? '',
        createdAtLabel: formatRelativeTime(ev.created_at as string),
      }));
    }
  }

  return {
    accountRole: accountRole ?? 'parent',
    isPlatformAdmin,
    displayName: displayName || (fam?.parent_name as string) || 'Parent',
    pendingInviteCode,
    pendingSchoolRequest: null,
    familyId: (fam?.id as string | undefined) ?? null,
    familyPatch: fam
      ? {
          parentName: (fam.parent_name as string) ?? displayName ?? 'Parent',
          dailyLimitMinutes: (fam.daily_limit_minutes as number) ?? 45,
          dailyLimitEnabled: Boolean(fam.daily_limit_enabled ?? true),
          bedtimeStoryTime: (fam.bedtime_story_time as string) ?? '19:30',
          bedtimeModeEnabled: Boolean(fam.bedtime_mode_enabled ?? true),
        }
      : { parentName: displayName || 'Parent' },
    children,
    school: null,
    classrooms: classroom ? [classroom] : [],
    classroom,
    parentInvites: [],
    teacherOwnsClassroom: false,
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

      return {
        childId: String(row.child_id),
        levelId: String(row.level_id),
        completed,
        starsEarned: Number(row.stars_earned ?? 0),
        bestScore: numericScore,
        completedAt: completed && row.updated_at ? String(row.updated_at) : null,
      };
    });
  } catch {
    return [];
  }
}
