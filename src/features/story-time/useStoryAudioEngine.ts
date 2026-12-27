import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { getWordStartFraction, tokenizeStoryText } from '../../core/storyReadAlong';
import { STORY_WORD_TIMINGS } from '../../core/storyWordTimings';
import type { AesopFable, StoryChapterNode } from '../../core/types';
import {
  getActiveAudioId,
  getGreekAudioPlaybackPosition,
  pauseGreekAudio,
  playGreekAudio,
  resumeGreekAudio,
  seekGreekAudio,
  setGreekAudioVolume,
  stopGreekAudio,
} from '../../services/mythAudio';
import { AUTO_ADVANCE_DELAY_MS } from './storyTimeHelpers';
import { useSleepTimer } from './useSleepTimer';

export type ScheduleAutoAdvance = (action: () => void) => void;

interface UseStoryAudioEngineParams {
  activeAudioId: StoryChapterNode['audioId'];
  nodeInstanceKey: string;
  soundMuted: boolean;
  soundMutedRef: MutableRefObject<boolean>;
  autoPlayRef: MutableRefObject<boolean>;
  dismissWordCallout: () => void;
  toggleSoundMuted: () => void;
  onNodeAudioEnded: (params: {
    fable: AesopFable;
    node: StoryChapterNode;
    lastChoiceId: string | null;
    scheduleAutoAdvance: ScheduleAutoAdvance;
  }) => void;
}

