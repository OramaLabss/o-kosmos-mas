import type { GreekAudioId } from './greekAudioCatalog';

export const PRAISE_AUDIO_IDS: readonly GreekAudioId[] = [
  'ui_bravo',
  'ui_bravo_02',
  'ui_bravo_03',
  'ui_bravo_04',
  'ui_bravo_05',
  'ui_bravo_06',
  'ui_bravo_07',
  'ui_bravo_08',
  'ui_bravo_09',
  'ui_bravo_10',
];

export const TRY_AGAIN_AUDIO_IDS: readonly GreekAudioId[] = [
  'ui_prospathise_xana',
  'ui_try_again_02',
  'ui_try_again_03',
  'ui_try_again_04',
  'ui_try_again_05',
  'ui_try_again_06',
  'ui_try_again_07',
  'ui_try_again_08',
  'ui_try_again_09',
  'ui_try_again_10',
];

export const STREAK_AUDIO_IDS: readonly GreekAudioId[] = [
  'ui_streak_01',
  'ui_streak_02',
  'ui_streak_03',
];

export const HINT_AUDIO_IDS: readonly GreekAudioId[] = [
  'ui_hint_01',
  'ui_hint_02',
];

export interface ShuffleBag<T> {
  next: () => T;
  reset: () => void;
}

/**
 * Non-repeating shuffle bag: yields every item once in a random order before reshuffling,
 * and avoids repeating the last item from the previous cycle as the first item of the next.
 */
export function createShuffleBag<T>(
  items: readonly T[],
  rng: () => number = Math.random,
): ShuffleBag<T> {
  if (items.length === 0) {
    throw new Error('createShuffleBag requires at least one item');
  }

  let bag: T[] = [];
  let lastPicked: T | undefined;

  const refill = () => {
    bag = [...items];
    for (let i = bag.length - 1; i > 0; i -= 1) {
      const r = rng();
      const safeR = Number.isFinite(r) ? Math.max(0, Math.min(0.999999, r)) : 0;
      const j = Math.floor(safeR * (i + 1));
      const tmp = bag[i];
      bag[i] = bag[j];
      bag[j] = tmp;
    }
    // Avoid immediate repeat across bag boundaries when multiple items exist
    if (bag.length > 1 && lastPicked !== undefined && bag[bag.length - 1] === lastPicked) {
      const swapIdx = 0;
      const tmp = bag[bag.length - 1];
      bag[bag.length - 1] = bag[swapIdx];
      bag[swapIdx] = tmp;
    }
  };

  return {
    next: () => {
      if (bag.length === 0) {
        refill();
      }
      const picked = bag.pop() as T;
      lastPicked = picked;
      return picked;
    },
    reset: () => {
      bag = [];
      lastPicked = undefined;
    },
  };
}

const praiseBag = createShuffleBag(PRAISE_AUDIO_IDS);
const tryAgainBag = createShuffleBag(TRY_AGAIN_AUDIO_IDS);
const streakBag = createShuffleBag(STREAK_AUDIO_IDS);
const hintBag = createShuffleBag(HINT_AUDIO_IDS);

export function pickPraiseAudioId(): GreekAudioId {
  return praiseBag.next();
}

export function pickTryAgainAudioId(): GreekAudioId {
  return tryAgainBag.next();
}

export function pickStreakAudioId(): GreekAudioId {
  return streakBag.next();
}

export function pickHintAudioId(): GreekAudioId {
  return hintBag.next();
}

export function resetFeedbackPhraseBags(): void {
  praiseBag.reset();
  tryAgainBag.reset();
  streakBag.reset();
  hintBag.reset();
}
