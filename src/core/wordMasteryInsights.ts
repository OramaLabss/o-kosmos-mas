import {
  GREEK_AUDIO_CATALOG,
  type GreekAudioEntry,
  type GreekAudioId,
} from './greekAudioCatalog';
import type { ChildLearningEventRecord } from '../services/analyticsTracker';

export type WordMasteryThemeId =
  | 'home'
  | 'animals'
  | 'food'
  | 'colours'
  | 'beach_garden'
  | 'numbers_greetings'
  | 'story_nature';

export interface WordMasteryThemeDefinition {
  id: WordMasteryThemeId;
  labelEl: string;
  labelEn: string;
  emoji: string;
}

export interface WordMasteryThemeProgress extends WordMasteryThemeDefinition {
  practisedCount: number;
  totalCount: number;
  percent: number;
}

export interface PractisedWordStat {
  wordId: GreekAudioId;
  greek: string;
  english: string;
  phonetic?: string;
  count: number;
  lastPractisedAt: string;
}

export interface SuggestedWordItem {
  wordId: GreekAudioId;
  greek: string;
  english: string;
  phonetic?: string;
  themeId: WordMasteryThemeId;
}

export interface WordMasterySummary {
  totalInteractions: number;
  uniqueWordsPractised: number;
  totalCatalogWords: number;
  themeProgress: WordMasteryThemeProgress[];
  topPractisedWords: PractisedWordStat[];
  suggestedNextWords: SuggestedWordItem[];
}

export const WORD_MASTERY_THEMES: readonly WordMasteryThemeDefinition[] = [
  { id: 'home', labelEl: 'Σπίτι & Οικογένεια', labelEn: 'Home & Family', emoji: '🏠' },
  { id: 'animals', labelEl: 'Ζώα & Μύθοι', labelEn: 'Animals & Mythic', emoji: '🐬' },
  { id: 'food', labelEl: 'Φαγητό & Αγορά', labelEn: 'Food & Agora', emoji: '🍎' },
  { id: 'colours', labelEl: 'Χρώματα & Σχήματα', labelEn: 'Colours & Shapes', emoji: '🎨' },
  { id: 'beach_garden', labelEl: 'Παραλία & Κήπος', labelEn: 'Beach & Garden', emoji: '🏖️' },
  {
    id: 'numbers_greetings',
    labelEl: 'Αριθμοί & Χαιρετισμοί',
    labelEn: 'Numbers & Greetings',
    emoji: '👋',
  },
  { id: 'story_nature', labelEl: 'Φύση & Παραμύθια', labelEn: 'Nature & Fables', emoji: '✨' },
] as const;

