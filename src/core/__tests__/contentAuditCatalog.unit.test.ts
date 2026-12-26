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

  it('uses cloudFables when non-empty and falls back to local fables when empty', () => {
    const baseline = buildContentAuditSnapshot({ cloudFables: [] });
    const defaultSnapshot = buildContentAuditSnapshot();
    expect(baseline.summary.totalStories).toBe(defaultSnapshot.summary.totalStories);

    const customFable = {
      id: 'custom-cloud-fable',
      title: 'Cloud Story',
      titleEl: 'Ιστορία Νέφους',
      imageSrc: '/images/cloud.webp',
      durationLabel: '4 min',
      moral: 'Kindness',
      moralEl: 'Καλοσύνη',
      featuredWordIds: [],
      hotspots: [],
      nodes: {},
    };
    const withCloud = buildContentAuditSnapshot({
      cloudFables: [customFable as unknown as Parameters<typeof buildContentAuditSnapshot>[0] extends { cloudFables?: readonly (infer T)[] } ? T : never],
    });
    expect(withCloud.summary.totalStories).toBe(1);
    expect(withCloud.stories[0].id).toBe('custom-cloud-fable');
    expect(withCloud.summary.totalFlags).toBe(
      withCloud.vocab.flatMap((v) => v.flags).length +
        withCloud.islandQuestSteps.flatMap((s) => s.flags).length +
        withCloud.alphabet.flatMap((a) => a.flags).length +
        withCloud.stories.flatMap((s) => s.flags).length +
        withCloud.villageItems.flatMap((v) => v.flags).length +
        withCloud.middleSchool.dialogues.flatMap((d) => d.flags).length +
        withCloud.gcse.vocabulary.flatMap((g) => g.flags).length,
    );
  });
});
