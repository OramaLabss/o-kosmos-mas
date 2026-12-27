// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearOfflineProgressQueue,
  enqueueOfflineProgress,
  flushOfflineProgressQueue,
  getOfflineProgressQueue,
  getPendingOfflineProgressCount,
} from '../offlineProgressQueue';

const QUEUE_KEY = 'mythiko_offline_progress_queue_v1';

const sampleLevelPayload = (levelId: string) => ({
  childId: '11111111-1111-4111-8111-111111111111',
  levelId,
  islandId: 'harbor',
  starsEarned: 3,
  newStarBalance: 15,
});

const sampleMiniGamePayload = (score: number) => ({
  childId: '11111111-1111-4111-8111-111111111111',
  result: {
    gameType: 'agora_memory' as const,
    score,
    accuracy: 0.9,
    starsEarned: 3,
    timeSpentSecs: 42,
    hintsUsed: 0,
    attempts: 1,
  },
  newStarBalance: 18,
});

describe('offlineProgressQueue', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearOfflineProgressQueue();
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('queues level completions and mini-game scores offline and flushes in FIFO order on reconnect', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });

    enqueueOfflineProgress({ kind: 'level_completion', payload: sampleLevelPayload('level-1') });
    enqueueOfflineProgress({ kind: 'mini_game_score', payload: sampleMiniGamePayload(90) });

    expect(getPendingOfflineProgressCount()).toBe(2);

    const callOrder: string[] = [];
    const handlers = {
      persistLevelCompletion: vi.fn<() => Promise<boolean>>(async () => {
        callOrder.push('level_completion');
        return true;
      }),
      persistMiniGameScore: vi.fn<() => Promise<boolean>>(async () => {
        callOrder.push('mini_game_score');
        return true;
      }),
    };

    const offlineFlush = await flushOfflineProgressQueue(handlers);
    expect(offlineFlush).toEqual({ flushed: 0, remaining: 2 });
    expect(callOrder).toEqual([]);

    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    const onlineFlush = await flushOfflineProgressQueue(handlers);
    expect(onlineFlush).toEqual({ flushed: 2, remaining: 0 });
    expect(callOrder).toEqual(['level_completion', 'mini_game_score']);
    expect(getOfflineProgressQueue()).toEqual([]);
  });

  it('returns zero counts immediately when flushing an empty queue', async () => {
    const handlers = {
      persistLevelCompletion: vi.fn<() => Promise<boolean>>(async () => true),
      persistMiniGameScore: vi.fn<() => Promise<boolean>>(async () => true),
    };
    expect(await flushOfflineProgressQueue(handlers)).toEqual({ flushed: 0, remaining: 0 });
    expect(handlers.persistLevelCompletion).not.toHaveBeenCalled();
    expect(handlers.persistMiniGameScore).not.toHaveBeenCalled();
  });

  it('retains failed and throwing items while flushing healthy items', async () => {
    enqueueOfflineProgress({ kind: 'level_completion', payload: sampleLevelPayload('level-ok') });
    enqueueOfflineProgress({ kind: 'mini_game_score', payload: sampleMiniGamePayload(50) });
    enqueueOfflineProgress({ kind: 'level_completion', payload: sampleLevelPayload('level-throw') });

    const res = await flushOfflineProgressQueue({
      persistLevelCompletion: vi.fn<(p: { levelId: string }) => Promise<boolean>>(async (p) => {
        if (p.levelId === 'level-throw') throw new Error('Network reset');
        return true;
      }),
      persistMiniGameScore: vi.fn<() => Promise<boolean>>(async () => false),
    });

    expect(res).toEqual({ flushed: 1, remaining: 2 });
    expect(getOfflineProgressQueue().map((i) => i.kind)).toEqual([
      'mini_game_score',
      'level_completion',
    ]);
  });

  it('deduplicates concurrent flushOfflineProgressQueue calls', async () => {
    enqueueOfflineProgress({ kind: 'level_completion', payload: sampleLevelPayload('level-1') });

    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const persistLevelCompletion = vi.fn<() => Promise<boolean>>(async () => {
      await gate;
      return true;
    });
    const handlers = {
      persistLevelCompletion,
      persistMiniGameScore: vi.fn<() => Promise<boolean>>(async () => true),
    };

    const p1 = flushOfflineProgressQueue(handlers);
    const p2 = flushOfflineProgressQueue(handlers);
    release();
    const [r1, r2] = await Promise.all([p1, p2]);

    expect(r1).toEqual({ flushed: 1, remaining: 0 });
    expect(r2).toEqual({ flushed: 1, remaining: 0 });
    expect(persistLevelCompletion).toHaveBeenCalledTimes(1);
  });

  it('handles corrupt JSON, non-array JSON, malformed entries, and missing localStorage safely', () => {
    window.localStorage.setItem(QUEUE_KEY, '{corrupt');
    expect(getOfflineProgressQueue()).toEqual([]);

    window.localStorage.setItem(QUEUE_KEY, JSON.stringify({ not: 'an-array' }));
    expect(getOfflineProgressQueue()).toEqual([]);

    window.localStorage.setItem(
      QUEUE_KEY,
      JSON.stringify([
        null,
        'string-item',
        { id: 123, kind: 'level_completion' },
        { id: 'bad-kind', kind: 'unknown_kind' },
        { id: 'good-1', kind: 'level_completion', queuedAt: '2026-01-01T00:00:00Z', payload: sampleLevelPayload('ok') },
      ]),
    );
    const items = getOfflineProgressQueue();
    expect(items).toHaveLength(1);
    expect(items[0]?.id).toBe('good-1');

    const origDesc = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', { configurable: true, value: undefined });
    try {
      expect(getOfflineProgressQueue()).toEqual([]);
      expect(() => clearOfflineProgressQueue()).not.toThrow();
    } finally {
      if (origDesc) Object.defineProperty(window, 'localStorage', origDesc);
    }
  });

  it('trims queue to the newest 200 items and swallows storage quota errors', () => {
    for (let i = 0; i < 205; i += 1) {
      enqueueOfflineProgress({
        kind: 'level_completion',
        payload: sampleLevelPayload(`level-${i}`),
      });
    }

    const queue = getOfflineProgressQueue();
    expect(queue).toHaveLength(200);
    expect((queue[0]!.payload as { levelId: string }).levelId).toBe('level-5');
    expect((queue[199]!.payload as { levelId: string }).levelId).toBe('level-204');

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(() =>
      enqueueOfflineProgress({ kind: 'level_completion', payload: sampleLevelPayload('overflow') }),
    ).not.toThrow();
  });
});
