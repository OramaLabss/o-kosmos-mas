// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearOfflineProgressQueue,
  enqueueOfflineProgress,
  flushOfflineProgressQueue,
  getOfflineProgressQueue,
  getPendingOfflineProgressCount,
} from '../offlineProgressQueue';

describe('offlineProgressQueue', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearOfflineProgressQueue();
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
  });

  it('queues level completions and mini-game scores offline and flushes in FIFO order on reconnect', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });

    enqueueOfflineProgress({
      kind: 'level_completion',
      payload: {
        childId: '11111111-1111-4111-8111-111111111111',
        levelId: 'level-1',
        islandId: 'harbor',
        starsEarned: 3,
        newStarBalance: 15,
      },
    });
    enqueueOfflineProgress({
      kind: 'mini_game_score',
      payload: {
        childId: '11111111-1111-4111-8111-111111111111',
        result: {
          gameType: 'agora_memory',
          score: 90,
          accuracy: 0.9,
          starsEarned: 3,
          timeSpentSecs: 42,
          hintsUsed: 0,
          attempts: 1,
        },
        newStarBalance: 18,
      },
    });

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

    // While still offline, flush is a no-op
    const offlineFlush = await flushOfflineProgressQueue(handlers);
    expect(offlineFlush).toEqual({ flushed: 0, remaining: 2 });
    expect(callOrder).toEqual([]);

    // On reconnect, all queued items replay in FIFO order and clear the queue
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    const onlineFlush = await flushOfflineProgressQueue(handlers);
    expect(onlineFlush).toEqual({ flushed: 2, remaining: 0 });
    expect(callOrder).toEqual(['level_completion', 'mini_game_score']);
    expect(getOfflineProgressQueue()).toEqual([]);
  });

  it('retains only failed items on partial network failure for retry on next reconnect', async () => {
    enqueueOfflineProgress({
      kind: 'level_completion',
      payload: {
        childId: '11111111-1111-4111-8111-111111111111',
        levelId: 'level-2',
        islandId: 'olive-grove',
        starsEarned: 2,
        newStarBalance: 20,
      },
    });
    enqueueOfflineProgress({
      kind: 'mini_game_score',
      payload: {
        childId: '11111111-1111-4111-8111-111111111111',
        result: {
          gameType: 'greek_letter_builder',
          score: 100,
          accuracy: 1,
          starsEarned: 3,
          timeSpentSecs: 30,
          hintsUsed: 0,
          attempts: 1,
        },
        newStarBalance: 23,
      },
    });

    const partialRes = await flushOfflineProgressQueue({
      persistLevelCompletion: vi.fn<() => Promise<boolean>>(async () => true),
      persistMiniGameScore: vi.fn<() => Promise<boolean>>(async () => false),
    });

    expect(partialRes).toEqual({ flushed: 1, remaining: 1 });
    expect(getOfflineProgressQueue().map((i) => i.kind)).toEqual(['mini_game_score']);
  });
});
