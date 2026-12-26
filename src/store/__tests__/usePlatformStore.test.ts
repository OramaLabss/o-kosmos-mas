import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../services/platformSupabase', () => ({
  createCloudChildProfile: vi.fn<() => Promise<null>>(async () => null),
  createCloudParentInvite: vi.fn<() => Promise<null>>(async () => null),
  createCloudSchool: vi.fn<() => Promise<null>>(async () => null),
  createCloudTeacherClassroom: vi.fn<() => Promise<null>>(async () => null),
  deleteClassLevelRelease: vi.fn<() => Promise<void>>(async () => {}),
  fetchSharedCatalog: vi.fn<() => Promise<null>>(async () => null),
  hydrateCloudAccountState: vi.fn<() => Promise<null>>(async () => null),
  isUuid: vi.fn<(val: unknown) => boolean>(() => false),
  joinCloudSchoolByCode: vi.fn<() => Promise<null>>(async () => null),
  linkCloudChildByClassCode: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: false })),
  persistCloudLevelCompletion: vi.fn<() => Promise<void>>(async () => {}),
  persistCloudMiniGameScore: vi.fn<() => Promise<void>>(async () => {}),
  postCloudClassStory: vi.fn<() => Promise<void>>(async () => {}),
  recordCloudLaurelAward: vi.fn<() => Promise<void>>(async () => {}),
  signOutAccount: vi.fn<() => Promise<void>>(async () => {}),
  unlinkCloudChildFromClass: vi.fn<() => Promise<void>>(async () => {}),
  updateCloudFamilySettings: vi.fn<() => Promise<void>>(async () => {}),
  updateCloudSchoolBranding: vi.fn<() => Promise<null>>(async () => null),
  uploadSchoolLogoFile: vi.fn<() => Promise<null>>(async () => null),
  upsertClassLevelRelease: vi.fn<() => Promise<void>>(async () => {}),
}));

vi.mock('../../services/schoolAccessService', () => ({
  checkPlatformAdmin: vi.fn<() => Promise<{ isAdmin: boolean; email: null }>>(async () => ({
    isAdmin: false,
    email: null,
  })),
  resolveTeacherSchoolAccess: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: false })),
  submitSchoolOnboardingRequest: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: false })),
}));

vi.mock('../../services/accountServices', () => ({
  checkParentPin: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: false })),
  createCloudWeeklyQuest: vi.fn<() => Promise<null>>(async () => null),
  deleteCloudWeeklyQuest: vi.fn<() => Promise<boolean>>(async () => true),
  fetchActiveWeeklyQuests: vi.fn<() => Promise<never[]>>(async () => []),
  fetchParentPinStatus: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: false })),
  saveParentPin: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: false })),
}));

vi.mock('../../services/mythAudio', () => ({
  setAudioMuted: vi.fn<(muted: boolean) => void>(),
}));

import { CURRICULUM_LEVELS, resolveLevelState } from '../../core/levelRelease';
import type { ChildProfile, Classroom } from '../../core/types';
import { EMPTY_ACCOUNT_STATE, usePlatformStore } from '../usePlatformStore';

const TEST_CLASSROOM: Classroom = {
  id: 'class-test-101',
  schoolId: 'school-test-1',
  schoolName: 'Aegean Test Academy',
  className: 'Year 2',
  teacherDisplayName: 'Ms. Kosta',
  classCode: 'AEG-101',
  activeTerm: 2,
  totalStudents: 1,
  connectedFamilies: 1,
  releases: {
    'level-1': { levelId: 'level-1', status: 'unlocked', releaseAt: null, completedCount: 1, playingCount: 0 },
    'level-2': { levelId: 'level-2', status: 'unlocked', releaseAt: null, completedCount: 1, playingCount: 0 },
    'level-3': { levelId: 'level-3', status: 'unlocked', releaseAt: null, completedCount: 1, playingCount: 0 },
    'level-4': { levelId: 'level-4', status: 'unlocked', releaseAt: null, completedCount: 1, playingCount: 0 },
    'level-5': { levelId: 'level-5', status: 'unlocked', releaseAt: null, completedCount: 0, playingCount: 1 },
    'level-6': {
      levelId: 'level-6',
      status: 'scheduled',
      releaseAt: '2026-10-14T08:00:00Z',
      completedCount: 0,
      playingCount: 0,
    },
    'level-7': { levelId: 'level-7', status: 'locked', releaseAt: null, completedCount: 0, playingCount: 0 },
    'level-8': { levelId: 'level-8', status: 'locked', releaseAt: null, completedCount: 0, playingCount: 0 },
  },
  students: [
    {
      id: 'stu-test-1',
      displayName: 'TestKidA',
      companion: 'athena_owl',
      wearable: 'laurel_wreath',
      laurelPoints: 10,
      statusLabel: 'Level 5 Active',
      linkedChildId: 'child-test-a',
    },
  ],
};

