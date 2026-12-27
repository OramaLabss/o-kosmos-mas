import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReportAppErrorInput } from '../../errorReporter';
import type { ResolveTeacherSchoolResult } from '../../schoolAccessService';

const TEACHER_ID = '11111111-1111-4111-8111-111111111111';
const PARENT_ID = '22222222-2222-4222-8222-222222222222';
const CLASS_1 = '33333333-3333-4333-8333-333333333333';
const CLASS_2 = '44444444-4444-4444-8444-444444444444';
const KID_1 = '55555555-5555-4555-8555-555555555555';
const KID_2 = '66666666-6666-4666-8666-666666666666';
const SCHOOL_ID = '77777777-7777-4777-8777-777777777777';

interface TableResult {
  data: unknown;
  error?: { message: string } | null;
}

const mocks = vi.hoisted(() => {
  const tableData: Record<string, TableResult> = {};
  const from = vi.fn<(table: string) => unknown>((table: string) => {
    const res = () => Promise.resolve(tableData[table] ?? { data: [], error: null });
    const chain: Record<string, unknown> = {
      select: () => chain,
      eq: () => chain,
      in: () => chain,
      order: () => chain,
      limit: () => res(),
      maybeSingle: () => res(),
      then: (onFulfilled: (v: TableResult) => unknown, onRejected?: (e: unknown) => unknown) =>
        res().then(onFulfilled, onRejected),
    };
    return chain;
  });

  const getUser = vi.fn<() => Promise<{ data: { user: { user_metadata?: unknown } | null } }>>();
  const client = { from, auth: { getUser } };

  return {
    tableData,
    from,
    getUser,
    client,
    supabaseRef: { current: client as typeof client | null },
    reportAppError: vi.fn<(input: ReportAppErrorInput) => void>(),
    checkPlatformAdmin: vi.fn<() => Promise<{ isAdmin: boolean }>>(),
    resolveTeacherSchoolAccess: vi.fn<() => Promise<ResolveTeacherSchoolResult>>(),
    ensureAdultBootstrap: vi.fn<
      (
        userId: string,
        displayName: string,
        role: 'parent' | 'teacher',
      ) => Promise<{ ok: boolean; familyId: string | null; role: 'parent' | 'teacher' }>
    >(),
    isUuid: vi.fn<(val: string | null | undefined) => boolean>(
      (val) => typeof val === 'string' && /^[0-9a-f-]{36}$/i.test(val),
    ),
    formatRelativeTime: vi.fn<(iso: string | null | undefined) => string>(
      (iso) => `rel:${iso ?? ''}`,
    ),
  };
});

vi.mock('../../../lib/supabase', () => ({
  get supabase() {
    return mocks.supabaseRef.current;
  },
}));
vi.mock('../../errorReporter', () => ({
  reportAppError: (input: ReportAppErrorInput) => mocks.reportAppError(input),
}));
vi.mock('../../schoolAccessService', () => ({
  checkPlatformAdmin: () => mocks.checkPlatformAdmin(),
  resolveTeacherSchoolAccess: () => mocks.resolveTeacherSchoolAccess(),
}));
vi.mock('../authService', () => ({
  ensureAdultBootstrap: (u: string, d: string, r: 'parent' | 'teacher') =>
    mocks.ensureAdultBootstrap(u, d, r),
}));
vi.mock('../shared', () => ({
  isUuid: (val: string | null | undefined) => mocks.isUuid(val),
  formatRelativeTime: (iso: string | null | undefined) => mocks.formatRelativeTime(iso),
}));

import { hydrateCloudAccountState } from '../hydrationService';