const THEME_WORD_GROUPS: Record<WordMasteryThemeId, readonly GreekAudioId[]> = {
  home: [
    'word_spiti',
    'word_kanapes',
    'word_chali',
    'word_parathyro',
    'word_kouzina',
    'word_trapezi',
    'word_krevati',
    'word_ntoulapa',
    'word_grafeio',
    'word_ypologistis',
    'word_vivlio',
    'word_mama',
    'word_bampas',
    'word_giagia',
    'word_pappous',
    'word_aderfos',
    'word_aderfi',
  ],
  animals: [
    'word_delfini',
    'word_koukouvagia',
    'word_pigasos',
    'word_chelona',
    'word_lagos',
    'word_liontari',
    'word_pontiki',
    'word_alepou',
    'word_myrmigki',
    'word_tzitzikas',
    'word_skilos',
    'word_gata',
    'word_psari',
    'word_pouli',
    'word_alogo',
    'word_provato',
    'word_katsika',
    'word_petalouda',
    'word_koraki',
    'word_lykos',
  ],
  food: [
    'word_milo',
    'word_psomi',
    'word_nero',
    'word_gala',
    'word_meli',
    'word_portokali',
    'word_tyri',
    'word_karpouzi',
    'word_stafylia',
  ],
  colours: [
    'word_mple',
    'word_kokkino',
    'word_kitrino',
    'word_prasino',
    'word_aspro',
    'word_mavro',
    'word_portokali_xroma',
    'word_roz',
    'word_mov',
    'word_kafe',
    'word_gkri',
    'word_chryso',
    'word_kyklos',
    'word_trigono',
    'word_tetragono',
    'word_kardia',
    'word_orthogonio',
    'word_oval',
    'word_romvos',
    'word_pentagono',
    'word_exagono',
    'word_imikyklio',
    'word_trapezio',
  ],
  beach_garden: [
    'word_thalassa',
    'word_karavi',
    'word_paralia',
    'word_ammos',
    'word_omprela',
    'word_kastro',
    'word_kipos',
    'word_elia',
    'word_louloudi',
    'word_dentro',
  ],
  numbers_greetings: [
    'word_kalimera',
    'word_kalispera',
    'word_kalinichta',
    'word_efcharisto',
    'word_parakalo',
    'word_yia_sou',
    'word_alfa',
    'word_ena',
    'word_dyo',
    'word_tria',
    'word_tessera',
    'word_pente',
    'word_exi',
    'word_epta',
    'word_okto',
    'word_ennea',
    'word_deka',
  ],
  story_nature: [
    'word_ilios',
    'word_feggari',
    'word_asteri',
    'word_stefani',
    'word_amforeas',
    'word_vrochi',
    'word_anemos',
    'word_synnefo',
    'word_vouno',
    'word_chioni',
    'word_stamna',
    'word_petra',
    'word_voskos',
    'word_kambana',
    'word_chorio',
  ],
};

/**
 * Foundational starter words prioritized for "Try Next Together" suggestions
 * (home, animals, beach/garden, food, greetings).
 */
const FOUNDATIONAL_SUGGESTION_ORDER: readonly GreekAudioId[] = [
  'word_spiti',
  'word_delfini',
  'word_thalassa',
  'word_milo',
  'word_kalimera',
  'word_gata',
  'word_paralia',
  'word_nero',
  'word_krevati',
  'word_skilos',
  'word_kipos',
  'word_psomi',
  'word_mama',
  'word_koukouvagia',
  'word_ilios',
  'word_efcharisto',
  'word_mple',
  'word_ena',
];

const ALL_CATALOG_WORD_ENTRIES: readonly GreekAudioEntry[] = Object.values(
  GREEK_AUDIO_CATALOG,
).filter((entry) => entry.category === 'word');

const CATALOG_WORD_BY_ID: ReadonlyMap<string, GreekAudioEntry> = new Map(
  ALL_CATALOG_WORD_ENTRIES.map((entry) => [entry.id, entry]),
);

const WORD_TO_THEME: ReadonlyMap<GreekAudioId, WordMasteryThemeId> = (() => {
  const map = new Map<GreekAudioId, WordMasteryThemeId>();
  for (const theme of WORD_MASTERY_THEMES) {
    for (const wordId of THEME_WORD_GROUPS[theme.id]) {
      if (CATALOG_WORD_BY_ID.has(wordId)) {
        map.set(wordId, theme.id);
      }
    }
  }
  // Fallback: ensure any future catalog word is still counted in a theme
  for (const entry of ALL_CATALOG_WORD_ENTRIES) {
    if (!map.has(entry.id)) {
      map.set(entry.id, 'story_nature');
    }
  }
  return map;
})();

const WORDS_BY_THEME: ReadonlyMap<WordMasteryThemeId, readonly GreekAudioId[]> = (() => {
  const buckets = new Map<WordMasteryThemeId, GreekAudioId[]>();
  for (const theme of WORD_MASTERY_THEMES) {
    buckets.set(theme.id, []);
  }
  for (const entry of ALL_CATALOG_WORD_ENTRIES) {
    const themeId = WORD_TO_THEME.get(entry.id) ?? 'story_nature';
    buckets.get(themeId)!.push(entry.id);
  }
  return buckets;
})();

export function getWordMasteryTheme(wordId: GreekAudioId): WordMasteryThemeId {
  return WORD_TO_THEME.get(wordId) ?? 'story_nature';
}

