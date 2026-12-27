import { beforeEach, describe, expect, it, vi } from 'vitest';
import { create } from 'zustand';
import type {
  ChildProfile,
  Classroom,
  FamilySettings,
  ReleaseStatus,
  WeeklyQuest,
} from '../../../core/types';
import type { ParentPinResult } from '../../../services/accountServices';

const mocks = vi.hoisted(() => ({
  checkParentPin: vi.fn<(pin: string) => Promise<ParentPinResult>>(),
  createCloudWeeklyQuest: vi.fn<
    (input: unknown) => Promise<{ ok: boolean; quest?: WeeklyQuest; error?: string }>
  >(),
  deleteCloudWeeklyQuest: vi.fn<(questId: string) => Promise<boolean>>(),
  fetchActiveWeeklyQuests: vi.fn<(classroomId: string) => Promise<WeeklyQuest[]>>(),
  fetchParentPinStatus: vi.fn<() => Promise<ParentPinResult>>(),
  saveParentPin: vi.fn<(newPin: string, currentPin?: string) => Promise<ParentPinResult>>(),
  setAudioMuted: vi.fn<(muted: boolean) => void>(),
  deleteClassLevelRelease: vi.fn<(cid: string, lid: string) => Promise<void>>(async () => {}),
  isUuid: vi.fn<(val: string) => boolean>((val) => val.startsWith('uuid-')),
  postCloudClassStory: vi.fn<(cid: string, author: string, msg: string) => Promise<void>>(
    async () => {},
  ),
  recordCloudLaurelAward: vi.fn<(input: unknown) => Promise<void>>(async () => {}),
  updateCloudFamilySettings: vi.fn<(fid: string, patch: Partial<FamilySettings>) => Promise<void>>(
    async () => {},
  ),
  upsertClassLevelRelease: vi.fn<
    (
      cid: string,
      lid: string,
      status: ReleaseStatus,
      releaseAt: string | null,
      dueAt: string | null,
    ) => Promise<void>
  >(async () => {}),
  saveSoundMuted: vi.fn<(muted: boolean) => void>(),
}));

vi.mock('../../../services/accountServices', () => ({
  checkParentPin: mocks.checkParentPin,
  createCloudWeeklyQuest: mocks.createCloudWeeklyQuest,
  deleteCloudWeeklyQuest: mocks.deleteCloudWeeklyQuest,
  fetchActiveWeeklyQuests: mocks.fetchActiveWeeklyQuests,
  fetchParentPinStatus: mocks.fetchParentPinStatus,
  saveParentPin: mocks.saveParentPin,
}));

vi.mock('../../../services/mythAudio', () => ({
  setAudioMuted: mocks.setAudioMuted,
}));

vi.mock('../../../services/platformSupabase', () => ({
  deleteClassLevelRelease: mocks.deleteClassLevelRelease,
  isUuid: mocks.isUuid,
  postCloudClassStory: mocks.postCloudClassStory,
  recordCloudLaurelAward: mocks.recordCloudLaurelAward,
  updateCloudFamilySettings: mocks.updateCloudFamilySettings,
  upsertClassLevelRelease: mocks.upsertClassLevelRelease,
}));

