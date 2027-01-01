import { beforeEach, describe, expect, it, vi } from 'vitest';
import { create } from 'zustand';
import type {
  AesopFable,
  ChildProfile,
  Classroom,
  CurriculumLevel,
  ParentInviteSummary,
  SchoolOnboardingRequest,
  SchoolSummary,
  VocabularyWord,
} from '../../../core/types';
import type { AuthSessionSummary, HydratedCloudSnapshot } from '../../../services/platformSupabase';

const { FALLBACK_LEVELS, FALLBACK_FABLES, FALLBACK_WORDS, mocks } = vi.hoisted(() => ({
  FALLBACK_LEVELS: [{ id: 'lvl-default' }] as unknown as CurriculumLevel[],
  FALLBACK_FABLES: [{ id: 'fable-default' }] as unknown as AesopFable[],
  FALLBACK_WORDS: [{ id: 'word-default' }] as unknown as VocabularyWord[],
  mocks: {
    clearLocalChildLearningEvents: vi.fn<() => void>(),
    resolveTeacherSchoolAccess: vi.fn<
      () => Promise<{
        ok: boolean;
        matched?: boolean;
        autoLinked?: boolean;
        school?: SchoolSummary | null;
        pendingRequest?: SchoolOnboardingRequest | null;
        error?: string;
      }>
    >(),
    submitSchoolOnboardingRequest: vi.fn<(input: unknown) => Promise<{ ok: boolean; request?: SchoolOnboardingRequest; error?: string }>>(),
    createCloudParentInvite: vi.fn<(input: unknown) => Promise<{ ok: boolean; invite?: ParentInviteSummary; error?: string }>>(),
    createCloudSchool: vi.fn<(input: unknown) => Promise<{ ok: boolean; school?: SchoolSummary; error?: string }>>(),
    createCloudTeacherClassroom: vi.fn<(input: unknown) => Promise<{ ok: boolean; classroom?: Classroom; error?: string }>>(),
    fetchSharedCatalog: vi.fn<(band: string) => Promise<{ levels: CurriculumLevel[]; fables: AesopFable[]; vocabularyWords: VocabularyWord[]; wordCount: number } | null>>(),
    hydrateCloudAccountState: vi.fn<(userId: string, classroomId: string | null) => Promise<HydratedCloudSnapshot | null>>(),
    joinCloudSchoolByCode: vi.fn<(code: string) => Promise<{ ok: boolean; school?: SchoolSummary; error?: string }>>(),
    signOutAccount: vi.fn<() => Promise<void>>(),
    updateCloudSchoolBranding: vi.fn<(input: unknown) => Promise<{ ok: boolean; school?: SchoolSummary; error?: string }>>(),
    uploadSchoolLogoFile: vi.fn<(userId: string, file: File) => Promise<{ ok: boolean; publicUrl?: string; error?: string }>>(),
    savePendingInvite: vi.fn<(code: string | null) => void>(),
    refreshWeeklyQuests: vi.fn<() => Promise<void>>(async () => {}),
    refreshParentPinStatus: vi.fn<() => Promise<void>>(async () => {}),
  },
}));

vi.mock('../../../core/levelRelease', () => ({
  CURRICULUM_LEVELS: FALLBACK_LEVELS,
  AESOP_FABLES: FALLBACK_FABLES,
}));

vi.mock('../../../core/miniGamesEngine', () => ({
  DEFAULT_VOCABULARY_WORDS: FALLBACK_WORDS,
}));

vi.mock('../../../services/analyticsTracker', () => ({
  clearLocalChildLearningEvents: mocks.clearLocalChildLearningEvents,
}));

vi.mock('../../../services/schoolAccessService', () => ({
  resolveTeacherSchoolAccess: mocks.resolveTeacherSchoolAccess,
  submitSchoolOnboardingRequest: mocks.submitSchoolOnboardingRequest,
}));

