// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AesopFable, StoryChapterNode } from '../../../core/types';
import type { SleepTimerOption } from '../storyTimeHelpers';
import type { ScheduleAutoAdvance } from '../useStoryAudioEngine';

interface PlayAudioOptions {
  volume?: number;
  onTimeUpdate?: (time: number, duration: number) => void;
  onEnded?: () => void;
}

const mockGetWordStartFraction = vi.fn<(params: Record<string, unknown>) => number | null>();
const mockTokenizeStoryText = vi.fn<(text: string) => unknown[]>();
const mockGetActiveAudioId = vi.fn<() => string | null>();
const mockGetGreekAudioPlaybackPosition =
  vi.fn<() => { id: string; currentTime: number; duration: number } | null>();
const mockPauseGreekAudio = vi.fn<() => void>();
const mockPlayGreekAudio = vi.fn<(id: string, opts?: PlayAudioOptions) => void>();
const mockResumeGreekAudio = vi.fn<() => boolean>();
const mockSeekGreekAudio = vi.fn<(fraction: number) => void>();
const mockSetGreekAudioVolume = vi.fn<(volume: number) => void>();
const mockStopGreekAudio = vi.fn<() => void>();

let capturedSleepExpire: (() => void) | null = null;
const mockSleepExpiredRef = { current: false };
const mockGetSleepFadeVolume = vi.fn<() => number>();
const mockGetSleepTimerMinutes = vi.fn<() => number | null>();
const mockResetSleepExpired = vi.fn<() => void>();
const mockHandleCycleSleepTimer = vi.fn<() => void>();

vi.mock('../../../core/storyReadAlong', () => ({
  getWordStartFraction: (params: Record<string, unknown>) => mockGetWordStartFraction(params),
  tokenizeStoryText: (text: string) => mockTokenizeStoryText(text),
}));

vi.mock('../../../core/storyWordTimings', () => ({
  STORY_WORD_TIMINGS: {},
}));

vi.mock('../../../services/mythAudio', () => ({
  getActiveAudioId: () => mockGetActiveAudioId(),
  getGreekAudioPlaybackPosition: () => mockGetGreekAudioPlaybackPosition(),
  pauseGreekAudio: () => mockPauseGreekAudio(),
  playGreekAudio: (id: string, opts?: PlayAudioOptions) => mockPlayGreekAudio(id, opts),
  resumeGreekAudio: () => mockResumeGreekAudio(),
  seekGreekAudio: (fraction: number) => mockSeekGreekAudio(fraction),
  setGreekAudioVolume: (volume: number) => mockSetGreekAudioVolume(volume),
  stopGreekAudio: () => mockStopGreekAudio(),
}));

vi.mock('../storyTimeHelpers', () => ({
  AUTO_ADVANCE_DELAY_MS: 1500,
}));

vi.mock('../useSleepTimer', () => ({
  useSleepTimer: ({ onExpire }: { onExpire: () => void }) => {
    capturedSleepExpire = onExpire;
    return {
      sleepTimerOption: 'Off' as SleepTimerOption,
      sleepRemainingSeconds: null,
      sleepExpiredRef: mockSleepExpiredRef,
      getSleepFadeVolume: mockGetSleepFadeVolume,
      getSleepTimerMinutes: mockGetSleepTimerMinutes,
      resetSleepExpired: mockResetSleepExpired,
      handleCycleSleepTimer: mockHandleCycleSleepTimer,
    };
  },
}));

import { useStoryAudioEngine } from '../useStoryAudioEngine';

const INTRO_NODE: StoryChapterNode = {
  nodeKey: 'intro',
  nodeType: 'intro',
  chapterNumber: 1,
  totalChapters: 3,
  textEl: 'Κείμενο εισαγωγής',
  textEn: 'Intro text',
  audioId: 'story_lion_intro',
};

const MORAL_NODE: StoryChapterNode = {
  ...INTRO_NODE,
  nodeKey: 'moral',
  nodeType: 'moral',
  audioId: 'story_lion_moral',
};

