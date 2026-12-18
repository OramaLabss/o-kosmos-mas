import { useCallback, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import {
  getWordStartFraction,
  resolveActiveStoryWord,
  tokenizeStoryText,
} from '../../core/storyReadAlong';
import { STORY_WORD_TIMINGS } from '../../core/storyWordTimings';
import type { AesopFable, StoryChapterNode, StoryImageHotspot } from '../../core/types';
import {
  getActiveAudioId,
  resumeGreekAudio,
  seekGreekAudio,
  setGreekAudioVolume,
} from '../../services/mythAudio';
import { isCatalogWordId } from './storyTimeHelpers';

interface UseStoryReadAlongParams {
  activeFable: AesopFable;
  activeNode: StoryChapterNode;
  activeHotspots: StoryImageHotspot[];
  discoveredWordsByFable: Record<string, GreekAudioId[]>;
  isMoralNode: boolean;
  isPlaying: boolean;
  liveAudioTime: number;
  duration: number;
  nodeInstanceKey: string;
  visitedChoices: string[];
  soundMutedRef: MutableRefObject<boolean>;
  clearAutoAdvanceTimer: () => void;
  resetSleepExpired: () => void;
  getSleepFadeVolume: () => number;
  setAudioPosition: (key: string, seconds: number) => void;
  setIsPlaying: (playing: boolean) => void;
  startNodeAudio: (
    fable: AesopFable,
    node: StoryChapterNode,
    lastChoiceId?: string | null,
    seekWordIndex?: number,
  ) => void;
}

export function useStoryReadAlong({
  activeFable,
  activeNode,
  activeHotspots,
  discoveredWordsByFable,
  isMoralNode,
  isPlaying,
  liveAudioTime,
  duration,
  nodeInstanceKey,
  visitedChoices,
  soundMutedRef,
  clearAutoAdvanceTimer,
  resetSleepExpired,
  getSleepFadeVolume,
  setAudioPosition,
  setIsPlaying,
  startNodeAudio,
}: UseStoryReadAlongParams) {
  const activeWordRef = useRef<HTMLButtonElement | null>(null);

  const chapterWords = useMemo(() => {
    const rawIds = activeNode.wordIds ?? activeFable.featuredWordIds;
    return rawIds.filter(isCatalogWordId);
  }, [activeFable.featuredWordIds, activeNode.wordIds]);

  const highlightCandidateWordIds = useMemo(() => {
    const set = new Set<GreekAudioId>();
    for (const id of activeFable.featuredWordIds) {
      if (isCatalogWordId(id)) set.add(id);
    }
    for (const hs of activeHotspots) {
      if (isCatalogWordId(hs.wordId)) set.add(hs.wordId);
    }
    return Array.from(set);
  }, [activeFable.featuredWordIds, activeHotspots]);

  const discoveredSetForActiveFable = useMemo(
    () => new Set<GreekAudioId>(discoveredWordsByFable[activeFable.id] ?? []),
    [activeFable.id, discoveredWordsByFable],
  );

  const uniqueFableHotspotWords = useMemo(() => {
    const set = new Set<GreekAudioId>();
    for (const hs of activeFable.hotspots ?? []) set.add(hs.wordId);
    for (const node of Object.values(activeFable.nodes ?? {})) {
      for (const hs of node.hotspots ?? []) set.add(hs.wordId);
    }
    return Array.from(set);
  }, [activeFable]);

  const discoveredHotspotCount = useMemo(
    () => uniqueFableHotspotWords.filter((wid) => discoveredSetForActiveFable.has(wid)).length,
    [uniqueFableHotspotWords, discoveredSetForActiveFable],
  );

  const activeBodyTextEl = isMoralNode ? activeFable.moralEl : activeNode.textEl;
  const storyTokens = useMemo(() => tokenizeStoryText(activeBodyTextEl), [activeBodyTextEl]);
  const isNarrationActive =
    isPlaying || (liveAudioTime > 0.01 && getActiveAudioId() === activeNode.audioId);

  const wordResolution = useMemo(
    () =>
      resolveActiveStoryWord({
        tokens: storyTokens,
        currentTime: liveAudioTime,
        duration,
        timings: STORY_WORD_TIMINGS[activeNode.audioId],
        isActive: isNarrationActive,
      }),
    [storyTokens, liveAudioTime, duration, activeNode.audioId, isNarrationActive],
  );

  useEffect(() => {
    if (wordResolution.activeWordIndex >= 0 && activeWordRef.current) {
      activeWordRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [wordResolution.activeWordIndex]);

  const handleSeekToWord = useCallback(
    (wordIndex: number) => {
      if (soundMutedRef.current) return;
      clearAutoAdvanceTimer();
      resetSleepExpired();

      if (getActiveAudioId() === activeNode.audioId && duration > 0) {
        const frac = getWordStartFraction({
          tokens: storyTokens,
          wordIndex,
          duration,
          timings: STORY_WORD_TIMINGS[activeNode.audioId],
        });
        if (frac !== null) {
          const targetSeconds = frac * duration;
          setAudioPosition(nodeInstanceKey, targetSeconds);
          seekGreekAudio(frac);
          if (!isPlaying && resumeGreekAudio()) {
            setGreekAudioVolume(getSleepFadeVolume());
            setIsPlaying(true);
          }
          return;
        }
      }

      const lastChoice = visitedChoices[visitedChoices.length - 1] ?? null;
      startNodeAudio(activeFable, activeNode, lastChoice, wordIndex);
    },
    [
      activeFable,
      activeNode,
      clearAutoAdvanceTimer,
      duration,
      getSleepFadeVolume,
      isPlaying,
      nodeInstanceKey,
      resetSleepExpired,
      setAudioPosition,
      setIsPlaying,
      soundMutedRef,
      startNodeAudio,
      storyTokens,
      visitedChoices,
    ],
  );

  return {
    chapterWords,
    highlightCandidateWordIds,
    discoveredSetForActiveFable,
    uniqueFableHotspotWords,
    discoveredHotspotCount,
    storyTokens,
    wordResolution,
    activeWordRef,
    handleSeekToWord,
  };
}
