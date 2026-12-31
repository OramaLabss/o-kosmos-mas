import { GREEK_AUDIO_CATALOG, type GreekAudioId } from './greekAudioCatalog';
import type { VocabularyWord } from './types';

/**
 * Agora Memory Pairs (Μνήμη της Αγοράς) Pool, Level Progression & Deck Builder
 * - Pure React-Native-compatible vocabulary catalog & memory pair generator.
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

/**
 * Normalizes a Greek word for lowercase letter-tile matching:
 * strips tonos/dialytika, lowercases, keeps only Greek letters (α–ω, ς),
 * and ensures trailing sigma uses final sigma (ς).
 */
export function normalizeGreekLetters(word: string): string {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^α-ως]/g, '')
    .replace(/([α-ω])σ$/g, '$1ς');
}

export function seededShuffle<T>(items: readonly T[], seed?: number): T[] {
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

const GREEK_DIGRAPH_RE = /(ου|αι|ει|οι|υι|αυ|ευ|μπ|ντ|γκ|γγ|τσ|τζ)/;
const GREEK_HOMOPHONE_VOWEL_RE = /[ηυω]/;

/**
 * Returns a pedagogical difficulty score for Greek Letter Builder:
 * - Level 1 (lowest score): phonetically transparent words without digraphs or η/υ/ω homophones.
 * - Level 2 (100+): words containing historical vowel homophones (η, υ, ω).
 * - Level 3 (200+): words containing Greek digraphs (ου, αι, ει, οι, μπ, ντ, γκ, τσ, τζ, αυ, ευ).
 */
export function getLetterBuilderDifficultyScore(word: VocabularyWord): number {
  const normalized = normalizeGreekLetters(word.wordEl);
  const len = normalized.length;
  if (GREEK_DIGRAPH_RE.test(normalized)) {
    return 200 + len;
  }
  if (GREEK_HOMOPHONE_VOWEL_RE.test(normalized)) {
    return 100 + len;
  }
  return len;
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

export function selectProgressiveSlice<T>(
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
    picked.push(
      ...seededShuffle(fallbackPool, seed !== undefined ? seed + 17 : undefined).slice(0, needed),
    );
  }
  return picked;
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
  const safePairCount = Number.isFinite(pairCount) ? Math.max(0, Math.floor(pairCount)) : 0;
  if (safePairCount === 0) return [];
  const source = (words.length > 0 ? words : DEFAULT_VOCABULARY_WORDS).map((w) => ({
    ...w,
    imageUrl: w.imageUrl ?? WORD_IMAGE_MAP[w.id] ?? null,
  }));

  const isColorOrShapeTheme =
    source.length > 0 && source.every((w) => isColorWordId(w.id) || isShapeWordId(w.id));
  const illustrated = source.filter((w) => Boolean(w.imageUrl));
  const distinctIllustrated = new Set(illustrated.map((w) => w.imageUrl)).size;
  // For colour/shape themes, keep all themed words (they use paint splatter / shape SVG visuals).
  const pool = !isColorOrShapeTheme && distinctIllustrated >= safePairCount ? illustrated : source;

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
      const half = Math.floor(safePairCount / 2);
      const pickedColors = selectProgressiveSlice(colorsInPool, half, level, seed);
      const pickedShapes = selectProgressiveSlice(
        shapesInPool,
        safePairCount - pickedColors.length,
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
        Math.min(safePairCount, sorted.length),
        level,
        seed,
      );
    }
  } else {
    visuallyDistinct = deduplicate(seededShuffle(pool, seed)).slice(0, safePairCount);
  }

  const cards: AgoraMemoryCard[] = visuallyDistinct.flatMap((word) => [
    { cardId: `${word.id}-a`, pairKey: word.id, word },
    { cardId: `${word.id}-b`, pairKey: word.id, word },
  ]);

  return seededShuffle(cards, seed !== undefined ? seed + 137 : undefined);
}
