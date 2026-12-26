import { describe, expect, it } from 'vitest';
import { AESOP_FABLES } from '../aesopFablesData';
import {
  alignTimingsToBodyWords,
  getWordStartFraction,
  normalizeReadAlongWord,
  resolveActiveStoryWord,
  tokenizeStoryText,
} from '../storyReadAlong';
import { STORY_WORD_TIMINGS } from '../storyWordTimings';

describe('Story Read-Along Karaoke Word Timing Engine', () => {
  it('has exact millisecond WordBoundary timings for all 54 story chapters across all 6 fables', () => {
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
    expect(chapterCount).toBe(54);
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

  it('normalizes Greek accents, final sigma, case, and punctuation', () => {
    expect(normalizeReadAlongWord('Καλημέρα,')).toBe('καλημερα');
    expect(normalizeReadAlongWord('Ήλιος!')).toBe('ηλιοσ');
    expect(normalizeReadAlongWord('τ’όνομα')).toBe('τονομα');
    expect(normalizeReadAlongWord('...')).toBe('');
    expect(normalizeReadAlongWord('')).toBe('');
  });

  it('tokenizes empty strings, punctuation-only text, apostrophe words, and trailing punctuation', () => {
    expect(tokenizeStoryText('')).toEqual([]);
    expect(tokenizeStoryText('... !')).toEqual([{ raw: '... !', isWord: false, wordIndex: -1 }]);
    expect(tokenizeStoryText("«τ'αηδόνι», είπε!")).toEqual([
      { raw: '«', isWord: false, wordIndex: -1 },
      { raw: "τ'αηδόνι", isWord: true, wordIndex: 0 },
      { raw: '», ', isWord: false, wordIndex: -1 },
      { raw: 'είπε', isWord: true, wordIndex: 1 },
      { raw: '!', isWord: false, wordIndex: -1 },
    ]);
  });

  it('handles empty inputs, apostrophe splits, empty next tokens, lookahead fallback, and exhausted timings', () => {
    expect(alignTimingsToBodyWords([], [[0, 1, 'α']])).toEqual([]);
    expect(alignTimingsToBodyWords(['α'], [])).toEqual([]);

    // Absorbs apostrophe/hyphen split when second timing completes the target word
    const splitAligned = alignTimingsToBodyWords(
      ['καλοκαίρι', 'μου'],
      [
        [0.1, 0.2, 'καλο'],
        [0.2, 0.6, 'καίρι'],
        [0.7, 1.0, 'μου'],
      ],
    );
    expect(splitAligned).toEqual([
      [0.1, 0.6],
      [0.7, 1.0],
    ]);

    // Does NOT swallow an empty trailing timing token (regression guard)
    const withEmptyNext = alignTimingsToBodyWords(
      ['άλφα', 'βήτα'],
      [
        [0.1, 0.4, 'αλ'],
        [0.4, 0.45, '...'],
        [0.5, 0.9, 'βήτα'],
      ],
    );
    expect(withEmptyNext[0]).toEqual([0.1, 0.4]);
    expect(withEmptyNext[1]).toEqual([0.5, 0.9]);

    // Lookahead prefix match (candidate longer than target) & complete mismatch fallback slot
    const mixed = alignTimingsToBodyWords(
      ['καλ', 'ξένη', 'τέλος'],
      [
        [0.1, 0.5, 'καλημέρα'],
        [0.5, 0.9, 'διαφορετική'],
      ],
    );
    expect(mixed).toEqual([
      [0.1, 0.5],
      [0.5, 0.9],
      null,
    ]);

    // Empty normalized body word stops early cleanly
    expect(alignTimingsToBodyWords(['...', 'βήτα'], [[0.1, 0.4, 'βήτα']])).toEqual([null, null]);

    // Prefix beyond lookahead limit (idx > 6) falls back to index 0
    const farPrefix = alignTimingsToBodyWords(
      ['στόχος'],
      [
        [0, 0.1, 'α'],
        [0.1, 0.2, 'β'],
        [0.2, 0.3, 'γ'],
        [0.3, 0.4, 'δ'],
        [0.4, 0.5, 'ε'],
        [0.5, 0.6, 'ζ'],
        [0.6, 0.7, 'η'],
        [0.7, 0.8, 'θ'],
        [0.8, 1.2, 'στόχος'],
      ],
    );
    expect(farPrefix).toEqual([[0, 0.1]]);
  });

  it('uses weighted fallback ranges and handles empty text, invalid playback times, and prompt/gap states', () => {
    const tokens = tokenizeStoryText('Γεια, κόσμε! Τέλος');

    // Empty text
    expect(
      resolveActiveStoryWord({ tokens: [], currentTime: 1, duration: 5, isActive: true }),
    ).toEqual({ activeWordIndex: -1, spokenThroughIndex: -1, totalWords: 0, inPromptOrOutro: false });

    // Invalid playback times (<= 0.01, negative, NaN, Infinity)
    for (const badTime of [0, 0.005, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(
        resolveActiveStoryWord({ tokens, currentTime: badTime, duration: 5, isActive: true }),
      ).toEqual({
        activeWordIndex: -1,
        spokenThroughIndex: -1,
        totalWords: 3,
        inPromptOrOutro: false,
      });
    }

    // Weighted fallback with non-finite / zero durations uses totalWords * 0.45
    const fallbackMid = resolveActiveStoryWord({
      tokens,
      currentTime: 0.6,
      duration: Number.POSITIVE_INFINITY,
      isActive: true,
    });
    expect(fallbackMid.activeWordIndex).toBeGreaterThanOrEqual(0);
    expect(fallbackMid.inPromptOrOutro).toBe(false);

    const fallbackZero = resolveActiveStoryWord({
      tokens,
      currentTime: 0.2,
      duration: 0,
      isActive: true,
    });
    expect(fallbackZero.activeWordIndex).toBe(0);

    // Past end + 0.25s -> inPromptOrOutro = true
    const pastEnd = resolveActiveStoryWord({
      tokens,
      currentTime: 10,
      duration: 3,
      isActive: true,
    });
    expect(pastEnd).toEqual({
      activeWordIndex: -1,
      spokenThroughIndex: 2,
      totalWords: 3,
      inPromptOrOutro: true,
    });

    // Inside a pause gap between two words (after end + 0.14s, before next start)
    const gapRes = resolveActiveStoryWord({
      tokens: tokenizeStoryText('πρώτη δεύτερη'),
      currentTime: 1.3,
      duration: 5,
      timings: [
        [0.1, 1.0, 'πρώτη'],
        [2.0, 3.0, 'δεύτερη'],
      ],
      isActive: true,
    });
    expect(gapRes).toEqual({
      activeWordIndex: 0,
      spokenThroughIndex: 0,
      totalWords: 2,
      inPromptOrOutro: false,
    });
  });

  it('validates getWordStartFraction for invalid durations, out-of-range indices, fallback, and clamping', () => {
    const tokens = tokenizeStoryText('πρώτη, δεύτερη.');

    expect(getWordStartFraction({ tokens, wordIndex: 0, duration: 0 })).toBeNull();
    expect(getWordStartFraction({ tokens, wordIndex: 0, duration: -5 })).toBeNull();
    expect(getWordStartFraction({ tokens, wordIndex: 0, duration: Number.NaN })).toBeNull();
    expect(
      getWordStartFraction({ tokens, wordIndex: 0, duration: Number.POSITIVE_INFINITY }),
    ).toBeNull();
    expect(getWordStartFraction({ tokens, wordIndex: -1, duration: 5 })).toBeNull();
    expect(getWordStartFraction({ tokens, wordIndex: 99, duration: 5 })).toBeNull();

    // Weighted fallback range
    expect(getWordStartFraction({ tokens, wordIndex: 0, duration: 5 })).toBe(0);
    const secondFrac = getWordStartFraction({ tokens, wordIndex: 1, duration: 5 });
    expect(secondFrac).not.toBeNull();
    expect(secondFrac!).toBeGreaterThan(0);
    expect(secondFrac!).toBeLessThan(1);

    // Clamps to 0.99 when timing exceeds duration
    expect(
      getWordStartFraction({
        tokens,
        wordIndex: 0,
        duration: 2,
        timings: [[5.0, 6.0, 'πρώτη']],
      }),
    ).toBe(0.99);
  });
});