export function useStoryAudioEngine({
  activeAudioId,
  nodeInstanceKey,
  soundMuted,
  soundMutedRef,
  autoPlayRef,
  dismissWordCallout,
  toggleSoundMuted,
  onNodeAudioEnded,
}: UseStoryAudioEngineParams) {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [liveAudioPos, setLiveAudioPos] = useState<{ key: string; time: number }>({
    key: '',
    time: 0,
  });

  const playbackTokenRef = useRef(0);
  const autoAdvanceTimeoutRef = useRef<number | null>(null);
  const pendingSeekWordIndexRef = useRef<number | null>(null);
  const onNodeAudioEndedRef = useRef(onNodeAudioEnded);

  useEffect(() => {
    onNodeAudioEndedRef.current = onNodeAudioEnded;
  }, [onNodeAudioEnded]);

  const liveAudioTime = liveAudioPos.key === nodeInstanceKey ? liveAudioPos.time : 0;

  const clearAutoAdvanceTimer = useCallback(() => {
    if (autoAdvanceTimeoutRef.current !== null) {
      window.clearTimeout(autoAdvanceTimeoutRef.current);
      autoAdvanceTimeoutRef.current = null;
    }
  }, []);

  const handleSleepExpire = useCallback(() => {
    clearAutoAdvanceTimer();
    playbackTokenRef.current += 1;
    setIsPlaying(false);
  }, [clearAutoAdvanceTimer]);

  const sleepTimer = useSleepTimer({ onExpire: handleSleepExpire });
  const { sleepExpiredRef, getSleepFadeVolume, resetSleepExpired } = sleepTimer;

  const setAudioPosition = useCallback((key: string, seconds: number) => {
    setCurrentTime(seconds);
    setLiveAudioPos({ key, time: seconds });
  }, []);

  const startNodeAudio = useCallback(
    (
      fable: AesopFable,
      node: StoryChapterNode,
      lastChoiceId?: string | null,
      seekWordIndex?: number,
    ) => {
      clearAutoAdvanceTimer();
      const token = ++playbackTokenRef.current;
      resetSleepExpired();
      pendingSeekWordIndexRef.current = seekWordIndex ?? null;

      const targetKey = `${fable.id}::${node.nodeKey}`;
      setCurrentTime(0);
      setLiveAudioPos({ key: targetKey, time: 0 });
      setDuration(0);

      if (soundMutedRef.current) {
        pendingSeekWordIndexRef.current = null;
        stopGreekAudio();
        setIsPlaying(false);
        return;
      }

      setIsPlaying(true);

      const isMoral = node.nodeType === 'moral' || node.nodeKey === 'moral';
      const nodeTokens = tokenizeStoryText(isMoral ? fable.moralEl : node.textEl);
      const nodeTimings = STORY_WORD_TIMINGS[node.audioId];

      const scheduleAutoAdvance: ScheduleAutoAdvance = (action) => {
        autoAdvanceTimeoutRef.current = window.setTimeout(() => {
          autoAdvanceTimeoutRef.current = null;
          if (
            playbackTokenRef.current !== token ||
            !autoPlayRef.current ||
            sleepExpiredRef.current ||
            soundMutedRef.current
          ) {
            return;
          }
          dismissWordCallout();
          action();
        }, AUTO_ADVANCE_DELAY_MS);
      };

      playGreekAudio(node.audioId, {
        volume: getSleepFadeVolume(),
        onTimeUpdate: (time, dur) => {
          if (playbackTokenRef.current !== token) return;

          if (dur > 0 && pendingSeekWordIndexRef.current !== null) {
            const targetIdx = pendingSeekWordIndexRef.current;
            pendingSeekWordIndexRef.current = null;
            const frac = getWordStartFraction({
              tokens: nodeTokens,
              wordIndex: targetIdx,
              duration: dur,
              timings: nodeTimings,
            });
            if (frac !== null) {
              const seekSec = frac * dur;
              seekGreekAudio(frac);
              setCurrentTime(seekSec);
              setLiveAudioPos({ key: targetKey, time: seekSec });
              setDuration(dur);
              return;
            }
          }

          setCurrentTime(time);
          setDuration(dur);
        },
        onEnded: () => {
          if (playbackTokenRef.current !== token || sleepExpiredRef.current) return;
          if (!autoPlayRef.current) {
            setIsPlaying(false);
            return;
          }
          onNodeAudioEndedRef.current({
            fable,
            node,
            lastChoiceId: lastChoiceId ?? null,
            scheduleAutoAdvance,
          });
        },
      });
    },
    [
      autoPlayRef,
      clearAutoAdvanceTimer,
      dismissWordCallout,
      getSleepFadeVolume,
      resetSleepExpired,
      sleepExpiredRef,
      soundMutedRef,
    ],
  );

  useEffect(() => {
    return () => {
      clearAutoAdvanceTimer();
      playbackTokenRef.current += 1;
      stopGreekAudio();
    };
  }, [clearAutoAdvanceTimer]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    let rafId = 0;

    const tick = () => {
      const pos = getGreekAudioPlaybackPosition();
      if (pos && pos.id === activeAudioId) {
        setLiveAudioPos({ key: nodeInstanceKey, time: pos.currentTime });
        if (pos.duration > 0) {
          setDuration((prev) =>
            Math.abs(prev - pos.duration) > 0.05 ? pos.duration : prev,
          );
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, activeAudioId, nodeInstanceKey]);

  const stopAllPlayback = useCallback(() => {
    clearAutoAdvanceTimer();
    dismissWordCallout();
    playbackTokenRef.current += 1;
    stopGreekAudio();
  }, [clearAutoAdvanceTimer, dismissWordCallout]);

  const resetForFableSwitch = useCallback((targetKey: string) => {
    resetSleepExpired();
    pendingSeekWordIndexRef.current = null;
    setCurrentTime(0);
    setLiveAudioPos({ key: targetKey, time: 0 });
    setDuration(0);
    setIsPlaying(false);
  }, [resetSleepExpired]);

  const interruptNarration = useCallback(() => {
    clearAutoAdvanceTimer();
    playbackTokenRef.current += 1;
    setIsPlaying(false);
  }, [clearAutoAdvanceTimer]);

  const handleWordStripCapture = useCallback(() => {
    clearAutoAdvanceTimer();
    if (isPlaying) {
      playbackTokenRef.current += 1;
      setIsPlaying(false);
    }
  }, [clearAutoAdvanceTimer, isPlaying]);

  const resumeOrStartNode = useCallback(
    (fable: AesopFable, node: StoryChapterNode, lastChoiceId: string | null) => {
      const canResume =
        getActiveAudioId() === node.audioId &&
        (duration <= 0 || currentTime < Math.max(0, duration - 0.15)) &&
        resumeGreekAudio();

      if (canResume) {
        setGreekAudioVolume(getSleepFadeVolume());
        setIsPlaying(true);
      } else {
        startNodeAudio(fable, node, lastChoiceId);
      }
    },
    [currentTime, duration, getSleepFadeVolume, startNodeAudio],
  );

  const togglePlayPause = useCallback(
    (fable: AesopFable, node: StoryChapterNode, lastChoiceId: string | null) => {
      if (isPlaying) {
        clearAutoAdvanceTimer();
        pauseGreekAudio();
        setIsPlaying(false);
        return;
      }
      if (soundMuted) return;
      resetSleepExpired();
      resumeOrStartNode(fable, node, lastChoiceId);
    },
    [clearAutoAdvanceTimer, isPlaying, resetSleepExpired, resumeOrStartNode, soundMuted],
  );

  const handleSeek = useCallback(
    (nextSeconds: number) => {
      if (!Number.isFinite(nextSeconds) || duration <= 0 || getActiveAudioId() !== activeAudioId) {
        return;
      }
      const clamped = Math.max(0, Math.min(duration, nextSeconds));
      setCurrentTime(clamped);
      setLiveAudioPos({ key: nodeInstanceKey, time: clamped });
      seekGreekAudio(clamped / duration);
    },
    [activeAudioId, duration, nodeInstanceKey],
  );

  const handleToggleMute = useCallback(() => {
    clearAutoAdvanceTimer();
    if (!soundMuted) {
      playbackTokenRef.current += 1;
      stopGreekAudio();
      setIsPlaying(false);
    }
    toggleSoundMuted();
  }, [clearAutoAdvanceTimer, soundMuted, toggleSoundMuted]);

  const displayTime = isPlaying ? liveAudioTime : currentTime;
  const progressPercent = duration > 0 ? Math.min(100, (displayTime / duration) * 100) : 0;

  return {
    isPlaying,
    setIsPlaying,
    duration,
    liveAudioTime,
    displayTime,
    progressPercent,
    sleepTimerOption: sleepTimer.sleepTimerOption,
    sleepRemainingSeconds: sleepTimer.sleepRemainingSeconds,
    getSleepFadeVolume,
    getSleepTimerMinutes: sleepTimer.getSleepTimerMinutes,
    resetSleepExpired,
    handleCycleSleepTimer: sleepTimer.handleCycleSleepTimer,
    clearAutoAdvanceTimer,
    setAudioPosition,
    startNodeAudio,
    stopAllPlayback,
    resetForFableSwitch,
    interruptNarration,
    handleWordStripCapture,
    resumeOrStartNode,
    togglePlayPause,
    handleSeek,
    handleToggleMute,
  };
}
