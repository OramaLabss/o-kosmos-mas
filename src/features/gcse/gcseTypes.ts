import type { GcsePronoun, GcseVerbEntry, GcseVocabItem } from '../../core/gcseCurriculum';

export interface ModuleCompletionPayload {
  levelId: string;
  correctCount: number;
  totalCount: number;
  gameMode: string;
  isHigher?: boolean;
}

export interface CompletionState {
  levelId: string;
  correctCount: number;
  totalCount: number;
  accuracyPct: number;
  stars: 1 | 2 | 3;
  isHigher: boolean;
}

export interface VocabQuestion {
  item: GcseVocabItem;
  direction: 'el-to-en' | 'en-to-el';
  prompt: string;
  correctAnswer: string;
  options: string[];
}

export interface VerbDrillQuestion {
  verb: GcseVerbEntry;
  pronoun: GcsePronoun;
  correctForm: string;
  options: string[];
}

export interface ShuffledTile {
  uid: string;
  text: string;
}

export function scoreToStars(pct: number): 1 | 2 | 3 {
  if (pct >= 85) return 3;
  if (pct >= 60) return 2;
  return 1;
}
