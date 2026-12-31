import { describe, expect, it, vi } from 'vitest';

const mockAlphabet = vi.hoisted(() => [
  {
    id: 'alpha',
    index: 0,
    upper: 'Α',
    lower: 'α',
    nameEl: 'Άλφα',
    nameEn: 'Alpha',
    phoneticHint: 'ah',
    audioPath: '/audio/alpha.mp3',
    guideStrokes: [[{ x: 0.2, y: 0.8 }, { x: 0.5, y: 0.2 }]],
    targetWords: [
      { wordEl: 'αστέρι', wordEn: 'star', emoji: '⭐', audioId: 'word_asteri' },
      { wordEl: 'γάτα', wordEn: 'cat', emoji: '🐱', audioId: 'word_missing_target' },
      { wordEl: 'αβγό', wordEn: 'egg', emoji: '🥚' },
    ],
    distractorWords: [
      { wordEl: 'μήλο', wordEn: 'apple', emoji: '🍎', audioId: 'word_milo' },
      { wordEl: 'άλογο', wordEn: 'horse', emoji: '🐴', audioId: 'word_no_vocab' },
      { wordEl: 'δέντρο', wordEn: 'tree', emoji: '🌳' },
    ],
    spotInWords: [
      { wordEl: 'θάλασσα', wordEn: 'sea', emoji: '🌊' },
      { wordEl: 'μήλο', wordEn: 'apple', emoji: '🍎' },
    ],
  },
]);

const mockCatalog = vi.hoisted<Record<string, { id: string; el: string; en: string; src: string }>>(
  () => ({
    word_asteri: { id: 'word_asteri', el: 'αστέρι', en: 'star', src: '/audio/asteri.mp3' },
    word_milo: { id: 'word_milo', el: 'μήλο', en: 'apple', src: '/audio/milo.mp3' },
    word_shared: { id: 'word_shared', el: 'γάτα', en: 'cat', src: '/audio/gata.mp3' },
    word_same: { id: 'word_same', el: 'ήλιος', en: 'sun', src: '/audio/ilios.mp3' },
    word_no_url: { id: 'word_no_url', el: 'νερό', en: 'water', src: '/audio/nero.mp3' },
    word_code_fallback_img: {
      id: 'word_code_fallback_img',
      el: 'δέντρο',
      en: 'tree',
      src: '/audio/dentro.mp3',
    },
  }),
);

const mockThemes = vi.hoisted(() => [
  { key: 'all', labelEn: 'All', wordIds: ['word_asteri'] },
  { key: 'empty', labelEn: 'Empty' },
  { key: 'sky', labelEn: 'Sky', wordIds: ['word_asteri', 'word_same'] },
  { key: 'magic', labelEn: 'Magic', wordIds: ['word_asteri'] },
]);

const mockQuests = vi.hoisted(() => ({
  'level-1': {
    levelId: 'level-1',
    themeKey: 'sky',
    wordIds: ['word_asteri'],
    steps: [
      {
        id: 'step-ok',
        promptEl: 'Βρες το αστέρι',
        promptEn: 'Find the star',
        hintEl: 'Στον ουρανό',
        hintEn: 'In the sky',
        audioId: 'word_asteri',
        options: [
          { el: 'αστέρι', en: 'star', emoji: '⭐', wordId: 'word_asteri', isCorrect: true },
          { el: 'μήλο', en: 'apple', emoji: '🍎', isCorrect: false },
        ],
      },
      {
        id: 'step-bad',
        promptEl: 'Λάθος βήμα',
        promptEn: 'Bad step',
        hintEl: 'Χιντ',
        hintEn: 'Hint',
        audioId: 'word_unknown',
        options: [
          { el: '  Μήλο ', en: 'apple', emoji: '🍎', wordId: 'word_milo', isCorrect: true },
          { el: 'μήλο', en: 'apple dup', emoji: '🍏', isCorrect: true },
        ],
      },
      {
        id: 'step-zero-correct',
        promptEl: 'Κανένα σωστό',
        promptEn: 'Zero correct',
        hintEl: 'Χιντ',
        hintEn: 'Hint',
        audioId: 'word_milo',
        options: [{ el: 'νερό', en: 'water', emoji: '💧', isCorrect: false }],
      },
    ],
  },
}));

