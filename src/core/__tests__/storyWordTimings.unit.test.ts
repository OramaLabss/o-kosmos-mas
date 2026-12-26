import { describe, expect, it } from 'vitest';
import type { GreekAudioId } from '../greekAudioCatalog';
import { STORY_WORD_TIMINGS } from '../storyWordTimings';

describe('storyWordTimings', () => {
  it('contains non-empty timing arrays for known story chapter audio IDs', () => {
    const entries = Object.entries(STORY_WORD_TIMINGS);
    expect(entries.length).toBeGreaterThanOrEqual(54);

    expect(STORY_WORD_TIMINGS.story_tortoise_intro).toBeDefined();
    expect(STORY_WORD_TIMINGS.story_tortoise_intro![0]).toEqual([0.1, 0.492, 'Καθώς']);
  });

  it('returns undefined for missing, empty, or unknown audio keys', () => {
    expect(STORY_WORD_TIMINGS['' as GreekAudioId]).toBeUndefined();
    expect(STORY_WORD_TIMINGS['story_does_not_exist' as GreekAudioId]).toBeUndefined();
    expect(STORY_WORD_TIMINGS['word_delfini']).toBeUndefined();
    expect(Object.hasOwn(STORY_WORD_TIMINGS, '__proto__')).toBe(false);
    expect(Object.hasOwn(STORY_WORD_TIMINGS, 'constructor')).toBe(false);
  });

  it('guarantees monotonic, valid [startSec, endSec, word] tuples across every chapter', () => {
    for (const [audioId, timings] of Object.entries(STORY_WORD_TIMINGS)) {
      expect(Array.isArray(timings), `Timings for ${audioId} should be an array`).toBe(true);
      expect(timings!.length, `Timings for ${audioId} should not be empty`).toBeGreaterThan(0);

      let prevStart = -1;
      for (let i = 0; i < timings!.length; i += 1) {
        const [startSec, endSec, word] = timings![i];
        expect(Number.isFinite(startSec), `${audioId}[${i}] start finite`).toBe(true);
        expect(Number.isFinite(endSec), `${audioId}[${i}] end finite`).toBe(true);
        expect(startSec, `${audioId}[${i}] start >= 0`).toBeGreaterThanOrEqual(0);
        expect(endSec, `${audioId}[${i}] end >= start`).toBeGreaterThanOrEqual(startSec);
        expect(startSec, `${audioId}[${i}] monotonic start`).toBeGreaterThanOrEqual(prevStart);
        expect(typeof word, `${audioId}[${i}] word string`).toBe('string');
        expect(word.trim().length, `${audioId}[${i}] non-empty word`).toBeGreaterThan(0);
        prevStart = startSec;
      }
    }
  });
});