vi.mock('../types', () => ({
  EMPTY_ACCOUNT_STATE: {
    family: {
      parentName: 'Parent',
      parentPin: '1234',
      dailyLimitMinutes: 45,
      dailyLimitEnabled: true,
      bedtimeStoryTime: '19:30',
      bedtimeModeEnabled: true,
    },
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
  saveSoundMuted: mocks.saveSoundMuted,
}));

import { createClassroomAndSettingsSlice } from '../classroomAndSettingsSlice';
import { EMPTY_ACCOUNT_STATE, type PlatformStoreState } from '../types';

function makeClassroom(id = 'uuid-class-1'): Classroom {
  return {
    id,
    schoolId: 'sch-1',
    schoolName: 'Olympus Academy',
    className: 'Year 2',
    teacherDisplayName: 'Mr. Petros',
    classCode: 'OLY-202',
    activeTerm: 2,
    totalStudents: 2,
    connectedFamilies: 1,
    releases: {
      'level-1': {
        levelId: 'level-1',
        status: 'unlocked',
        releaseAt: null,
        dueAt: '2026-11-01T00:00:00Z',
        completedCount: 1,
        playingCount: 0,
      },
    },
    students: [
      {
        id: 'stu-linked',
        displayName: 'Daphne',
        companion: 'athena_owl',
        wearable: 'laurel_wreath',
        laurelPoints: 4,
        statusLabel: 'Active',
        linkedChildId: 'uuid-child-1',
      },
      {
        id: 'uuid-stu-unlinked',
        displayName: 'Orion',
        companion: 'baby_pegasus',
        wearable: 'hermes_cap',
        laurelPoints: 1,
        statusLabel: 'Active',
        linkedChildId: null,
      },
    ],
  };
}

function createTestStore() {
  return create<PlatformStoreState>((set, get) => ({
    ...EMPTY_ACCOUNT_STATE,
    soundMuted: false,
    authInitialized: true,
    authUser: null,
    ...({} as PlatformStoreState),
    ...createClassroomAndSettingsSlice(set, get),
  }));
}

describe('createClassroomAndSettingsSlice', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isUuid.mockImplementation((val) => val.startsWith('uuid-'));
  });

  it('manages level unlock, scheduling, batch scheduling, locking, and cloud release persistence', () => {
    const store = createTestStore();

    // No-op guards when classroom is null
    store.getState().setClassReleaseStatus('level-2', 'unlocked');
    store.getState().unlockLevel('level-2');
    store.getState().scheduleLevelRelease('level-2', '2099-01-01T00:00:00Z');
    store.getState().scheduleBatchLevelRelease(['level-2'], '2099-01-01T00:00:00Z');
    store.getState().lockLevel('level-1');
    expect(mocks.upsertClassLevelRelease).not.toHaveBeenCalled();

    const cls1 = makeClassroom('uuid-class-1');
    const cls2 = makeClassroom('uuid-class-2');
    store.setState({
      authUser: { userId: 'u-1', email: 't@school.gr' },
      classroom: cls1,
      classrooms: [cls1, cls2],
    });

    // setClassReleaseStatus('scheduled') preserves existing dueAt and uses fallback releaseAt,
    // and setClassReleaseStatus('unlocked') initializes brand-new release entry
    store.getState().setClassReleaseStatus('level-1', 'scheduled');
    expect(store.getState().classroom?.releases['level-1']?.status).toBe('scheduled');
    expect(store.getState().classroom?.releases['level-1']?.dueAt).toBe('2026-11-01T00:00:00Z');
    expect(mocks.upsertClassLevelRelease).toHaveBeenCalledTimes(1);

    store.getState().setClassReleaseStatus('level-new', 'unlocked', '2026-10-01T00:00:00Z', '2026-10-15T00:00:00Z');
    expect(store.getState().classroom?.releases['level-new']?.status).toBe('unlocked');

    // unlockLevel updates both brand-new and existing release entries (with default null dueAt)
    store.getState().unlockLevel('level-1');
    store.getState().unlockLevel('level-2', '2026-12-01T00:00:00Z');
    expect(store.getState().classroom?.releases['level-2']?.status).toBe('unlocked');

    // scheduleLevelRelease: invalid date ignored; past date on existing entry -> unlocked; future date -> scheduled
    store.getState().scheduleLevelRelease('level-3', 'not-a-valid-date');
    expect(store.getState().classroom?.releases['level-3']).toBeUndefined();

    store.getState().scheduleLevelRelease('level-2', '2000-01-01T00:00:00Z');
    expect(store.getState().classroom?.releases['level-2']?.status).toBe('unlocked');

    store.getState().scheduleLevelRelease('level-4', '2099-05-01T08:00:00Z', '2099-05-08T08:00:00Z');
    expect(store.getState().classroom?.releases['level-4']?.status).toBe('scheduled');

    // scheduleBatchLevelRelease: empty list & bad ISO ignored; past & future lists update all
    store.getState().scheduleBatchLevelRelease([], '2099-05-01T08:00:00Z');
    store.getState().scheduleBatchLevelRelease(['level-5'], '');
    expect(store.getState().classroom?.releases['level-5']).toBeUndefined();

    store.getState().scheduleBatchLevelRelease(['level-4', 'level-5', 'level-6'], '2099-06-01T08:00:00Z');
    expect(store.getState().classroom?.releases['level-5']?.status).toBe('scheduled');
    expect(store.getState().classroom?.releases['level-6']?.status).toBe('scheduled');
    store.getState().scheduleBatchLevelRelease(['level-5'], '2000-01-01T08:00:00Z');
    expect(store.getState().classroom?.releases['level-5']?.status).toBe('unlocked');

    // setClassReleaseStatus('locked') and removeLevelRelease delegate to lockLevel
    store.getState().setClassReleaseStatus('level-5', 'locked');
    expect(store.getState().classroom?.releases['level-5']).toBeUndefined();
    store.getState().removeLevelRelease('level-6');
    expect(store.getState().classroom?.releases['level-6']).toBeUndefined();
    expect(mocks.deleteClassLevelRelease).toHaveBeenCalledTimes(2);

    // Non-UUID local classroom updates in-memory state without invoking cloud release RPCs
    const localCls = makeClassroom('local-class');
    store.setState({ classroom: localCls, classrooms: [localCls] });
    mocks.upsertClassLevelRelease.mockClear();
    mocks.deleteClassLevelRelease.mockClear();
    store.getState().setClassReleaseStatus('level-7', 'unlocked');
    store.getState().unlockLevel('level-8');
    store.getState().scheduleLevelRelease('level-9', '2099-01-01T00:00:00Z');
    store.getState().scheduleBatchLevelRelease(['level-10'], '2099-01-01T00:00:00Z');
    store.getState().lockLevel('level-7');
    expect(mocks.upsertClassLevelRelease).not.toHaveBeenCalled();
    expect(mocks.deleteClassLevelRelease).not.toHaveBeenCalled();
  });

  it('awards laurel points (clamping invalid values) and publishes class story posts', () => {
    const store = createTestStore();
    store.getState().awardLaurelPoints('stu-linked', 'Kindness', 2);
    store.getState().postClassStory('Welcome families!');
    expect(store.getState().laurelEvents).toEqual([]);

    const cls = makeClassroom('uuid-class-1');
    const linkedChild = { id: 'uuid-child-1', laurelPoints: 10 } as ChildProfile;
    const otherChild = { id: 'uuid-child-2', laurelPoints: 3 } as ChildProfile;
    store.setState({
      authUser: { userId: 'u-1', email: 't@school.gr' },
      classroom: cls,
      classrooms: [cls, makeClassroom('uuid-other')],
      children: [linkedChild, otherChild],
    });

    // Unknown student is a safe no-op
    store.getState().awardLaurelPoints('missing-stu', 'Bravery', 2);
    expect(store.getState().laurelEvents).toHaveLength(0);

    // Linked student with custom note
    store.getState().awardLaurelPoints('stu-linked', 'Kindness', 3, '  Shared crayons! ');
    expect(
      store.getState().children.find((c) => c.id === 'uuid-child-1')?.laurelPoints,
    ).toBe(13);
    expect(
      store.getState().children.find((c) => c.id === 'uuid-child-2')?.laurelPoints,
    ).toBe(3);
    expect(store.getState().laurelEvents[0]?.note).toBe('Shared crayons!');
    expect(store.getState().classStoryPosts[0]?.message).toContain('Shared crayons!');
    expect(mocks.recordCloudLaurelAward).toHaveBeenCalledTimes(1);

    // Unlinked student with NaN points falls back to +1 and default note
    store.getState().awardLaurelPoints('uuid-stu-unlinked', 'Curiosity', Number.NaN);
    expect(store.getState().laurelEvents[0]?.points).toBe(1);
    expect(store.getState().laurelEvents[0]?.note).toContain('Earned +1 Curiosity');

    // postClassStory trims valid messages and ignores empty/malformed strings
    store.getState().postClassStory('   ');
    store.getState().postClassStory(null as never);
    expect(mocks.postCloudClassStory).not.toHaveBeenCalled();

    store.getState().postClassStory('  Field trip to Delphi Friday!  ');
    expect(store.getState().classStoryPosts[0]?.message).toBe('Field trip to Delphi Friday!');
    expect(mocks.postCloudClassStory).toHaveBeenCalledWith(
      'uuid-class-1',
      'Mr. Petros',
      'Field trip to Delphi Friday!',
    );
  });

  it('updates bedtime/daily-limit family settings, sound mute, Parent Gate, and server-verified Parent PIN', async () => {
    const store = createTestStore();

    // Guest updateFamilySettings (no authUser / cloudFamilyId) updates local state only
    store.getState().updateFamilySettings({ parentName: 'Eleni' });
    expect(store.getState().family.parentName).toBe('Eleni');
    expect(mocks.updateCloudFamilySettings).not.toHaveBeenCalled();

    // Clamps out-of-range dailyLimitMinutes and ignores NaN
    store.setState({
      authUser: { userId: 'u-1', email: 'p@home.gr' },
      accountRole: 'parent',
      cloudFamilyId: 'fam-1',
    });
    store.getState().updateFamilySettings({
      dailyLimitMinutes: -20,
      bedtimeStoryTime: '20:15',
      bedtimeModeEnabled: false,
    });
    expect(store.getState().family.dailyLimitMinutes).toBe(5);
    expect(store.getState().family.bedtimeStoryTime).toBe('20:15');
    expect(store.getState().family.bedtimeModeEnabled).toBe(false);
    expect(mocks.updateCloudFamilySettings).toHaveBeenCalledWith('fam-1', {
      dailyLimitMinutes: 5,
      bedtimeStoryTime: '20:15',
      bedtimeModeEnabled: false,
    });

    store.getState().updateFamilySettings({ dailyLimitMinutes: Number.NaN });
    expect(store.getState().family.dailyLimitMinutes).toBe(5);

    // Sound mute + Parent Gate + reset
    store.getState().toggleSoundMuted();
    expect(store.getState().soundMuted).toBe(true);
    expect(mocks.saveSoundMuted).toHaveBeenCalledWith(true);
    expect(mocks.setAudioMuted).toHaveBeenCalledWith(true);

    store.getState().unlockParentGate();
    expect(store.getState().parentGateUnlocked).toBe(true);
    store.getState().lockParentGate();
    expect(store.getState().parentGateUnlocked).toBe(false);

    // Parent PIN status, verify, and set
    mocks.fetchParentPinStatus.mockResolvedValueOnce({ ok: false });
    await store.getState().refreshParentPinStatus();
    expect(store.getState().parentPinSet).toBeNull();

    mocks.fetchParentPinStatus.mockResolvedValueOnce({ ok: true, pinSet: true });
    await store.getState().refreshParentPinStatus();
    expect(store.getState().parentPinSet).toBe(true);

    mocks.checkParentPin.mockResolvedValueOnce({ ok: false, pinSet: true, error: 'Wrong PIN' });
    await store.getState().verifyParentPin('9999');
    expect(store.getState().parentPinSet).toBe(true);
    expect(store.getState().parentGateUnlocked).toBe(false);

    mocks.checkParentPin.mockResolvedValueOnce({ ok: false, pinSet: false });
    await store.getState().verifyParentPin('0000');
    expect(store.getState().parentPinSet).toBe(false);
    expect(store.getState().parentGateUnlocked).toBe(false);

    mocks.checkParentPin.mockResolvedValueOnce({ ok: true });
    await store.getState().verifyParentPin('1234');
    expect(store.getState().parentGateUnlocked).toBe(true);
    expect(store.getState().parentPinSet).toBe(true);

    store.getState().lockParentGate();
    mocks.saveParentPin.mockResolvedValueOnce({ ok: false, error: 'Wrong current PIN' });
    await store.getState().setParentPin('9999', '0000');
    expect(store.getState().parentGateUnlocked).toBe(false);

    mocks.saveParentPin.mockResolvedValueOnce({ ok: true });
    await store.getState().setParentPin('9999', '1234');
    expect(store.getState().parentGateUnlocked).toBe(true);

    // Teacher role skips refreshParentPinStatus
    store.setState({ accountRole: 'teacher' });
    mocks.fetchParentPinStatus.mockClear();
    await store.getState().refreshParentPinStatus();
    expect(mocks.fetchParentPinStatus).not.toHaveBeenCalled();

    store.getState().resetAccountState();
    expect(store.getState().accountRole).toBeNull();
  });

  it('creates, refreshes, deletes weekly quests, and discards stale responses on classroom switch', async () => {
    const store = createTestStore();

    // Missing auth/classroom guards
    await store.getState().refreshWeeklyQuests();
    expect(store.getState().weeklyQuests).toEqual([]);
    expect(
      (
        await store.getState().createWeeklyQuest({
          questType: 'odyssey_level',
          targetId: 'level-1',
          titleEl: 'Αποστολή',
          titleEn: 'Quest',
        })
      ).ok,
    ).toBe(false);

    const cls1 = makeClassroom('uuid-class-1');
    const cls2 = makeClassroom('uuid-class-2');
    store.setState({
      authUser: { userId: 'u-1', email: 't@school.gr' },
      classroom: cls1,
    });

    const quest1 = { id: 'q-1', titleEn: 'Read Aesop' } as WeeklyQuest;
    mocks.createCloudWeeklyQuest.mockResolvedValueOnce({ ok: false, error: 'DB down' });
    expect(
      (
        await store.getState().createWeeklyQuest({
          questType: 'aesop_fable',
          targetId: 'fox',
          titleEl: 'Αλεπού',
          titleEn: 'Read Aesop',
        })
      ).ok,
    ).toBe(false);
    expect(mocks.fetchActiveWeeklyQuests).not.toHaveBeenCalled();

    mocks.createCloudWeeklyQuest.mockResolvedValueOnce({ ok: true, quest: quest1 });
    mocks.fetchActiveWeeklyQuests.mockResolvedValueOnce([quest1]);

    const createRes = await store.getState().createWeeklyQuest({
      questType: 'aesop_fable',
      targetId: 'fox',
      titleEl: 'Αλεπού',
      titleEn: 'Read Aesop',
    });
    expect(createRes.ok).toBe(true);
    expect(store.getState().weeklyQuests).toEqual([quest1]);

    // Stale classroom switch guard during in-flight fetchActiveWeeklyQuests
    let resolveStale!: (quests: WeeklyQuest[]) => void;
    mocks.fetchActiveWeeklyQuests.mockReturnValueOnce(
      new Promise<WeeklyQuest[]>((res) => {
        resolveStale = res;
      }),
    );
    const pendingRefresh = store.getState().refreshWeeklyQuests();
    store.setState({ classroom: cls2 });
    resolveStale([{ id: 'stale-q', titleEn: 'Stale' } as WeeklyQuest]);
    await pendingRefresh;
    expect(store.getState().weeklyQuests).toEqual([quest1]);

    // Delete quest failure & success
    mocks.deleteCloudWeeklyQuest.mockResolvedValueOnce(false);
    expect(await store.getState().deleteWeeklyQuest('q-1')).toBe(false);
    expect(store.getState().weeklyQuests).toHaveLength(1);

    mocks.deleteCloudWeeklyQuest.mockResolvedValueOnce(true);
    expect(await store.getState().deleteWeeklyQuest('q-1')).toBe(true);
    expect(store.getState().weeklyQuests).toEqual([]);
  });
});
