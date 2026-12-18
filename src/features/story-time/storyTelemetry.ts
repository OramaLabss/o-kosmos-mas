import type { GreekAudioId } from '../../core/greekAudioCatalog';
import type { AesopFable, ChildProfile, StoryChapterNode } from '../../core/types';
import { trackChildLearningEvent } from '../../services/analyticsTracker';
import { recordCloudStorySession } from '../../services/platformSupabase';
import { usePlatformStore } from '../../store/usePlatformStore';

export function recordStoryCloudProgress(params: {
  fable: AesopFable;
  nextNode: StoryChapterNode;
  lastChoiceId: string | null;
  completed: boolean;
  sleepTimerMinutes: number | null;
}): void {
  const { activeChildId, authUser } = usePlatformStore.getState();
  void recordCloudStorySession({
    childId: activeChildId,
    userId: authUser?.userId ?? null,
    storyId: params.fable.id,
    lastNodeKey: params.completed ? 'moral' : params.nextNode.nodeKey,
    lastChoice: params.lastChoiceId,
    completed: params.completed,
    sleepTimerMinutes: params.sleepTimerMinutes,
  });
}

export function awardStoryCompletionStars(fableId: string, stars = 3): void {
  const { activeChildId, awardStoryCompletion } = usePlatformStore.getState();
  awardStoryCompletion(activeChildId, fableId, stars);
}

export function trackHotspotDiscovery(params: {
  activeChild: ChildProfile | undefined;
  storyId: string;
  nodeKey: string;
  wordId: GreekAudioId;
}): void {
  const { activeChild, storyId, nodeKey, wordId } = params;
  if (!activeChild) return;
  trackChildLearningEvent({
    childId: activeChild.id,
    classroomId: activeChild.classroomId,
    eventType: 'story_hotspot',
    targetId: wordId,
    metadata: { storyId, nodeKey },
  });
}
