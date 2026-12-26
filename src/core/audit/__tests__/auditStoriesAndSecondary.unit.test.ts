import { describe, expect, it, vi } from 'vitest';

const mockLocalFable = vi.hoisted(() => ({
  id: 'fable-1',
  titleEl: 'Η Χελώνα',
  title: 'The Tortoise',
  imageSrc: '/images/tortoise.webp',
  durationLabel: '10 min',
  moralEl: 'Υπομονή',
  moral: 'Patience',
  featuredWordIds: ['word_chelona'],
  hotspots: [
    { id: 'hs-1', wordId: 'word_chelona', xPct: 30, yPct: 40 },
    { id: 'hs-missing', wordId: 'word_missing', xPct: 60, yPct: 70 },
  ],
  nodes: {
    second: {
      nodeKey: 'second',
      chapterNumber: 2,
      sortOrder: 2,
      chapterTitleEl: 'Κεφ 2',
      chapterTitleEn: 'Ch 2',
      textEl: 'Δεύτερο',
      textEn: 'Second',
      audioId: 'story_second',
      choices: [{ id: 'c1', labelEl: 'Ναι', label: 'Yes', nextNodeKey: 'end' }],
    },
    first: {
      nodeKey: 'first',
      chapterNumber: 1,
      sortOrder: 1,
      textEl: 'Πρώτο',
      textEn: 'First',
      audioId: 'story_first',
    },
  },
}));

const mockGcseVocab = vi.hoisted(() => [
  { id: 'g1', themeId: 'theme-1', greek: 'σπίτι', english: 'house' },
  { id: 'g2', themeId: 'theme-1', greek: '  ΣΠΊΤΙ ', english: 'home' },
  { id: 'g3', themeId: 'theme-1', greek: 'οικία', english: 'House ' },
  { id: 'g4', themeId: 'theme-2', greek: 'σπίτι', english: 'house' },
]);

const mockCatalog = vi.hoisted<Record<string, { el: string; en: string }>>(() => ({
  word_chelona: { el: 'χελώνα', en: 'tortoise' },
  word_milo: { el: 'μήλο', en: 'apple' },
}));

const mockDialogues = vi.hoisted(() => [
  {
    id: 'd-ok',
    options: [
      { textEl: 'Γεια', textEn: 'Hi', correct: true },
      { textEl: 'Νύχτα', textEn: 'Night', correct: false },
    ],
  },
  {
    id: 'd-zero',
    options: [{ textEl: 'Λάθος', textEn: 'Wrong', correct: false }],
  },
  {
    id: 'd-two',
    options: [
      { textEl: 'Α', textEn: 'A', correct: true },
      { textEl: 'Β', textEn: 'B', correct: true },
    ],
  },
]);

const mockZones = vi.hoisted(() => [
  { id: 'agora', labelEn: 'Market', labelEl: 'Αγορά' },
]);

const mockVillageItems = vi.hoisted(() => [
  { wordId: 'word_milo', zoneId: 'agora', emoji: '🍎', hintEl: 'hEl', hintEn: 'hEn' },
  { wordId: 'word_missing', zoneId: 'ghost_zone', emoji: '❓', hintEl: 'hEl2', hintEn: 'hEn2' },
]);

vi.mock('../../aesopFablesData', () => ({
  AESOP_FABLES: [mockLocalFable],
}));
vi.mock('../../gcseCurriculum', () => ({
  GCSE_VOCABULARY: mockGcseVocab,
}));
vi.mock('../../greekAudioCatalog', () => ({
  GREEK_AUDIO_CATALOG: mockCatalog,
}));
vi.mock('../../middleSchoolCurriculum', () => ({
  MS_DIALOGUE_ITEMS: mockDialogues,
}));
vi.mock('../../villageScavengerHunt', () => ({
  VILLAGE_DISCOVERY_ITEMS: mockVillageItems,
  VILLAGE_ZONES: mockZones,
}));

import {
  buildDialogueAudits,
  buildGcseVocabAudits,
  buildStoryAudits,
  buildVillageAudits,
} from '../auditStoriesAndSecondary';
import type { AesopFable } from '../../types';
import type { VocabAuditItem } from '../types';

