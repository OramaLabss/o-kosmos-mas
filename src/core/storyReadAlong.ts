import type { StoryWordTiming } from './storyWordTimings';

/**
 * Pure React-Native-compatible Read-Along Word Timing Engine
 * - Maps spoken Greek audio playback time (`currentTime`) to exact word indices
 *   inside a story paragraph (`textEl`), using exact Neural TTS `WordBoundary`
 *   timestamps when available and Greek syllable/punctuation-weighted fallback otherwise.
 */

export interface StoryTextToken {
  raw: string;
  isWord: boolean;
  /** 0-based index among word tokens only (-1 for whitespace/punctuation) */
  wordIndex: number;
}

const GREEK_OR_LATIN_WORD_RE = /([\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?)/gu;

export function normalizeReadAlongWord(word: string): string {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ς/g, 'σ')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

/**
 * Tokenizes a story paragraph into word & non-word spans, preserving exact spacing and quotes.
 */
export function tokenizeStoryText(text: string): StoryTextToken[] {
  const tokens: StoryTextToken[] = [];
  let lastIndex = 0;
  let wordCounter = 0;

  for (const match of text.matchAll(GREEK_OR_LATIN_WORD_RE)) {
    const start = match.index ?? 0;
    const raw = match[0];
    if (start > lastIndex) {
      tokens.push({ raw: text.slice(lastIndex, start), isWord: false, wordIndex: -1 });
    }
    tokens.push({ raw, isWord: true, wordIndex: wordCounter });
    wordCounter += 1;
    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ raw: text.slice(lastIndex), isWord: false, wordIndex: -1 });
  }

  return tokens;
}

/**
 * Aligns exact TTS WordBoundary events onto the body words of `textEl`,
 * gracefully skipping any spoken prefix (e.g., "Ηθικό δίδαγμα:") and any
 * spoken suffix (e.g., the prompt question or "Καληνύχτα!").
 */
export function alignTimingsToBodyWords(
  bodyWords: readonly string[],
  timings: readonly StoryWordTiming[],
): Array<readonly [number, number] | null> {
  if (bodyWords.length === 0 || timings.length === 0) return [];

  const normBody = bodyWords.map(normalizeReadAlongWord);
  const normTimings = timings.map((t) => normalizeReadAlongWord(t[2]));

  // Locate where the body starts in the spoken timing sequence (handles "Ηθικό δίδαγμα:" prefix)
  let tStart = 0;
  const firstBody = normBody[0];
  if (firstBody && normTimings[0] !== firstBody) {
    const foundIdx = normTimings.findIndex((w, idx) => idx <= 6 && w === firstBody);
    if (foundIdx >= 0) tStart = foundIdx;
  }

  const aligned: Array<readonly [number, number] | null> = new Array(bodyWords.length).fill(null);
  let tCursor = tStart;

  for (let i = 0; i < bodyWords.length; i += 1) {
    const target = normBody[i];
    if (!target || tCursor >= timings.length) break;

    // Look ahead up to 3 timing entries for an exact or prefix match (handles hyphenated / apostrophe splits like "τ’")
    let matchedIdx = -1;
    for (let look = 0; look < 4 && tCursor + look < timings.length; look += 1) {
      const candidate = normTimings[tCursor + look];
      if (
        candidate === target ||
        (candidate.length >= 2 && target.startsWith(candidate)) ||
        (target.length >= 2 && candidate.startsWith(target))
      ) {
        matchedIdx = tCursor + look;
        break;
      }
    }

    if (matchedIdx >= 0) {
      let endSec = timings[matchedIdx][1];
      // If TTS split a Greek word with apostrophe/hyphen into two timing tokens, absorb the second half
      if (
        matchedIdx + 1 < timings.length &&
        normTimings[matchedIdx].length < target.length &&
        normTimings[matchedIdx + 1].length > 0 &&
        target.endsWith(normTimings[matchedIdx + 1])
      ) {
        endSec = timings[matchedIdx + 1][1];
        tCursor = matchedIdx + 2;
      } else {
        tCursor = matchedIdx + 1;
      }
      aligned[i] = [timings[matchedIdx][0], endSec];
    } else {
      // Fallback: consume current slot so alignment stays locked
      aligned[i] = [timings[tCursor][0], timings[tCursor][1]];
      tCursor += 1;
    }
  }

  return aligned;
}

