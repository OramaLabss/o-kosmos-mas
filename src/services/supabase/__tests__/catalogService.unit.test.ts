import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';

interface QueryResponse {
  data: unknown;
  error: { message: string } | null;
}

const mocks = vi.hoisted(() => {
  const tableResponses: Record<string, QueryResponse> = {};
  const from = vi.fn<(table: string) => unknown>((table: string) => {
    const chain = {
      select: () => chain,
      eq: () => chain,
      order: () => Promise.resolve(tableResponses[table] ?? { data: [], error: null }),
    };
    return chain;
  });
  const client = { from };
  return {
    tableResponses,
    from,
    client,
    supabaseRef: { current: client as typeof client | null },
    resolveAudioIdFromUrl: vi.fn<
      (url: string | null | undefined, fallback: GreekAudioId) => GreekAudioId
    >((url, fallback) => (url === '/audio/el/custom.mp3' ? ('word_thalassa' as GreekAudioId) : fallback)),
  };
});

vi.mock('../../../lib/supabase', () => ({
  get supabase() {
    return mocks.supabaseRef.current;
  },
}));

vi.mock('../../../core/levelRelease', () => ({
  AESOP_FABLES: [
    {
      id: 'lion-and-mouse',
      title: 'Fallback Lion',
      titleEl: 'Λιοντάρι',
      imageSrc: '/img/lion.webp',
      durationLabel: '4m',
      durationSeconds: 240,
      sceneCaption: 'Fallback caption EN',
      sceneCaptionEl: 'Fallback caption EL',
      moral: 'Kindness returns',
      moralEl: 'Η καλοσύνη επιστρέφει',
      paletteAccent: '#60A5FA',
      promptQuestion: 'Fallback prompt EN?',
      promptQuestionEl: 'Fallback prompt EL;',
      introAudioId: 'story_lion_intro',
      moralAudioId: 'story_lion_moral',
      featuredWordIds: ['word_thalassa'],
      hotspots: [{ id: 'h1', labelEl: 'Λιοντάρι', labelEn: 'Lion', xPct: 50, yPct: 50 }],
      choices: [
        { id: 'c1', label: 'Help', labelEl: 'Βοήθεια', outcome: 'Good', outcomeEl: 'Καλό' },
        { id: 'c2', label: 'Wait', labelEl: 'Περίμενε', outcome: 'Calm', outcomeEl: 'Ήρεμο' },
      ],
      startNodeKey: 'intro',
      nodes: {
        intro: {
          nodeKey: 'intro',
          nodeType: 'intro',
          chapterNumber: 1,
          totalChapters: 7,
          chapterTitleEl: 'Κεφ 1',
          chapterTitleEn: 'Ch 1',
          sortOrder: 1,
          textEl: 'Αρχή',
          textEn: 'Start',
          promptEl: 'Ερώτηση;',
          promptEn: 'Question?',
          audioId: 'story_lion_intro',
          choices: [{ id: 'fb', labelEl: 'Α', labelEn: 'A', nextNodeKey: 'journey' }],
          nextNodeKey: 'journey',
        },
        custom_step: {
          nodeKey: 'custom_step',
          nodeType: 'choice_outcome',
          chapterNumber: 3,
          totalChapters: 7,
          sortOrder: 3,
          textEl: 'Βήμα',
          textEn: 'Step',
          audioId: 'story_lion_intro',
          nextNodeKey: 'moral',
        },
      },
    },
  ],
}));

vi.mock('../../../core/greekAudioCatalog', () => ({
  GREEK_AUDIO_CATALOG: {
    word_thalassa: { id: 'word_thalassa', src: '/audio/el/word_thalassa.mp3' },
    word_ilios: { id: 'word_ilios', src: '/audio/el/word_ilios.mp3' },
  },
}));

vi.mock('../../../core/miniGamesEngine', () => ({
  WORD_IMAGE_MAP: {
    word_thalassa: '/images/words/thalassa.webp',
  },
}));

vi.mock('../shared', () => ({
  resolveAudioIdFromUrl: (url: string | null | undefined, fallback: GreekAudioId) =>
    mocks.resolveAudioIdFromUrl(url, fallback),
}));

import { fetchSharedCatalog } from '../catalogService';

