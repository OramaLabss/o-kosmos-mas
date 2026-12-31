import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../greekAudioCatalog';
import type { VocabularyWord } from '../types';

function makeWord(
  id: string,
  wordEl: string,
  wordEn: string,
  imageUrl: string | null = `/img/${id}.png`,
): VocabularyWord {
  return {
    id: id as GreekAudioId,
    wordEl,
    wordEn,
    phonetic: wordEn.toLowerCase(),
    category: 'word',
    audioUrlEl: `/audio/${id}.mp3`,
    imageUrl,
  };
}

const {
  mockDefaultWords,
  mockWordImageMap,
  mockNormalizeGreekLetters,
  mockSeededShuffle,
  mockSelectProgressiveSlice,
  mockBuildAgoraMemoryDeck,
} = vi.hoisted(() => {
  const greekSamples = [
    'ΓΑΤΑ',
    'ΣΚΥΛΟΣ',
    'ΔΕΛΦΙΝΙ',
    'ΦΕΓΓΑΡΙ',
    'ΠΕΛΕΚΑΝΟΣ',
    'ΘΑΛΑΣΣΑ',
    'ΗΛΙΟΣ',
    'ΑΛΕΠΟΥ',
    'ΛΑΓΟΣ',
    'ΨΑΡΙ',
    'ΣΠΙΤΙ',
    'ΔΕΝΤΡΟ',
    'ΑΣΤΕΡΙ',
    'ΚΑΡΑΒΙ',
    'ΜΗΛΟ',
    'ΚΟΥΚΟΥΒΑΓΙΑ',
  ];
  const defaultWords: VocabularyWord[] = greekSamples.map((wordEl, i) => ({
    id: `word_def_${i}` as GreekAudioId,
    wordEl,
    wordEn: `Def ${i}`,
    phonetic: `def ${i}`,
    category: 'word',
    audioUrlEl: `/audio/def-${i}.mp3`,
    imageUrl: `/img/def-${i}.png`,
  }));
  const normalizeGreekLetters = (word: string): string =>
    word
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^α-ως]/g, '')
      .replace(/([α-ω])σ$/g, '$1ς');
  const seededShuffle = <T,>(items: readonly T[], seed?: number): T[] => {
    const arr = [...items];
    let s = seed ?? 17;
    for (let i = arr.length - 1; i > 0; i -= 1) {
      s = (s * 1664525 + 1013904223) % 4294967296;
      const j = Math.floor((s / 4294967296) * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  const selectProgressiveSlice = <T,>(
    sortedAsc: readonly T[],
    count: number,
    level: 1 | 2 | 3,
  ): T[] => {
    if (count <= 0) return [];
    if (level === 1) return sortedAsc.slice(0, count);
    if (level === 3) return sortedAsc.slice(Math.max(0, sortedAsc.length - count));
    const start = Math.max(0, Math.floor((sortedAsc.length - count) / 2));
    return sortedAsc.slice(start, start + count);
  };
  return {
    mockDefaultWords: defaultWords,
    mockWordImageMap: { word_mapped: '/img/mapped.png' } as Record<string, string>,
    mockNormalizeGreekLetters: normalizeGreekLetters,
    mockSeededShuffle: seededShuffle,
    mockSelectProgressiveSlice: selectProgressiveSlice,
    mockBuildAgoraMemoryDeck: vi.fn<() => unknown[]>(() => []),
  };
});

vi.mock('../memoryPairsEngine', () => ({
  buildAgoraMemoryDeck: () => mockBuildAgoraMemoryDeck(),
  COLOR_WORD_DIFFICULTY_ORDER: ['word_mple'],
  DEFAULT_VOCABULARY_WORDS: mockDefaultWords,
  getLetterBuilderDifficultyScore: (w: VocabularyWord) => mockNormalizeGreekLetters(w.wordEl).length,
  getWordDifficultyScore: (w: VocabularyWord) => mockNormalizeGreekLetters(w.wordEl).length,
  isColorWordId: (id: string) => id === 'word_mple',
  isShapeWordId: (id: string) => id === 'word_kyklos',
  MINI_GAME_LEVEL_META: {
    1: { level: 1, labelEl: 'L1', labelEn: 'L1', shortEl: '1', shortEn: '1', memoryPairs: 4 },
    2: { level: 2, labelEl: 'L2', labelEn: 'L2', shortEl: '2', shortEn: '2', memoryPairs: 6 },
    3: { level: 3, labelEl: 'L3', labelEn: 'L3', shortEl: '3', shortEn: '3', memoryPairs: 8 },
  },
  normalizeGreekLetters: mockNormalizeGreekLetters,
  seededShuffle: mockSeededShuffle,
  selectProgressiveSlice: mockSelectProgressiveSlice,
  SHAPE_WORD_DIFFICULTY_ORDER: ['word_kyklos'],
  WORD_IMAGE_MAP: mockWordImageMap,
}));

import {
  buildAgoraMemoryDeck,
  buildLetterBuilderRounds,
  buildListenMatchRounds,
  calculateMiniGameStars,
} from '../miniGamesEngine';

describe('miniGamesEngine', () => {
  beforeEach(() => {
    mockBuildAgoraMemoryDeck.mockClear();
  });

  it('re-exports buildAgoraMemoryDeck from memoryPairsEngine', () => {
    expect(buildAgoraMemoryDeck).toBeDefined();
  });

  describe('buildListenMatchRounds', () => {
    it('falls back to default illustrated catalog when words is empty', () => {
      const rounds = buildListenMatchRounds([], 5, 42);
      expect(rounds).toHaveLength(5);
      const targets = new Set<string>();
      for (const round of rounds) {
        targets.add(round.target.id);
        expect(round.choices).toHaveLength(3);
        expect(round.choices.some((c) => c.id === round.target.id)).toBe(true);
      }
      expect(targets.size).toBe(5);
    });

    it('uses non-illustrated themed words when subset has >= 3 distinct visual keys', () => {
      const themed: VocabularyWord[] = [
        makeWord('word_t1', 'ΜΠΛΕ', 'Blue', null),
        makeWord('word_t2', 'ΡΟΖ', 'Pink', null),
        makeWord('word_t3', 'ΜΩΒ', 'Purple', null),
        makeWord('word_t4', 'ΓΚΡΙ', 'Grey', null),
      ];
      const rounds = buildListenMatchRounds(themed, 3, 10);
      expect(rounds).toHaveLength(3);
      for (const r of rounds) {
        expect(themed.some((w) => w.id === r.target.id)).toBe(true);
        expect(r.choices).toHaveLength(3);
      }
    });

    it('falls back to default illustrated pool when fewer than 3 distinct visual keys exist', () => {
      const tiny = [
        makeWord('word_a', 'ΕΝΑ', 'One', '/img/shared.png'),
        makeWord('word_b', 'ΔΥΟ', 'Two', '/img/shared.png'),
      ];
      const rounds = buildListenMatchRounds(tiny, 3, 5);
      expect(rounds).toHaveLength(3);
      expect(rounds.every((r) => r.target.id.startsWith('word_def_'))).toBe(true);
    });

    it('prefers illustrated words and deduplicates shared imageUrls across choices', () => {
      const mixed: VocabularyWord[] = [
        ...mockDefaultWords.slice(0, 12),
        makeWord('word_dup', 'ΔΙΠΛΟ', 'Dup', '/img/def-0.png'),
        makeWord('word_noimg', 'ΧΩΡΙΣ', 'NoImg', null),
        makeWord('word_mapped', 'ΧΑΡΤΗΣ', 'Mapped', null),
      ];
      const rounds = buildListenMatchRounds(mixed, 4);
      expect(rounds).toHaveLength(4);
      for (const r of rounds) {
        const imgs = new Set(r.choices.map((c) => c.imageUrl));
        expect(imgs.size).toBe(3);
      }
    });

    it('returns empty array when roundCount is 0 or negative', () => {
      expect(buildListenMatchRounds(mockDefaultWords, 0, 1)).toEqual([]);
      expect(buildListenMatchRounds(mockDefaultWords, -3, 1)).toEqual([]);
    });
  });

  describe('buildLetterBuilderRounds', () => {
    it('builds rounds without level filter, including distractor scaling for <= 5 vs > 5 letters', () => {
      const words = [
        makeWord('word_short', 'ΓΑΤΑ', 'Cat', null), // 4 letters -> 3 distractors
        makeWord('word_long', 'ΘΑΛΑΣΣΑ', 'Sea', null), // 7 letters -> 2 distractors
        makeWord('word_mapped', 'ΣΠΙΤΙ', 'House', null), // mapped imageUrl
      ];
      const rounds = buildLetterBuilderRounds(words, 3, 99);
      expect(rounds).toHaveLength(3);

      const shortRound = rounds.find((r) => r.word.id === 'word_short')!;
      const longRound = rounds.find((r) => r.word.id === 'word_long')!;
      const mappedRound = rounds.find((r) => r.word.id === 'word_mapped')!;

      expect(shortRound.tiles).toHaveLength(4 + 3);
      expect(longRound.tiles).toHaveLength(7 + 2);
      expect(mappedRound.word.imageUrl).toBe('/img/mapped.png');
    });

    it('falls back to default pool when words is empty or only contains multi-word/too-short entries', () => {
      const emptyRounds = buildLetterBuilderRounds([], 4);
      expect(emptyRounds).toHaveLength(4);

      const invalidOnly = [
        makeWord('word_sp', 'ΔΥΟ ΛΕΞΕΙΣ', 'Two words', null),
        makeWord('word_tiny', 'ΑΒ', 'Tiny', null),
        makeWord('word_huge', 'ΑΒΓΔΕΖΗΘΙΚΛΜΝ', 'Huge', null),
      ];
      const fallback = buildLetterBuilderRounds(invalidOnly, 3, 7, 1);
      expect(fallback).toHaveLength(3);
      expect(fallback.every((r) => r.word.id.startsWith('word_def_'))).toBe(true);
    });

    it('applies distractor counts for levels 1, 2, and 3 (including length >= 8)', () => {
      const pool = [
        makeWord('word_3', 'ΕΝΑ', 'One', null),
        makeWord('word_5', 'ΗΛΙΟΣ', 'Sun', null),
        makeWord('word_8', 'ΠΕΛΑΓΟΣΑ', 'Sea8', null),
        makeWord('word_10', 'ΚΟΥΚΟΥΒΑΓΙ', 'Owl10', null),
      ];

      const l1 = buildLetterBuilderRounds(pool, 4, 1, 1);
      for (const r of l1) {
        expect(r.tiles.length).toBe(r.targetLetters.length + 2);
      }

      const l2 = buildLetterBuilderRounds(pool, 4, 1, 2);
      for (const r of l2) {
        expect(r.tiles.length).toBe(r.targetLetters.length + 3);
      }

      const l3 = buildLetterBuilderRounds(pool, 4, 1, 3);
      const len8 = l3.find((r) => r.targetLetters.length >= 8)!;
      const lenShort = l3.find((r) => r.targetLetters.length < 8)!;
      expect(len8.tiles.length).toBe(len8.targetLetters.length + 3);
      expect(lenShort.tiles.length).toBe(lenShort.targetLetters.length + 4);
    });

    it('returns empty array when roundCount is 0 or negative', () => {
      expect(buildLetterBuilderRounds(mockDefaultWords, 0, 1, 1)).toEqual([]);
      expect(buildLetterBuilderRounds(mockDefaultWords, -2, 1)).toEqual([]);
    });

    it('normalizes diacritics to lowercase with final sigma and lowercase distractors', () => {
      const words = [makeWord('word_acc', 'Ήλιος', 'Sun', null)];
      const [round] = buildLetterBuilderRounds(words, 1, 5, 1);
      expect(round.targetLetters).toEqual(['η', 'λ', 'ι', 'ο', 'ς']);
      expect(round.tiles.every((t) => /^[α-ως]$/.test(t.letter))).toBe(true);
      expect(round.tiles.some((t) => t.letter === 'σ')).toBe(false);
    });
  });

  describe('calculateMiniGameStars', () => {
    it('awards 3 stars for >= 0.85 accuracy with <= 1 hint', () => {
      expect(calculateMiniGameStars(1, 0)).toEqual({ stars: 3, score: 100 });
      expect(calculateMiniGameStars(0.85, 1)).toEqual({ stars: 3, score: 83 });
    });

    it('awards 2 stars for >= 0.6 accuracy or >= 0.85 with > 1 hint', () => {
      expect(calculateMiniGameStars(0.9, 2)).toEqual({ stars: 2, score: 85 });
      expect(calculateMiniGameStars(0.6, 0)).toEqual({ stars: 2, score: 60 });
    });

    it('awards 1 star below 0.6 accuracy and clamps extremes and NaN/negative inputs', () => {
      expect(calculateMiniGameStars(0.4, 2)).toEqual({ stars: 1, score: 35 });
      expect(calculateMiniGameStars(0, 10)).toEqual({ stars: 1, score: 10 });
      expect(calculateMiniGameStars(2.5, -5)).toEqual({ stars: 3, score: 100 });
      expect(calculateMiniGameStars(-1, 0)).toEqual({ stars: 1, score: 10 });
      expect(calculateMiniGameStars(Number.NaN, Number.NaN)).toEqual({ stars: 1, score: 10 });
    });
  });
});