function parseIsoMs(iso: string): number {
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Pure aggregation over `GREEK_AUDIO_CATALOG` (96 vocabulary words) and
 * `ChildLearningEventRecord[]`.
 *
 * Pass `childId` to compute an individual child's mastery, or omit it for
 * class-wide aggregation across all events.
 */
export function buildWordMasterySummary(
  events: readonly ChildLearningEventRecord[],
  childId?: string,
): WordMasterySummary {
  const filteredEvents = childId
    ? events.filter((evt) => evt.childId === childId)
    : events;

  let totalInteractions = 0;
  const wordStats = new Map<
    GreekAudioId,
    { count: number; lastPractisedAt: string; lastPractisedMs: number }
  >();

  for (const evt of filteredEvents) {
    const entry = CATALOG_WORD_BY_ID.get(evt.targetId);
    if (!entry) continue;

    totalInteractions += 1;
    const evtMs = parseIsoMs(evt.createdAt);
    const existing = wordStats.get(entry.id);
    if (existing) {
      existing.count += 1;
      if (evtMs >= existing.lastPractisedMs) {
        existing.lastPractisedAt = evt.createdAt;
        existing.lastPractisedMs = evtMs;
      }
    } else {
      wordStats.set(entry.id, {
        count: 1,
        lastPractisedAt: evt.createdAt,
        lastPractisedMs: evtMs,
      });
    }
  }

  const themeProgress: WordMasteryThemeProgress[] = WORD_MASTERY_THEMES.map((theme) => {
    const themeWords = WORDS_BY_THEME.get(theme.id) ?? [];
    let practisedCount = 0;
    for (const wordId of themeWords) {
      if (wordStats.has(wordId)) {
        practisedCount += 1;
      }
    }
    const totalCount = themeWords.length;
    const percent = totalCount > 0 ? Math.round((practisedCount / totalCount) * 100) : 0;
    return {
      ...theme,
      practisedCount,
      totalCount,
      percent,
    };
  });

  const topPractisedWords: PractisedWordStat[] = Array.from(wordStats.entries())
    .sort(([idA, a], [idB, b]) => {
      if (b.count !== a.count) return b.count - a.count;
      if (b.lastPractisedMs !== a.lastPractisedMs) {
        return b.lastPractisedMs - a.lastPractisedMs;
      }
      return idA.localeCompare(idB);
    })
    .slice(0, 8)
    .map(([wordId, stat]) => {
      const entry = GREEK_AUDIO_CATALOG[wordId];
      return {
        wordId,
        greek: entry.el,
        english: entry.en,
        phonetic: entry.phonetic,
        count: stat.count,
        lastPractisedAt: stat.lastPractisedAt,
      };
    });

  const suggestedNextWords: SuggestedWordItem[] = [];
  const addedSuggestions = new Set<GreekAudioId>();

  const pushSuggestionIfUnpractised = (wordId: GreekAudioId) => {
    if (suggestedNextWords.length >= 6) return;
    if (wordStats.has(wordId) || addedSuggestions.has(wordId)) return;
    const entry = CATALOG_WORD_BY_ID.get(wordId);
    if (!entry) return;
    addedSuggestions.add(wordId);
    suggestedNextWords.push({
      wordId: entry.id,
      greek: entry.el,
      english: entry.en,
      phonetic: entry.phonetic,
      themeId: getWordMasteryTheme(entry.id),
    });
  };

  for (const priorityId of FOUNDATIONAL_SUGGESTION_ORDER) {
    pushSuggestionIfUnpractised(priorityId);
  }
  for (const entry of ALL_CATALOG_WORD_ENTRIES) {
    if (suggestedNextWords.length >= 6) break;
    pushSuggestionIfUnpractised(entry.id);
  }

  return {
    totalInteractions,
    uniqueWordsPractised: wordStats.size,
    totalCatalogWords: ALL_CATALOG_WORD_ENTRIES.length,
    themeProgress,
    topPractisedWords,
    suggestedNextWords,
  };
}
