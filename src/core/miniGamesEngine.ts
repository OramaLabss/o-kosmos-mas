import {
  applyGreekTonos,
  getTonosTargetIndex,
  isGreekVowel,
} from './greekTonosHelper';
import {
  formatGreekWordWithArticle,
  getArticleBadgeClasses,
  getGreekWordArticle,
  WORD_ARTICLE_MAP,
  type GreekDefiniteArticle,
} from './greekWordArticles';
import {
  buildAgoraMemoryDeck,
  COLOR_WORD_DIFFICULTY_ORDER,
  DEFAULT_VOCABULARY_WORDS,
  getLetterBuilderDifficultyScore,
  getWordDifficultyScore,
  isColorWordId,
  isShapeWordId,
  MINI_GAME_LEVEL_META,
  normalizeGreekLetters,
  seededShuffle,
  selectProgressiveSlice,
  SHAPE_WORD_DIFFICULTY_ORDER,
  WORD_IMAGE_MAP,
  type AgoraMemoryCard,
  type MiniGameLevel,
  type MiniGameLevelMeta,
} from './memoryPairsEngine';
import type { VocabularyWord } from './types';

/**
 * Pure React-Native-compatible Greek Mini-Games Engine
 * - Powers Listen & Match (Ακούω & Βρίσκω), Greek Letter Builder (Φτιάξε τη Λέξη),
 *   and Agora Memory Pairs (Μνήμη της Αγοράς).
 * - Uses EU Supabase `vocabulary_words` when loaded, with full offline fallback.
 */

export {
  applyGreekTonos,
  buildAgoraMemoryDeck,
  COLOR_WORD_DIFFICULTY_ORDER,
  DEFAULT_VOCABULARY_WORDS,
  formatGreekWordWithArticle,
  getArticleBadgeClasses,
  getGreekWordArticle,
  getLetterBuilderDifficultyScore,
  getTonosTargetIndex,
  getWordDifficultyScore,
  isColorWordId,
  isGreekVowel,
  isShapeWordId,
  MINI_GAME_LEVEL_META,
  normalizeGreekLetters,
  SHAPE_WORD_DIFFICULTY_ORDER,
  WORD_ARTICLE_MAP,
  WORD_IMAGE_MAP,
  type AgoraMemoryCard,
  type GreekDefiniteArticle,
  type MiniGameLevel,
  type MiniGameLevelMeta,
};

const GREEK_ALPHABET_LOWER = [
  'α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ', 'ι', 'κ', 'λ', 'μ',
  'ν', 'ξ', 'ο', 'π', 'ρ', 'σ', 'τ', 'υ', 'φ', 'χ', 'ψ', 'ω',
] as const;

export interface ListenMatchRound {
  roundIndex: number;
  target: VocabularyWord;
  choices: VocabularyWord[];
}

export function buildListenMatchRounds(
  words: readonly VocabularyWord[],
  roundCount = 5,
  seed?: number,
): ListenMatchRound[] {
  const source = (words.length > 0 ? words : DEFAULT_VOCABULARY_WORDS).map((w) => ({
    ...w,
    imageUrl: w.imageUrl ?? WORD_IMAGE_MAP[w.id] ?? null,
  }));

  const illustrated = source.filter((w) => Boolean(w.imageUrl));
  const distinctIllustrated = new Set(illustrated.map((w) => w.imageUrl)).size;

  // Prefer illustrated-only words on the full catalog (preserving classic photo rounds),
  // while allowing themed subsets whose words use emoji cards (imageUrl === null).
  const candidatePool =
    illustrated.length >= 12 && distinctIllustrated >= 6 ? illustrated : source;

  const distinctVisualKeys = new Set(candidatePool.map((w) => w.imageUrl ?? w.id)).size;
  const usable =
    distinctVisualKeys >= 3
      ? candidatePool
      : DEFAULT_VOCABULARY_WORDS.filter((w) => Boolean(w.imageUrl));

  const safeRoundCount = Math.max(0, Math.min(roundCount, usable.length));
  const shuffledTargets = seededShuffle(usable, seed).slice(0, safeRoundCount);

  return shuffledTargets.map((target, idx) => {
    const seenVisualKeys = new Set<string>([target.imageUrl ?? target.id]);
    const distractors: VocabularyWord[] = [];
    const shuffledPool = seededShuffle(
      usable.filter((w) => w.id !== target.id),
      seed !== undefined ? seed + idx * 31 + 7 : undefined,
    );

    for (const candidate of shuffledPool) {
      const visualKey = candidate.imageUrl ?? candidate.id;
      if (seenVisualKeys.has(visualKey)) continue;
      seenVisualKeys.add(visualKey);
      distractors.push(candidate);
      if (distractors.length >= 2) break;
    }

    const choices = seededShuffle(
      [target, ...distractors],
      seed !== undefined ? seed + idx * 53 + 11 : undefined,
    );

    return {
      roundIndex: idx,
      target,
      choices,
    };
  });
}