const mockDefaultWords = vi.hoisted(() => [
  {
    id: 'word_asteri',
    wordEl: 'αστέρι',
    wordEn: 'star',
    phonetic: 'ah-STEH-ree',
    category: 'nature',
    audioUrlEl: '/audio/asteri.mp3',
    imageUrl: null,
  },
  {
    id: 'word_milo',
    wordEl: 'μήλο',
    wordEn: 'apple',
    category: 'food',
    audioUrlEl: '/audio/milo.mp3',
    imageUrl: '/images/shared.webp',
  },
  {
    id: 'word_shared',
    wordEl: 'γάτα',
    wordEn: 'cat',
    phonetic: 'GAH-tah',
    category: 'animals',
    audioUrlEl: '/audio/gata.mp3',
    imageUrl: '/images/shared.webp',
  },
  {
    id: 'word_same',
    wordEl: 'ήλιος',
    wordEn: 'sun',
    phonetic: 'EE-lyos',
    category: 'nature',
    audioUrlEl: '/audio/ilios.mp3',
    imageUrl: '/images/sun.webp',
  },
  {
    id: 'word_no_url',
    wordEl: 'νερό',
    wordEn: 'water',
    category: 'nature',
    audioUrlEl: '',
    imageUrl: null,
  },
  {
    id: 'word_code_fallback_img',
    wordEl: 'δέντρο',
    wordEn: 'tree',
    category: 'nature',
    audioUrlEl: '/audio/dentro.mp3',
    imageUrl: '/images/tree.webp',
  },
]);

const mockWordImageMap = vi.hoisted<Record<string, string>>(() => ({
  word_asteri: '/images/asteri.webp',
}));

const mockWordEmojiMap = vi.hoisted<Record<string, string>>(() => ({
  word_asteri: '⭐',
}));

const mockVillageItems = vi.hoisted(() => [
  { wordId: 'word_asteri', zoneId: 'bedroom', emoji: '⭐', hintEl: 'h', hintEn: 'h' },
]);

vi.mock('../../greekAlphabetCurriculum', () => ({
  GREEK_ALPHABET_CURRICULUM: mockAlphabet,
}));
vi.mock('../../greekAudioCatalog', () => ({
  GREEK_AUDIO_CATALOG: mockCatalog,
}));
vi.mock('../../islandQuests', () => ({
  ISLAND_QUESTS: mockQuests,
  VOCAB_THEMES: mockThemes,
  WORD_EMOJI_MAP: mockWordEmojiMap,
}));
vi.mock('../../miniGamesEngine', () => ({
  DEFAULT_VOCABULARY_WORDS: mockDefaultWords,
  WORD_IMAGE_MAP: mockWordImageMap,
  normalizeGreekLetters: (input: string) =>
    input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^α-ως]/g, '')
      .replace(/([α-ω])σ$/g, '$1ς'),
}));
vi.mock('../../villageScavengerHunt', () => ({
  VILLAGE_DISCOVERY_ITEMS: mockVillageItems,
}));

import {
  buildAlphabetAudits,
  buildIslandQuestAudits,
  buildUsageIndex,
  buildVocabAudits,
} from '../auditPrimary';
import type { AesopFable, VocabularyWord } from '../../types';

