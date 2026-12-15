import { describe, expect, it } from 'vitest';
import { AESOP_FABLES } from '../aesopFablesData';
import {
  alignTimingsToBodyWords,
  getWordStartFraction,
  resolveActiveStoryWord,
  tokenizeStoryText,
} from '../storyReadAlong';
import { STORY_WORD_TIMINGS } from '../storyWordTimings';

describe('Story Read-Along Karaoke Word Timing Engine', () => {
  it('has exact millisecond WordBoundary timings for all 36 story chapters across all 4 fables', () => {
    let chapterCount = 0;
    for (const fable of AESOP_FABLES) {
      for (const node of Object.values(fable.nodes)) {
        chapterCount += 1;
        const timings = STORY_WORD_TIMINGS[node.audioId];
        expect(timings, `Missing word timings for ${node.audioId}`).toBeDefined();
        expect(timings!.length).toBeGreaterThan(5);

        const tokens = tokenizeStoryText(node.textEl);
        const bodyWords = tokens.filter((t) => t.isWord).map((t) => t.raw);
        const aligned = alignTimingsToBodyWords(bodyWords, timings!);
        expect(aligned.length).toBe(bodyWords.length);

        const matchedCount = aligned.filter((r) => r !== null).length;
        expect(matchedCount / bodyWords.length).toBeGreaterThanOrEqual(0.95);
      }
    }
    expect(chapterCount).toBe(36);
  });

  it('tracks active word index in real time and detects prompt/moral transition', () => {
    const tortoiseIntro = AESOP_FABLES[0].nodes.intro;
    const tokens = tokenizeStoryText(tortoiseIntro.textEl);
    const timings = STORY_WORD_TIMINGS[tortoiseIntro.audioId]!;
    const lastTiming = timings[timings.length - 1];

    // Before playback starts -> -1
    expect(
      resolveActiveStoryWord({
        tokens,
        currentTime: 0,
        duration: lastTiming[1] + 0.5,
        timings,
        isActive: false,
      }).activeWordIndex,
    ).toBe(-1);

    // Mid-narration -> exact spoken word index
    const sample = timings[5];
    const midRes = resolveActiveStoryWord({
      tokens,
      currentTime: (sample[0] + sample[1]) / 2,
      duration: lastTiming[1] + 0.5,
      timings,
      isActive: true,
    });
    expect(midRes.activeWordIndex).toBeGreaterThanOrEqual(4);
    expect(midRes.activeWordIndex).toBeLessThanOrEqual(6);
    expect(midRes.inPromptOrOutro).toBe(false);

    // Tap-to-seek fraction resolves cleanly inside [0, 1)
    const seekFrac = getWordStartFraction({
      tokens,
      wordIndex: 5,
      duration: lastTiming[1] + 0.5,
      timings,
    });
    expect(seekFrac).not.toBeNull();
    expect(seekFrac!).toBeGreaterThan(0);
    expect(seekFrac!).toBeLessThan(1);
  });

  it('skips the spoken "Ηθικό δίδαγμα:" prefix cleanly on moral chapters', () => {
    const tortoiseMoral = AESOP_FABLES[0].nodes.moral;
    const tokens = tokenizeStoryText(tortoiseMoral.textEl);
    const timings = STORY_WORD_TIMINGS[tortoiseMoral.audioId]!;
    const bodyWords = tokens.filter((t) => t.isWord).map((t) => t.raw);
    const aligned = alignTimingsToBodyWords(bodyWords, timings);

    // First word of moral body ("Η") should start AFTER the spoken "Ηθικό δίδαγμα:" prefix (> 0.5s)
    expect(aligned[0]).not.toBeNull();
    expect(aligned[0]![0]).toBeGreaterThan(0.5);
  });
});