describe('supabase/catalogService (isolated unit tests)', () => {
  beforeEach(() => {
    mocks.supabaseRef.current = mocks.client;
    mocks.from.mockClear();
    mocks.resolveAudioIdFromUrl.mockClear();
    for (const k of Object.keys(mocks.tableResponses)) {
      delete mocks.tableResponses[k];
    }
  });

  it('returns null when supabase is unconfigured, any core query errors, or network rejects', async () => {
    mocks.supabaseRef.current = null;
    expect(await fetchSharedCatalog()).toBeNull();

    mocks.supabaseRef.current = mocks.client;
    mocks.tableResponses.curriculum_levels = { data: null, error: { message: 'DB down' } };
    expect(await fetchSharedCatalog('ages_4_7')).toBeNull();

    mocks.tableResponses.curriculum_levels = { data: [], error: null };
    mocks.tableResponses.stories = { data: null, error: { message: 'Stories failed' } };
    expect(await fetchSharedCatalog('ages_8_12')).toBeNull();

    mocks.tableResponses.stories = { data: [], error: null };
    mocks.tableResponses.story_nodes = { data: null, error: { message: 'Nodes failed' } };
    expect(await fetchSharedCatalog('teen_adult')).toBeNull();

    mocks.from.mockImplementationOnce(() => {
      throw new Error('Offline fetch failure');
    });
    expect(await fetchSharedCatalog()).toBeNull();
  });

  it('handles null/non-array payloads gracefully and maps levels and vocabulary with catalog filtering', async () => {
    mocks.tableResponses.curriculum_levels = {
      data: [
        {
          id: 'lvl-1',
          level_index: 1,
          term_number: 1,
          title_en: 'Harbor',
          title_el: 'Λιμάνι',
          skill_topic_en: 'Greetings',
          skill_topic_el: 'Χαιρετισμοί',
          island_name_en: 'Naxos',
          island_name_el: 'Νάξος',
          reward_gift_label_en: 'Olive Branch',
          reward_gift_label_el: 'Κλαδί Ελιάς',
        },
        {
          id: 'lvl-2',
          level_index: 2,
          term_number: 2,
          title_en: 'Agora',
          title_el: 'Αγορά',
          skill_topic_en: 'Numbers',
          skill_topic_el: 'Αριθμοί',
          island_name_en: 'Crete',
          island_name_el: 'Κρήτη',
          reward_gift_label_en: null,
          reward_gift_label_el: null,
        },
      ],
      error: null,
    };
    mocks.tableResponses.stories = { data: null, error: null };
    mocks.tableResponses.story_nodes = { data: 'malformed-nodes', error: null };
    mocks.tableResponses.vocabulary_words = {
      data: [
        {
          id: 'word_thalassa',
          word_el: 'θάλασσα',
          word_en: 'sea',
          phonetic: 'THA-la-sa',
          category: 'nature',
          audio_url_el: '/audio/el/word_thalassa.mp3',
          image_url: null,
        },
        {
          id: 'word_ilios',
          word_el: 'ήλιος',
          word_en: 'sun',
          phonetic: null,
          category: null,
          audio_url_el: '/audio/el/word_ilios.mp3',
          image_url: null,
        },
        {
          id: 'unknown_unverified_word',
          word_el: 'άγνωστο',
          word_en: 'unknown',
        },
        null,
      ],
      error: null,
    };

    const res = await fetchSharedCatalog('ages_4_7');
    expect(res).not.toBeNull();
    expect(res?.levels).toHaveLength(2);
    expect(res?.levels[0]?.rewardGiftLabel).toBe('Olive Branch');
    expect(res?.levels[1]?.rewardGiftLabel).toBeUndefined();
    expect(res?.vocabularyWords).toEqual([
      {
        id: 'word_thalassa',
        wordEl: 'θάλασσα',
        wordEn: 'sea',
        phonetic: 'THA-la-sa',
        category: 'nature',
        audioUrlEl: '/audio/el/word_thalassa.mp3',
        imageUrl: '/images/words/thalassa.webp',
      },
      {
        id: 'word_ilios',
        wordEl: 'ήλιος',
        wordEn: 'sun',
        phonetic: undefined,
        category: 'word',
        audioUrlEl: '/audio/el/word_ilios.mp3',
        imageUrl: null,
      },
    ]);
    expect(res?.wordCount).toBe(2);
  });

  it('assembles >=9 chapter nodes for custom stories, falls back on <9 nodes, and guards malformed fields', async () => {
    mocks.tableResponses.curriculum_levels = { data: null, error: null };
    mocks.tableResponses.vocabulary_words = { data: null, error: null };
    mocks.tableResponses.stories = {
      data: [
        {
          id: 'orphan-without-intro-or-fallback',
          title_en: 'Orphan',
          title_el: 'Ορφανό',
          cover_image_url: '/orphan.webp',
          duration_seconds: 120,
          moral_en: 'M',
          moral_el: 'Η',
          featured_word_ids: null,
        },
        {
          id: 'lion-and-mouse',
          title_en: 'Lion and Mouse',
          title_el: 'Το Λιοντάρι',
          cover_image_url: '/lion.webp',
          duration_seconds: 'NaN-duration',
          moral_en: 'Kindness',
          moral_el: 'Καλοσύνη',
          featured_word_ids: 'not-an-array',
        },
        {
          id: 'custom-9-node-fable',
          title_en: 'Custom Odyssey',
          title_el: 'Οδύσσεια',
          cover_image_url: '/odyssey.webp',
          duration_seconds: 180,
          moral_en: 'Courage',
          moral_el: 'Θάρρος',
          featured_word_ids: ['word_thalassa'],
        },
        {
          id: 'custom-short-fable',
          title_en: 'Short Fable',
          title_el: 'Σύντομος Μύθος',
          cover_image_url: '/short.webp',
          duration_seconds: null,
          moral_en: 'Peace',
          moral_el: 'Ειρήνη',
          featured_word_ids: null,
        },
      ],
      error: null,
    };

    const nineNodes = [
      {
        story_id: 'custom-9-node-fable',
        node_key: 'intro',
        node_type: 'intro',
        sort_order: 1,
        text_el: 'Εισαγωγή',
        text_en: 'Intro text',
        prompt_el: 'Τι κάνεις;',
        prompt_en: 'What do you do?',
        audio_url_el: '/audio/el/custom.mp3',
        choices: [
          { id: 'a', label: 'Go left', labelEl: 'Αριστερά', nextNodeKey: 'journey' },
          { id: 'b', label: 'Go right', labelEl: 'Δεξιά', nextNodeKey: 'journey' },
        ],
      },
      { story_id: 'custom-9-node-fable', node_key: 'journey', node_type: null, sort_order: 'bad' },
      { story_id: 'custom-9-node-fable', node_key: 'branch_a', choices: 'corrupt-choices' },
      { story_id: 'custom-9-node-fable', node_key: 'branch_b', choices: [{ invalid: true }] },
      { story_id: 'custom-9-node-fable', node_key: 'turning_point' },
      { story_id: 'custom-9-node-fable', node_key: 'finale_a' },
      { story_id: 'custom-9-node-fable', node_key: 'finale_b' },
      { story_id: 'custom-9-node-fable', node_key: 'epilogue' },
      { story_id: 'custom-9-node-fable', node_key: 'moral', node_type: 'moral' },
      { story_id: 'custom-9-node-fable', node_key: '   ' },
      { story_id: 12345, node_key: 'ignored' },
      {
        story_id: 'lion-and-mouse',
        node_key: 'custom_step',
        text_el: null,
        text_en: null,
        choices: 'not-array',
      },
      {
        story_id: 'custom-short-fable',
        node_key: 'intro',
        node_type: 'intro',
        sort_order: null,
        text_el: null,
        text_en: null,
        prompt_el: null,
        prompt_en: null,
        choices: [],
      },
    ];
    mocks.tableResponses.story_nodes = { data: nineNodes, error: null };

    const res = await fetchSharedCatalog('ages_4_7');
    expect(res?.fables).toHaveLength(3);

    const shortFable = res?.fables.find((f) => f.id === 'custom-short-fable');
    expect(shortFable?.durationSeconds).toBe(270);
    expect(shortFable?.sceneCaption).toBe('');
    expect(shortFable?.promptQuestion).toBe('');
    expect(shortFable?.choices).toEqual([]);
    expect(Object.keys(shortFable?.nodes ?? {})).toEqual(['intro']);

    const lion = res?.fables.find((f) => f.id === 'lion-and-mouse');
    expect(lion?.durationSeconds).toBe(270);
    expect(lion?.durationLabel).toBe('5m');
    expect(lion?.paletteAccent).toBe('#60A5FA');
    expect(lion?.featuredWordIds).toEqual([]);
    expect(lion?.sceneCaption).toBe('Fallback caption EN');
    expect(Object.keys(lion?.nodes ?? {})).toEqual(['intro', 'custom_step']);

    const custom = res?.fables.find((f) => f.id === 'custom-9-node-fable');
    expect(custom?.durationSeconds).toBe(180);
    expect(custom?.durationLabel).toBe('3m');
    expect(custom?.choices).toHaveLength(2);
    expect(Object.keys(custom?.nodes ?? {})).toHaveLength(9);
    expect(custom?.nodes.intro?.chapterNumber).toBe(1);
    expect(custom?.nodes.intro?.nextNodeKey).toBe('journey');
    expect(custom?.nodes.journey?.chapterNumber).toBe(2);
    expect(custom?.nodes.journey?.sortOrder).toBe(1);
    expect(custom?.nodes.branch_a?.chapterNumber).toBe(3);
    expect(custom?.nodes.branch_a?.nextNodeKey).toBe('turning_point');
    expect(custom?.nodes.turning_point?.chapterNumber).toBe(4);
    expect(custom?.nodes.finale_a?.chapterNumber).toBe(5);
    expect(custom?.nodes.finale_a?.nextNodeKey).toBe('epilogue');
    expect(custom?.nodes.epilogue?.chapterNumber).toBe(6);
    expect(custom?.nodes.epilogue?.nextNodeKey).toBe('moral');
    expect(custom?.nodes.moral?.chapterNumber).toBe(7);
  });
});
