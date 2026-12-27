import { supabase } from '../../lib/supabase';
import type {
  AccountRole,
  ChildProfile,
  ClassLevelRelease,
  Classroom,
  ClassroomStudentSummary,
  ClassStoryPost,
  FamilySettings,
  GreekWearable,
  LaurelPointEvent,
  LaurelSkill,
  MythicCompanion,
  ParentInviteSummary,
  ReleaseStatus,
  SchoolOnboardingRequest,
  SchoolSummary,
} from '../../core/types';
import { reportAppError } from '../errorReporter';
import { checkPlatformAdmin, resolveTeacherSchoolAccess } from '../schoolAccessService';
import { ensureAdultBootstrap } from './authService';
import { formatRelativeTime, isUuid } from './shared';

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

export async function hydrateCloudAccountState(
  userId: string,
  preferredClassroomId?: string | null,
): Promise<HydratedCloudState | null> {
  if (!supabase || !isUuid(userId)) return null;

  try {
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
    const [progRes, souvRes, scoresRes] =
      kidIds.length > 0
        ? await Promise.all([
            supabase.from('child_level_progress').select('*').in('child_id', kidIds),
            supabase.from('child_souvenirs').select('*').in('child_id', kidIds),
            supabase
              .from('game_scores')
              .select('child_id, game_type, island_id, score')
              .in('child_id', kidIds)
              .in('game_type', ['listen_match', 'letter_builder', 'agora_memory']),
          ])
        : [{ data: [] }, { data: [] }, { data: [] }];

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

    const statsByChild = new Map<string, { gamesPlayed: number; totalScore: number }>();
    for (const row of scoresRes.data ?? []) {
      const islandId = (row.island_id as string | null) ?? null;
      if (islandId === 'story_time' || islandId === 'open_world_village') continue;
      const cid = row.child_id as string;
      const bucket = statsByChild.get(cid) ?? { gamesPlayed: 0, totalScore: 0 };
      const rawScore = Number(row.score ?? 0);
      const clampedScore = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 0;
      bucket.gamesPlayed += 1;
      bucket.totalScore += clampedScore;
      statsByChild.set(cid, bucket);
    }

    children = (kids ?? []).map((k) => {
      const cid = k.id as string;
      if (!linkedClassroomId && k.classroom_id) linkedClassroomId = k.classroom_id as string;
      const p = progByChild.get(cid);
      const st = statsByChild.get(cid);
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
        miniGameStats: st
          ? {
              gamesPlayed: st.gamesPlayed,
              totalScore: st.totalScore,
              averageScore: st.gamesPlayed > 0 ? Math.round(st.totalScore / st.gamesPlayed) : 0,
            }
          : { gamesPlayed: 0, totalScore: 0, averageScore: 0 },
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
          parentName: (fam.parent_name as string) || displayName || 'Parent',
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
  } catch (error) {
    reportAppError({
      action: 'hydrate_cloud_account_state',
      error,
      severity: 'warning',
    });
    return null;
  }
}