describe('supabase/hydrationService (isolated unit tests)', () => {
  beforeEach(() => {
    mocks.supabaseRef.current = mocks.client;
    mocks.from.mockClear();
    mocks.getUser.mockReset();
    mocks.reportAppError.mockReset();
    mocks.checkPlatformAdmin.mockReset();
    mocks.resolveTeacherSchoolAccess.mockReset();
    mocks.ensureAdultBootstrap.mockReset();
    for (const key of Object.keys(mocks.tableData)) {
      delete mocks.tableData[key];
    }
    mocks.checkPlatformAdmin.mockResolvedValue({ isAdmin: false });
    mocks.getUser.mockResolvedValue({ data: { user: { user_metadata: {} } } });
  });

  it('returns null when unconfigured, invalid UUID, or when network throws during offline boot', async () => {
    expect(await hydrateCloudAccountState('guest-local')).toBeNull();

    mocks.supabaseRef.current = null;
    expect(await hydrateCloudAccountState(PARENT_ID)).toBeNull();

    mocks.supabaseRef.current = mocks.client;
    mocks.getUser.mockRejectedValueOnce(new Error('Failed to fetch'));
    expect(await hydrateCloudAccountState(PARENT_ID)).toBeNull();
    expect(mocks.reportAppError).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'hydrate_cloud_account_state', severity: 'warning' }),
    );
  });

  it('hydrates full teacher multi-classroom workspace with preferredClassroomId, school, invites, laurels, and posts', async () => {
    mocks.checkPlatformAdmin.mockResolvedValue({ isAdmin: true });
    mocks.tableData.app_memberships = {
      data: [{ role: 'teacher', display_name: '' }],
    };
    mocks.getUser.mockResolvedValue({
      data: { user: { user_metadata: { display_name: '  Kyria Sofia  ' } } },
    });
    mocks.resolveTeacherSchoolAccess.mockResolvedValue({
      ok: true,
      matched: true,
      school: {
        id: SCHOOL_ID,
        name: 'Hellenic Academy',
        countryCode: 'GB',
        joinCode: 'HEL-123',
        memberRole: 'owner',
        logoUrl: 'https://cdn.example/logo.png',
      },
    });
    mocks.tableData.classrooms = {
      data: [
        {
          id: CLASS_1,
          school_id: null,
          school_name: 'Old Name',
          class_name: 'Year 1',
          teacher_display_name: 'Kyria Sofia',
          class_code: 'MYT-1111',
          active_term: 1,
        },
        {
          id: CLASS_2,
          school_id: SCHOOL_ID,
          school_name: 'Hellenic Academy',
          class_name: 'Year 2',
          teacher_display_name: 'Kyria Sofia',
          class_code: 'MYT-2222',
          active_term: null,
        },
      ],
    };
    mocks.tableData.class_level_releases = {
      data: [
        {
          classroom_id: CLASS_2,
          level_id: 'lvl-1',
          status: 'unlocked',
          release_at: null,
          due_at: '2026-06-15T00:00:00Z',
        },
      ],
    };
    mocks.tableData.child_profiles = {
      data: [
        {
          id: KID_1,
          classroom_id: CLASS_2,
          display_name: 'Ariadne',
          mythic_companion: 'owl',
          greek_wearable: 'chiton',
          laurel_points: null,
          current_island: '',
        },
      ],
    };
    mocks.tableData.parent_invites = {
      data: [
        {
          id: 'inv-1',
          classroom_id: CLASS_2,
          school_id: null,
          invite_code: 'INV-ABCDE',
          invited_email: null,
          child_hint_name: 'Ariadne',
          expires_at: '2026-07-01T00:00:00Z',
          redeemed_at: null,
          redeemed_child_id: null,
        },
      ],
    };
    mocks.tableData.class_story_posts = {
      data: [
        { id: 'post-1', author_name: 'Sofia', message: 'Bravo!', created_at: '2026-06-01T10:00:00Z', child_id: KID_1 },
        { id: 'post-2', author_name: 'Sofia', message: 'Welcome!', created_at: '2026-06-01T09:00:00Z', child_id: null },
      ],
    };
    mocks.tableData.laurel_point_events = {
      data: [
        { id: 'ev-1', child_id: KID_1, skill_name: 'kindness', points: 2, note: 'Helpful', created_at: '2026-06-01T10:00:00Z' },
        { id: 'ev-2', child_id: 'unmatched', skill_name: 'effort', points: null, note: null, created_at: '2026-06-01T08:00:00Z' },
      ],
    };

    const snap = await hydrateCloudAccountState(TEACHER_ID, CLASS_2);
    expect(snap?.accountRole).toBe('teacher');
    expect(snap?.isPlatformAdmin).toBe(true);
    expect(snap?.displayName).toBe('Kyria Sofia');
    expect(snap?.teacherOwnsClassroom).toBe(true);
    expect(snap?.classrooms).toHaveLength(2);
    expect(snap?.classroom?.id).toBe(CLASS_2);
    expect(snap?.classroom?.students[0]?.statusLabel).toBe('Explorer');
    expect(snap?.parentInvites).toHaveLength(1);
    expect(snap?.classStoryPosts[0]?.childName).toBe('Ariadne');
    expect(snap?.classStoryPosts[1]?.childName).toBeUndefined();
    expect(snap?.laurelEvents[1]?.childName).toBe('Explorer');
  });

  it('auto-bootstraps brand-new teacher with zero classrooms and pending school onboarding request', async () => {
    mocks.tableData.app_memberships = { data: null };
    mocks.getUser.mockResolvedValue({
      data: { user: { user_metadata: { role: 'teacher' } } },
    });
    mocks.ensureAdultBootstrap.mockResolvedValue({
      ok: true,
      familyId: null,
      role: 'teacher',
    });
    mocks.resolveTeacherSchoolAccess.mockResolvedValue({
      ok: true,
      matched: false,
      pendingRequest: {
        id: 'req-1',
        schoolName: 'St Sophia',
        schoolDomain: 'stsophia.org',
        countryCode: 'GB',
        status: 'pending',
        createdAt: '2026-06-01T00:00:00Z',
      },
    });
    mocks.tableData.classrooms = { data: null };

    const snap = await hydrateCloudAccountState(TEACHER_ID);
    expect(mocks.ensureAdultBootstrap).toHaveBeenCalledWith(TEACHER_ID, 'Teacher', 'teacher');
    expect(snap?.accountRole).toBe('teacher');
    expect(snap?.teacherOwnsClassroom).toBe(false);
    expect(snap?.classroom).toBeNull();
    expect(snap?.pendingSchoolRequest?.schoolName).toBe('St Sophia');
  });

  it('hydrates parent account with family, child profiles, filtered game scores, and linked classroom', async () => {
    mocks.tableData.app_memberships = {
      data: [{ role: 'parent', display_name: 'Eleni' }],
    };
    mocks.getUser.mockResolvedValue({
      data: { user: { user_metadata: { pending_invite_code: ' inv-999 ' } } },
    });
    mocks.tableData.families = {
      data: {
        id: 'fam-1',
        parent_name: 'Eleni',
        daily_limit_minutes: 30,
        daily_limit_enabled: true,
        bedtime_story_time: '20:15',
        bedtime_mode_enabled: true,
      },
    };
    mocks.tableData.child_profiles = {
      data: [
        {
          id: KID_1,
          display_name: 'Melina',
          age: 6,
          classroom_id: CLASS_1,
          greek_wearable: 'chiton',
          mythic_companion: 'owl',
          star_balance: 15,
          laurel_points: 4,
          daily_minutes_today: 12,
        },
        {
          id: KID_2,
          display_name: 'Petros',
          age: 5,
          classroom_id: null,
          greek_wearable: 'peplos',
          mythic_companion: 'dolphin',
          star_balance: null,
          laurel_points: null,
          daily_minutes_today: null,
        },
      ],
    };
    mocks.tableData.child_level_progress = {
      data: [
        { child_id: KID_1, level_id: 'lvl-1', completed: true, stars_earned: 3 },
        { child_id: KID_1, level_id: 'lvl-2', completed: false, stars_earned: null },
      ],
    };
    mocks.tableData.child_souvenirs = {
      data: [
        { child_id: KID_1, label_en: 'Lyre', souvenir_type: 'lyre' },
        { child_id: KID_1, label_en: '', souvenir_type: 'vase' },
      ],
    };
    mocks.tableData.game_scores = {
      data: [
        { child_id: KID_1, game_type: 'listen_match', island_id: 'naxos', score: 80 },
        { child_id: KID_1, game_type: 'letter_builder', island_id: 'naxos', score: 'NaN' },
        { child_id: KID_1, game_type: 'listen_match', island_id: 'story_time', score: 100 },
        { child_id: KID_1, game_type: 'agora_memory', island_id: 'open_world_village', score: 100 },
      ],
    };
    mocks.tableData.classrooms = {
      data: {
        id: CLASS_1,
        school_id: SCHOOL_ID,
        school_name: 'Fallback School',
        class_name: 'Reception',
        teacher_display_name: 'Kyria Maria',
        class_code: 'MYT-7777',
        active_term: 2,
      },
    };
    mocks.tableData.schools = {
      data: { id: SCHOOL_ID, name: 'Resolved Greek School', logo_url: 'https://cdn/s.png' },
    };
    mocks.tableData.class_level_releases = {
      data: [{ level_id: 'lvl-1', status: 'unlocked', release_at: null, due_at: null }],
    };
    mocks.tableData.class_story_posts = {
      data: [
        { id: 'p-1', author_name: 'Kyria Maria', message: 'Hello parents', created_at: '2026-06-01T12:00:00Z', child_id: KID_1 },
        { id: 'p-2', author_name: 'Kyria Maria', message: 'General note', created_at: '2026-06-01T11:00:00Z', child_id: null },
      ],
    };
    mocks.tableData.laurel_point_events = {
      data: [
        { id: 'l-1', child_id: KID_1, skill_name: 'teamwork', points: 3, note: 'Great sharing', created_at: '2026-06-01T12:00:00Z' },
        { id: 'l-2', child_id: 'other-kid', skill_name: 'effort', points: null, note: null, created_at: '2026-06-01T11:00:00Z' },
      ],
    };

    const snap = await hydrateCloudAccountState(PARENT_ID);
    expect(snap?.accountRole).toBe('parent');
    expect(snap?.pendingInviteCode).toBe('INV-999');
    expect(snap?.familyId).toBe('fam-1');
    expect(snap?.children).toHaveLength(2);
    expect(snap?.children[0]?.completedLevelIds).toEqual(['lvl-1']);
    expect(snap?.children[0]?.unlockedGifts).toEqual(['Lyre', 'vase']);
    expect(snap?.children[0]?.miniGameStats).toEqual({
      gamesPlayed: 2,
      totalScore: 80,
      averageScore: 40,
    });
    expect(snap?.children[1]?.miniGameStats.gamesPlayed).toBe(0);
    expect(snap?.classroom?.schoolName).toBe('Resolved Greek School');
    expect(snap?.classroom?.schoolLogoUrl).toBe('https://cdn/s.png');
    expect(snap?.classStoryPosts[0]?.childName).toBe('Melina');
    expect(snap?.laurelEvents[0]?.childName).toBe('Melina');
  });

  it('handles missing family row, failed bootstrap fallback, child_profiles query error, and schoolless classroom', async () => {
    mocks.tableData.app_memberships = { data: [] };
    mocks.ensureAdultBootstrap.mockResolvedValue({
      ok: false,
      familyId: null,
      role: 'parent',
    });
    mocks.tableData.families = { data: null };

    const missingFam = await hydrateCloudAccountState(PARENT_ID);
    expect(missingFam?.accountRole).toBe('parent');
    expect(missingFam?.familyId).toBeNull();
    expect(missingFam?.familyPatch).toEqual({ parentName: 'Parent' });

    // Family exists, child_profiles returns error & null data
    mocks.tableData.app_memberships = { data: [{ role: 'parent', display_name: '' }] };
    mocks.tableData.families = {
      data: {
        id: 'fam-2',
        parent_name: null,
        daily_limit_minutes: null,
        daily_limit_enabled: null,
        bedtime_story_time: null,
        bedtime_mode_enabled: null,
      },
    };
    mocks.tableData.child_profiles = {
      data: null,
      error: { message: 'RLS error loading children' },
    };

    const errSnap = await hydrateCloudAccountState(PARENT_ID);
    expect(mocks.reportAppError).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'load_child_profiles', userRole: 'parent' }),
    );
    expect(errSnap?.children).toEqual([]);
    expect(errSnap?.familyPatch?.dailyLimitMinutes).toBe(45);

    // Linked classroom missing row (targetClassroomRow = null)
    mocks.tableData.child_profiles = {
      data: [{ id: KID_1, display_name: 'Melina', age: 6, classroom_id: CLASS_1, greek_wearable: 'chiton', mythic_companion: 'owl' }],
    };
    mocks.tableData.classrooms = { data: null };
    const missingClassRowSnap = await hydrateCloudAccountState(PARENT_ID);
    expect(missingClassRowSnap?.classroom).toBeNull();

    // Linked classroom without school_id and null posts/events/progress/souvenirs/scores
    mocks.tableData.child_level_progress = { data: null };
    mocks.tableData.child_souvenirs = { data: null };
    mocks.tableData.game_scores = { data: null };
    mocks.tableData.classrooms = {
      data: {
        id: CLASS_1,
        school_id: null,
        school_name: 'Direct School Name',
        class_name: 'Y1',
        teacher_display_name: 'Teacher',
        class_code: 'MYT-0001',
        active_term: null,
      },
    };
    mocks.tableData.class_level_releases = { data: null };
    mocks.tableData.class_story_posts = { data: null };
    mocks.tableData.laurel_point_events = { data: null };

    const noSchoolSnap = await hydrateCloudAccountState(PARENT_ID);
    expect(noSchoolSnap?.classroom?.schoolName).toBe('Direct School Name');
    expect(noSchoolSnap?.classStoryPosts).toEqual([]);
    expect(noSchoolSnap?.laurelEvents).toEqual([]);
  });

  it('handles teacher hydration with null child/release/invite/post/event arrays and explicit membership name', async () => {
    mocks.tableData.app_memberships = { data: [{ role: 'teacher', display_name: 'Direct Teacher' }] };
    mocks.resolveTeacherSchoolAccess.mockResolvedValue({ ok: false, matched: false });
    mocks.tableData.classrooms = {
      data: [
        {
          id: CLASS_1,
          school_id: SCHOOL_ID,
          school_name: 'Fallback Academy',
          class_name: 'Y3',
          teacher_display_name: 'Direct Teacher',
          class_code: 'MYT-3333',
          active_term: 3,
        },
      ],
    };
    mocks.tableData.class_level_releases = { data: null };
    mocks.tableData.child_profiles = {
      data: [
        {
          id: KID_1,
          classroom_id: CLASS_1,
          display_name: 'Nikos',
          mythic_companion: 'owl',
          greek_wearable: 'chiton',
          laurel_points: 5,
          current_island: 'Crete',
        },
      ],
    };
    mocks.tableData.parent_invites = { data: null };
    mocks.tableData.class_story_posts = { data: null };
    mocks.tableData.laurel_point_events = { data: null };

    const snap = await hydrateCloudAccountState(TEACHER_ID, 'non-matching-preferred');
    expect(snap?.displayName).toBe('Direct Teacher');
    expect(snap?.school).toBeNull();
    expect(snap?.pendingSchoolRequest).toBeNull();
    expect(snap?.classroom?.students[0]?.laurelPoints).toBe(5);
    expect(snap?.classroom?.students[0]?.statusLabel).toBe('Crete');
  });
});
