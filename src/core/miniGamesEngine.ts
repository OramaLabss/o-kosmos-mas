import { GREEK_AUDIO_CATALOG, type GreekAudioId } from './greekAudioCatalog';
import type { VocabularyWord } from './types';

/**
 * Pure React-Native-compatible Greek Mini-Games Engine
 * - Powers Listen & Match (Ακούω & Βρίσκω), Greek Letter Builder (Φτιάξε τη Λέξη),
 *   and Agora Memory Pairs (Μνήμη της Αγοράς).
 * - Uses EU Supabase `vocabulary_words` when loaded, with full offline fallback.
 */

export const WORD_IMAGE_MAP: Partial<Record<GreekAudioId, string>> = {
  word_delfini: '/images/mythiko/dolphin.png',
  word_koukouvagia: '/images/mythiko/owl.png',
  word_pigasos: '/images/mythiko/pegasus.png',
  word_chelona: '/images/mythiko/fable_tortoise_hare.webp',
  word_lagos: '/images/mythiko/fable_tortoise_hare.webp',
  word_liontari: '/images/mythiko/fable_lion_mouse.webp',
  word_pontiki: '/images/mythiko/fable_lion_mouse.webp',
  word_alepou: '/images/mythiko/fable_fox_grapes.webp',
  word_stafylia: '/images/mythiko/fable_fox_grapes.webp',
  word_myrmigki: '/images/mythiko/fable_ant_grasshopper.webp',
  word_tzitzikas: '/images/mythiko/fable_ant_grasshopper.webp',
  word_karavi: '/images/mythiko/map_harbor_town.webp',
  word_thalassa: '/images/mythiko/card_odyssey_map.webp',
  word_spiti: '/images/mythiko/card_open_world.webp',
  word_amforeas: '/images/mythiko/map_treasure_chest.webp',
  word_stefani: '/images/mythiko/temple_crest.png',
  word_feggari: '/images/mythiko/card_story_time.webp',
  word_asteri: '/images/mythiko/card_mini_games.webp',
  word_elia: '/images/mythiko/scene_hills_left.png',
  word_ilios: '/images/mythiko/scene_santorini_corner.png',
  word_koraki: '/images/mythiko/fable_crow_opening.webp',
  word_stamna: '/images/mythiko/fable_crow_adventure.webp',
  word_voskos: '/images/mythiko/fable_shepherd_opening.webp',
  word_provato: '/images/mythiko/fable_shepherd_opening.webp',
  word_lykos: '/images/mythiko/fable_shepherd_adventure.webp',
};

const WORD_CATEGORY_MAP: Partial<Record<GreekAudioId, VocabularyWord['category']>> = {
  word_delfini: 'animals',
  word_koukouvagia: 'mythology',
  word_pigasos: 'mythology',
  word_chelona: 'animals',
  word_lagos: 'animals',
  word_liontari: 'animals',
  word_pontiki: 'animals',
  word_alepou: 'animals',
  word_myrmigki: 'animals',
  word_tzitzikas: 'animals',
  word_elia: 'nature',
  word_ilios: 'nature',
  word_thalassa: 'nature',
  word_feggari: 'nature',
  word_asteri: 'nature',
  word_stafylia: 'nature',
  word_karavi: 'mythology',
  word_stefani: 'mythology',
  word_amforeas: 'mythology',
  word_spiti: 'home',
  word_kanapes: 'home',
  word_chali: 'home',
  word_parathyro: 'home',
  word_kouzina: 'home',
};

export const DEFAULT_VOCABULARY_WORDS: VocabularyWord[] = (
  Object.values(GREEK_AUDIO_CATALOG).filter((e) => e.category === 'word')
).map((entry) => ({
  id: entry.id,
  wordEl: entry.el,
  wordEn: entry.en,
  phonetic: entry.phonetic,
  category: WORD_CATEGORY_MAP[entry.id] ?? 'word',
  audioUrlEl: entry.src,
  imageUrl: WORD_IMAGE_MAP[entry.id] ?? null,
}));

const GREEK_ALPHABET_UPPER = [
  'Α', 'Β', 'Γ', 'Δ', 'Ε', 'Ζ', 'Η', 'Θ', 'Ι', 'Κ', 'Λ', 'Μ',
  'Ν', 'Ξ', 'Ο', 'Π', 'Ρ', 'Σ', 'Τ', 'Υ', 'Φ', 'Χ', 'Ψ', 'Ω',
] as const;

/**
 * Normalizes a Greek word for letter-tile matching:
 * strips tonos/dialytika, converts final sigma (ς) to Σ, keeps only Greek letters.
 */
export function normalizeGreekLetters(word: string): string {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ς/g, 'σ')
    .toUpperCase()
    .replace(/[^Α-Ω]/g, '');
}