const FABLE: AesopFable = {
  id: 'lion-and-mouse',
  title: 'Lion & Mouse',
  titleEl: 'Λιοντάρι & Ποντίκι',
  imageSrc: '/lion.webp',
  durationLabel: '10m',
  durationSeconds: 600,
  sceneCaption: 'Scene',
  sceneCaptionEl: 'Σκηνή',
  moral: 'Kindness',
  moralEl: 'Ηθικό δίδαγμα',
  paletteAccent: '#60A5FA',
  promptQuestion: 'Q?',
  promptQuestionEl: 'Ε;',
  introAudioId: 'story_lion_intro',
  moralAudioId: 'story_lion_moral',
  featuredWordIds: [],
  choices: [],
  startNodeKey: 'intro',
  nodes: { intro: INTRO_NODE, moral: MORAL_NODE },
};

describe('useStoryAudioEngine', () => {
  let lastPlayOptions: PlayAudioOptions | undefined;
  const dismissWordCallout = vi.fn<() => void>();
  const toggleSoundMuted = vi.fn<() => void>();
  const onNodeAudioEnded = vi.fn<
    (params: {
      fable: AesopFable;
      node: StoryChapterNode;
      lastChoiceId: string | null;
      scheduleAutoAdvance: ScheduleAutoAdvance;
    }) => void
  >();

  beforeEach(() => {
    vi.useFakeTimers();
    capturedSleepExpire = null;
    lastPlayOptions = undefined;
    mockSleepExpiredRef.current = false;

    dismissWordCallout.mockReset();
    toggleSoundMuted.mockReset();
    onNodeAudioEnded.mockReset();

    mockGetWordStartFraction.mockReset().mockReturnValue(0.5);
    mockTokenizeStoryText.mockReset().mockReturnValue([{ raw: 'Κείμενο', isWord: true, wordIndex: 0 }]);
    mockGetActiveAudioId.mockReset().mockReturnValue('story_lion_intro');
    mockGetGreekAudioPlaybackPosition.mockReset().mockReturnValue(null);
    mockPauseGreekAudio.mockReset();
    mockPlayGreekAudio.mockReset().mockImplementation((_id, opts) => {
      lastPlayOptions = opts;
    });
    mockResumeGreekAudio.mockReset().mockReturnValue(true);
    mockSeekGreekAudio.mockReset();
    mockSetGreekAudioVolume.mockReset();
    mockStopGreekAudio.mockReset();
    mockGetSleepFadeVolume.mockReset().mockReturnValue(0.9);
    mockGetSleepTimerMinutes.mockReset().mockReturnValue(null);
    mockResetSleepExpired.mockReset();
    mockHandleCycleSleepTimer.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function setup(overrides: { soundMuted?: boolean; autoPlay?: boolean; key?: string } = {}) {
    const soundMutedRef = { current: overrides.soundMuted ?? false };
    const autoPlayRef = { current: overrides.autoPlay ?? false };
    const hook = renderHook(
      ({ soundMuted, key }: { soundMuted: boolean; key: string }) =>
        useStoryAudioEngine({
          activeAudioId: 'story_lion_intro',
          nodeInstanceKey: key,
          soundMuted,
          soundMutedRef,
          autoPlayRef,
          dismissWordCallout,
          toggleSoundMuted,
          onNodeAudioEnded,
        }),
      {
        initialProps: {
          soundMuted: overrides.soundMuted ?? false,
          key: overrides.key ?? 'lion-and-mouse::intro',
        },
      },
    );
    return { ...hook, soundMutedRef, autoPlayRef };
  }

  it('handles startNodeAudio when muted, pending word seeks, time updates, RAF ticks, and auto-advance guards', () => {
    let rafCallback: FrameRequestCallback | null = null;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallback = cb;
      return 101;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const { result, soundMutedRef, autoPlayRef, unmount } = setup();

    // Muted startNodeAudio stops audio without playing
    soundMutedRef.current = true;
    act(() => {
      result.current.startNodeAudio(FABLE, INTRO_NODE, null, 2);
    });
    expect(mockStopGreekAudio).toHaveBeenCalledTimes(1);
    expect(result.current.isPlaying).toBe(false);

    // Unmuted startNodeAudio with pending seek word index
    soundMutedRef.current = false;
    act(() => {
      result.current.startNodeAudio(FABLE, INTRO_NODE, 'c1', 1);
    });
    expect(result.current.isPlaying).toBe(true);
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('story_lion_intro', expect.any(Object));

    // Pending seek resolved on first timeUpdate with duration > 0
    act(() => {
      lastPlayOptions?.onTimeUpdate?.(0.2, 20);
    });
    expect(mockSeekGreekAudio).toHaveBeenCalledWith(0.5);
    expect(result.current.duration).toBe(20);

    // Normal timeUpdate when no pending seek remains
    act(() => {
      lastPlayOptions?.onTimeUpdate?.(6, 20);
    });

    // RAF tick with null position, mismatched audio id, and 0 duration
    mockGetGreekAudioPlaybackPosition.mockReturnValue(null);
    act(() => {
      rafCallback?.(8);
    });
    mockGetGreekAudioPlaybackPosition.mockReturnValue({
      id: 'different_audio',
      currentTime: 2,
      duration: 10,
    });
    act(() => {
      rafCallback?.(10);
    });
    mockGetGreekAudioPlaybackPosition.mockReturnValue({
      id: 'story_lion_intro',
      currentTime: 3,
      duration: 0,
    });
    act(() => {
      rafCallback?.(12);
    });

    // RAF tick updates liveAudioTime and duration (when delta > 0.05 and when <= 0.05)
    mockGetGreekAudioPlaybackPosition.mockReturnValue({
      id: 'story_lion_intro',
      currentTime: 8,
      duration: 20.5,
    });
    act(() => {
      rafCallback?.(16);
    });
    expect(result.current.liveAudioTime).toBe(8);
    expect(result.current.duration).toBe(20.5);
    expect(result.current.progressPercent).toBeCloseTo((8 / 20.5) * 100, 3);

    mockGetGreekAudioPlaybackPosition.mockReturnValue({
      id: 'story_lion_intro',
      currentTime: 9,
      duration: 20.52,
    });
    act(() => {
      rafCallback?.(32);
    });
    expect(result.current.duration).toBe(20.5);

    const stalePlayOpts = lastPlayOptions;

    // Pending seek when getWordStartFraction returns null falls back to regular time update
    mockGetWordStartFraction.mockReturnValueOnce(null);
    act(() => {
      result.current.startNodeAudio(FABLE, MORAL_NODE, undefined, 0);
    });
    // Stale token callbacks from previous startNodeAudio are ignored
    act(() => {
      stalePlayOpts?.onTimeUpdate?.(99, 99);
      stalePlayOpts?.onEnded?.();
    });
    expect(mockTokenizeStoryText).toHaveBeenLastCalledWith('Ηθικό δίδαγμα');
    const activePlayOpts = lastPlayOptions;
    act(() => {
      activePlayOpts?.onTimeUpdate?.(3, 15);
    });
    expect(result.current.duration).toBe(15);

    // onEnded when autoPlay is false stops playing
    autoPlayRef.current = false;
    act(() => {
      activePlayOpts?.onEnded?.();
    });
    expect(result.current.isPlaying).toBe(false);

    // onEnded when autoPlay is true schedules auto-advance and runs action after delay
    autoPlayRef.current = true;
    const autoAction = vi.fn<() => void>();
    onNodeAudioEnded.mockImplementation(({ scheduleAutoAdvance }) => {
      scheduleAutoAdvance(autoAction);
    });
    act(() => {
      result.current.startNodeAudio(FABLE, INTRO_NODE);
    });
    act(() => {
      lastPlayOptions?.onEnded?.();
    });
    expect(onNodeAudioEnded).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(dismissWordCallout).toHaveBeenCalledTimes(1);
    expect(autoAction).toHaveBeenCalledTimes(1);

    // clearAutoAdvanceTimer cancels an in-flight scheduled auto-advance timeout
    act(() => {
      lastPlayOptions?.onEnded?.();
    });
    act(() => {
      result.current.clearAutoAdvanceTimer();
      vi.advanceTimersByTime(1500);
    });
    expect(autoAction).toHaveBeenCalledTimes(1);

    // Scheduled auto-advance aborts if muted before timer fires
    act(() => {
      lastPlayOptions?.onEnded?.();
    });
    soundMutedRef.current = true;
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(autoAction).toHaveBeenCalledTimes(1);

    // onEnded when sleepExpiredRef is true is ignored
    soundMutedRef.current = false;
    mockSleepExpiredRef.current = true;
    act(() => {
      lastPlayOptions?.onEnded?.();
    });
    mockSleepExpiredRef.current = false;

    // Sleep expiration invalidates token and sets isPlaying false
    soundMutedRef.current = false;
    act(() => {
      capturedSleepExpire?.();
    });
    expect(result.current.isPlaying).toBe(false);

    unmount();
    expect(mockStopGreekAudio).toHaveBeenCalled();
  });

  it('supports play/pause, resume vs restart, seek clamping/NaN guard, mute toggle, word strip capture, and fable reset', () => {
    const { result, rerender } = setup();

    // Seek ignored when duration <= 0
    act(() => {
      result.current.handleSeek(5);
    });
    expect(mockSeekGreekAudio).not.toHaveBeenCalled();

    // Start playing and load duration = 10, currentTime = 4
    act(() => {
      result.current.startNodeAudio(FABLE, INTRO_NODE, null);
    });
    act(() => {
      lastPlayOptions?.onTimeUpdate?.(4, 10);
    });

    // Valid seek clamps to [0, duration], NaN seek is ignored
    act(() => {
      result.current.handleSeek(Number.NaN);
      result.current.handleSeek(25);
    });
    expect(mockSeekGreekAudio).toHaveBeenCalledTimes(1);
    expect(mockSeekGreekAudio).toHaveBeenCalledWith(1);

    // togglePlayPause while playing pauses narration
    act(() => {
      result.current.togglePlayPause(FABLE, INTRO_NODE, null);
    });
    expect(mockPauseGreekAudio).toHaveBeenCalledTimes(1);
    expect(result.current.isPlaying).toBe(false);
    expect(result.current.displayTime).toBe(10);

    // togglePlayPause when near end (10 >= 10 - 0.15) restarts via startNodeAudio instead of resuming
    mockPlayGreekAudio.mockClear();
    act(() => {
      result.current.togglePlayPause(FABLE, INTRO_NODE, null);
    });
    expect(mockPlayGreekAudio).toHaveBeenCalledTimes(1);

    // Set position mid-way (3s of 10s), pause, then togglePlayPause resumes in-place
    act(() => {
      lastPlayOptions?.onTimeUpdate?.(3, 10);
      result.current.setAudioPosition('lion-and-mouse::intro', 3);
    });
    act(() => {
      result.current.togglePlayPause(FABLE, INTRO_NODE, null);
    });
    mockPlayGreekAudio.mockClear();
    act(() => {
      result.current.togglePlayPause(FABLE, INTRO_NODE, null);
    });
    expect(mockResumeGreekAudio).toHaveBeenCalledTimes(1);
    expect(mockSetGreekAudioVolume).toHaveBeenCalledWith(0.9);
    expect(mockPlayGreekAudio).not.toHaveBeenCalled();
    expect(result.current.isPlaying).toBe(true);

    // handleWordStripCapture interrupts playing audio (and is safe when already paused)
    act(() => {
      result.current.handleWordStripCapture();
    });
    expect(result.current.isPlaying).toBe(false);
    act(() => {
      result.current.handleWordStripCapture();
    });

    // interruptNarration, stopAllPlayback, resetForFableSwitch
    act(() => {
      result.current.interruptNarration();
      result.current.stopAllPlayback();
      result.current.resetForFableSwitch('other::intro');
    });
    expect(result.current.liveAudioTime).toBe(0);
    expect(result.current.duration).toBe(0);

    // handleToggleMute when unmuted stops audio; when muted does not call stopGreekAudio
    mockStopGreekAudio.mockClear();
    act(() => {
      result.current.handleToggleMute();
    });
    expect(mockStopGreekAudio).toHaveBeenCalledTimes(1);
    expect(toggleSoundMuted).toHaveBeenCalledTimes(1);

    rerender({ soundMuted: true, key: 'lion-and-mouse::intro' });
    mockStopGreekAudio.mockClear();
    // togglePlayPause while muted is a no-op
    act(() => {
      result.current.togglePlayPause(FABLE, INTRO_NODE, null);
      result.current.handleToggleMute();
    });
    expect(mockStopGreekAudio).not.toHaveBeenCalled();
    expect(toggleSoundMuted).toHaveBeenCalledTimes(2);
  });
});