const TEST_CHILDREN: ChildProfile[] = [
  {
    id: 'child-test-a',
    displayName: 'TestKidA',
    age: 7,
    classroomId: 'class-test-101',
    wearable: 'laurel_wreath',
    companion: 'athena_owl',
    starBalance: 24,
    laurelPoints: 10,
    dailyMinutesToday: 15,
    completedLevelIds: ['level-1', 'level-2', 'level-3', 'level-4'],
    levelStars: { 'level-1': 3, 'level-2': 3, 'level-3': 3, 'level-4': 3 },
    unlockedGifts: ['Cycladic Amphora Chest'],
  },
  {
    id: 'child-test-b',
    displayName: 'TestKidB',
    age: 5,
    classroomId: null,
    wearable: 'hermes_cap',
    companion: 'baby_pegasus',
    starBalance: 14,
    laurelPoints: 4,
    dailyMinutesToday: 10,
    completedLevelIds: ['level-1', 'level-2'],
    levelStars: { 'level-1': 3, 'level-2': 3 },
    unlockedGifts: [],
  },
];

function seedTestFixture() {
  usePlatformStore.setState({
    ...EMPTY_ACCOUNT_STATE,
    accountRole: 'parent',
    children: structuredClone(TEST_CHILDREN),
    activeChildId: 'child-test-a',
    classroom: structuredClone(TEST_CLASSROOM),
    classrooms: [structuredClone(TEST_CLASSROOM)],
  });
}

