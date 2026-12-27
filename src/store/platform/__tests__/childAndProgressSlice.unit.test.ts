import { beforeEach, describe, expect, it, vi } from 'vitest';
import { create } from 'zustand';
import type {
  ChildProfile,
  Classroom,
  CurriculumLevel,
  MiniGameResult,
} from '../../../core/types';
import type { VillageStarProp } from '../../../core/villageStarShop';
import type { VillageTrophy } from '../../../core/villageTrophies';

const { TEST_LEVELS, TEST_TROPHY, TEST_PROP, mocks } = vi.hoisted(() => ({
  TEST_LEVELS: [
    {
      id: 'level-1',
      number: 1,
      title: 'Alpha Harbor',
      titleEl: 'Λιμάνι Άλφα',
      islandName: 'Naxos Harbor',
      islandNameEl: 'Νάξος',
      summary: 'Learn Alpha',
      letters: ['Α α'],
      words: ['αετός'],
      rewardStars: 3,
      rewardGiftLabel: 'Golden Amphora',
      rewardGiftLabelEl: 'Χρυσός Αμφορέας',
    } as unknown as CurriculumLevel,
    {
      id: 'level-2',
      number: 2,
      title: 'No Gift Island',
      titleEl: 'Νησί',
      islandName: 'Paros',
      islandNameEl: 'Πάρος',
      summary: 'Learn Beta',
      letters: ['Β β'],
      words: ['βάρκα'],
      rewardStars: 3,
      rewardGiftLabel: '',
      rewardGiftLabelEl: '',
    } as unknown as CurriculumLevel,
  ],
  TEST_TROPHY: {
    id: 'trophy_lyre',
    giftNameEn: 'Golden Lyre',
    giftNameEl: 'Χρυσή Λύρα',
    starCost: 6,
  } as unknown as VillageTrophy,
  TEST_PROP: {
    id: 'prop_fountain',
    nameEn: 'Marble Fountain',
    nameEl: 'Μαρμάρινο Σιντριβάνι',
    starCost: 8,
  } as unknown as VillageStarProp,
  mocks: {
    isTrophyUnlockedForChild: vi.fn<(c: ChildProfile, t: VillageTrophy) => boolean>(
      (c, t) => c.unlockedGifts.includes(t.giftNameEn),
    ),
    isVillagePropUnlocked: vi.fn<(c: ChildProfile, p: VillageStarProp) => boolean>(
      (c, p) => c.unlockedGifts.includes(p.id),
    ),
    createCloudChildProfile: vi.fn<(input: unknown) => Promise<string | null>>(),
    isUuid: vi.fn<(val: string) => boolean>((val) => val.startsWith('uuid-')),
    linkCloudChildByClassCode: vi.fn<
      (childId: string, code: string) => Promise<{ ok: boolean; error?: string }>
    >(),
    persistCloudLevelCompletion: vi.fn<(input: unknown) => Promise<void>>(async () => {}),
    persistCloudMiniGameScore: vi.fn<(input: unknown) => Promise<void>>(async () => {}),
    unlinkCloudChildFromClass: vi.fn<
      (childId: string, familyId: string | null) => Promise<void>
    >(async () => {}),
    savePendingInvite: vi.fn<(code: string | null) => void>(),
    refreshCloudState: vi.fn<() => Promise<void>>(async () => {}),
  },
}));

vi.mock('../../../core/levelRelease', () => ({
  CURRICULUM_LEVELS: TEST_LEVELS,
}));

vi.mock('../../../core/villageTrophies', () => ({
  VILLAGE_TROPHIES: [TEST_TROPHY],
  isTrophyUnlockedForChild: mocks.isTrophyUnlockedForChild,
}));

vi.mock('../../../core/villageStarShop', () => ({
  VILLAGE_STAR_PROPS: [TEST_PROP],
  isVillagePropUnlocked: mocks.isVillagePropUnlocked,
}));

vi.mock('../../../services/platformSupabase', () => ({
  createCloudChildProfile: mocks.createCloudChildProfile,
  isUuid: mocks.isUuid,
  linkCloudChildByClassCode: mocks.linkCloudChildByClassCode,
  persistCloudLevelCompletion: mocks.persistCloudLevelCompletion,
  persistCloudMiniGameScore: mocks.persistCloudMiniGameScore,
  unlinkCloudChildFromClass: mocks.unlinkCloudChildFromClass,
}));

vi.mock('../types', () => ({
  savePendingInvite: mocks.savePendingInvite,
}));

