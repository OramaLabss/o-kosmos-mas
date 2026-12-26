import { describe, expect, it, vi } from 'vitest';
import type { ChildLearningEventRecord } from '../../services/analyticsTracker';
import type { GreekAudioEntry, GreekAudioId } from '../greekAudioCatalog';

const mockCatalog = vi.hoisted(
  (): Record<string, GreekAudioEntry> => ({
    word_spiti: { id: 'word_spiti' as GreekAudioId, category: 'word', el: 'Σπίτι', en: 'House', phonetic: 'SPI-ti', src: '/a' },
    word_delfini: { id: 'word_delfini' as GreekAudioId, category: 'word', el: 'Δελφίνι', en: 'Dolphin', phonetic: 'del-FI-ni', src: '/b' },
    word_thalassa: { id: 'word_thalassa' as GreekAudioId, category: 'word', el: 'Θάλασσα', en: 'Sea', phonetic: 'THA-la-sa', src: '/c' },
    word_milo: { id: 'word_milo' as GreekAudioId, category: 'word', el: 'Μήλο', en: 'Apple', phonetic: 'MI-lo', src: '/d' },
    word_kalimera: { id: 'word_kalimera' as GreekAudioId, category: 'word', el: 'Καλημέρα', en: 'Good morning', phonetic: 'ka-li-ME-ra', src: '/e' },
    word_mple: { id: 'word_mple' as GreekAudioId, category: 'word', el: 'Μπλε', en: 'Blue', phonetic: 'ble', src: '/f' },
    word_ilios: { id: 'word_ilios' as GreekAudioId, category: 'word', el: 'Ήλιος', en: 'Sun', phonetic: 'I-li-os', src: '/g' },
    word_kipos: { id: 'word_kipos' as GreekAudioId, category: 'word', el: 'Κήπος', en: 'Garden', phonetic: 'KI-pos', src: '/h' },
    word_gata: { id: 'word_gata' as GreekAudioId, category: 'word', el: 'Γάτα', en: 'Cat', phonetic: 'GA-ta', src: '/i' },
    word_skilos: { id: 'word_skilos' as GreekAudioId, category: 'word', el: 'Σκύλος', en: 'Dog', phonetic: 'SKI-los', src: '/j' },
    word_nero: { id: 'word_nero' as GreekAudioId, category: 'word', el: 'Νερό', en: 'Water', phonetic: 'ne-RO', src: '/k' },
    word_extra_unmapped: { id: 'word_extra_unmapped' as GreekAudioId, category: 'word', el: 'Έξτρα', en: 'Extra', phonetic: 'EX-tra', src: '/l' },
    ui_bravo: { id: 'ui_bravo' as GreekAudioId, category: 'ui', el: 'Μπράβο', en: 'Bravo', src: '/ui' },
  }),
);

vi.mock('../greekAudioCatalog', () => ({
  GREEK_AUDIO_CATALOG: mockCatalog,
}));