describe('auditPrimary', () => {
  it('builds a deduplicated usage index across mini-games, islands, alphabet, fables, and village', () => {
    const fables = [
      {
        id: 'f1',
        title: 'Star Tale',
        featuredWordIds: ['word_asteri', 'word_milo'],
        hotspots: [{ id: 'h1', wordId: 'word_asteri', xPct: 50, yPct: 50 }],
      },
      {
        id: 'f2',
        title: 'Minimal Tale',
      },
    ] as unknown as AesopFable[];

    const usage = buildUsageIndex(fables);
    const asteriUsage = Array.from(usage.get('word_asteri') ?? []);

    expect(asteriUsage).toContain('Mini-Games');
    expect(asteriUsage).toContain('Island (level-1)');
    expect(asteriUsage).toContain('Alphabet (Α)');
    expect(asteriUsage).toContain('Story (Star Tale)');
    expect(asteriUsage).toContain('Story Hotspot (Star Tale)');
    expect(asteriUsage).toContain('Village (bedroom)');
    expect(usage.get('word_milo')?.has('Alphabet (Α)')).toBe(true);
    expect(usage.get('word_milo')?.has('Story (Star Tale)')).toBe(true);
    expect(usage.has('undefined')).toBe(false);
  });

  it('audits vocab sources, shared/missing images, missing audio, themes, and db_code_drift', () => {
    const cloudVocab = [
      {
        id: 'word_asteri',
        wordEl: 'αστεράκι',
        wordEn: 'little star',
        phonetic: 'ah-steh-RAH-kee',
        category: 'nature',
        audioUrlEl: '/audio/asteri.mp3',
        imageUrl: '/images/asteri-cloud.webp',
      },
      {
        id: 'word_same',
        wordEl: 'ήλιος',
        wordEn: 'sun',
        phonetic: 'EE-lyos',
        category: 'nature',
        audioUrlEl: '/audio/ilios.mp3',
        imageUrl: '/images/sun.webp',
      },
      {
        id: 'word_code_fallback_img',
        wordEl: 'δέντρο',
        wordEn: 'tree',
        category: 'nature',
        audioUrlEl: '/audio/dentro.mp3',
        imageUrl: null,
      },
      {
        id: 'word_cloud_only',
        wordEl: 'σύννεφο',
        wordEn: 'cloud',
        category: 'sky',
        audioUrlEl: '/audio/cloud.mp3',
        imageUrl: null,
      },
    ] as unknown as VocabularyWord[];

    const usageIndex = new Map<string, Set<string>>([
      ['word_asteri', new Set(['Mini-Games'])],
    ]);

    const rows = buildVocabAudits(cloudVocab, usageIndex);
    const byId = new Map(rows.map((r) => [r.id, r]));

    // Drift on wordEl, wordEn, and imageUrl
    const asteri = byId.get('word_asteri')!;
    expect(asteri.source).toBe('cloud_and_code');
    expect(asteri.themeLabels).toEqual(['Sky', 'Magic']);
    expect(asteri.emoji).toBe('⭐');
    expect(asteri.audioId).toBe('word_asteri');
    expect(asteri.usedIn).toEqual(['Mini-Games']);
    expect(asteri.normalizedTiles).toEqual(['α', 'σ', 'τ', 'ε', 'ρ', 'α', 'κ', 'ι']);
    const asteriDrift = asteri.flags.find((f) => f.code === 'db_code_drift');
    expect(asteriDrift?.message).toContain('wordEl');
    expect(asteriDrift?.message).toContain('wordEn');
    expect(asteriDrift?.message).toContain('imageUrl');

    // Identical cloud & code row -> no drift flag
    const same = byId.get('word_same')!;
    expect(same.source).toBe('cloud_and_code');
    expect(same.flags).toEqual([]);

    // Cloud null imageUrl vs code imageUrl -> drift flagged AND fallback image kept
    const tree = byId.get('word_code_fallback_img')!;
    expect(tree.imageUrl).toBe('/images/tree.webp');
    expect(tree.flags.some((f) => f.code === 'db_code_drift')).toBe(true);
    expect(tree.flags.find((f) => f.code === 'db_code_drift')?.message).toContain('"null"');

    // Shared image across word_milo & word_shared
    const milo = byId.get('word_milo')!;
    expect(milo.source).toBe('code_only');
    expect(milo.phonetic).toBe('');
    expect(milo.emoji).toBe('✨');
    expect(milo.sharedImageWithIds).toEqual(['word_shared']);
    expect(milo.flags.some((f) => f.code === 'shared_image')).toBe(true);

    // Missing image & missing audio URL
    const noUrl = byId.get('word_no_url')!;
    expect(noUrl.imageUrl).toBeNull();
    expect(noUrl.flags.map((f) => f.code)).toEqual(['missing_image', 'missing_audio']);

    // Cloud-only missing catalog audio & image
    const cloudOnly = byId.get('word_cloud_only')!;
    expect(cloudOnly.source).toBe('cloud_only');
    expect(cloudOnly.audioId).toBeNull();
    expect(cloudOnly.usedIn).toEqual([]);
    expect(cloudOnly.flags.map((f) => f.code)).toEqual(['missing_image', 'missing_audio']);
  });

  it('audits island quest steps for invalid answer counts, duplicates, and missing audio', () => {
    const steps = buildIslandQuestAudits();
    expect(steps).toHaveLength(3);

    const ok = steps.find((s) => s.stepId === 'step-ok')!;
    expect(ok.flags).toEqual([]);

    const bad = steps.find((s) => s.stepId === 'step-bad')!;
    expect(bad.flags.map((f) => f.code)).toEqual([
      'invalid_answer_count',
      'duplicate_option',
      'missing_audio',
    ]);

    const zero = steps.find((s) => s.stepId === 'step-zero-correct')!;
    expect(zero.flags.map((f) => f.code)).toEqual(['invalid_answer_count']);
  });

  it('audits alphabet target, distractor, and spot-in-word mismatches and resolves vocab images', () => {
    const vocab = [
      {
        id: 'word_asteri',
        imageUrl: '/images/asteri.webp',
      },
      {
        id: 'word_milo',
        imageUrl: '/images/milo.webp',
      },
    ] as Parameters<typeof buildAlphabetAudits>[0];

    const [alpha] = buildAlphabetAudits(vocab);
    expect(alpha.id).toBe('alpha');
    expect(alpha.targetWords[0].imageUrl).toBe('/images/asteri.webp');
    expect(alpha.targetWords[1].imageUrl).toBeNull();
    expect(alpha.targetWords[2].imageUrl).toBeNull();
    expect(alpha.distractorWords[0].imageUrl).toBe('/images/milo.webp');
    expect(alpha.distractorWords[1].imageUrl).toBeNull();
    expect(alpha.distractorWords[2].imageUrl).toBeNull();

    const flagCodes = alpha.flags.map((f) => f.code);
    expect(flagCodes).toEqual([
      'letter_mismatch', // target γάτα
      'missing_audio', // target word_missing_target
      'letter_mismatch', // distractor άλογο
      'letter_mismatch', // spotInWord μήλο
    ]);
  });

  it('handles cloud row with undefined imageUrl differing from code null imageUrl without false drift', () => {
    const cloudVocab = [
      {
        id: 'word_asteri',
        wordEl: 'αστέρι',
        wordEn: 'star',
        category: 'nature',
        audioUrlEl: '/audio/asteri.mp3',
      },
      {
        id: 'word_shared',
        wordEl: 'γάτα',
        wordEn: 'cat',
        category: 'animals',
        audioUrlEl: '/audio/gata.mp3',
        imageUrl: undefined,
      },
    ] as unknown as VocabularyWord[];

    const rows = buildVocabAudits(cloudVocab, new Map());
    const asteri = rows.find((r) => r.id === 'word_asteri')!;
    expect(asteri.flags.some((f) => f.code === 'db_code_drift')).toBe(false);

    const shared = rows.find((r) => r.id === 'word_shared')!;
    expect(shared.flags.find((f) => f.code === 'db_code_drift')?.message).toContain('"null"');
  });
});
