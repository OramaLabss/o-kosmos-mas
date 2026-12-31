import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameResult } from '../../../core/types';
import type { ReportAppErrorInput } from '../../errorReporter';
import type { OfflineProgressFlushHandlers } from '../../offlineProgressQueue';

const FAM_ID = '11111111-1111-4111-8111-111111111111';
const CHILD_ID = '22222222-2222-4222-8222-222222222222';
const USER_ID = '33333333-3333-4333-8333-333333333333';
const CLASS_ID = '44444444-4444-4444-8444-444444444444';

interface OpResponse {
  data?: unknown;
  error: { message: string } | null;
}

const mocks = vi.hoisted(() => {
  const tableOps: Record<string, OpResponse> = {};
  const rejectTableRef: { current: string | null } = { current: null };
  const recordedInserts: Array<{ table: string; payload: unknown }> = [];
  const recordedUpdates: Array<{ table: string; payload: unknown }> = [];
  const recordedUpserts: Array<{ table: string; payload: unknown }> = [];
  const channelHandlers: Array<() => void> = [];

  const from = vi.fn<(table: string) => unknown>((table: string) => {
    const getRes = () =>
      rejectTableRef.current === table
        ? Promise.reject(new Error('Network reset'))
        : Promise.resolve(tableOps[table] ?? { data: null, error: null });
    const makeChain = (): Record<string, unknown> => {
      const chain: Record<string, unknown> = {
        eq: () => chain,
        is: () => getRes(),
        select: () => ({ single: () => getRes() }),
        single: () => getRes(),
        then: (onFulfilled: (v: OpResponse) => unknown, onRejected?: (e: unknown) => unknown) =>
          getRes().then(onFulfilled, onRejected),
      };
      return chain;
    };
    return {
      insert: (payload: unknown) => {
        recordedInserts.push({ table, payload });
        return makeChain();
      },
      update: (payload: unknown) => {
        recordedUpdates.push({ table, payload });
        return makeChain();
      },
      upsert: (payload: unknown) => {
        recordedUpserts.push({ table, payload });
        return getRes();
      },
      delete: () => makeChain(),
    };
  });

  const rpc = vi.fn<(fn: string, args?: unknown) => Promise<OpResponse>>();
  const removeChannel = vi.fn<(ch: unknown) => Promise<void>>(async () => {});
  const fakeChannel = {
    on: vi.fn<(_type: string, _filter: unknown, cb: () => void) => unknown>((_t, _f, cb) => {
      channelHandlers.push(cb);
      return fakeChannel;
    }),
    subscribe: vi.fn<() => unknown>(() => fakeChannel),
  };
  const channel = vi.fn<(name: string) => unknown>(() => fakeChannel);
  const client = { from, rpc, channel, removeChannel };

  return {
    tableOps,
    rejectTableRef,
    recordedInserts,
    recordedUpdates,
    recordedUpserts,
    channelHandlers,
    from,
    rpc,
    removeChannel,
    client,
    supabaseRef: { current: client as typeof client | null },
    reportAppError: vi.fn<(input: ReportAppErrorInput) => void>(),
    enqueueOfflineProgress: vi.fn<(item: unknown) => void>(),
    flushOfflineProgressQueue: vi.fn<
      (handlers: OfflineProgressFlushHandlers) => Promise<{ flushed: number; remaining: number }>
    >(),
    isUuid: vi.fn<(val: string | null | undefined) => boolean>(
      (val) => typeof val === 'string' && /^[0-9a-f-]{36}$/i.test(val),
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
vi.mock('../../offlineProgressQueue', () => ({
  enqueueOfflineProgress: (item: unknown) => mocks.enqueueOfflineProgress(item),
  flushOfflineProgressQueue: (handlers: OfflineProgressFlushHandlers) =>
    mocks.flushOfflineProgressQueue(handlers),
}));
vi.mock('../shared', () => ({
  isUuid: (val: string | null | undefined) => mocks.isUuid(val),
}));

import {
  createCloudChildProfile,
  deleteClassLevelRelease,
  deleteCloudFamilyData,
  exportCloudFamilyData,
  linkCloudChildByClassCode,
  persistCloudLevelCompletion,
  persistCloudMiniGameScore,
  postCloudClassStory,
  recordCloudLaurelAward,
  recordCloudStorySession,
  subscribeClassroomRealtime,
  syncQueuedOfflineProgress,
  unlinkCloudChildFromClass,
  updateCloudFamilySettings,
  upsertClassLevelRelease,
  upsertCloudLevelRelease,
} from '../familyAndProgressService';

const BASE_MINI: MiniGameResult = {
  gameType: 'listen_match',
  score: 95,
  starsEarned: 3,
  accuracy: 0.9,
  timeSpentSecs: 42,
  hintsUsed: 1,
  attempts: 2,
};

const makeLvl = (
  overrides: Partial<Parameters<typeof persistCloudLevelCompletion>[0]> = {},
): Parameters<typeof persistCloudLevelCompletion>[0] => ({
  childId: CHILD_ID,
  levelId: 'lvl-1',
  islandId: 'naxos',
  starsEarned: 3,
  newStarBalance: 15,
  ...overrides,
});

describe('supabase/familyAndProgressService (isolated unit tests)', () => {
  beforeEach(() => {
    mocks.supabaseRef.current = mocks.client;
    mocks.from.mockClear();
    mocks.rpc.mockReset();
    mocks.removeChannel.mockClear();
    mocks.reportAppError.mockReset();
    mocks.enqueueOfflineProgress.mockReset();
    mocks.flushOfflineProgressQueue.mockReset();
    mocks.recordedInserts.length = 0;
    mocks.recordedUpdates.length = 0;
    mocks.recordedUpserts.length = 0;
    mocks.channelHandlers.length = 0;
    mocks.rejectTableRef.current = null;
    for (const key of Object.keys(mocks.tableOps)) delete mocks.tableOps[key];
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('updates family settings, creates child profiles, and links/unlinks class codes', async () => {
    expect(await updateCloudFamilySettings('bad-id', { parentName: 'Eleni' })).toBe(false);
    expect(await updateCloudFamilySettings(FAM_ID, {})).toBe(true);
    expect(
      await updateCloudFamilySettings(FAM_ID, {
        parentName: 'Eleni',
        dailyLimitMinutes: 30,
        dailyLimitEnabled: true,
        bedtimeStoryTime: '20:00',
        bedtimeModeEnabled: false,
      }),
    ).toBe(true);
    mocks.tableOps.families = { error: { message: 'Update failed' } };
    expect(await updateCloudFamilySettings(FAM_ID, { parentName: 'Nikos' })).toBe(false);

    const baseChild = {
      familyId: FAM_ID,
      displayName: '  Melina ',
      age: 6,
      wearable: 'chiton' as const,
      companion: 'owl' as const,
    };
    expect(await createCloudChildProfile({ ...baseChild, familyId: 'bad' })).toBeNull();
    expect(await createCloudChildProfile({ ...baseChild, displayName: '   ' })).toBeNull();
    expect(
      await createCloudChildProfile({ ...baseChild, displayName: null as unknown as string }),
    ).toBeNull();

    mocks.tableOps.child_profiles = { data: null, error: { message: 'Insert denied' } };
    expect(await createCloudChildProfile(baseChild)).toBeNull();
    expect(mocks.reportAppError).toHaveBeenCalled();

    mocks.tableOps.child_profiles = { data: {}, error: null };
    expect(await createCloudChildProfile(baseChild)).toBeNull();

    mocks.tableOps.child_profiles = { data: { id: CHILD_ID }, error: null };
    expect(await createCloudChildProfile(baseChild)).toBe(CHILD_ID);

    expect((await linkCloudChildByClassCode('local-1', 'MYT-1234')).ok).toBe(false);
    expect((await linkCloudChildByClassCode(CHILD_ID, '   ')).ok).toBe(false);
    expect(
      (await linkCloudChildByClassCode(CHILD_ID, undefined as unknown as string)).ok,
    ).toBe(false);

    mocks.rpc
      .mockResolvedValueOnce({ data: null, error: { message: 'Invalid code' } })
      .mockResolvedValueOnce({
        data: {
          ok: true,
          classroom: {
            id: CLASS_ID,
            schoolName: 'Athens Primary',
            className: 'Y1',
            teacherDisplayName: 'Kyria Sofia',
            classCode: 'MYT-1234',
            activeTerm: 1,
          },
        },
        error: null,
      });
    expect(await linkCloudChildByClassCode(CHILD_ID, ' myt-9999 ')).toEqual({
      ok: false,
      error: 'Invalid code',
    });
    expect((await linkCloudChildByClassCode(CHILD_ID, ' myt-1234 ')).classroom?.id).toBe(CLASS_ID);

    expect(await unlinkCloudChildFromClass('bad', FAM_ID)).toBe(false);
    mocks.tableOps.child_profiles = { error: null };
    expect(await unlinkCloudChildFromClass(CHILD_ID, FAM_ID)).toBe(true);
    expect(await unlinkCloudChildFromClass(CHILD_ID, null)).toBe(true);
  });

  it('persists level completions online across viewports and queues on offline, DB error, or throw', async () => {
    expect(await persistCloudLevelCompletion(makeLvl({ childId: 'demo' }))).toBe(false);

    vi.stubGlobal('navigator', { onLine: false });
    expect(await persistCloudLevelCompletion(makeLvl())).toBe(false);
    expect(await persistCloudLevelCompletion(makeLvl({ skipOfflineQueue: true }))).toBe(false);
    expect(mocks.enqueueOfflineProgress).toHaveBeenCalledTimes(1);

    vi.stubGlobal('navigator', { onLine: true });
    vi.stubGlobal('window', { innerWidth: 500 });
    expect(
      await persistCloudLevelCompletion(makeLvl({ souvenir: { type: 'amphora' } })),
    ).toBe(true);
    expect(mocks.recordedUpserts.some((u) => u.table === 'child_souvenirs')).toBe(true);

    vi.stubGlobal('window', { innerWidth: 900 });
    mocks.tableOps.game_scores = { error: { message: 'Score err' } };
    expect(await persistCloudLevelCompletion(makeLvl({ score: 98, accuracy: 0.95 }))).toBe(false);
    expect(await persistCloudLevelCompletion(makeLvl({ skipOfflineQueue: true }))).toBe(false);
    expect(mocks.enqueueOfflineProgress).toHaveBeenCalledTimes(2);

    delete mocks.tableOps.game_scores;
    mocks.rejectTableRef.current = 'child_level_progress';
    expect(await persistCloudLevelCompletion(makeLvl())).toBe(false);
    expect(await persistCloudLevelCompletion(makeLvl({ skipOfflineQueue: true }))).toBe(false);
    mocks.rejectTableRef.current = null;
    expect(mocks.enqueueOfflineProgress).toHaveBeenCalledTimes(3);
  });

  it('persists mini-game scores with NaN clamping, offline queuing, and syncQueuedOfflineProgress', async () => {
    expect(
      await persistCloudMiniGameScore({ childId: 'bad', result: BASE_MINI, newStarBalance: 5 }),
    ).toBe(false);

    vi.stubGlobal('navigator', { onLine: false });
    expect(
      await persistCloudMiniGameScore({ childId: CHILD_ID, result: BASE_MINI, newStarBalance: 5 }),
    ).toBe(false);
    expect(
      await persistCloudMiniGameScore({
        childId: CHILD_ID,
        result: BASE_MINI,
        newStarBalance: 5,
        skipOfflineQueue: true,
      }),
    ).toBe(false);
    expect(mocks.enqueueOfflineProgress).toHaveBeenCalledTimes(1);

    vi.stubGlobal('navigator', { onLine: true });
    vi.stubGlobal('window', { innerWidth: 600 });
    expect(
      await persistCloudMiniGameScore({
        childId: CHILD_ID,
        result: {
          gameType: 'agora_memory',
          score: Number.NaN,
          starsEarned: 2,
          accuracy: Number.NaN,
          timeSpentSecs: Number.NaN,
          hintsUsed: Number.NaN,
          attempts: Number.NaN,
          souvenir: { type: 'coin', labelEl: 'Νόμισμα', labelEn: 'Owl Coin' },
        },
        newStarBalance: 20,
      }),
    ).toBe(true);

    vi.stubGlobal('window', { innerWidth: 800 });
    mocks.tableOps.game_scores = { error: { message: 'Failed' } };
    expect(
      await persistCloudMiniGameScore({ childId: CHILD_ID, result: BASE_MINI, newStarBalance: 20 }),
    ).toBe(false);
    expect(
      await persistCloudMiniGameScore({
        childId: CHILD_ID,
        result: BASE_MINI,
        newStarBalance: 20,
        skipOfflineQueue: true,
      }),
    ).toBe(false);
    expect(mocks.enqueueOfflineProgress).toHaveBeenCalledTimes(2);

    delete mocks.tableOps.game_scores;
    mocks.rejectTableRef.current = 'game_scores';
    expect(
      await persistCloudMiniGameScore({ childId: CHILD_ID, result: BASE_MINI, newStarBalance: 20 }),
    ).toBe(false);
    expect(
      await persistCloudMiniGameScore({
        childId: CHILD_ID,
        result: BASE_MINI,
        newStarBalance: 20,
        skipOfflineQueue: true,
      }),
    ).toBe(false);
    mocks.rejectTableRef.current = null;
    expect(mocks.enqueueOfflineProgress).toHaveBeenCalledTimes(3);

    vi.stubGlobal('window', { innerWidth: 1280 });
    mocks.flushOfflineProgressQueue.mockImplementationOnce(async (handlers) => {
      await handlers.persistLevelCompletion(makeLvl());
      await handlers.persistMiniGameScore({
        childId: CHILD_ID,
        result: { ...BASE_MINI, islandId: 'crete', levelId: 'lvl-2' },
        newStarBalance: 33,
      });
      return { flushed: 2, remaining: 0 };
    });
    expect(await syncQueuedOfflineProgress()).toEqual({ flushed: 2, remaining: 0 });
  });

  it('handles story sessions, releases, laurels, class stories, GDPR RPCs, and realtime channels', async () => {
    await recordCloudStorySession({ childId: 'bad', userId: 'bad', storyId: 'lion' });
    await recordCloudStorySession({ childId: CHILD_ID, userId: USER_ID, storyId: 'lion', completed: true });
    await recordCloudStorySession({
      childId: null,
      userId: USER_ID,
      storyId: 'fox',
      completed: false,
      lastChoice: 'wait',
      sleepTimerMinutes: 15,
    });
    expect(mocks.recordedInserts).toHaveLength(2);

    expect(upsertCloudLevelRelease).toBe(upsertClassLevelRelease);
    expect(await upsertClassLevelRelease('bad', 'lvl-1', 'unlocked', null)).toBe(false);
    expect(await upsertClassLevelRelease(CLASS_ID, 'lvl-1', 'scheduled', '2026-07-01')).toBe(true);
    await deleteClassLevelRelease('bad', 'lvl-1');
    await deleteClassLevelRelease(CLASS_ID, 'lvl-1');

    const baseLaurel = {
      classroomId: CLASS_ID,
      childId: CHILD_ID,
      skillName: 'kindness' as const,
      points: 2,
      note: 'Bravo',
      authorName: 'Teacher',
    };
    expect(await recordCloudLaurelAward({ ...baseLaurel, classroomId: 'bad' })).toBe(false);
    expect(await recordCloudLaurelAward(baseLaurel)).toBe(true);

    expect(await postCloudClassStory('bad', 'Teacher', 'Hello')).toBe(false);
    expect(await postCloudClassStory(CLASS_ID, 'Teacher', '   ')).toBe(false);
    expect(await postCloudClassStory(CLASS_ID, 'Teacher', null as unknown as string)).toBe(false);
    expect(await postCloudClassStory(CLASS_ID, 'Teacher', '  Great week! ')).toBe(true);

    mocks.rpc
      .mockResolvedValueOnce({ data: { family: true }, error: null })
      .mockResolvedValueOnce({ data: null, error: { message: 'Export err' } })
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValueOnce({ data: null, error: { message: 'Delete err' } });
    expect(await exportCloudFamilyData()).toEqual({ ok: true, payload: { family: true } });
    expect(await exportCloudFamilyData()).toEqual({ ok: false, error: 'Export err' });
    expect(await deleteCloudFamilyData()).toEqual({ ok: true });
    expect(await deleteCloudFamilyData()).toEqual({ ok: false, error: 'Delete err' });

    expect(subscribeClassroomRealtime('bad', () => {})).toBeNull();
    const onRemoteChange = vi.fn<() => void>();
    const unsub = subscribeClassroomRealtime(CLASS_ID, onRemoteChange);
    for (const cb of mocks.channelHandlers) cb();
    expect(onRemoteChange).toHaveBeenCalledTimes(2);
    unsub?.();
    expect(mocks.removeChannel).toHaveBeenCalledTimes(1);

    mocks.supabaseRef.current = null;
    await recordCloudStorySession({ childId: CHILD_ID, storyId: 'lion' });
    expect((await exportCloudFamilyData()).ok).toBe(false);
    expect((await deleteCloudFamilyData()).ok).toBe(false);
    expect(subscribeClassroomRealtime(CLASS_ID, onRemoteChange)).toBeNull();
  });
});