describe('auditStoriesAndSecondary', () => {
  it('audits stories with exact reference, title/image drift, missing hotspots, and missing optional fields', () => {
    const exactCopy = mockLocalFable as unknown as AesopFable;
    const drifted = {
      ...mockLocalFable,
      title: 'Tortoise Renamed',
      imageSrc: '/images/tortoise-new.webp',
    } as unknown as AesopFable;
    const sameContentDifferentRef = {
      ...mockLocalFable,
    } as unknown as AesopFable;
    const cloudOnlyMinimal = {
      id: 'fable-cloud',
      titleEl: 'Νέο',
      title: 'New',
      imageSrc: '/images/new.webp',
      durationLabel: '5 min',
      moralEl: 'Μόραλ',
      moral: 'Moral',
    } as unknown as AesopFable;

    const results = buildStoryAudits([exactCopy, drifted, sameContentDifferentRef, cloudOnlyMinimal]);
    expect(results).toHaveLength(4);

    // Exact ref: missing hotspot flagged, no drift, nodes sorted by sortOrder
    expect(results[0].flags.map((f) => f.code)).toEqual(['missing_hotspot_word']);
    expect(results[0].hotspots[0]).toMatchObject({ wordEl: 'χελώνα', wordEn: 'tortoise' });
    expect(results[0].hotspots[1]).toMatchObject({ wordEl: 'word_missing', wordEn: 'Unknown' });
    expect(results[0].nodes.map((n) => n.nodeKey)).toEqual(['first', 'second']);
    expect(results[0].nodes[0].choices).toEqual([]);
    expect(results[0].nodes[1].choices).toEqual([
      { id: 'c1', labelEl: 'Ναι', labelEn: 'Yes', nextNodeKey: 'end' },
    ]);

    // Drifted copy: 2 drift flags (title + image) + 1 missing hotspot
    expect(results[1].flags.map((f) => f.code)).toEqual([
      'db_code_drift',
      'db_code_drift',
      'missing_hotspot_word',
    ]);

    // Different ref, identical title/titleEl/imageSrc: no drift flags
    expect(results[2].flags.map((f) => f.code)).toEqual(['missing_hotspot_word']);

    // Cloud-only minimal story without hotspots/nodes/featuredWordIds
    expect(results[3].featuredWordIds).toEqual([]);
    expect(results[3].hotspots).toEqual([]);
    expect(results[3].nodes).toEqual([]);
    expect(results[3].flags).toEqual([]);
  });

  it('audits village discovery items for missing audio, missing vocab image, and unknown zone', () => {
    const vocab = [{ id: 'word_milo', imageUrl: '/images/milo.webp' }] as VocabAuditItem[];
    const items = buildVillageAudits(vocab);
    expect(items).toHaveLength(2);

    expect(items[0]).toMatchObject({
      wordId: 'word_milo',
      wordEl: 'μήλο',
      wordEn: 'apple',
      zoneLabelEn: 'Market',
      zoneLabelEl: 'Αγορά',
      imageUrl: '/images/milo.webp',
      flags: [],
    });

    expect(items[1]).toMatchObject({
      wordId: 'word_missing',
      wordEl: 'word_missing',
      wordEn: 'Unknown',
      zoneLabelEn: 'ghost_zone',
      zoneLabelEl: 'ghost_zone',
      imageUrl: null,
    });
    expect(items[1].flags.map((f) => f.code)).toEqual(['missing_audio']);
  });

  it('audits middle school dialogues for invalid correct option counts', () => {
    const results = buildDialogueAudits();
    expect(results).toHaveLength(3);
    expect(results[0].flags).toEqual([]);
    expect(results[1].flags.map((f) => f.code)).toEqual(['invalid_answer_count']);
    expect(results[1].flags[0].message).toContain('found 0');
    expect(results[2].flags.map((f) => f.code)).toEqual(['invalid_answer_count']);
    expect(results[2].flags[0].message).toContain('found 2');
  });

  it('audits GCSE vocabulary for duplicate Greek/English terms within the same theme only', () => {
    const results = buildGcseVocabAudits();
    expect(results).toHaveLength(4);

    // g1 duplicates Greek with g2 and English with g3
    expect(results[0].flags).toHaveLength(2);
    expect(results[0].flags.every((f) => f.code === 'duplicate_theme_translation')).toBe(true);

    // g2 duplicates Greek only
    expect(results[1].flags).toHaveLength(1);
    expect(results[1].flags[0].message).toContain('Duplicate Greek');

    // g3 duplicates English only
    expect(results[2].flags).toHaveLength(1);
    expect(results[2].flags[0].message).toContain('Duplicate English');

    // g4 is in theme-2 -> no duplicates
    expect(results[3].flags).toEqual([]);
  });
});
