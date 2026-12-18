export type GreekArticle = 'ο' | 'η' | 'το';

export type MiddleSchoolGameKind = 'articles' | 'sentences' | 'dialogue';

export interface MsArticleItem {
  id: string;
  levelId: 'ms-articles-1' | 'ms-articles-2';
  article: GreekArticle;
  nounEl: string;
  wordEn: string;
  emoji: string;
  ruleHintEl: string;
  ruleHintEn: string;
}

export interface MsSentenceItem {
  id: string;
  levelId: 'ms-sentences-1' | 'ms-sentences-2';
  tokensEl: string[];
  english: string;
  grammarTipEn: string;
  emoji: string;
}

export interface MsDialogueOption {
  textEl: string;
  textEn: string;
  correct: boolean;
}

export interface MsDialogueItem {
  id: string;
  levelId: 'ms-dialogue-1' | 'ms-dialogue-2';
  scenarioEl: string;
  scenarioEn: string;
  speakerPromptEl: string;
  speakerPromptEn: string;
  options: MsDialogueOption[];
  explanationEn: string;
}
