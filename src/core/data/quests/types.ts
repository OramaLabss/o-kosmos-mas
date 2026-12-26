import type { GreekAudioId } from '../../greekAudioCatalog';
import type { MiniGameType } from '../../types';

export type VocabThemeKey =
  | 'all'
  | 'greetings'
  | 'numbers'
  | 'family'
  | 'animals'
  | 'colors'
  | 'shapes'
  | 'colors_shapes'
  | 'food'
  | 'nature'
  | 'fables';

export interface VocabThemeDef {
  key: VocabThemeKey;
  labelEl: string;
  labelEn: string;
  emoji: string;
  wordIds: GreekAudioId[];
}

export interface IslandQuestOption {
  el: string;
  en: string;
  emoji: string;
  wordId?: GreekAudioId;
  isCorrect: boolean;
}

export interface IslandQuestStep {
  id: string;
  promptEl: string;
  promptEn: string;
  audioId: GreekAudioId;
  hintEl: string;
  hintEn: string;
  options: IslandQuestOption[];
}

export interface IslandQuestDef {
  levelId: string;
  themeKey: Exclude<VocabThemeKey, 'all'>;
  emoji: string;
  wordIds: GreekAudioId[];
  recommendedMiniGame: MiniGameType;
  steps: IslandQuestStep[];
}
