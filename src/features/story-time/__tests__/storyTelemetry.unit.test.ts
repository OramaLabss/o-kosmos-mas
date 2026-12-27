// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { AesopFable, ChildProfile, StoryChapterNode } from '../../../core/types';

interface MockCloudStoryPayload {
  childId: string;
  userId: string | null;
  storyId: string;
  lastNodeKey: string;
  lastChoice: string | null;
  completed: boolean;
  sleepTimerMinutes: number | null;
}

interface MockLearningEventPayload {
  childId: string;
  classroomId: string | null;
  eventType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
}

interface MockPlatformState {
  activeChildId: string;
  authUser: { userId: string } | null;
  awardStoryCompletion: (childId: string, storyId: string, stars: number) => void;
}

const mockTrackChildLearningEvent = vi.fn<(payload: MockLearningEventPayload) => void>();
const mockRecordCloudStorySession = vi.fn<(payload: MockCloudStoryPayload) => Promise<void>>();
const mockAwardStoryCompletion = vi.fn<(childId: string, storyId: string, stars: number) => void>();

let mockStoreState: MockPlatformState;

vi.mock('../../../services/analyticsTracker', () => ({
  trackChildLearningEvent: (payload: MockLearningEventPayload) =>
    mockTrackChildLearningEvent(payload),
}));

vi.mock('../../../services/platformSupabase', () => ({
  recordCloudStorySession: (payload: MockCloudStoryPayload) =>
    mockRecordCloudStorySession(payload),
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: {
    getState: () => mockStoreState,
  },
}));

import {
  awardStoryCompletionStars,
  recordStoryCloudProgress,
  trackHotspotDiscovery,
} from '../storyTelemetry';

const SAMPLE_NODE: StoryChapterNode = {
  nodeKey: 'branch_a',
  nodeType: 'choice_outcome',
  chapterNumber: 3,
  totalChapters: 7,
  textEl: 'Ελληνικό κείμενο',
  textEn: 'English text',
  audioId: 'story_lion_choice_a',
};

const SAMPLE_FABLE: AesopFable = {
  id: 'lion-and-mouse',
  title: 'The Lion & the Mouse',
  titleEl: 'Το Λιοντάρι και το Ποντίκι',
  imageSrc: '/lion.webp',
  durationLabel: '10m',
  durationSeconds: 600,
  sceneCaption: 'Caption',
  sceneCaptionEl: 'Λεζάντα',
  moral: 'Kindness matters.',
  moralEl: 'Η καλοσύνη μετράει.',
  paletteAccent: '#60A5FA',
  promptQuestion: 'Question?',
  promptQuestionEl: 'Ερώτηση;',
  introAudioId: 'story_lion_intro',
  moralAudioId: 'story_lion_moral',
  featuredWordIds: ['word_liontari'],
  choices: [],
  startNodeKey: 'intro',
  nodes: {
    intro: { ...SAMPLE_NODE, nodeKey: 'intro', nodeType: 'intro', chapterNumber: 1 },
    branch_a: SAMPLE_NODE,
  },
};

const SAMPLE_CHILD: ChildProfile = {
  id: 'child-42',
  displayName: 'Nikos',
  age: 6,
  classroomId: 'class-7',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  starBalance: 10,
  laurelPoints: 2,
  dailyMinutesToday: 5,
  completedLevelIds: [],
  levelStars: {},
  unlockedGifts: [],
};

describe('storyTelemetry', () => {
  beforeEach(() => {
    mockTrackChildLearningEvent.mockReset();
    mockRecordCloudStorySession.mockReset();
    mockRecordCloudStorySession.mockResolvedValue(undefined);
    mockAwardStoryCompletion.mockReset();
    mockStoreState = {
      activeChildId: 'child-42',
      authUser: { userId: 'user-99' },
      awardStoryCompletion: mockAwardStoryCompletion,
    };
  });

  describe('recordStoryCloudProgress', () => {
    it('records in-progress chapter transition with authenticated userId and target nodeKey', () => {
      recordStoryCloudProgress({
        fable: SAMPLE_FABLE,
        nextNode: SAMPLE_NODE,
        lastChoiceId: 'nibble-rope',
        completed: false,
        sleepTimerMinutes: 15,
      });

      expect(mockRecordCloudStorySession).toHaveBeenCalledTimes(1);
      expect(mockRecordCloudStorySession).toHaveBeenCalledWith({
        childId: 'child-42',
        userId: 'user-99',
        storyId: 'lion-and-mouse',
        lastNodeKey: 'branch_a',
        lastChoice: 'nibble-rope',
        completed: false,
        sleepTimerMinutes: 15,
      });
    });

    it('forces lastNodeKey to "moral" when completed and passes null userId when unauthenticated', () => {
      mockStoreState.authUser = null;

      recordStoryCloudProgress({
        fable: SAMPLE_FABLE,
        nextNode: SAMPLE_NODE,
        lastChoiceId: null,
        completed: true,
        sleepTimerMinutes: null,
      });

      expect(mockRecordCloudStorySession).toHaveBeenCalledWith({
        childId: 'child-42',
        userId: null,
        storyId: 'lion-and-mouse',
        lastNodeKey: 'moral',
        lastChoice: null,
        completed: true,
        sleepTimerMinutes: null,
      });
    });
  });

  describe('awardStoryCompletionStars', () => {
    it('awards default 3 stars to active child and supports custom star counts', () => {
      awardStoryCompletionStars('lion-and-mouse');
      expect(mockAwardStoryCompletion).toHaveBeenCalledWith('child-42', 'lion-and-mouse', 3);

      awardStoryCompletionStars('fox-and-grapes', 5);
      expect(mockAwardStoryCompletion).toHaveBeenCalledWith('child-42', 'fox-and-grapes', 5);
    });
  });

  describe('trackHotspotDiscovery', () => {
    it('does nothing when activeChild is undefined', () => {
      trackHotspotDiscovery({
        activeChild: undefined,
        storyId: 'lion-and-mouse',
        nodeKey: 'intro',
        wordId: 'word_liontari' as GreekAudioId,
      });

      expect(mockTrackChildLearningEvent).not.toHaveBeenCalled();
    });

    it('emits story_hotspot learning event when activeChild is defined', () => {
      trackHotspotDiscovery({
        activeChild: SAMPLE_CHILD,
        storyId: 'lion-and-mouse',
        nodeKey: 'branch_a',
        wordId: 'word_liontari' as GreekAudioId,
      });

      expect(mockTrackChildLearningEvent).toHaveBeenCalledTimes(1);
      expect(mockTrackChildLearningEvent).toHaveBeenCalledWith({
        childId: 'child-42',
        classroomId: 'class-7',
        eventType: 'story_hotspot',
        targetId: 'word_liontari',
        metadata: { storyId: 'lion-and-mouse', nodeKey: 'branch_a' },
      });
    });
  });
});
