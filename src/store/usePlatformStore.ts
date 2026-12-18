import { create } from 'zustand';
import { AESOP_FABLES, CURRICULUM_LEVELS } from '../core/levelRelease';
import { DEFAULT_VOCABULARY_WORDS } from '../core/miniGamesEngine';
import { createAuthAndSchoolSlice } from './platform/authAndSchoolSlice';
import { createChildAndProgressSlice } from './platform/childAndProgressSlice';
import { createClassroomAndSettingsSlice } from './platform/classroomAndSettingsSlice';
import {
  EMPTY_ACCOUNT_STATE,
  INITIAL_SOUND_MUTED,
  loadInitialPendingInvite,
  type PlatformStoreState,
} from './platform/types';

export {
  EMPTY_ACCOUNT_STATE,
  type AccountDataSlice,
  type PlatformStoreState,
} from './platform/types';

export const usePlatformStore = create<PlatformStoreState>((set, get) => ({
  ...EMPTY_ACCOUNT_STATE,
  soundMuted: INITIAL_SOUND_MUTED,
  authInitialized: false,
  authUser: null,
  pendingInviteCode: loadInitialPendingInvite(),
  cloudCatalogReady: false,
  cloudSyncing: false,
  cloudLevels: CURRICULUM_LEVELS,
  cloudFables: AESOP_FABLES,
  cloudVocabularyWords: DEFAULT_VOCABULARY_WORDS,
  cloudWordCount: DEFAULT_VOCABULARY_WORDS.length,
  ...createAuthAndSchoolSlice(set, get),
  ...createChildAndProgressSlice(set, get),
  ...createClassroomAndSettingsSlice(set, get),
}));