/**
 * Fallback weighted timing estimator when exact TTS boundaries aren't present.
 */
function buildWeightedWordRanges(
  tokens: readonly StoryTextToken[],
  duration: number,
): Array<readonly [number, number]> {
  const weights: number[] = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (!tok.isWord) continue;
    let w = Math.max(2, tok.raw.length) + 1.5;
    const nextRaw = tokens[i + 1]?.raw ?? '';
    if (/[.!?;·]/.test(nextRaw)) w += 7;
    else if (/[,—:]/.test(nextRaw)) w += 3.5;
    weights.push(w);
  }

  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
  const usableDuration = Math.max(0.5, duration);
  let acc = 0;
  return weights.map((w) => {
    const start = (acc / totalWeight) * usableDuration;
    acc += w;
    const end = (acc / totalWeight) * usableDuration;
    return [start, end] as const;
  });
}

export interface ActiveWordResolution {
  /** Active word index in body text (-1 if before start or finished into prompt/outro) */
  activeWordIndex: number;
  /** Highest word index already spoken (for soft read/unread text contrast) */
  spokenThroughIndex: number;
  /** Total word count in the body paragraph */
  totalWords: number;
  /** True when narrator has finished the body paragraph and is reading the prompt question */
  inPromptOrOutro: boolean;
}

export function resolveActiveStoryWord(params: {
  tokens: readonly StoryTextToken[];
  currentTime: number;
  duration: number;
  timings?: readonly StoryWordTiming[];
  isActive: boolean;
}): ActiveWordResolution {
  const bodyWords = params.tokens.filter((t) => t.isWord).map((t) => t.raw);
  const totalWords = bodyWords.length;

  if (
    !params.isActive ||
    totalWords === 0 ||
    !Number.isFinite(params.currentTime) ||
    params.currentTime <= 0.01
  ) {
    return { activeWordIndex: -1, spokenThroughIndex: -1, totalWords, inPromptOrOutro: false };
  }

  const fallbackDuration =
    Number.isFinite(params.duration) && params.duration > 0 ? params.duration : totalWords * 0.45;
  const ranges: Array<readonly [number, number] | null> =
    params.timings && params.timings.length > 0
      ? alignTimingsToBodyWords(bodyWords, params.timings)
      : buildWeightedWordRanges(params.tokens, fallbackDuration);

  const t = params.currentTime + 0.06; // slight 60ms perceptual lead so highlight feels instantaneous
  let lastStarted = -1;
  let lastEnd = 0;

  for (let i = 0; i < ranges.length; i += 1) {
    const r = ranges[i];
    if (!r) continue;
    lastEnd = Math.max(lastEnd, r[1]);
    if (t >= r[0] && t <= r[1] + 0.14) {
      return {
        activeWordIndex: i,
        spokenThroughIndex: i,
        totalWords,
        inPromptOrOutro: false,
      };
    }
    if (t >= r[0]) {
      lastStarted = i;
    }
  }

  if (lastEnd > 0 && t > lastEnd + 0.25) {
    return {
      activeWordIndex: -1,
      spokenThroughIndex: totalWords - 1,
      totalWords,
      inPromptOrOutro: true,
    };
  }

  return {
    activeWordIndex: lastStarted,
    spokenThroughIndex: lastStarted,
    totalWords,
    inPromptOrOutro: false,
  };
}

export function getWordStartFraction(params: {
  tokens: readonly StoryTextToken[];
  wordIndex: number;
  duration: number;
  timings?: readonly StoryWordTiming[];
}): number | null {
  if (!Number.isFinite(params.duration) || params.duration <= 0 || params.wordIndex < 0) return null;
  const bodyWords = params.tokens.filter((t) => t.isWord).map((t) => t.raw);
  const ranges: Array<readonly [number, number] | null> =
    params.timings && params.timings.length > 0
      ? alignTimingsToBodyWords(bodyWords, params.timings)
      : buildWeightedWordRanges(params.tokens, params.duration);
  const range = ranges[params.wordIndex];
  if (!range) return null;
  return Math.max(0, Math.min(0.99, range[0] / params.duration));
}
