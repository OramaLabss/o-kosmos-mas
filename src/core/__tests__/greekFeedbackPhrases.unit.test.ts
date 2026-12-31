import { beforeEach, describe, expect, it } from 'vitest';
import { GREEK_AUDIO_CATALOG } from '../greekAudioCatalog';
import {
  createShuffleBag,
  HINT_AUDIO_IDS,
  pickHintAudioId,
  pickPraiseAudioId,
  pickStreakAudioId,
  pickTryAgainAudioId,
  PRAISE_AUDIO_IDS,
  resetFeedbackPhraseBags,
  STREAK_AUDIO_IDS,
  TRY_AGAIN_AUDIO_IDS,
} from '../greekFeedbackPhrases';

describe('greekFeedbackPhrases', () => {
  beforeEach(() => {
    resetFeedbackPhraseBags();
  });

  it('registers 10 praise, 10 try-again, 3 streak, and 2 hint clips in GREEK_AUDIO_CATALOG', () => {
    expect(PRAISE_AUDIO_IDS).toHaveLength(10);
    expect(TRY_AGAIN_AUDIO_IDS).toHaveLength(10);
    expect(STREAK_AUDIO_IDS).toHaveLength(3);
    expect(HINT_AUDIO_IDS).toHaveLength(2);

    for (const id of [
      ...PRAISE_AUDIO_IDS,
      ...TRY_AGAIN_AUDIO_IDS,
      ...STREAK_AUDIO_IDS,
      ...HINT_AUDIO_IDS,
    ]) {
      expect(GREEK_AUDIO_CATALOG[id]).toBeDefined();
    }
  });

  it('throws when createShuffleBag receives an empty list', () => {
    expect(() => createShuffleBag([])).toThrow(/at least one item/i);
  });

  it('yields every item once per cycle without repeating across cycle boundary', () => {
    const bag = createShuffleBag(['a', 'b', 'c'], () => 0.99);
    const firstCycle = [bag.next(), bag.next(), bag.next()];
    expect(new Set(firstCycle)).toEqual(new Set(['a', 'b', 'c']));

    const firstOfSecondCycle = bag.next();
    expect(firstOfSecondCycle).not.toBe(firstCycle[2]);
  });

  it('handles single-item bags and non-finite RNG outputs safely', () => {
    const single = createShuffleBag(['only'], () => Number.NaN);
    expect(single.next()).toBe('only');
    expect(single.next()).toBe('only');

    const pair = createShuffleBag(['x', 'y'], () => Number.POSITIVE_INFINITY);
    const out = [pair.next(), pair.next()];
    expect(new Set(out)).toEqual(new Set(['x', 'y']));
    pair.reset();
    expect(['x', 'y']).toContain(pair.next());
  });

  it('picks valid ids from each shared phrase bag', () => {
    const praises = Array.from({ length: 10 }, () => pickPraiseAudioId());
    expect(new Set(praises)).toEqual(new Set(PRAISE_AUDIO_IDS));

    const tryAgains = Array.from({ length: 10 }, () => pickTryAgainAudioId());
    expect(new Set(tryAgains)).toEqual(new Set(TRY_AGAIN_AUDIO_IDS));

    const streaks = Array.from({ length: 3 }, () => pickStreakAudioId());
    expect(new Set(streaks)).toEqual(new Set(STREAK_AUDIO_IDS));

    const hints = Array.from({ length: 2 }, () => pickHintAudioId());
    expect(new Set(hints)).toEqual(new Set(HINT_AUDIO_IDS));
  });
});
