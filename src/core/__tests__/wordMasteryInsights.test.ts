import { describe, expect, it } from 'vitest';
import { GREEK_AUDIO_CATALOG } from '../greekAudioCatalog';
import {
  WORD_MASTERY_THEMES,
  buildWordMasterySummary,
  getWordMasteryTheme,
} from '../wordMasteryInsights';
import type { ChildLearningEventRecord } from '../../services/analyticsTracker';

function makeEvent(
  overrides: Partial<ChildLearningEventRecord> & {
    id: string;
    childId: string;
    targetId: string;
  },
): ChildLearningEventRecord {
  return {
    classroomId: null,
    eventType: 'word_tapped',
    createdAt: '2026-12-16T10:00:00.000Z',
    ...overrides,
  };
}

describe('wordMasteryInsights', () => {
  it('handles empty events gracefully and returns 6 foundational starter suggestions', () => {
    const summary = buildWordMasterySummary([]);

    expect(summary.totalInteractions).toBe(0);
    expect(summary.uniqueWordsPractised).toBe(0);
    expect(summary.totalCatalogWords).toBe(111);
    expect(summary.topPractisedWords).toEqual([]);
    expect(summary.suggestedNextWords).toHaveLength(6);

    for (const suggestion of summary.suggestedNextWords) {
      const entry = GREEK_AUDIO_CATALOG[suggestion.wordId];
      expect(entry, `Invalid suggested wordId ${suggestion.wordId}`).toBeDefined();
      expect(entry.category).toBe('word');
      expect(suggestion.greek).toBe(entry.el);
      expect(suggestion.english).toBe(entry.en);
    }

    const totalThemeWords = summary.themeProgress.reduce((sum, t) => sum + t.totalCount, 0);
    expect(totalThemeWords).toBe(summary.totalCatalogWords);
    expect(summary.themeProgress.every((t) => t.practisedCount === 0 && t.percent === 0)).toBe(
      true,
    );
  });

  it('accurately counts word_tapped, village_interaction, story_hotspot, and mini_game_round events while ignoring non-word targets', () => {
    const events: ChildLearningEventRecord[] = [
      makeEvent({
        id: '1',
        childId: 'child-1',
        eventType: 'word_tapped',
        targetId: 'word_spiti',
        createdAt: '2026-12-16T10:00:00.000Z',
      }),
      makeEvent({
        id: '2',
        childId: 'child-1',
        eventType: 'village_interaction',
        targetId: 'word_spiti',
        createdAt: '2026-12-16T10:05:00.000Z',
      }),
      makeEvent({
        id: '3',
        childId: 'child-1',
        eventType: 'story_hotspot',
        targetId: 'word_delfini',
        createdAt: '2026-12-16T10:02:00.000Z',
      }),
      makeEvent({
        id: '4',
        childId: 'child-1',
        eventType: 'mini_game_round',
        targetId: 'word_milo',
        createdAt: '2026-12-16T10:03:00.000Z',
      }),
      // Non-word targets that must be ignored
      makeEvent({
        id: '5',
        childId: 'child-1',
        eventType: 'story_chapter',
        targetId: 'story_tortoise_intro',
      }),
      makeEvent({
        id: '6',
        childId: 'child-1',
        eventType: 'island_step',
        targetId: 'ui_bravo',
      }),
      makeEvent({
        id: '7',
        childId: 'child-1',
        eventType: 'village_interaction',
        targetId: 'unknown_object_xyz',
      }),
    ];

    const summary = buildWordMasterySummary(events, 'child-1');

    expect(summary.totalInteractions).toBe(4);
    expect(summary.uniqueWordsPractised).toBe(3);
    expect(summary.topPractisedWords).toHaveLength(3);

    expect(summary.topPractisedWords[0]).toMatchObject({
      wordId: 'word_spiti',
      greek: GREEK_AUDIO_CATALOG.word_spiti.el,
      english: GREEK_AUDIO_CATALOG.word_spiti.en,
      count: 2,
      lastPractisedAt: '2026-12-16T10:05:00.000Z',
    });

    // Suggested next words must never include already-practised words
    const suggestedIds = new Set(summary.suggestedNextWords.map((w) => w.wordId));
    expect(suggestedIds.has('word_spiti')).toBe(false);
    expect(suggestedIds.has('word_delfini')).toBe(false);
    expect(suggestedIds.has('word_milo')).toBe(false);
    expect(summary.suggestedNextWords).toHaveLength(6);
  });

  it('filters accurately by childId vs class-wide aggregation', () => {
    const events: ChildLearningEventRecord[] = [
      makeEvent({ id: 'a1', childId: 'child-a', eventType: 'word_tapped', targetId: 'word_gata' }),
      makeEvent({
        id: 'a2',
        childId: 'child-a',
        eventType: 'village_interaction',
        targetId: 'word_paralia',
      }),
      makeEvent({
        id: 'b1',
        childId: 'child-b',
        eventType: 'story_hotspot',
        targetId: 'word_liontari',
      }),
      makeEvent({ id: 'b2', childId: 'child-b', eventType: 'word_tapped', targetId: 'word_gata' }),
      makeEvent({ id: 'b3', childId: 'child-b', eventType: 'word_tapped', targetId: 'word_gata' }),
    ];

    const childASummary = buildWordMasterySummary(events, 'child-a');
    expect(childASummary.totalInteractions).toBe(2);
    expect(childASummary.uniqueWordsPractised).toBe(2);

    const childBSummary = buildWordMasterySummary(events, 'child-b');
    expect(childBSummary.totalInteractions).toBe(3);
    expect(childBSummary.uniqueWordsPractised).toBe(2);
    expect(childBSummary.topPractisedWords[0].wordId).toBe('word_gata');
    expect(childBSummary.topPractisedWords[0].count).toBe(2);

    const classWideSummary = buildWordMasterySummary(events);
    expect(classWideSummary.totalInteractions).toBe(5);
    expect(classWideSummary.uniqueWordsPractised).toBe(3);
    expect(classWideSummary.topPractisedWords[0]).toMatchObject({
      wordId: 'word_gata',
      count: 3,
    });
  });

  it('ensures theme coverage sums match catalog totals and every catalog word maps to a valid theme', () => {
    const allWordEntries = Object.values(GREEK_AUDIO_CATALOG).filter(
      (entry) => entry.category === 'word',
    );
    expect(allWordEntries.length).toBe(111);

    const validThemeIds = new Set(WORD_MASTERY_THEMES.map((t) => t.id));
    for (const entry of allWordEntries) {
      expect(validThemeIds.has(getWordMasteryTheme(entry.id))).toBe(true);
    }

    // Practise 10 distinct words and verify theme sums + top 8 cap
    const sampleWords = allWordEntries.slice(0, 10);
    const events: ChildLearningEventRecord[] = sampleWords.map((entry, idx) =>
      makeEvent({
        id: `ev-${idx}`,
        childId: 'child-1',
        eventType: idx % 2 === 0 ? 'word_tapped' : 'village_interaction',
        targetId: entry.id,
        createdAt: `2026-12-16T10:${String(idx).padStart(2, '0')}:00.000Z`,
      }),
    );

    const summary = buildWordMasterySummary(events, 'child-1');
    const sumThemeTotals = summary.themeProgress.reduce((acc, t) => acc + t.totalCount, 0);
    const sumThemePractised = summary.themeProgress.reduce((acc, t) => acc + t.practisedCount, 0);

    expect(sumThemeTotals).toBe(summary.totalCatalogWords);
    expect(sumThemePractised).toBe(summary.uniqueWordsPractised);
    expect(summary.uniqueWordsPractised).toBe(10);
    expect(summary.topPractisedWords).toHaveLength(8);

    for (const item of summary.topPractisedWords) {
      expect(GREEK_AUDIO_CATALOG[item.wordId]).toBeDefined();
      expect(GREEK_AUDIO_CATALOG[item.wordId].category).toBe('word');
    }
  });
});
