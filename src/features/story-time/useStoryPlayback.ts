import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import { AESOP_FABLES } from '../../core/levelRelease';
import type {
  AesopFable,
  StoryChapterNode,
  StoryImageHotspot,
  StoryNodeChoice,
} from '../../core/types';
import { playGreekAudio } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import {
  awardStoryCompletionStars,
  recordStoryCloudProgress,
  trackHotspotDiscovery,
} from './storyTelemetry';
import { resolveFableNode } from './storyTimeHelpers';
import { useStoryAudioEngine, type ScheduleAutoAdvance } from './useStoryAudioEngine';
import { useStoryReadAlong } from './useStoryReadAlong';
import { useWordCallout } from './useWordCallout';

export function useStoryPlayback(guestPreview: boolean) {
  const soundMuted = usePlatformStore((s) => s.soundMuted);
  const toggleSoundMuted = usePlatformStore((s) => s.toggleSoundMuted);
  const rawFables = usePlatformStore((s) => s.cloudFables);
  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const activeChild = children.find((c) => c.id === activeChildId) ?? children[0];

  const fables = useMemo(() => {
    const source = rawFables.length > 0 ? rawFables : AESOP_FABLES;
    if (!guestPreview) return source;
    const first = source.find((f) => f.id === 'tortoise-and-hare') ?? source[0];
    return first ? [first] : [AESOP_FABLES[0]];
  }, [guestPreview, rawFables]);

  const [selectedFableId, setSelectedFableId] = useState<string>(AESOP_FABLES[0].id);
  const [currentNodeKey, setCurrentNodeKey] = useState<string>(
    AESOP_FABLES[0].startNodeKey || 'intro',
  );
  const [nodeHistory, setNodeHistory] = useState<string[]>([]);
  const [visitedChoices, setVisitedChoices] = useState<string[]>([]);
  const [completedStoriesInSession, setCompletedStoriesInSession] = useState<Set<string>>(
    () => new Set(),
  );
  const [autoPlay, setAutoPlay] = useState<boolean>(false);

  const completedStoriesRef = useRef<Set<string>>(new Set());
  const soundMutedRef = useRef(soundMuted);
  const autoPlayRef = useRef(autoPlay);
  const fablesRef = useRef(fables);

  useEffect(() => {
    soundMutedRef.current = soundMuted;
  }, [soundMuted]);

  useEffect(() => {
    autoPlayRef.current = autoPlay;
  }, [autoPlay]);

  useEffect(() => {
    fablesRef.current = fables;
  }, [fables]);

  const activeFable = useMemo(
    () => fables.find((f) => f.id === selectedFableId) ?? fables[0] ?? AESOP_FABLES[0],
    [fables, selectedFableId],
  );

  const activeNode = useMemo(
    () => resolveFableNode(activeFable, currentNodeKey),
    [activeFable, currentNodeKey],
  );

  const nodeInstanceKey = `${activeFable.id}::${activeNode.nodeKey}`;
  const activeHotspots = useMemo(
    () =>
      activeNode.hotspots && activeNode.hotspots.length > 0
        ? activeNode.hotspots
        : (activeFable.hotspots ?? []),
    [activeFable.hotspots, activeNode.hotspots],
  );

  const {
    discoveredWordsByFable,
    activeCallout,
    dismissWordCallout,
    markWordDiscovered,
    openWordCallout,
  } = useWordCallout(activeHotspots);

  const startNodeAudioRef = useRef<
    (
      fable: AesopFable,
      node: StoryChapterNode,
      lastChoiceId?: string | null,
      seekWordIndex?: number,
    ) => void
  >(() => {});
  const getSleepTimerMinutesRef = useRef<() => number | null>(() => null);
  const setIsPlayingRef = useRef<(playing: boolean) => void>(() => {});

  const markStoryCompletedIfFirstTime = useCallback(
    (fable: AesopFable, lastChoiceId?: string | null) => {
      if (!guestPreview) {
        recordStoryCloudProgress({
          fable,
          nextNode: fable.nodes.moral ?? fable.nodes[fable.startNodeKey || 'intro'],
          lastChoiceId: lastChoiceId ?? null,
          completed: true,
          sleepTimerMinutes: getSleepTimerMinutesRef.current(),
        });

        if (completedStoriesRef.current.has(fable.id)) return;
        completedStoriesRef.current.add(fable.id);
        setCompletedStoriesInSession(new Set(completedStoriesRef.current));
        awardStoryCompletionStars(fable.id, 3);
        showToast({
          message: 'Μπράβο! +3 ★',
          subMessage: 'Ολοκλήρωσες τον μύθο! • Fable completed!',
          tone: 'gold',
        });
        return;
      }

      if (completedStoriesRef.current.has(fable.id)) return;
      completedStoriesRef.current.add(fable.id);
      setCompletedStoriesInSession(new Set(completedStoriesRef.current));
      showToast({
        message: 'Μπράβο! • Story Complete',
        subMessage: 'Sign up free to unlock all 4 fables, mini-games & 3D Village!',
        tone: 'gold',
      });
    },
    [guestPreview],
  );

  const persistNodeTransition = useCallback(
    (fable: AesopFable, nextNode: StoryChapterNode, choiceId: string | null) => {
      if (nextNode.nodeType === 'moral' || nextNode.nodeKey === 'moral') {
        markStoryCompletedIfFirstTime(fable, choiceId);
      } else if (!guestPreview) {
        recordStoryCloudProgress({
          fable,
          nextNode,
          lastChoiceId: choiceId,
          completed: false,
          sleepTimerMinutes: getSleepTimerMinutesRef.current(),
        });
      }
    },
    [guestPreview, markStoryCompletedIfFirstTime],
  );

  const handleNodeAudioEnded = useCallback(
    ({
      fable,
      node,
      lastChoiceId,
      scheduleAutoAdvance,
    }: {
      fable: AesopFable;
      node: StoryChapterNode;
      lastChoiceId: string | null;
      scheduleAutoAdvance: ScheduleAutoAdvance;
    }) => {
      if (node.choices && node.choices.length > 0) {
        const calmChoice = node.choices[0];
        scheduleAutoAdvance(() => {
          const nextNode = resolveFableNode(fable, calmChoice.nextNodeKey);
          setNodeHistory((prev) => [...prev, node.nodeKey]);
          setCurrentNodeKey(nextNode.nodeKey);
          setVisitedChoices((prev) => [...prev, calmChoice.id]);
          persistNodeTransition(fable, nextNode, calmChoice.id);
          startNodeAudioRef.current(fable, nextNode, calmChoice.id);
        });
        return;
      }

      if (node.nextNodeKey) {
        const nextKey = node.nextNodeKey;
        scheduleAutoAdvance(() => {
          const nextNode = resolveFableNode(fable, nextKey);
          setNodeHistory((prev) => [...prev, node.nodeKey]);
          setCurrentNodeKey(nextNode.nodeKey);
          persistNodeTransition(fable, nextNode, lastChoiceId);
          startNodeAudioRef.current(fable, nextNode, lastChoiceId);
        });
        return;
      }

      if (node.nodeType === 'moral' || node.nodeKey === 'moral') {
        if (guestPreview) {
          setIsPlayingRef.current(false);
          return;
        }
        scheduleAutoAdvance(() => {
          const allFables = fablesRef.current.length > 0 ? fablesRef.current : AESOP_FABLES;
          const currentIdx = allFables.findIndex((f) => f.id === fable.id);
          const nextFable = allFables[(currentIdx + 1) % allFables.length];
          const introNode = resolveFableNode(nextFable, nextFable.startNodeKey || 'intro');
          setSelectedFableId(nextFable.id);
          setCurrentNodeKey(introNode.nodeKey);
          setNodeHistory([]);
          setVisitedChoices([]);
          startNodeAudioRef.current(nextFable, introNode, null);
        });
        return;
      }

      setIsPlayingRef.current(false);
    },
    [guestPreview, persistNodeTransition],
  );

  const audio = useStoryAudioEngine({
    activeAudioId: activeNode.audioId,
    nodeInstanceKey,
    soundMuted,
    soundMutedRef,
    autoPlayRef,
    dismissWordCallout,
    toggleSoundMuted,
    onNodeAudioEnded: handleNodeAudioEnded,
  });

  useEffect(() => {
    startNodeAudioRef.current = audio.startNodeAudio;
    getSleepTimerMinutesRef.current = audio.getSleepTimerMinutes;
    setIsPlayingRef.current = audio.setIsPlaying;
  }, [audio.getSleepTimerMinutes, audio.setIsPlaying, audio.startNodeAudio]);

  const totalChapters = activeNode.totalChapters || 7;
  const chapterNumber = Math.max(1, Math.min(totalChapters, activeNode.chapterNumber || 1));
  const isMoralNode = activeNode.nodeType === 'moral' || chapterNumber === totalChapters;

  const readAlong = useStoryReadAlong({
    activeFable,
    activeNode,
    activeHotspots,
    discoveredWordsByFable,
    isMoralNode,
    isPlaying: audio.isPlaying,
    liveAudioTime: audio.liveAudioTime,
    duration: audio.duration,
    nodeInstanceKey,
    visitedChoices,
    soundMutedRef,
    clearAutoAdvanceTimer: audio.clearAutoAdvanceTimer,
    resetSleepExpired: audio.resetSleepExpired,
    getSleepFadeVolume: audio.getSleepFadeVolume,
    setAudioPosition: audio.setAudioPosition,
    setIsPlaying: audio.setIsPlaying,
    startNodeAudio: audio.startNodeAudio,
  });

  const selectFable = (fable: AesopFable, autoStart = false) => {
    audio.stopAllPlayback();
    const introNode = resolveFableNode(fable, fable.startNodeKey || 'intro');
    audio.resetForFableSwitch(`${fable.id}::${introNode.nodeKey}`);
    setSelectedFableId(fable.id);
    setCurrentNodeKey(introNode.nodeKey);
    setNodeHistory([]);
    setVisitedChoices([]);
    if (autoStart) {
      audio.startNodeAudio(fable, introNode, null);
    }
  };

  const handleChooseBranch = (choice: StoryNodeChoice) => {
    dismissWordCallout();
    const nextNode = resolveFableNode(activeFable, choice.nextNodeKey);
    setNodeHistory((prev) => [...prev, activeNode.nodeKey]);
    setCurrentNodeKey(nextNode.nodeKey);
    setVisitedChoices((prev) => [...prev, choice.id]);
    persistNodeTransition(activeFable, nextNode, choice.id);
    audio.startNodeAudio(activeFable, nextNode, choice.id);
  };

  const handleNextChapter = () => {
    dismissWordCallout();
    const nextNode = resolveFableNode(activeFable, activeNode.nextNodeKey || 'moral');
    const lastChoice = visitedChoices[visitedChoices.length - 1] ?? null;
    setNodeHistory((prev) => [...prev, activeNode.nodeKey]);
    setCurrentNodeKey(nextNode.nodeKey);
    persistNodeTransition(activeFable, nextNode, lastChoice);
    audio.startNodeAudio(activeFable, nextNode, lastChoice);
  };

  const handlePreviousChapter = () => {
    if (nodeHistory.length === 0) return;
    dismissWordCallout();
    const prevNode = resolveFableNode(activeFable, nodeHistory[nodeHistory.length - 1]);
    const lastChoice = visitedChoices[visitedChoices.length - 1] ?? null;
    setNodeHistory((prev) => prev.slice(0, -1));
    setCurrentNodeKey(prevNode.nodeKey);
    audio.startNodeAudio(activeFable, prevNode, lastChoice);
  };

  const handleReplayIntro = () => {
    dismissWordCallout();
    const introNode = resolveFableNode(activeFable, activeFable.startNodeKey || 'intro');
    setCurrentNodeKey(introNode.nodeKey);
    setNodeHistory([]);
    setVisitedChoices([]);
    audio.startNodeAudio(activeFable, introNode, null);
  };

  const handleNextFable = () => {
    const list = fables.length > 0 ? fables : AESOP_FABLES;
    const currentIdx = list.findIndex((f) => f.id === activeFable.id);
    selectFable(list[(currentIdx + 1) % list.length], true);
  };

  const handleHotspotClick = (hotspot: StoryImageHotspot) => {
    audio.interruptNarration();
    playGreekAudio(hotspot.wordId);
    markWordDiscovered(activeFable.id, hotspot.wordId);
    openWordCallout(activeFable, hotspot.wordId, { xPct: hotspot.xPct, yPct: hotspot.yPct });
    if (!guestPreview) {
      trackHotspotDiscovery({
        activeChild,
        storyId: activeFable.id,
        nodeKey: activeNode.nodeKey,
        wordId: hotspot.wordId,
      });
    }
  };

  const handleWordChipActivated = (wordId: GreekAudioId) => {
    audio.interruptNarration();
    markWordDiscovered(activeFable.id, wordId);
    const match = (activeFable.hotspots ?? []).find((h) => h.wordId === wordId);
    if (match) {
      openWordCallout(activeFable, wordId, { xPct: match.xPct, yPct: match.yPct });
    }
  };

  const handleStoryWordClick = (wordId: GreekAudioId) => {
    audio.interruptNarration();
    playGreekAudio(wordId);
    markWordDiscovered(activeFable.id, wordId);
    openWordCallout(activeFable, wordId);
  };

  const handleReadingPromptClick = (wordId: GreekAudioId) => {
    audio.interruptNarration();
    playGreekAudio(wordId);
    openWordCallout(activeFable, wordId);
  };

  const handleReplayCalloutWord = (wordId: GreekAudioId) => {
    audio.interruptNarration();
    playGreekAudio(wordId);
    openWordCallout(
      activeFable,
      wordId,
      activeCallout ? { xPct: activeCallout.xPct, yPct: activeCallout.yPct } : undefined,
    );
  };

  const handleTogglePlay = () => {
    const lastChoice = visitedChoices[visitedChoices.length - 1] ?? null;
    audio.togglePlayPause(activeFable, activeNode, lastChoice);
  };

  const handleToggleAutoPlay = () => {
    const next = !autoPlay;
    audio.clearAutoAdvanceTimer();
    setAutoPlay(next);
    autoPlayRef.current = next;

    if (next) {
      audio.resetSleepExpired();
      showToast({
        message: 'Αυτόματο Παραμύθι: ON',
        subMessage: 'Bedtime Auto-Play active',
        tone: 'gold',
        durationMs: 1800,
      });
      if (!audio.isPlaying && !soundMuted) {
        const lastChoice = visitedChoices[visitedChoices.length - 1] ?? null;
        audio.resumeOrStartNode(activeFable, activeNode, lastChoice);
      }
    } else {
      showToast({
        message: 'Αυτόματο Παραμύθι: OFF',
        subMessage: 'Auto-Play paused',
        tone: 'cobalt',
        durationMs: 1600,
      });
    }
  };

  const visibleCallout =
    activeCallout && activeCallout.fableId === activeFable.id ? activeCallout : null;

  return {
    fables,
    activeChild,
    activeFable,
    activeNode,
    activeHotspots,
    discoveredWordsByFable,
    completedStoriesInSession,
    nodeHistory,
    soundMuted,
    autoPlay,
    isPlaying: audio.isPlaying,
    duration: audio.duration,
    displayTime: audio.displayTime,
    progressPercent: audio.progressPercent,
    sleepTimerOption: audio.sleepTimerOption,
    sleepRemainingSeconds: audio.sleepRemainingSeconds,
    totalChapters,
    chapterNumber,
    isMoralNode,
    visibleCallout,
    ...readAlong,
    stopAllPlayback: audio.stopAllPlayback,
    selectFable,
    handleChooseBranch,
    handleNextChapter,
    handlePreviousChapter,
    handleReplayIntro,
    handleNextFable,
    handleHotspotClick,
    handleWordChipActivated,
    handleStoryWordClick,
    handleReadingPromptClick,
    handleReplayCalloutWord,
    handleWordStripCapture: audio.handleWordStripCapture,
    handleTogglePlay,
    handleToggleAutoPlay,
    handleSeek: audio.handleSeek,
    handleCycleSleepTimer: audio.handleCycleSleepTimer,
    handleToggleMute: audio.handleToggleMute,
    dismissWordCallout,
  };
}
