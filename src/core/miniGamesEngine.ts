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
  word_chelona: '/images/mythiko/fable_tortoise_hare.jpg',
  word_lagos: '/images/mythiko/fable_tortoise_hare.jpg',
  word_liontari: '/images/mythiko/fable_lion_mouse.jpg',
  word_pontiki: '/images/mythiko/fable_lion_mouse.jpg',
  word_alepou: '/images/mythiko/fable_fox_grapes.jpg',
  word_stafylia: '/images/mythiko/fable_fox_grapes.jpg',
  word_myrmigki: '/images/mythiko/fable_ant_grasshopper.jpg',
  word_tzitzikas: '/images/mythiko/fable_ant_grasshopper.jpg',
  word_karavi: '/images/mythiko/map_harbor_town.jpg',
  word_thalassa: '/images/mythiko/card_odyssey_map.jpg',
  word_spiti: '/images/mythiko/card_open_world.jpg',
  word_amforeas: '/images/mythiko/map_treasure_chest.jpg',
  word_stefani: '/images/mythiko/temple_crest.png',
  word_feggari: '/images/mythiko/card_story_time.jpg',
  word_asteri: '/images/mythiko/card_mini_games.jpg',
  word_elia: '/images/mythiko/scene_hills_left.png',
  word_ilios: '/images/mythiko/scene_santorini_corner.png',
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
  const pool = words.filter((w) => Boolean(w.imageUrl || WORD_IMAGE_MAP[w.id]));
  const usable = pool.length >= 4 ? pool : DEFAULT_VOCABULARY_WORDS.filter((w) => Boolean(w.imageUrl));
  const shuffledTargets = seededShuffle(usable, seed).slice(0, Math.min(roundCount, usable.length));

  return shuffledTargets.map((target, idx) => {
    const distractors = seededShuffle(
      usable.filter((w) => w.id !== target.id && (w.imageUrl ?? WORD_IMAGE_MAP[w.id]) !== (target.imageUrl ?? WORD_IMAGE_MAP[target.id])),
      seed !== undefined ? seed + idx * 31 + 7 : undefined,
    ).slice(0, 2);

    const choices = seededShuffle(
      [target, ...distractors],
      seed !== undefined ? seed + idx * 53 + 11 : undefined,
    );

    return {
      roundIndex: idx,
      target: {
        ...target,
        imageUrl: target.imageUrl ?? WORD_IMAGE_MAP[target.id] ?? null,
      },
      choices: choices.map((c) => ({
        ...c,
        imageUrl: c.imageUrl ?? WORD_IMAGE_MAP[c.id] ?? null,
      })),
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
): LetterBuilderRound[] {
  const candidates = (words.length > 0 ? words : DEFAULT_VOCABULARY_WORDS).filter((w) => {
    const normalized = normalizeGreekLetters(w.wordEl);
    return !w.wordEl.includes(' ') && normalized.length >= 4 && normalized.length <= 8;
  });

  const selected = seededShuffle(candidates, seed).slice(0, Math.min(roundCount, candidates.length));

  return selected.map((word, idx) => {
    const targetLetters = Array.from(normalizeGreekLetters(word.wordEl));
    const distractorCount = targetLetters.length <= 5 ? 3 : 2;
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
): AgoraMemoryCard[] {
  const pool = (words.length > 0 ? words : DEFAULT_VOCABULARY_WORDS).filter(
    (w) => Boolean(w.imageUrl || WORD_IMAGE_MAP[w.id]),
  );

  // Deduplicate by imageUrl so every pair has a visually distinct illustration!
  const seenImages = new Set<string>();
  const visuallyDistinct: VocabularyWord[] = [];
  for (const item of seededShuffle(pool, seed)) {
    const img = item.imageUrl ?? WORD_IMAGE_MAP[item.id];
    if (!img || seenImages.has(img)) continue;
    seenImages.add(img);
    visuallyDistinct.push({ ...item, imageUrl: img });
    if (visuallyDistinct.length >= pairCount) break;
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
