import { supabase } from '../../lib/supabase';
import { AESOP_FABLES } from '../../core/levelRelease';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../../core/greekAudioCatalog';
import { WORD_IMAGE_MAP } from '../../core/miniGamesEngine';
import type {
  AesopFable,
  CurriculumLevel,
  FableChoice,
  StoryChapterNode,
  StoryNodeChoice,
  VocabularyWord,
} from '../../core/types';
import { resolveAudioIdFromUrl, type AudienceTier } from './shared';

export interface CloudCatalogBundle {
  levels: CurriculumLevel[];
  fables: AesopFable[];
  vocabularyWords: VocabularyWord[];
  wordCount: number;
}

export async function fetchSharedCatalog(
  audienceTier: AudienceTier = 'ages_4_7',
): Promise<CloudCatalogBundle | null> {
  if (!supabase) return null;

  try {
    const [levelsRes, storiesRes, nodesRes, wordsRes] = await Promise.all([
      supabase
        .from('curriculum_levels')
        .select(
          'id, level_index, term_number, island_id, title_el, title_en, skill_topic_el, skill_topic_en, island_name_el, island_name_en, reward_gift_label_el, reward_gift_label_en',
        )
        .eq('is_published', true)
        .order('level_index', { ascending: true }),
      supabase
        .from('stories')
        .select(
          'id, title_el, title_en, cover_image_url, duration_seconds, moral_el, moral_en, featured_word_ids',
        )
        .eq('is_published', true)
        .eq('audience_tier', audienceTier)
        .order('created_at', { ascending: true }),
      supabase
        .from('story_nodes')
        .select('story_id, node_key, node_type, sort_order, text_el, text_en, prompt_el, prompt_en, audio_url_el, choices')
        .order('sort_order', { ascending: true }),
      supabase
        .from('vocabulary_words')
        .select('id, word_el, word_en, phonetic, category, audio_url_el, image_url')
        .eq('is_published', true)
        .eq('audience_tier', audienceTier)
        .order('id', { ascending: true }),
    ]);

    if (levelsRes.error || storiesRes.error || nodesRes.error) {
      return null;
    }

    const levelRows = Array.isArray(levelsRes.data) ? levelsRes.data : [];
    const storyRows = Array.isArray(storiesRes.data) ? storiesRes.data : [];
    const nodeRows = Array.isArray(nodesRes.data) ? nodesRes.data : [];
    const wordRows = Array.isArray(wordsRes.data) ? wordsRes.data : [];

    const levels: CurriculumLevel[] = levelRows.map((row) => ({
    id: row.id as string,
    levelIndex: row.level_index as number,
    termNumber: row.term_number as 1 | 2 | 3,
    title: row.title_en as string,
    titleEl: row.title_el as string,
    skillTopic: row.skill_topic_en as string,
    skillTopicEl: row.skill_topic_el as string,
    islandName: row.island_name_en as string,
    islandNameEl: row.island_name_el as string,
    rewardGiftLabel: (row.reward_gift_label_en as string | null) ?? undefined,
    rewardGiftLabelEl: (row.reward_gift_label_el as string | null) ?? undefined,
  }));

  const nodesByStory = new Map<string, Record<string, unknown>[]>();
  for (const node of nodeRows) {
    if (!node || typeof node.story_id !== 'string') continue;
    const sid = node.story_id;
    const list = nodesByStory.get(sid) ?? [];
    list.push(node as Record<string, unknown>);
    nodesByStory.set(sid, list);
  }

  const fallbackFableById = new Map(AESOP_FABLES.map((f) => [f.id, f]));

  const introAudioMap: Record<string, { intro: GreekAudioId; moral: GreekAudioId; accent: string }> = {
    'tortoise-and-hare': {
      intro: 'story_tortoise_intro',
      moral: 'story_tortoise_moral',
      accent: '#FBBF24',
    },
    'lion-and-mouse': {
      intro: 'story_lion_intro',
      moral: 'story_lion_moral',
      accent: '#60A5FA',
    },
    'fox-and-grapes': {
      intro: 'story_fox_intro',
      moral: 'story_fox_moral',
      accent: '#A78BFA',
    },
    'ant-and-grasshopper': {
      intro: 'story_ant_intro',
      moral: 'story_ant_moral',
      accent: '#34D399',
    },
    'crow-and-pitcher': {
      intro: 'story_crow_intro',
      moral: 'story_crow_moral',
      accent: '#38BDF8',
    },
    'shepherd-and-wolf': {
      intro: 'story_shepherd_intro',
      moral: 'story_shepherd_moral',
      accent: '#F59E0B',
    },
  };

  const fables: AesopFable[] = storyRows
    .map((story) => {
      const sid = story.id as string;
      const storyNodesRows = nodesByStory.get(sid) ?? [];
      const intro = storyNodesRows.find((n) => n.node_key === 'intro');
      const localFallback = fallbackFableById.get(sid);
      const rawChoices = Array.isArray(intro?.choices) ? (intro.choices as FableChoice[]) : [];
      if (!intro && !localFallback) return null;
      const meta = introAudioMap[sid] ?? {
        intro: 'story_tortoise_intro' as GreekAudioId,
        moral: 'story_tortoise_moral' as GreekAudioId,
        accent: '#FBBF24',
      };
      const rawSecs = Number(story.duration_seconds ?? 270);
      const secs = Number.isFinite(rawSecs) && rawSecs > 0 ? rawSecs : 270;

      const assembledNodes: Record<string, StoryChapterNode> = {};
      for (const row of storyNodesRows) {
        if (typeof row.node_key !== 'string' || !row.node_key.trim()) continue;
        const key = row.node_key;
        const nType = (row.node_type as StoryChapterNode['nodeType']) ?? 'choice_outcome';
        const rawSort = Number(row.sort_order ?? 1);
        const sortOrder = Number.isFinite(rawSort) ? rawSort : 1;
        const fallbackNode = localFallback?.nodes[key];
        const chapterNumber =
          fallbackNode?.chapterNumber ??
          (nType === 'intro'
            ? 1
            : key === 'journey'
              ? 2
              : key.startsWith('branch')
                ? 3
                : key === 'turning_point'
                  ? 4
                  : key.startsWith('finale')
                    ? 5
                    : key === 'epilogue'
                      ? 6
                      : 7);
        const rawRowChoices = Array.isArray(row.choices)
          ? (row.choices as StoryNodeChoice[])
          : [];
        const parsedChoices = rawRowChoices.filter((c) => Boolean(c && c.nextNodeKey));

        assembledNodes[key] = {
          nodeKey: key,
          nodeType: nType,
          chapterNumber,
          totalChapters: fallbackNode?.totalChapters ?? 7,
          chapterTitleEl: fallbackNode?.chapterTitleEl,
          chapterTitleEn: fallbackNode?.chapterTitleEn,
          sortOrder,
          textEl: (row.text_el as string) ?? fallbackNode?.textEl ?? '',
          textEn: (row.text_en as string) ?? fallbackNode?.textEn ?? '',
          promptEl: (row.prompt_el as string | null) ?? fallbackNode?.promptEl,
          promptEn: (row.prompt_en as string | null) ?? fallbackNode?.promptEn,
          readPromptWordId: fallbackNode?.readPromptWordId,
          imageSrc: fallbackNode?.imageSrc,
          hotspots: fallbackNode?.hotspots,
          audioId: resolveAudioIdFromUrl(
            row.audio_url_el as string | null,
            fallbackNode?.audioId ?? (nType === 'moral' ? meta.moral : meta.intro),
          ),
          wordIds: fallbackNode?.wordIds,
          choices: parsedChoices.length > 0 ? parsedChoices : fallbackNode?.choices,
          nextNodeKey:
            key === 'intro'
              ? 'journey'
              : key.startsWith('branch')
                ? 'turning_point'
                : key.startsWith('finale')
                  ? 'epilogue'
                  : key === 'epilogue'
                    ? 'moral'
                    : fallbackNode?.nextNodeKey,
        };
      }

      const nodes =
        Object.keys(assembledNodes).length >= 9
          ? assembledNodes
          : (localFallback?.nodes ?? assembledNodes);

      return {
        id: sid,
        title: story.title_en as string,
        titleEl: story.title_el as string,
        imageSrc: story.cover_image_url as string,
        durationLabel: `${Math.max(1, Math.round(secs / 60))}m`,
        durationSeconds: secs,
        sceneCaption: (intro?.text_en as string) ?? localFallback?.sceneCaption ?? '',
        sceneCaptionEl: (intro?.text_el as string) ?? localFallback?.sceneCaptionEl ?? '',
        moral: story.moral_en as string,
        moralEl: story.moral_el as string,
        paletteAccent: meta.accent,
        promptQuestion: (intro?.prompt_en as string) ?? localFallback?.promptQuestion ?? '',
        promptQuestionEl: (intro?.prompt_el as string) ?? localFallback?.promptQuestionEl ?? '',
        introAudioId: meta.intro,
        moralAudioId: meta.moral,
        featuredWordIds: (Array.isArray(story.featured_word_ids)
          ? story.featured_word_ids
          : []) as GreekAudioId[],
        hotspots: localFallback?.hotspots ?? [],
        choices:
          rawChoices.length >= 2
            ? ([rawChoices[0], rawChoices[1]] as [FableChoice, FableChoice])
            : ((localFallback?.choices ?? []) as unknown as [FableChoice, FableChoice]),
        startNodeKey: 'intro',
        nodes,
      };
    })
    .filter((f): f is AesopFable => f !== null);

  const vocabularyWords: VocabularyWord[] = wordRows
    .filter((w) => Boolean(w) && typeof w.id === 'string' && w.id in GREEK_AUDIO_CATALOG)
    .map((w) => {
      const id = w.id as GreekAudioId;
      return {
        id,
        wordEl: w.word_el as string,
        wordEn: w.word_en as string,
        phonetic: (w.phonetic as string | null) ?? undefined,
        category: ((w.category as VocabularyWord['category']) ?? 'word'),
        audioUrlEl: w.audio_url_el as string,
        imageUrl: (w.image_url as string | null) ?? WORD_IMAGE_MAP[id] ?? null,
      };
    });

    return {
      levels,
      fables,
      vocabularyWords,
      wordCount: vocabularyWords.length,
    };
  } catch {
    return null;
  }
}
