import type { MiniGameResult } from '../core/types';

/**
 * Offline Progress Sync Queue
 *
 * Buffers child level completions and mini-game scores in `localStorage` when
 * the device is offline (or when a Supabase write fails due to network loss),
 * then replays them in FIFO order on reconnect.
 */

const QUEUE_STORAGE_KEY = 'mythiko_offline_progress_queue_v1';
const MAX_QUEUED_ITEMS = 200;

export interface QueuedLevelCompletion {
  id: string;
  kind: 'level_completion';
  queuedAt: string;
  payload: {
    childId: string;
    levelId: string;
    islandId: string;
    starsEarned: number;
    newStarBalance: number;
    score?: number;
    accuracy?: number;
    souvenir?: { type: string; labelEl?: string; labelEn?: string };
  };
}

export interface QueuedMiniGameScore {
  id: string;
  kind: 'mini_game_score';
  queuedAt: string;
  payload: {
    childId: string;
    result: MiniGameResult;
    newStarBalance: number;
  };
}

export type OfflineProgressItem = QueuedLevelCompletion | QueuedMiniGameScore;

export type OfflineProgressHandlers = {
  persistLevelCompletion: (payload: QueuedLevelCompletion['payload']) => Promise<boolean>;
  persistMiniGameScore: (payload: QueuedMiniGameScore['payload']) => Promise<boolean>;
};

let activeFlushPromise: Promise<{ flushed: number; remaining: number }> | null = null;

export function getOfflineProgressQueue(): OfflineProgressItem[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is OfflineProgressItem =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as OfflineProgressItem).id === 'string' &&
            ((item as OfflineProgressItem).kind === 'level_completion' ||
              (item as OfflineProgressItem).kind === 'mini_game_score'),
        ),
    );
  } catch {
    return [];
  }
}

function saveOfflineProgressQueue(items: OfflineProgressItem[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(QUEUE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(items.slice(-MAX_QUEUED_ITEMS)));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getPendingOfflineProgressCount(): number {
  return getOfflineProgressQueue().length;
}

export function clearOfflineProgressQueue(): void {
  saveOfflineProgressQueue([]);
}

export function enqueueOfflineProgress(
  item:
    | Omit<QueuedLevelCompletion, 'id' | 'queuedAt'>
    | Omit<QueuedMiniGameScore, 'id' | 'queuedAt'>,
): OfflineProgressItem {
  const existing = getOfflineProgressQueue();
  const entry: OfflineProgressItem = {
    ...item,
    id: `${item.kind}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
    queuedAt: new Date().toISOString(),
  } as OfflineProgressItem;
  saveOfflineProgressQueue([...existing, entry]);
  return entry;
}

export async function flushOfflineProgressQueue(
  handlers: OfflineProgressHandlers,
): Promise<{ flushed: number; remaining: number }> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { flushed: 0, remaining: getPendingOfflineProgressCount() };
  }
  if (activeFlushPromise) {
    return activeFlushPromise;
  }

  const run = async (): Promise<{ flushed: number; remaining: number }> => {
    const queue = getOfflineProgressQueue();
    if (queue.length === 0) {
      return { flushed: 0, remaining: 0 };
    }

    let flushed = 0;
    const remaining: OfflineProgressItem[] = [];

    for (const item of queue) {
      try {
        const ok =
          item.kind === 'level_completion'
            ? await handlers.persistLevelCompletion(item.payload)
            : await handlers.persistMiniGameScore(item.payload);
        if (ok) {
          flushed += 1;
        } else {
          remaining.push(item);
        }
      } catch {
        remaining.push(item);
      }
    }

    saveOfflineProgressQueue(remaining);
    return { flushed, remaining: remaining.length };
  };

  activeFlushPromise = run().finally(() => {
    activeFlushPromise = null;
  });

  return activeFlushPromise;
}
