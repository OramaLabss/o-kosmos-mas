import { describe, expect, it } from 'vitest';
import { buildContentAuditSnapshot } from '../contentAuditCatalog';
import { DEFAULT_VOCABULARY_WORDS } from '../miniGamesEngine';

describe('contentAuditCatalog', () => {
  it('aggregates all game datasets and flags shared images', () => {
    const snapshot = buildContentAuditSnapshot();

    expect(snapshot.summary.totalVocab).toBe(DEFAULT_VOCABULARY_WORDS.length);
    expect(snapshot.summary.totalAlphabetLetters).toBe(24);
    expect(snapshot.summary.totalStories).toBeGreaterThanOrEqual(4);
    expect(snapshot.summary.totalIslandSteps).toBeGreaterThan(0);
    expect(snapshot.summary.totalMiddleSchoolItems).toBeGreaterThan(0);
    expect(snapshot.summary.totalGcseItems).toBeGreaterThan(0);
    expect(snapshot.summary.totalVillageItems).toBeGreaterThan(0);
    expect(snapshot.scoringRules.length).toBeGreaterThanOrEqual(6);

    // Known shared image pair (word_chelona and word_lagos both use fable_tortoise_hare.webp)
    const chelona = snapshot.vocab.find((v) => v.id === 'word_chelona');
    expect(chelona).toBeDefined();
    expect(chelona?.sharedImageWithIds).toContain('word_lagos');
    expect(chelona?.flags.some((f) => f.code === 'shared_image')).toBe(true);
    expect(chelona?.normalizedTiles).toEqual(['Χ', 'Ε', 'Λ', 'Ω', 'Ν', 'Α']);
  });

  it('flags DB vs code drift when cloud vocabulary overrides differ from fallback', () => {
    const base = DEFAULT_VOCABULARY_WORDS[0];
    const snapshot = buildContentAuditSnapshot({
      cloudVocabularyWords: [
        {
          ...base,
          wordEn: `${base.wordEn} (DB Edited)`,
        },
      ],
    });

    const item = snapshot.vocab.find((v) => v.id === base.id);
    expect(item?.source).toBe('cloud_and_code');
    expect(item?.flags.some((f) => f.code === 'db_code_drift')).toBe(true);
    expect(snapshot.summary.vocabDbDrift).toBe(1);
  });
});