describe('usePlatformStore — Zero-Seed Production & School Sync Rules', () => {
  beforeEach(() => {
    usePlatformStore.getState().resetAccountState();
  });

  it('starts completely empty with ZERO production seed data when signed out', () => {
    const state = usePlatformStore.getState();
    expect(state.children).toEqual([]);
    expect(state.activeChildId).toBe('');
    expect(state.classroom).toBeNull();
    expect(state.classrooms).toEqual([]);
    expect(state.school).toBeNull();
    expect(state.accountRole).toBeNull();
    expect(state.classStoryPosts).toEqual([]);
    expect(state.laurelEvents).toEqual([]);
  });

  it('immediately unlocks Level 6 for a school-linked child when teacher toggles release status', () => {
    seedTestFixture();
    const level6 = CURRICULUM_LEVELS[5];
    const store = usePlatformStore.getState();
    store.completeLevel('child-test-a', 'level-5', 3);

    // Before teacher unlock, Level 6 is scheduled in the future -> teacher_locked
    let s = usePlatformStore.getState();
    let kidA = s.children.find((c) => c.id === 'child-test-a')!;
    expect(
      resolveLevelState({
        classroomId: kidA.classroomId,
        level: level6,
        completedLevelIds: new Set(kidA.completedLevelIds),
        prevLevelId: 'level-5',
        classRelease: s.classroom?.releases['level-6'],
        now: new Date('2026-10-01T08:00:00Z'),
      }),
    ).toBe('teacher_locked');

    // Teacher clicks Unlock Now -> immediately playable!
    s.setClassReleaseStatus('level-6', 'unlocked');
    s = usePlatformStore.getState();
    kidA = s.children.find((c) => c.id === 'child-test-a')!;
    expect(
      resolveLevelState({
        classroomId: kidA.classroomId,
        level: level6,
        completedLevelIds: new Set(kidA.completedLevelIds),
        prevLevelId: 'level-5',
        classRelease: s.classroom?.releases['level-6'],
        now: new Date('2026-10-01T08:00:00Z'),
      }),
    ).toBe('current');
  });

  it('links and unlinks a child via Class Code', async () => {
    seedTestFixture();
    const store = usePlatformStore.getState();
    const bad = await store.linkChildToClassCode('child-test-b', 'WRONG-999');
    expect(bad.ok).toBe(false);

    const good = await store.linkChildToClassCode('child-test-b', 'aeg-101');
    expect(good.ok).toBe(true);
    expect(
      usePlatformStore.getState().children.find((c) => c.id === 'child-test-b')?.classroomId,
    ).toBe(usePlatformStore.getState().classroom?.id);

    usePlatformStore.getState().unlinkChildFromClass('child-test-b');
    expect(
      usePlatformStore.getState().children.find((c) => c.id === 'child-test-b')?.classroomId,
    ).toBeNull();
  });

  it('awards Laurel Points and publishes directly to Class Story', () => {
    seedTestFixture();
    const beforePts = usePlatformStore
      .getState()
      .children.find((c) => c.id === 'child-test-a')!.laurelPoints;
    const beforePosts = usePlatformStore.getState().classStoryPosts.length;

    usePlatformStore
      .getState()
      .awardLaurelPoints('stu-test-1', 'Curiosity', 2, 'Loved exploring Delphi!');

    const after = usePlatformStore.getState();
    expect(after.children.find((c) => c.id === 'child-test-a')!.laurelPoints).toBe(beforePts + 2);
    expect(after.classStoryPosts.length).toBe(beforePosts + 1);
    expect(after.classStoryPosts[0].message).toContain('Curiosity');
  });

  it('awards stars and Village Gifts when completing an Odyssey level', () => {
    seedTestFixture();
    const beforeStars = usePlatformStore
      .getState()
      .children.find((c) => c.id === 'child-test-a')!.starBalance;

    usePlatformStore.getState().completeLevel('child-test-a', 'level-5', 3);

    const kidA = usePlatformStore.getState().children.find((c) => c.id === 'child-test-a')!;
    expect(kidA.completedLevelIds).toContain('level-5');
    expect(kidA.starBalance).toBe(beforeStars + 3);
    expect(kidA.unlockedGifts).toContain('Athena Owl Perch');
  });

  it('guards Parent Gate lock and unlock transitions', () => {
    expect(usePlatformStore.getState().parentGateUnlocked).toBe(false);
    usePlatformStore.getState().unlockParentGate();
    expect(usePlatformStore.getState().parentGateUnlocked).toBe(true);
    usePlatformStore.getState().lockParentGate();
    expect(usePlatformStore.getState().parentGateUnlocked).toBe(false);
  });

  it('records mini-game stars, unlocks souvenirs, and completes linked Odyssey levels', () => {
    seedTestFixture();
    const before = usePlatformStore.getState().children.find((c) => c.id === 'child-test-b')!;
    const beforeStars = before.starBalance;

    usePlatformStore.getState().recordMiniGameResult('child-test-b', {
      gameType: 'letter_builder',
      levelId: 'level-3',
      starsEarned: 3,
      score: 95,
      accuracy: 0.95,
      timeSpentSecs: 42,
      hintsUsed: 0,
      attempts: 5,
      souvenir: {
        type: 'olympus_scroll',
        labelEl: 'Πάπυρος Σοφίας',
        labelEn: 'Scroll of Wisdom',
      },
    });

    const after = usePlatformStore.getState().children.find((c) => c.id === 'child-test-b')!;
    expect(after.starBalance).toBeGreaterThanOrEqual(beforeStars + 3);
    expect(after.unlockedGifts).toContain('Scroll of Wisdom');
    expect(after.completedLevelIds).toContain('level-3');
  });

  it('awards story completion stars when a child reaches Aesop moral', () => {
    seedTestFixture();
    const beforeStars = usePlatformStore
      .getState()
      .children.find((c) => c.id === 'child-test-a')!.starBalance;

    usePlatformStore.getState().awardStoryCompletion('child-test-a', 'tortoise-and-hare', 2);

    const afterStars = usePlatformStore
      .getState()
      .children.find((c) => c.id === 'child-test-a')!.starBalance;
    expect(afterStars).toBe(beforeStars + 2);
  });

  it('unlocks a 3D Village Trophy using earned stars and guards insufficient balances', () => {
    seedTestFixture();
    const beforeKidA = usePlatformStore
      .getState()
      .children.find((c) => c.id === 'child-test-a')!;
    const beforeStars = beforeKidA.starBalance; // 24 ★

    const okRes = usePlatformStore
      .getState()
      .unlockTrophyWithStars('child-test-a', 'trophy_golden_lyre'); // costs 6 ★
    expect(okRes.ok).toBe(true);

    const afterKidA = usePlatformStore
      .getState()
      .children.find((c) => c.id === 'child-test-a')!;
    expect(afterKidA.starBalance).toBe(beforeStars - 6);
    expect(afterKidA.unlockedGifts).toContain('Golden Lyre');

    // Insufficient star balance check on TestKidB (14 ★ vs 16 ★ Odyssey Ship)
    const failRes = usePlatformStore
      .getState()
      .unlockTrophyWithStars('child-test-b', 'trophy_odyssey_ship');
    expect(failRes.ok).toBe(false);
  });
});