import { createChildAndProgressSlice } from '../childAndProgressSlice';
import type { PlatformStoreState } from '../types';

const SAMPLE_CLASSROOM: Classroom = {
  id: 'cls-local',
  schoolId: 'sch-1',
  schoolName: 'Aegean School',
  className: 'Year 1',
  teacherDisplayName: 'Ms. Kosta',
  classCode: 'AEG-101',
  activeTerm: 1,
  totalStudents: 1,
  connectedFamilies: 1,
  releases: {},
  students: [],
};

function makeChild(overrides: Partial<ChildProfile> = {}): ChildProfile {
  return {
    id: 'uuid-child-1',
    displayName: 'Melina',
    age: 6,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'athena_owl',
    starBalance: 10,
    laurelPoints: 2,
    dailyMinutesToday: 5,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
    ...overrides,
  };
}

function createTestStore() {
  return create<PlatformStoreState>((set, get) => ({
    ...({
      children: [],
      activeChildId: '',
      classroom: null,
      cloudFamilyId: null,
      authUser: null,
      pendingInviteCode: null,
      cloudLevels: TEST_LEVELS,
      refreshCloudState: mocks.refreshCloudState,
    } as unknown as PlatformStoreState),
    ...createChildAndProgressSlice(set, get),
  }));
}

