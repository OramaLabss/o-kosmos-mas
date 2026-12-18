import type {
  MiddleSchoolGameKind,
  MsArticleItem,
  MsDialogueItem,
  MsSentenceItem,
} from './data/middleSchool/types';
import { MS_ARTICLES_ITEMS } from './data/middleSchool/articles';
import { MS_SENTENCE_ITEMS } from './data/middleSchool/sentences';
import { MS_DIALOGUE_ITEMS } from './data/middleSchool/dialogues';

export type {
  GreekArticle,
  MiddleSchoolGameKind,
  MsArticleItem,
  MsDialogueItem,
  MsDialogueOption,
  MsSentenceItem,
} from './data/middleSchool/types';

export { MS_ARTICLES_ITEMS, MS_DIALOGUE_ITEMS, MS_SENTENCE_ITEMS };

export function getMiddleSchoolGameKind(levelId: string): MiddleSchoolGameKind | null {
  if (levelId.startsWith('ms-articles-')) return 'articles';
  if (levelId.startsWith('ms-sentences-')) return 'sentences';
  if (levelId.startsWith('ms-dialogue-')) return 'dialogue';
  return null;
}

export function getArticleItemsForLevel(levelId: string): MsArticleItem[] {
  return MS_ARTICLES_ITEMS.filter((item) => item.levelId === levelId);
}

export function getSentenceItemsForLevel(levelId: string): MsSentenceItem[] {
  return MS_SENTENCE_ITEMS.filter((item) => item.levelId === levelId);
}

export function getDialogueItemsForLevel(levelId: string): MsDialogueItem[] {
  return MS_DIALOGUE_ITEMS.filter((item) => item.levelId === levelId);
}