import {
  WORD_MASTERY_THEMES,
  buildWordMasterySummary,
  getWordMasteryTheme,
} from '../wordMasteryInsights';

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
  it('maps known words to their themes and falls back unmapped/unknown words to story_nature', () => {
    expect(WORD_MASTERY_THEMES).toHaveLength(7);
    expect(getWordMasteryTheme('word_spiti')).toBe('home');
    expect(getWordMasteryTheme('word_delfini')).toBe('animals');
    expect(getWordMasteryTheme('word_milo')).toBe('food');
    expect(getWordMasteryTheme('word_mple')).toBe('colours');
    expect(getWordMasteryTheme('word_thalassa')).toBe('beach_garden');
    expect(getWordMasteryTheme('word_kalimera')).toBe('numbers_greetings');
    expect(getWordMasteryTheme('word_extra_unmapped' as GreekAudioId)).toBe('story_nature');
    expect(getWordMasteryTheme('nonexistent' as GreekAudioId)).toBe('story_nature');
  });

  it('handles empty events and returns 6 foundational suggestions in priority order', () => {
    const summary = buildWordMasterySummary([]);
    expect(summary.totalInteractions).toBe(0);
    expect(summary.uniqueWordsPractised).toBe(0);
    expect(summary.totalCatalogWords).toBe(12);
    expect(summary.topPractisedWords).toEqual([]);
    expect(summary.suggestedNextWords).toHaveLength(6);
    expect(summary.suggestedNextWords[0].wordId).toBe('word_spiti');
    expect(summary.themeProgress.every((t) => t.practisedCount === 0 && t.percent === 0)).toBe(true);
  });

  it('ignores non-word and unknown targetIds and handles malformed timestamps defensively', () => {
    const events: ChildLearningEventRecord[] = [
      makeEvent({ id: '1', childId: 'c1', targetId: 'word_spiti', createdAt: 'not-a-date' }),
      makeEvent({ id: '2', childId: 'c1', targetId: 'word_spiti', createdAt: '2026-12-16T12:00:00Z' }),
      makeEvent({ id: '3', childId: 'c1', targetId: 'word_spiti', createdAt: '2026-12-16T08:00:00Z' }),
      makeEvent({ id: '4', childId: 'c1', targetId: 'ui_bravo' }),
      makeEvent({ id: '5', childId: 'c1', targetId: 'unknown_xyz' }),
    ];

    const summary = buildWordMasterySummary(events, 'c1');
    expect(summary.totalInteractions).toBe(3);
    expect(summary.uniqueWordsPractised).toBe(1);
    expect(summary.topPractisedWords[0]).toMatchObject({
      wordId: 'word_spiti',
      count: 3,
      lastPractisedAt: '2026-12-16T12:00:00Z',
    });
  });

  it('sorts topPractisedWords by count, then recency, then id, and caps at 8', () => {
    const events: ChildLearningEventRecord[] = [
      // Tie count=2, word_gata more recent than word_delfini
      makeEvent({ id: '1', childId: 'c1', targetId: 'word_delfini', createdAt: '2026-12-16T09:00:00Z' }),
      makeEvent({ id: '2', childId: 'c1', targetId: 'word_delfini', createdAt: '2026-12-16T09:05:00Z' }),
      makeEvent({ id: '3', childId: 'c1', targetId: 'word_gata', createdAt: '2026-12-16T11:00:00Z' }),
      makeEvent({ id: '4', childId: 'c1', targetId: 'word_gata', createdAt: '2026-12-16T11:05:00Z' }),
      // Tie count=1 and identical timestamp -> sorted by wordId localeCompare
      makeEvent({ id: '5', childId: 'c1', targetId: 'word_skilos', createdAt: '2026-12-16T10:00:00Z' }),
      makeEvent({ id: '6', childId: 'c1', targetId: 'word_ilios', createdAt: '2026-12-16T10:00:00Z' }),
      makeEvent({ id: '7', childId: 'c1', targetId: 'word_kipos', createdAt: '2026-12-16T10:00:00Z' }),
      makeEvent({ id: '8', childId: 'c1', targetId: 'word_milo', createdAt: '2026-12-16T10:00:00Z' }),
      makeEvent({ id: '9', childId: 'c1', targetId: 'word_mple', createdAt: '2026-12-16T10:00:00Z' }),
      makeEvent({ id: '10', childId: 'c1', targetId: 'word_nero', createdAt: '2026-12-16T10:00:00Z' }),
      makeEvent({ id: '11', childId: 'c1', targetId: 'word_spiti', createdAt: '2026-12-16T10:00:00Z' }),
    ];

    const summary = buildWordMasterySummary(events);
    expect(summary.topPractisedWords).toHaveLength(8);
    expect(summary.topPractisedWords[0].wordId).toBe('word_gata');
    expect(summary.topPractisedWords[1].wordId).toBe('word_delfini');
    expect(summary.topPractisedWords[2].wordId).toBe('word_ilios');
  });

  it('fills remaining suggestions from non-foundational catalog words once foundational words are practised', () => {
    const foundationalInMock = [
      'word_spiti',
      'word_delfini',
      'word_thalassa',
      'word_milo',
      'word_kalimera',
      'word_mple',
      'word_ilios',
      'word_kipos',
      'word_gata',
      'word_skilos',
      'word_nero',
    ];
    const events = foundationalInMock.map((id, idx) =>
      makeEvent({ id: `f-${idx}`, childId: 'c1', targetId: id }),
    );

    const summary = buildWordMasterySummary(events, 'c1');
    expect(summary.suggestedNextWords.map((s) => s.wordId)).toEqual(['word_extra_unmapped']);
  });

  it('filters cleanly by childId and returns zero stats when child has no events', () => {
    const events = [makeEvent({ id: '1', childId: 'other', targetId: 'word_spiti' })];
    const summary = buildWordMasterySummary(events, 'missing-child');
    expect(summary.totalInteractions).toBe(0);
    expect(summary.uniqueWordsPractised).toBe(0);
  });
});