describe('createChildAndProgressSlice', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isUuid.mockImplementation((val) => val.startsWith('uuid-'));
  });

  it('validates child names and creates children in both guest/local and cloud-backed modes', async () => {
    const store = createTestStore();

    // Reject blank name
    const bad = await store.getState().addChild({
      displayName: '   ',
      age: 6,
      wearable: 'laurel_wreath',
      companion: 'athena_owl',
    });
    expect(bad.ok).toBe(false);

    // Guest/local mode with matching classCode
    store.setState({ classroom: SAMPLE_CLASSROOM });
    const localLinked = await store.getState().addChild({
      displayName: '  Leo ',
      age: 5,
      wearable: 'hermes_cap',
      companion: 'baby_pegasus',
      classCode: ' aeg-101 ',
    });
    expect(localLinked).toEqual({ ok: true, linkedToClass: true });
    expect(store.getState().children[0]?.displayName).toBe('Leo');
    expect(store.getState().children[0]?.classroomId).toBe('cls-local');

    // Switch active child
    store.getState().selectChild('other-child');
    expect(store.getState().activeChildId).toBe('other-child');

    // Cloud mode: failure to create profile
    store.setState({ cloudFamilyId: 'fam-1', pendingInviteCode: 'INV-1' });
    mocks.createCloudChildProfile.mockResolvedValueOnce(null);
    const cloudFail = await store.getState().addChild({
      displayName: 'Zoe',
      age: 7,
      wearable: 'laurel_wreath',
      companion: 'athena_owl',
    });
    expect(cloudFail.ok).toBe(false);

    // Cloud mode: profile created + class link succeeds
    mocks.createCloudChildProfile.mockResolvedValueOnce('uuid-zoe');
    mocks.linkCloudChildByClassCode.mockResolvedValueOnce({ ok: true });
    const cloudOk = await store.getState().addChild({
      displayName: 'Zoe',
      age: 7,
      wearable: 'laurel_wreath',
      companion: 'athena_owl',
      classCode: 'aeg-101',
    });
    expect(cloudOk).toEqual({ ok: true, linkedToClass: true, error: undefined });
    expect(store.getState().activeChildId).toBe('uuid-zoe');
    expect(store.getState().pendingInviteCode).toBeNull();
    expect(mocks.savePendingInvite).toHaveBeenCalledWith(null);
    expect(mocks.refreshCloudState).toHaveBeenCalledTimes(1);

    // Cloud mode: profile created + class link fails returns profile ok with link error
    mocks.createCloudChildProfile.mockResolvedValueOnce('uuid-niko');
    mocks.linkCloudChildByClassCode.mockResolvedValueOnce({ ok: false, error: 'Expired invite' });
    const partial = await store.getState().addChild({
      displayName: 'Niko',
      age: 6,
      wearable: 'laurel_wreath',
      companion: 'athena_owl',
      classCode: 'BAD-CODE',
    });
    expect(partial).toEqual({ ok: true, linkedToClass: false, error: 'Expired invite' });
  });

  it('links and unlinks child profiles across guest and authenticated cloud paths', async () => {
    const store = createTestStore();
    store.setState({
      children: [makeChild({ id: 'local-1' }), makeChild({ id: 'uuid-child-1' })],
      classroom: SAMPLE_CLASSROOM,
    });

    expect((await store.getState().linkChildToClassCode('local-1', '   ')).ok).toBe(false);
    expect((await store.getState().linkChildToClassCode('local-1', 'WRONG')).ok).toBe(false);

    expect((await store.getState().linkChildToClassCode('local-1', 'aeg-101')).ok).toBe(true);
    expect(store.getState().children[0]?.classroomId).toBe('cls-local');

    store.getState().unlinkChildFromClass('local-1');
    expect(store.getState().children[0]?.classroomId).toBeNull();
    expect(mocks.unlinkCloudChildFromClass).not.toHaveBeenCalled();

    // Authenticated cloud UUID path
    store.setState({
      authUser: { userId: 'u-1', email: 'p@test.gr' },
      cloudFamilyId: 'fam-1',
      pendingInviteCode: 'INV-9',
    });
    mocks.linkCloudChildByClassCode.mockResolvedValueOnce({ ok: false });
    expect((await store.getState().linkChildToClassCode('uuid-child-1', 'MISS')).error).toContain(
      'MISS',
    );

    mocks.linkCloudChildByClassCode.mockResolvedValueOnce({ ok: true });
    expect((await store.getState().linkChildToClassCode('uuid-child-1', 'INV-9')).ok).toBe(true);
    expect(store.getState().pendingInviteCode).toBeNull();

    store.getState().unlinkChildFromClass('uuid-child-1');
    await Promise.resolve();
    expect(mocks.unlinkCloudChildFromClass).toHaveBeenCalledWith('uuid-child-1', 'fam-1');
  });

  it('completes levels, awards delta stars on replay, clamps malformed star inputs, and guards unknown children', () => {
    const store = createTestStore();
    store.setState({
      authUser: { userId: 'u-1', email: 'p@test.gr' },
      cloudLevels: [],
      children: [makeChild({ id: 'uuid-child-1', starBalance: 5 }), makeChild({ id: 'other', starBalance: 2 })],
    });

    // Unknown childId does NOT persist starBalance=0 to cloud
    store.getState().completeLevel('uuid-missing', 'level-1', 3);
    expect(mocks.persistCloudLevelCompletion).not.toHaveBeenCalled();

    // First completion with 2 stars unlocks souvenir & adds 2 stars
    store.getState().completeLevel('uuid-child-1', 'level-1', 2);
    let kid = store.getState().children[0]!;
    expect(kid.starBalance).toBe(7);
    expect(kid.completedLevelIds).toEqual(['level-1']);
    expect(kid.unlockedGifts).toEqual(['Golden Amphora']);
    expect(mocks.persistCloudLevelCompletion).toHaveBeenLastCalledWith(
      expect.objectContaining({
        childId: 'uuid-child-1',
        islandId: 'naxos_harbor',
        starsEarned: 2,
        newStarBalance: 7,
      }),
    );

    // Replay with lower stars (1) keeps 2 stars and adds 0 delta; replay with 99 clamps to 3 (+1 delta)
    store.getState().completeLevel('uuid-child-1', 'level-1', 1);
    expect(store.getState().children[0]?.starBalance).toBe(7);

    store.getState().completeLevel('uuid-child-1', 'level-1', 99);
    kid = store.getState().children[0]!;
    expect(kid.starBalance).toBe(8);
    expect(kid.levelStars['level-1']).toBe(3);
    expect(kid.unlockedGifts).toEqual(['Golden Amphora']);

    // Unknown level id + NaN stars falls back to 3 stars and undefined souvenir
    store.getState().completeLevel('uuid-child-1', 'custom-quest', Number.NaN);
    expect(store.getState().children[0]?.starBalance).toBe(11);
    expect(mocks.persistCloudLevelCompletion).toHaveBeenLastCalledWith(
      expect.objectContaining({
        islandId: 'custom-quest',
        starsEarned: 3,
        souvenir: undefined,
      }),
    );
  });

  it('records mini-game scores, clamps bounds, and persists post-completeLevel starBalance without stale overwrite', () => {
    const store = createTestStore();
    store.setState({
      authUser: { userId: 'u-1', email: 'p@test.gr' },
      children: [makeChild({ id: 'uuid-child-1', starBalance: 10 })],
    });

    const result: MiniGameResult = {
      gameType: 'letter_builder',
      levelId: 'level-2',
      starsEarned: 3,
      score: 90,
      accuracy: 0.9,
      timeSpentSecs: 30,
      hintsUsed: 0,
      attempts: 4,
      souvenir: { type: 'scroll', labelEl: 'Πάπυρος', labelEn: 'Wisdom Scroll' },
    };

    store.getState().recordMiniGameResult('uuid-child-1', result);
    const kid = store.getState().children[0]!;
    // +3 mini-game stars +3 level-2 completion stars = 16
    expect(kid.starBalance).toBe(16);
    expect(kid.unlockedGifts).toEqual(['Wisdom Scroll']);
    expect(kid.miniGameStats).toEqual({ gamesPlayed: 1, totalScore: 90, averageScore: 90 });

    // Regression assertion: persistCloudMiniGameScore MUST send 16, not stale 13!
    expect(mocks.persistCloudMiniGameScore).toHaveBeenCalledWith(
      expect.objectContaining({
        childId: 'uuid-child-1',
        newStarBalance: 16,
      }),
    );

    // Malformed NaN score/stars + duplicate souvenir
    store.getState().recordMiniGameResult('uuid-child-1', {
      ...result,
      levelId: undefined,
      starsEarned: Number.NaN,
      score: Number.NaN,
    });
    const afterNan = store.getState().children[0]!;
    expect(afterNan.starBalance).toBe(17);
    expect(afterNan.unlockedGifts).toEqual(['Wisdom Scroll']);
    expect(afterNan.miniGameStats).toEqual({ gamesPlayed: 2, totalScore: 90, averageScore: 45 });
  });

  it('awards story completion stars and unlocks village trophies and props with star-balance validation', () => {
    const store = createTestStore();
    store.setState({
      authUser: { userId: 'u-1', email: 'p@test.gr' },
      children: [makeChild({ id: 'uuid-child-1', starBalance: 10 })],
    });

    // Story completion clamps stars and persists
    store.getState().awardStoryCompletion('uuid-child-1', 'fox-and-grapes', 10);
    expect(store.getState().children[0]?.starBalance).toBe(13);
    expect(mocks.persistCloudMiniGameScore).toHaveBeenCalledWith(
      expect.objectContaining({ newStarBalance: 13 }),
    );

    // Trophy unlock: unknown trophy, unknown child, happy path, already unlocked, insufficient stars
    expect(store.getState().unlockTrophyWithStars('uuid-child-1', 'unknown').ok).toBe(false);
    expect(store.getState().unlockTrophyWithStars('missing', 'trophy_lyre').ok).toBe(false);

    expect(store.getState().unlockTrophyWithStars('uuid-child-1', 'trophy_lyre')).toEqual({
      ok: true,
    });
    expect(store.getState().children[0]?.starBalance).toBe(7);
    expect(store.getState().children[0]?.unlockedGifts).toContain('Golden Lyre');

    // Already unlocked -> idempotent without charging again
    expect(store.getState().unlockTrophyWithStars('uuid-child-1', 'trophy_lyre')).toEqual({
      ok: true,
    });
    expect(store.getState().children[0]?.starBalance).toBe(7);

    // Village prop unlock: insufficient stars (7 < 8), then top up & unlock
    expect(store.getState().unlockVillagePropWithStars('uuid-child-1', 'unknown').ok).toBe(false);
    expect(store.getState().unlockVillagePropWithStars('missing', 'prop_fountain').ok).toBe(false);
    expect(store.getState().unlockVillagePropWithStars('uuid-child-1', 'prop_fountain').ok).toBe(
      false,
    );

    store.getState().awardStoryCompletion('uuid-child-1', 'lion-mouse'); // +2 -> 9 stars
    expect(store.getState().unlockVillagePropWithStars('uuid-child-1', 'prop_fountain')).toEqual({
      ok: true,
    });
    expect(store.getState().children[0]?.starBalance).toBe(1);
    expect(store.getState().children[0]?.unlockedGifts).toContain('prop_fountain');

    // Already unlocked prop -> idempotent
    expect(store.getState().unlockVillagePropWithStars('uuid-child-1', 'prop_fountain')).toEqual({
      ok: true,
    });
    expect(store.getState().children[0]?.starBalance).toBe(1);

    // Insufficient balance for trophy on low-star child
    store.setState({ children: [makeChild({ id: 'poor-kid', starBalance: 2 })] });
    expect(store.getState().unlockTrophyWithStars('poor-kid', 'trophy_lyre').ok).toBe(false);
  });
});