vi.mock('../../../services/platformSupabase', () => ({
  createCloudParentInvite: mocks.createCloudParentInvite,
  createCloudSchool: mocks.createCloudSchool,
  createCloudTeacherClassroom: mocks.createCloudTeacherClassroom,
  fetchSharedCatalog: mocks.fetchSharedCatalog,
  hydrateCloudAccountState: mocks.hydrateCloudAccountState,
  joinCloudSchoolByCode: mocks.joinCloudSchoolByCode,
  signOutAccount: mocks.signOutAccount,
  updateCloudSchoolBranding: mocks.updateCloudSchoolBranding,
  uploadSchoolLogoFile: mocks.uploadSchoolLogoFile,
}));

vi.mock('../types', () => {
  const family = {
    parentName: 'Parent',
    parentPin: '1234',
    dailyLimitMinutes: 45,
    dailyLimitEnabled: true,
    bedtimeStoryTime: '19:30',
    bedtimeModeEnabled: true,
  };
  return {
    DEFAULT_FAMILY_SETTINGS: family,
    EMPTY_ACCOUNT_STATE: {
      family: { ...family },
      children: [],
      activeChildId: '',
      school: null,
      classrooms: [],
      classroom: null,
      parentInvites: [],
      laurelEvents: [],
      classStoryPosts: [],
      accountRole: null,
      isPlatformAdmin: false,
      accountDisplayName: '',
      pendingSchoolRequest: null,
      cloudFamilyId: null,
      teacherOwnsCloudClassroom: false,
      parentGateUnlocked: false,
      parentPinSet: null,
      weeklyQuests: [],
    },
    savePendingInvite: mocks.savePendingInvite,
  };
});

import { createAuthAndSchoolSlice } from '../authAndSchoolSlice';
import { EMPTY_ACCOUNT_STATE, type PlatformStoreState } from '../types';

const TEST_USER: AuthSessionSummary = { userId: 'u-123', email: 'teacher@aegean.edu' };
const SAMPLE_SCHOOL: SchoolSummary = {
  id: 'sch-1',
  name: 'Athens Primary',
  joinCode: 'ATH-2026',
  countryCode: 'GR',
  logoUrl: 'https://cdn.example.com/logo.png',
  memberRole: 'owner',
};
const SAMPLE_CLASSROOM: Classroom = {
  id: 'cls-1',
  schoolId: 'sch-1',
  schoolName: 'Athens Primary',
  className: 'Year 1',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'ATH-101',
  activeTerm: 1,
  totalStudents: 0,
  connectedFamilies: 0,
  releases: {},
  students: [],
};

function createTestStore() {
  return create<PlatformStoreState>((set, get) => ({
    ...EMPTY_ACCOUNT_STATE,
    soundMuted: false,
    authInitialized: false,
    authUser: null,
    pendingInviteCode: null,
    cloudCatalogReady: false,
    cloudSyncing: false,
    cloudLevels: FALLBACK_LEVELS,
    cloudFables: FALLBACK_FABLES,
    cloudVocabularyWords: FALLBACK_WORDS,
    cloudWordCount: 1,
    refreshWeeklyQuests: mocks.refreshWeeklyQuests,
    refreshParentPinStatus: mocks.refreshParentPinStatus,
    ...({} as PlatformStoreState),
    ...createAuthAndSchoolSlice(set, get),
  }));
}