export interface LetterTile {
  tileId: string;
  letter: string;
}

export interface LetterBuilderRound {
  roundIndex: number;
  word: VocabularyWord;
  targetLetters: string[];
  tiles: LetterTile[];
}

export function buildLetterBuilderRounds(
  words: readonly VocabularyWord[],
  roundCount = 5,
  seed?: number,
  level?: MiniGameLevel,
): LetterBuilderRound[] {
  const minLen = level !== undefined ? 3 : 4;
  const maxLen = level !== undefined ? 10 : 8;

  const candidates = (words.length > 0 ? words : DEFAULT_VOCABULARY_WORDS).filter((w) => {
    const normalized = normalizeGreekLetters(w.wordEl);
    return !w.wordEl.includes(' ') && normalized.length >= minLen && normalized.length <= maxLen;
  });

  const pool =
    candidates.length > 0
      ? candidates
      : DEFAULT_VOCABULARY_WORDS.filter((w) => {
          const normalized = normalizeGreekLetters(w.wordEl);
          return !w.wordEl.includes(' ') && normalized.length >= 3 && normalized.length <= 10;
        });

  let selected: VocabularyWord[];
  if (level !== undefined) {
    const sortedByDifficulty = [...pool].sort(
      (a, b) =>
        getLetterBuilderDifficultyScore(a) - getLetterBuilderDifficultyScore(b) ||
        normalizeGreekLetters(a.wordEl).length - normalizeGreekLetters(b.wordEl).length,
    );
    selected = selectProgressiveSlice(
      sortedByDifficulty,
      Math.max(0, Math.min(roundCount, sortedByDifficulty.length)),
      level,
      seed,
    ).sort(
      (a, b) => normalizeGreekLetters(a.wordEl).length - normalizeGreekLetters(b.wordEl).length,
    );
  } else {
    selected = seededShuffle(pool, seed).slice(0, Math.max(0, Math.min(roundCount, pool.length)));
  }

  return selected.map((word, idx) => {
    const targetLetters = Array.from(normalizeGreekLetters(word.wordEl));
    const distractorCount =
      level === 1
        ? 2
        : level === 2
          ? 3
          : level === 3
            ? targetLetters.length >= 8
              ? 3
              : 4
            : targetLetters.length <= 5
              ? 3
              : 2;
    const distractorPool = GREEK_ALPHABET_LOWER.filter(
      (l) => !targetLetters.includes(l) && !(l === 'σ' && targetLetters.includes('ς')),
    );
    const distractors = seededShuffle(
      distractorPool,
      seed !== undefined ? seed + idx * 41 + 19 : undefined,
    ).slice(0, distractorCount);

    const allLetters = seededShuffle(
      [...targetLetters, ...distractors],
      seed !== undefined ? seed + idx * 67 + 29 : undefined,
    );

    return {
      roundIndex: idx,
      word: {
        ...word,
        imageUrl: word.imageUrl ?? WORD_IMAGE_MAP[word.id] ?? null,
      },
      targetLetters,
      tiles: allLetters.map((letter, tIdx) => ({
        tileId: `${word.id}-tile-${idx}-${tIdx}`,
        letter,
      })),
    };
  });
}

export function calculateMiniGameStars(
  accuracy: number,
  hintsUsed: number,
): { stars: 1 | 2 | 3; score: number } {
  const safeAcc = Number.isFinite(accuracy) ? accuracy : 0;
  const safeHints = Number.isFinite(hintsUsed) && hintsUsed > 0 ? hintsUsed : 0;
  const clampedAcc = Math.max(0, Math.min(1, safeAcc));
  const penalty = Math.min(0.25, safeHints * 0.05);
  const score = Math.max(10, Math.min(100, Math.round((clampedAcc - penalty * 0.5) * 100)));

  if (clampedAcc >= 0.85 && safeHints <= 1) {
    return { stars: 3, score };
  }
  if (clampedAcc >= 0.6) {
    return { stars: 2, score };
  }
  return { stars: 1, score };
}