function seededShuffle<T>(items: readonly T[], seed?: number): T[] {
  const arr = [...items];
  let s = seed ?? Math.floor(Math.random() * 1_000_000) + 1;
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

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

  const shuffledTargets = seededShuffle(usable, seed).slice(0, Math.min(roundCount, usable.length));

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

export type MiniGameLevel = 1 | 2 | 3;

export interface MiniGameLevelMeta {
  level: MiniGameLevel;
  labelEl: string;
  labelEn: string;
  shortEl: string;
  shortEn: string;
  memoryPairs: number;
}

export const MINI_GAME_LEVEL_META: Record<MiniGameLevel, MiniGameLevelMeta> = {
  1: {
    level: 1,
    labelEl: 'Επίπεδο 1 • Εύκολο',
    labelEn: 'Level 1 • Easy',
    shortEl: 'Επ. 1',
    shortEn: 'Easy',
    memoryPairs: 4,
  },
  2: {
    level: 2,
    labelEl: 'Επίπεδο 2 • Μεσαίο',
    labelEn: 'Level 2 • Medium',
    shortEl: 'Επ. 2',
    shortEn: 'Medium',
    memoryPairs: 6,
  },
  3: {
    level: 3,
    labelEl: 'Επίπεδο 3 • Πρόκληση',
    labelEn: 'Level 3 • Challenge',
    shortEl: 'Επ. 3',
    shortEn: 'Challenge',
    memoryPairs: 8,
  },
};

export const COLOR_WORD_DIFFICULTY_ORDER: readonly GreekAudioId[] = [
  // Level 1 (Easy)
  'word_mple',
  'word_kokkino',
  'word_kitrino',
  'word_prasino',
  // Level 2 (Medium)
  'word_aspro',
  'word_mavro',
  'word_portokali_xroma',
  'word_roz',
  // Level 3 (Challenging)
  'word_mov',
  'word_kafe',
  'word_gkri',
  'word_chryso',
];

export const SHAPE_WORD_DIFFICULTY_ORDER: readonly GreekAudioId[] = [
  // Level 1 (Easy)
  'word_kyklos',
  'word_trigono',
  'word_tetragono',
  'word_asteri',
  // Level 2 (Medium)
  'word_kardia',
  'word_orthogonio',
  'word_oval',
  'word_romvos',
  // Level 3 (Challenging)
  'word_pentagono',
  'word_exagono',
  'word_imikyklio',
  'word_trapezio',
];

const COLOR_DIFFICULTY_INDEX = new Map<GreekAudioId, number>(
  COLOR_WORD_DIFFICULTY_ORDER.map((id, idx) => [id, idx]),
);
const SHAPE_DIFFICULTY_INDEX = new Map<GreekAudioId, number>(
  SHAPE_WORD_DIFFICULTY_ORDER.map((id, idx) => [id, idx]),
);

export function isColorWordId(id: GreekAudioId): boolean {
  return COLOR_DIFFICULTY_INDEX.has(id);
}

export function isShapeWordId(id: GreekAudioId): boolean {
  return SHAPE_DIFFICULTY_INDEX.has(id);
}

/**
 * Returns a difficulty score (lower = easier, higher = more challenging).
 * Uses explicit pedagogical progression for colours & shapes, and normalized
 * Greek word length for general vocabulary.
 */
export function getWordDifficultyScore(word: VocabularyWord): number {
  const colorIdx = COLOR_DIFFICULTY_INDEX.get(word.id);
  if (colorIdx !== undefined) {
    return colorIdx;
  }
  const shapeIdx = SHAPE_DIFFICULTY_INDEX.get(word.id);
  if (shapeIdx !== undefined) {
    return shapeIdx;
  }
  return normalizeGreekLetters(word.wordEl).length;
}

function selectProgressiveSlice<T>(
  sortedAsc: readonly T[],
  count: number,
  level: MiniGameLevel,
  seed?: number,
): T[] {
  const total = sortedAsc.length;
  if (total <= count) {
    return seededShuffle(sortedAsc, seed);
  }

  let primaryPool: T[];
  let fallbackPool: T[];

  if (level === 1) {
    const cutoff = Math.max(count, Math.ceil(total * 0.42));
    primaryPool = sortedAsc.slice(0, cutoff);
    fallbackPool = sortedAsc.slice(cutoff);
  } else if (level === 2) {
    const start = Math.floor(total * 0.25);
    const end = Math.max(start + count, Math.ceil(total * 0.78));
    primaryPool = sortedAsc.slice(start, end);
    fallbackPool = [...sortedAsc.slice(0, start), ...sortedAsc.slice(end)];
  } else {
    const start = Math.max(0, Math.min(total - count, Math.floor(total * 0.45)));
    primaryPool = sortedAsc.slice(start);
    fallbackPool = sortedAsc.slice(0, start).reverse();
  }

  const picked = seededShuffle(primaryPool, seed).slice(0, count);
  if (picked.length < count) {
    const needed = count - picked.length;
    picked.push(...seededShuffle(fallbackPool, seed !== undefined ? seed + 17 : undefined).slice(0, needed));
  }
  return picked;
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
        getWordDifficultyScore(a) - getWordDifficultyScore(b) ||
        normalizeGreekLetters(a.wordEl).length - normalizeGreekLetters(b.wordEl).length,
    );
    selected = selectProgressiveSlice(
      sortedByDifficulty,
      Math.min(roundCount, sortedByDifficulty.length),
      level,
      seed,
    ).sort((a, b) => normalizeGreekLetters(a.wordEl).length - normalizeGreekLetters(b.wordEl).length);
  } else {
    selected = seededShuffle(pool, seed).slice(0, Math.min(roundCount, pool.length));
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
    const distractorPool = GREEK_ALPHABET_UPPER.filter((l) => !targetLetters.includes(l));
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

export interface AgoraMemoryCard {
  cardId: string;
  pairKey: GreekAudioId;
  word: VocabularyWord;
}

export function buildAgoraMemoryDeck(
  words: readonly VocabularyWord[],
  pairCount = 6,
  seed?: number,
  level?: MiniGameLevel,
): AgoraMemoryCard[] {
  const source = (words.length > 0 ? words : DEFAULT_VOCABULARY_WORDS).map((w) => ({
    ...w,
    imageUrl: w.imageUrl ?? WORD_IMAGE_MAP[w.id] ?? null,
  }));

  const isColorOrShapeTheme =
    source.length > 0 && source.every((w) => isColorWordId(w.id) || isShapeWordId(w.id));
  const illustrated = source.filter((w) => Boolean(w.imageUrl));
  const distinctIllustrated = new Set(illustrated.map((w) => w.imageUrl)).size;
  // For colour/shape themes, keep all themed words (they use paint splatter / shape SVG visuals).
  const pool = !isColorOrShapeTheme && distinctIllustrated >= pairCount ? illustrated : source;

  // Deduplicate by imageUrl when present (so shared cover photos appear once),
  // or by word.id for colour/shape/emoji cards.
  const deduplicate = (items: readonly VocabularyWord[]): VocabularyWord[] => {
    const seenVisualKeys = new Set<string>();
    const out: VocabularyWord[] = [];
    for (const item of items) {
      const visualKey =
        isColorWordId(item.id) || isShapeWordId(item.id) ? item.id : (item.imageUrl ?? item.id);
      if (seenVisualKeys.has(visualKey)) continue;
      seenVisualKeys.add(visualKey);
      out.push(item);
    }
    return out;
  };

  let visuallyDistinct: VocabularyWord[];

  if (level !== undefined) {
    const uniquePool = deduplicate(pool);
    const colorsInPool = uniquePool
      .filter((w) => isColorWordId(w.id))
      .sort((a, b) => getWordDifficultyScore(a) - getWordDifficultyScore(b));
    const shapesInPool = uniquePool
      .filter((w) => isShapeWordId(w.id))
      .sort((a, b) => getWordDifficultyScore(a) - getWordDifficultyScore(b));

    // If this is a mixed Colours & Shapes deck, balance both colours and shapes per level!
    if (colorsInPool.length >= 2 && shapesInPool.length >= 2) {
      const half = Math.floor(pairCount / 2);
      const pickedColors = selectProgressiveSlice(colorsInPool, half, level, seed);
      const pickedShapes = selectProgressiveSlice(
        shapesInPool,
        pairCount - pickedColors.length,
        level,
        seed !== undefined ? seed + 29 : undefined,
      );
      visuallyDistinct = [...pickedColors, ...pickedShapes];
    } else {
      const sorted = [...uniquePool].sort(
        (a, b) => getWordDifficultyScore(a) - getWordDifficultyScore(b),
      );
      visuallyDistinct = selectProgressiveSlice(
        sorted,
        Math.min(pairCount, sorted.length),
        level,
        seed,
      );
    }
  } else {
    visuallyDistinct = deduplicate(seededShuffle(pool, seed)).slice(0, pairCount);
  }

  const cards: AgoraMemoryCard[] = visuallyDistinct.flatMap((word) => [
    { cardId: `${word.id}-a`, pairKey: word.id, word },
    { cardId: `${word.id}-b`, pairKey: word.id, word },
  ]);

  return seededShuffle(cards, seed !== undefined ? seed + 137 : undefined);
}

export function calculateMiniGameStars(
  accuracy: number,
  hintsUsed: number,
): { stars: 1 | 2 | 3; score: number } {
  const clampedAcc = Math.max(0, Math.min(1, accuracy));
  const penalty = Math.min(0.25, hintsUsed * 0.05);
  const score = Math.max(10, Math.min(100, Math.round((clampedAcc - penalty * 0.5) * 100)));

  if (clampedAcc >= 0.85 && hintsUsed <= 1) {
    return { stars: 3, score };
  }
  if (clampedAcc >= 0.6) {
    return { stars: 2, score };
  }
  return { stars: 1, score };
}