describe('createAuthAndSchoolSlice', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('hydrates public catalog with cloud data, falls back on empty arrays, and catches rejections', async () => {
    const store = createTestStore();

    mocks.fetchSharedCatalog.mockResolvedValueOnce(null);
    await store.getState().hydratePublicCatalog();
    expect(store.getState().cloudCatalogReady).toBe(false);

    mocks.fetchSharedCatalog.mockRejectedValueOnce(new Error('Offline'));
    await store.getState().hydratePublicCatalog();
    expect(store.getState().cloudCatalogReady).toBe(false);

    mocks.fetchSharedCatalog.mockResolvedValueOnce({
      levels: [],
      fables: [],
      vocabularyWords: [],
      wordCount: 0,
    });
    await store.getState().hydratePublicCatalog();
    expect(store.getState().cloudCatalogReady).toBe(true);
    expect(store.getState().cloudLevels).toBe(FALLBACK_LEVELS);
    expect(store.getState().cloudWordCount).toBe(FALLBACK_WORDS.length);

    const customLevels = [{ id: 'cloud-1' }] as unknown as CurriculumLevel[];
    const customFables = [{ id: 'fable-1' }] as unknown as AesopFable[];
    const customWords = [{ id: 'w-1' }] as unknown as VocabularyWord[];
    mocks.fetchSharedCatalog.mockResolvedValueOnce({
      levels: customLevels,
      fables: customFables,
      vocabularyWords: customWords,
      wordCount: 88,
    });
    await store.getState().hydratePublicCatalog();
    expect(store.getState().cloudLevels).toBe(customLevels);
    expect(store.getState().cloudFables).toBe(customFables);
    expect(store.getState().cloudVocabularyWords).toBe(customWords);
    expect(store.getState().cloudWordCount).toBe(88);
  });

  it('normalizes pending invite codes and updates authInitialized', () => {
    const store = createTestStore();
    store.getState().setAuthInitialized(true);
    expect(store.getState().authInitialized).toBe(true);

    store.getState().setPendingInviteCode('  inv-42 ');
    expect(store.getState().pendingInviteCode).toBe('INV-42');
    expect(mocks.savePendingInvite).toHaveBeenCalledWith('INV-42');

    store.getState().setPendingInviteCode('   ');
    expect(store.getState().pendingInviteCode).toBeNull();
    expect(mocks.savePendingInvite).toHaveBeenCalledWith(null);
  });

  it('hydrates parent and teacher cloud sessions, preserves active child & invite codes, and handles errors', async () => {
    const store = createTestStore();
    // No-op when signed out
    await store.getState().refreshCloudState();
    expect(mocks.hydrateCloudAccountState).not.toHaveBeenCalled();

    // Null snapshot
    store.setState({ authUser: TEST_USER });
    mocks.hydrateCloudAccountState.mockResolvedValueOnce(null);
    await store.getState().refreshCloudState();
    expect(store.getState().cloudSyncing).toBe(false);

    // Parent snapshot with no children adopts cloud pendingInviteCode & refreshes PIN
    const baseSnap: HydratedCloudSnapshot = {
      accountRole: 'parent',
      isPlatformAdmin: false,
      displayName: 'Nikos',
      pendingInviteCode: 'INV-NEW',
      pendingSchoolRequest: null,
      familyId: 'fam-1',
      teacherOwnsClassroom: false,
      familyPatch: { parentName: 'Nikos', dailyLimitMinutes: 30 },
      children: [],
      school: null,
      classrooms: [],
      classroom: null,
      parentInvites: [],
      laurelEvents: [],
      classStoryPosts: [],
    };
    mocks.hydrateCloudAccountState.mockResolvedValueOnce(baseSnap);
    await store.getState().setAuthSession(TEST_USER);

    expect(store.getState().authInitialized).toBe(true);
    expect(store.getState().pendingInviteCode).toBe('INV-NEW');
    expect(mocks.savePendingInvite).toHaveBeenCalledWith('INV-NEW');
    expect(store.getState().family.dailyLimitMinutes).toBe(30);
    expect(store.getState().activeChildId).toBe('');
    expect(mocks.refreshParentPinStatus).toHaveBeenCalledTimes(1);
    expect(mocks.refreshWeeklyQuests).toHaveBeenCalledTimes(1);

    // Teacher snapshot with children & activeChildId selection branches
    const child1 = { id: 'c-1', displayName: 'A' } as ChildProfile;
    const child2 = { id: 'c-2', displayName: 'B' } as ChildProfile;
    store.setState({ activeChildId: 'c-2', pendingInviteCode: null, classroom: SAMPLE_CLASSROOM });
    mocks.hydrateCloudAccountState.mockResolvedValueOnce({
      ...baseSnap,
      accountRole: 'teacher',
      familyPatch: null,
      children: [child1, child2],
    });
    await store.getState().refreshCloudState();
    expect(store.getState().activeChildId).toBe('c-2');

    store.setState({ activeChildId: 'missing-id' });
    mocks.hydrateCloudAccountState.mockResolvedValueOnce({
      ...baseSnap,
      accountRole: 'teacher',
      children: [child1, child2],
    });
    await store.getState().refreshCloudState();
    expect(store.getState().activeChildId).toBe('c-1');

    // Rejection resets cloudSyncing
    mocks.hydrateCloudAccountState.mockRejectedValueOnce(new Error('DB error'));
    await expect(store.getState().refreshCloudState()).rejects.toThrow('DB error');
    expect(store.getState().cloudSyncing).toBe(false);

    // setAuthSession(null) clears account state
    await store.getState().setAuthSession(null);
    expect(store.getState().authUser).toBeNull();
    expect(store.getState().accountRole).toBeNull();

    // Concurrent setAuthSession calls coalesce into one hydration (prevents /auth/callback race)
    mocks.hydrateCloudAccountState.mockClear();
    let resolveCoalesced!: (v: HydratedCloudSnapshot | null) => void;
    mocks.hydrateCloudAccountState.mockImplementationOnce(
      () => new Promise((resolve) => { resolveCoalesced = resolve; }),
    );
    const p1 = store.getState().setAuthSession(TEST_USER);
    const p2 = store.getState().setAuthSession(TEST_USER);
    resolveCoalesced(baseSnap);
    await Promise.all([p1, p2]);
    expect(mocks.hydrateCloudAccountState).toHaveBeenCalledTimes(1);
    expect(store.getState().cloudFamilyId).toBe('fam-1');
    expect(store.getState().cloudSyncing).toBe(false);

    // Signing out while hydration is in flight discards the stale snapshot
    let resolveStale!: (v: HydratedCloudSnapshot | null) => void;
    mocks.hydrateCloudAccountState.mockImplementationOnce(
      () => new Promise((resolve) => { resolveStale = resolve; }),
    );
    const inFlight = store.getState().refreshCloudState();
    await store.getState().setAuthSession(null);
    resolveStale(baseSnap);
    await inFlight;
    expect(store.getState().authUser).toBeNull();
    expect(store.getState().accountRole).toBeNull();
  });

  it('always wipes local session and child learning events on signOutAndReset even if remote signOut throws', async () => {
    const store = createTestStore();
    store.setState({ authUser: TEST_USER, accountRole: 'parent', pendingInviteCode: 'INV-1' });
    mocks.signOutAccount.mockRejectedValueOnce(new Error('Offline'));

    await store.getState().signOutAndReset();

    expect(mocks.savePendingInvite).toHaveBeenCalledWith(null);
    expect(mocks.clearLocalChildLearningEvents).toHaveBeenCalledTimes(1);
    expect(store.getState().authUser).toBeNull();
    expect(store.getState().pendingInviteCode).toBeNull();
    expect(store.getState().accountRole).toBeNull();
  });

  it('handles school creation, branding updates, join-by-code, onboarding requests, and access resolution', async () => {
    const store = createTestStore();
    const logo = new File(['svg'], 'logo.svg', { type: 'image/svg+xml' });

    // Unauthenticated guards
    expect((await store.getState().createSchool({ schoolName: 'S' })).ok).toBe(false);
    expect((await store.getState().updateSchoolBranding({ schoolName: 'S' })).ok).toBe(false);
    expect((await store.getState().joinSchoolByCode('CODE')).ok).toBe(false);
    expect((await store.getState().requestSchoolOnboarding({ schoolName: 'S' })).ok).toBe(false);
    expect((await store.getState().resolveSchoolAccess()).ok).toBe(false);

    store.setState({ authUser: TEST_USER });

    // createSchool: logo upload failure + cloud error + happy path
    mocks.uploadSchoolLogoFile.mockResolvedValueOnce({ ok: false });
    expect((await store.getState().createSchool({ schoolName: 'S', logoFile: logo })).error).toContain(
      'upload school logo',
    );

    mocks.uploadSchoolLogoFile.mockResolvedValueOnce({ ok: true, publicUrl: 'https://img/1.png' });
    mocks.createCloudSchool.mockResolvedValueOnce({ ok: false, error: 'Duplicate' });
    expect((await store.getState().createSchool({ schoolName: 'S', logoFile: logo })).error).toBe(
      'Duplicate',
    );

    mocks.createCloudSchool.mockResolvedValueOnce({ ok: true, school: SAMPLE_SCHOOL });
    expect((await store.getState().createSchool({ schoolName: 'Athens Primary' })).ok).toBe(true);
    expect(store.getState().school).toEqual(SAMPLE_SCHOOL);

    // updateSchoolBranding: upload failure + cloud failure + happy path propagating to classrooms
    store.setState({ classroom: SAMPLE_CLASSROOM, classrooms: [SAMPLE_CLASSROOM] });
    mocks.uploadSchoolLogoFile.mockResolvedValueOnce({ ok: false, error: 'Too large' });
    expect(
      (await store.getState().updateSchoolBranding({ logoFile: logo })).error,
    ).toBe('Too large');

    mocks.updateCloudSchoolBranding.mockResolvedValueOnce({ ok: false, error: 'Forbidden' });
    expect((await store.getState().updateSchoolBranding({ clearLogo: true })).error).toBe(
      'Forbidden',
    );

    const renamedSchool: SchoolSummary = { ...SAMPLE_SCHOOL, name: 'Delphi School', logoUrl: null };
    mocks.uploadSchoolLogoFile.mockResolvedValueOnce({ ok: true, publicUrl: 'https://img/2.png' });
    mocks.updateCloudSchoolBranding.mockResolvedValueOnce({ ok: true, school: renamedSchool });
    const brandRes = await store.getState().updateSchoolBranding({
      schoolName: 'Delphi School',
      logoFile: logo,
    });
    expect(brandRes.ok).toBe(true);
    expect(store.getState().classroom?.schoolName).toBe('Delphi School');
    expect(store.getState().classrooms[0]?.schoolLogoUrl).toBeNull();

    // Also cover updateSchoolBranding when classroom is null
    store.setState({ classroom: null });
    mocks.updateCloudSchoolBranding.mockResolvedValueOnce({
      ok: true,
      school: { ...SAMPLE_SCHOOL, logoUrl: undefined },
    });
    expect((await store.getState().updateSchoolBranding({ schoolName: 'S2' })).ok).toBe(true);

    // joinSchoolByCode & requestSchoolOnboarding & resolveSchoolAccess
    mocks.joinCloudSchoolByCode.mockResolvedValueOnce({ ok: false, error: 'Invalid code' });
    expect((await store.getState().joinSchoolByCode('BAD')).ok).toBe(false);
    mocks.joinCloudSchoolByCode.mockResolvedValueOnce({ ok: true, school: SAMPLE_SCHOOL });
    expect((await store.getState().joinSchoolByCode('ATH-2026')).ok).toBe(true);

    const reqObj = { id: 'req-1', schoolName: 'New School', status: 'pending' } as SchoolOnboardingRequest;
    mocks.submitSchoolOnboardingRequest.mockResolvedValueOnce({ ok: false, error: 'Rate limit' });
    expect((await store.getState().requestSchoolOnboarding({ schoolName: 'N' })).ok).toBe(false);
    mocks.submitSchoolOnboardingRequest.mockResolvedValueOnce({ ok: true, request: reqObj });
    expect((await store.getState().requestSchoolOnboarding({ schoolName: 'New School' })).ok).toBe(
      true,
    );
    expect(store.getState().pendingSchoolRequest).toEqual(reqObj);

    mocks.resolveTeacherSchoolAccess.mockResolvedValueOnce({ ok: false, error: 'RPC error' });
    expect((await store.getState().resolveSchoolAccess()).ok).toBe(false);

    mocks.resolveTeacherSchoolAccess.mockResolvedValueOnce({ ok: true, matched: false });
    expect((await store.getState().resolveSchoolAccess()).matched).toBe(false);
    expect(store.getState().pendingSchoolRequest).toBeNull();

    mocks.resolveTeacherSchoolAccess.mockResolvedValueOnce({
      ok: true,
      matched: true,
      autoLinked: true,
      school: SAMPLE_SCHOOL,
    });
    mocks.hydrateCloudAccountState.mockResolvedValueOnce(null);
    const resolved = await store.getState().resolveSchoolAccess();
    expect(resolved.matched).toBe(true);
    expect(resolved.autoLinked).toBe(true);
  });

  it('creates and selects teacher classrooms and generates parent invites', async () => {
    const store = createTestStore();

    expect(
      (
        await store.getState().createTeacherClassroom({
          schoolName: 'S',
          className: 'C',
          teacherDisplayName: 'T',
        })
      ).ok,
    ).toBe(false);
    expect((await store.getState().createParentInvite()).ok).toBe(false);

    store.setState({ authUser: TEST_USER, school: null, accountDisplayName: '' });
    mocks.createCloudTeacherClassroom.mockResolvedValueOnce({ ok: false, error: 'Failed' });
    expect(
      (
        await store.getState().createTeacherClassroom({
          schoolName: 'Fallback School',
          className: 'Year 1',
          teacherDisplayName: '',
        })
      ).ok,
    ).toBe(false);

    store.setState({ school: SAMPLE_SCHOOL, classrooms: [SAMPLE_CLASSROOM] });
    mocks.createCloudTeacherClassroom.mockResolvedValueOnce({
      ok: true,
      classroom: SAMPLE_CLASSROOM,
    });
    const created = await store.getState().createTeacherClassroom({
      schoolName: 'Ignored',
      className: 'Year 1',
      teacherDisplayName: 'Ms. Eleni',
    });
    expect(created).toEqual({ ok: true, classCode: 'ATH-101' });
    expect(store.getState().classrooms).toHaveLength(1);
    expect(store.getState().teacherOwnsCloudClassroom).toBe(true);

    // selectClassroom: unknown id no-op, valid id signed-in & signed-out
    const secondClass: Classroom = { ...SAMPLE_CLASSROOM, id: 'cls-2', schoolId: null };
    store.setState({ classrooms: [SAMPLE_CLASSROOM, secondClass] });
    await store.getState().selectClassroom('unknown');
    expect(store.getState().classroom?.id).toBe('cls-1');

    mocks.hydrateCloudAccountState.mockResolvedValueOnce(null);
    await store.getState().selectClassroom('cls-2');
    expect(store.getState().classroom?.id).toBe('cls-2');

    store.setState({ authUser: null });
    await store.getState().selectClassroom('cls-1');
    expect(store.getState().classroom?.id).toBe('cls-1');

    // createParentInvite: failure + success (including schoolId fallback)
    store.setState({ authUser: TEST_USER, classroom: secondClass, school: SAMPLE_SCHOOL });
    mocks.createCloudParentInvite.mockResolvedValueOnce({ ok: false, error: 'Quota' });
    expect((await store.getState().createParentInvite()).error).toBe('Quota');

    const invite: ParentInviteSummary = {
      id: 'inv-1',
      inviteCode: 'INV-777',
      classroomId: 'cls-2',
      status: 'pending',
      createdAtLabel: 'Today',
    };
    mocks.createCloudParentInvite.mockResolvedValueOnce({ ok: true, invite });
    const invRes = await store.getState().createParentInvite({
      invitedEmail: 'parent@home.gr',
      childHintName: 'Sofia',
    });
    expect(invRes.ok).toBe(true);
    expect(store.getState().parentInvites).toEqual([invite]);
  });
});
