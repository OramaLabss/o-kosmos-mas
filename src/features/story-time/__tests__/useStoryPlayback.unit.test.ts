// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type {
  AesopFable,
  ChildProfile,
  StoryChapterNode,
  StoryImageHotspot,
} from '../../../core/types';
import type { ActiveWordCallout, SleepTimerOption } from '../storyTimeHelpers';
import type { ScheduleAutoAdvance } from '../useStoryAudioEngine';

const INTRO_NODE: StoryChapterNode = {
  nodeKey: 'intro',
  nodeType: 'intro',
  chapterNumber: 1,
  totalChapters: 3,
  textEl: 'Εισαγωγή',
  textEn: 'Intro',
  audioId: 'story_tortoise_intro',
  nextNodeKey: 'choice_ch',
};

const CHOICE_NODE: StoryChapterNode = {
  nodeKey: 'choice_ch',
  nodeType: 'choice_outcome',
  chapterNumber: 2,
  totalChapters: 3,
  textEl: 'Επιλογή',
  textEn: 'Choice',
  audioId: 'story_tortoise_journey',
  hotspots: [{ id: 'hs-node', wordId: 'word_chelona', xPct: 40, yPct: 60 }],
  choices: [
    { id: 'c-1', labelEl: 'Α', label: 'A', tone: 'gold', nextNodeKey: 'moral' },
  ],
};

const MORAL_NODE: StoryChapterNode = {
  nodeKey: 'moral',
  nodeType: 'moral',
  chapterNumber: 3,
  totalChapters: 3,
  textEl: 'Δίδαγμα',
  textEn: 'Moral',
  audioId: 'story_tortoise_moral',
};

const FABLE_ONE: AesopFable = {
  id: 'tortoise-and-hare',
  title: 'Tortoise & Hare',
  titleEl: 'Χελώνα & Λαγός',
  imageSrc: '/tortoise.webp',
  durationLabel: '8m',
  durationSeconds: 480,
  sceneCaption: 'Scene',
  sceneCaptionEl: 'Σκηνή',
  moral: 'Slow and steady.',
  moralEl: 'Αργά και σταθερά.',
  paletteAccent: '#FBBF24',
  promptQuestion: 'Q?',
  promptQuestionEl: 'Ε;',
  introAudioId: 'story_tortoise_intro',
  moralAudioId: 'story_tortoise_moral',
  featuredWordIds: ['word_chelona'],
  hotspots: [{ id: 'hs-fable', wordId: 'word_lagos', xPct: 22, yPct: 33 }],
  choices: [],
  startNodeKey: 'intro',
  nodes: { intro: INTRO_NODE, choice_ch: CHOICE_NODE, moral: MORAL_NODE },
};

const FABLE_TWO: AesopFable = {
  ...FABLE_ONE,
  id: 'lion-and-mouse',
  title: 'Lion & Mouse',
  titleEl: 'Λιοντάρι & Ποντίκι',
  startNodeKey: '',
  hotspots: undefined,
  nodes: {
    intro: {
      ...INTRO_NODE,
      chapterNumber: 0,
      totalChapters: 0,
      nextNodeKey: 'ending',
    },
    ending: {
      ...MORAL_NODE,
      nodeKey: 'ending',
      nodeType: 'moral',
    },
  },
};

interface MockStore {
  soundMuted: boolean;
  toggleSoundMuted: () => void;
  cloudFables: AesopFable[];
  children: ChildProfile[];
  activeChildId: string;
}

const mockPlayGreekAudio = vi.fn<(id: string) => void>();
const mockShowToast = vi.fn<(payload: Record<string, unknown>) => void>();
const mockAwardStoryCompletionStars = vi.fn<(fableId: string, stars?: number) => void>();
const mockRecordStoryCloudProgress = vi.fn<(params: Record<string, unknown>) => void>();
const mockTrackHotspotDiscovery = vi.fn<(params: Record<string, unknown>) => void>();
const mockDismissWordCallout = vi.fn<() => void>();
const mockMarkWordDiscovered = vi.fn<(fableId: string, wordId: GreekAudioId) => void>();
const mockOpenWordCallout = vi.fn<
  (fable: AesopFable, wordId: GreekAudioId, coords?: { xPct: number; yPct: number }) => void
>();

const mockStartNodeAudio =
  vi.fn<(fable: AesopFable, node: StoryChapterNode, choice?: string | null) => void>();
const mockStopAllPlayback = vi.fn<() => void>();
const mockResetForFableSwitch = vi.fn<(key: string) => void>();
const mockInterruptNarration = vi.fn<() => void>();
const mockResumeOrStartNode =
  vi.fn<(fable: AesopFable, node: StoryChapterNode, choice: string | null) => void>();
const mockTogglePlayPause =
  vi.fn<(fable: AesopFable, node: StoryChapterNode, choice: string | null) => void>();
const mockClearAutoAdvanceTimer = vi.fn<() => void>();
const mockResetSleepExpired = vi.fn<() => void>();
const mockSetIsPlaying = vi.fn<(playing: boolean) => void>();

let mockActiveCallout: ActiveWordCallout | null = null;
let mockEngineIsPlaying = false;
let mockStoreState: MockStore;
let capturedOnNodeAudioEnded:
  | ((params: {
      fable: AesopFable;
      node: StoryChapterNode;
      lastChoiceId: string | null;
      scheduleAutoAdvance: ScheduleAutoAdvance;
    }) => void)
  | null = null;

vi.mock('../../../core/levelRelease', () => ({
  get AESOP_FABLES() {
    return [FABLE_ONE, FABLE_TWO];
  },
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: string) => mockPlayGreekAudio(id),
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: <T,>(selector: (s: MockStore) => T): T => selector(mockStoreState),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: Record<string, unknown>) => mockShowToast(payload),
}));

vi.mock('../storyTelemetry', () => ({
  awardStoryCompletionStars: (id: string, stars?: number) =>
    mockAwardStoryCompletionStars(id, stars),
  recordStoryCloudProgress: (params: Record<string, unknown>) =>
    mockRecordStoryCloudProgress(params),
  trackHotspotDiscovery: (params: Record<string, unknown>) => mockTrackHotspotDiscovery(params),
}));

vi.mock('../storyTimeHelpers', () => ({
  resolveFableNode: (fable: AesopFable, key: string) => fable.nodes[key] ?? fable.nodes.intro,
}));

vi.mock('../useStoryAudioEngine', () => ({
  useStoryAudioEngine: ({
    onNodeAudioEnded,
  }: {
    onNodeAudioEnded: typeof capturedOnNodeAudioEnded;
  }) => {
    capturedOnNodeAudioEnded = onNodeAudioEnded;
    return {
      isPlaying: mockEngineIsPlaying,
      setIsPlaying: mockSetIsPlaying,
      duration: 30,
      liveAudioTime: 5,
      displayTime: 5,
      progressPercent: 16.6,
      sleepTimerOption: 'Off' as SleepTimerOption,
      sleepRemainingSeconds: null,
      getSleepFadeVolume: () => 1,
      getSleepTimerMinutes: () => 15,
      resetSleepExpired: mockResetSleepExpired,
      handleCycleSleepTimer: vi.fn<() => void>(),
      clearAutoAdvanceTimer: mockClearAutoAdvanceTimer,
      setAudioPosition: vi.fn<(k: string, s: number) => void>(),
      startNodeAudio: mockStartNodeAudio,
      stopAllPlayback: mockStopAllPlayback,
      resetForFableSwitch: mockResetForFableSwitch,
      interruptNarration: mockInterruptNarration,
      handleWordStripCapture: vi.fn<() => void>(),
      resumeOrStartNode: mockResumeOrStartNode,
      togglePlayPause: mockTogglePlayPause,
      handleSeek: vi.fn<(s: number) => void>(),
      handleToggleMute: vi.fn<() => void>(),
    };
  },
}));

vi.mock('../useStoryReadAlong', () => ({
  useStoryReadAlong: () => ({
    chapterWords: ['word_chelona'] as GreekAudioId[],
    highlightCandidateWordIds: ['word_chelona'] as GreekAudioId[],
    discoveredSetForActiveFable: new Set<GreekAudioId>(),
    uniqueFableHotspotWords: ['word_lagos'] as GreekAudioId[],
    discoveredHotspotCount: 0,
    storyTokens: [],
    wordResolution: { activeWordIndex: -1, spokenThroughIndex: -1, inPromptOrOutro: false },
    activeWordRef: { current: null },
    handleSeekToWord: vi.fn<(idx: number) => void>(),
  }),
}));

vi.mock('../useWordCallout', () => ({
  useWordCallout: () => ({
    discoveredWordsByFable: {},
    activeCallout: mockActiveCallout,
    dismissWordCallout: mockDismissWordCallout,
    markWordDiscovered: mockMarkWordDiscovered,
    openWordCallout: mockOpenWordCallout,
  }),
}));

import { useStoryPlayback } from '../useStoryPlayback';

const CHILD: ChildProfile = {
  id: 'child-1',
  displayName: 'Melina',
  age: 6,
  classroomId: null,
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  starBalance: 5,
  laurelPoints: 1,
  dailyMinutesToday: 0,
  completedLevelIds: [],
  levelStars: {},
  unlockedGifts: [],
};

describe('useStoryPlayback', () => {
  beforeEach(() => {
    mockActiveCallout = null;
    mockEngineIsPlaying = false;
    capturedOnNodeAudioEnded = null;
    mockPlayGreekAudio.mockReset();
    mockShowToast.mockReset();
    mockAwardStoryCompletionStars.mockReset();
    mockRecordStoryCloudProgress.mockReset();
    mockTrackHotspotDiscovery.mockReset();
    mockDismissWordCallout.mockReset();
    mockMarkWordDiscovered.mockReset();
    mockOpenWordCallout.mockReset();
    mockStartNodeAudio.mockReset();
    mockStopAllPlayback.mockReset();
    mockResetForFableSwitch.mockReset();
    mockInterruptNarration.mockReset();
    mockResumeOrStartNode.mockReset();
    mockTogglePlayPause.mockReset();
    mockClearAutoAdvanceTimer.mockReset();
    mockResetSleepExpired.mockReset();
    mockSetIsPlaying.mockReset();

    mockStoreState = {
      soundMuted: false,
      toggleSoundMuted: vi.fn<() => void>(),
      cloudFables: [],
      children: [CHILD],
      activeChildId: 'child-1',
    };
  });

  afterEach(() => {
    cleanup();
  });

  it('navigates chapters, branches, history, completion rewards (deduped), word interactions, and autoPlay in family mode', () => {
    const { result, rerender } = renderHook(() => useStoryPlayback(false));

    expect(result.current.fables).toHaveLength(2);
    expect(result.current.activeHotspots).toEqual(FABLE_ONE.hotspots);

    // Previous chapter at root is a no-op
    act(() => {
      result.current.handlePreviousChapter();
    });
    expect(mockStartNodeAudio).not.toHaveBeenCalled();

    // Next chapter -> choice_ch (records non-moral progress & switches to node hotspots)
    act(() => {
      result.current.handleNextChapter();
    });
    expect(result.current.activeNode.nodeKey).toBe('choice_ch');
    expect(result.current.activeHotspots).toEqual(CHOICE_NODE.hotspots);
    expect(mockRecordStoryCloudProgress).toHaveBeenCalledWith(
      expect.objectContaining({ completed: false, nextNode: CHOICE_NODE }),
    );

    // Back chapter -> returns to intro
    act(() => {
      result.current.handlePreviousChapter();
    });
    expect(result.current.activeNode.nodeKey).toBe('intro');

    // Advance again and choose branch -> moral (awards +3 stars once!)
    act(() => {
      result.current.handleNextChapter();
    });
    act(() => {
      result.current.handleChooseBranch(CHOICE_NODE.choices![0]);
    });
    expect(result.current.isMoralNode).toBe(true);
    expect(mockAwardStoryCompletionStars).toHaveBeenCalledTimes(1);
    expect(mockAwardStoryCompletionStars).toHaveBeenCalledWith('tortoise-and-hare', 3);
    expect(result.current.completedStoriesInSession.has('tortoise-and-hare')).toBe(true);

    // Re-reaching moral in same session records cloud session but does NOT re-award stars
    act(() => {
      result.current.handleReplayIntro();
    });
    expect(result.current.activeNode.nodeKey).toBe('intro');
    act(() => {
      result.current.handleChooseBranch(CHOICE_NODE.choices![0]);
    });
    expect(mockAwardStoryCompletionStars).toHaveBeenCalledTimes(1);

    // Hotspot, word chip, story word, reading prompt, and callout replay interactions
    const hs: StoryImageHotspot = { id: 'hs-1', wordId: 'word_lagos', xPct: 22, yPct: 33 };
    mockActiveCallout = { fableId: 'tortoise-and-hare', wordId: 'word_lagos', xPct: 22, yPct: 33 };
    rerender();
    act(() => {
      result.current.handleHotspotClick(hs);
      result.current.handleWordChipActivated('word_lagos' as GreekAudioId);
      result.current.handleWordChipActivated('word_asteri' as GreekAudioId);
      result.current.handleStoryWordClick('word_chelona' as GreekAudioId);
      result.current.handleReadingPromptClick('word_chelona' as GreekAudioId);
      result.current.handleReplayCalloutWord('word_lagos' as GreekAudioId);
      result.current.handleTogglePlay();
    });
    expect(mockTrackHotspotDiscovery).toHaveBeenCalledTimes(1);
    expect(mockTogglePlayPause).toHaveBeenCalledTimes(1);
    expect(result.current.visibleCallout).toEqual(mockActiveCallout);
    expect(mockOpenWordCallout).toHaveBeenLastCalledWith(
      FABLE_ONE,
      'word_lagos',
      { xPct: 22, yPct: 33 },
    );

    // Toggle AutoPlay ON (resumes node with visitedChoice) and OFF
    act(() => {
      result.current.handleToggleAutoPlay();
    });
    expect(result.current.autoPlay).toBe(true);
    expect(mockResumeOrStartNode).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.handleToggleAutoPlay();
    });
    expect(result.current.autoPlay).toBe(false);

    // Toggle AutoPlay ON while already playing skips resumeOrStartNode
    mockEngineIsPlaying = true;
    rerender();
    act(() => {
      result.current.handleToggleAutoPlay();
    });
    expect(mockResumeOrStartNode).toHaveBeenCalledTimes(1);
    mockEngineIsPlaying = false;
    rerender();

    // Next fable (FABLE_TWO has empty startNodeKey, undefined hotspots, 0 chapterNumber/totalChapters, and no moral node)
    act(() => {
      result.current.handleNextFable();
    });
    expect(result.current.activeFable.id).toBe('lion-and-mouse');
    expect(result.current.totalChapters).toBe(7);
    expect(result.current.chapterNumber).toBe(1);
    expect(result.current.activeHotspots).toEqual([]);
    expect(result.current.visibleCallout).toBeNull();

    // Word chip on fable without hotspots, replay intro on empty startNodeKey, togglePlay + autoPlay with empty visitedChoices, and moral completion without nodes.moral key
    act(() => {
      result.current.handleWordChipActivated('word_lagos' as GreekAudioId);
      result.current.handleReplayIntro();
      result.current.handleTogglePlay();
      result.current.handleToggleAutoPlay();
    });
    act(() => {
      result.current.handleToggleAutoPlay();
      result.current.handleNextChapter();
    });

    act(() => {
      result.current.selectFable(FABLE_ONE, false);
    });
    expect(result.current.activeFable.id).toBe('tortoise-and-hare');
  });

  it('handles onNodeAudioEnded auto-advance branches and guestPreview restrictions', () => {
    mockStoreState.cloudFables = [FABLE_TWO];
    mockStoreState.activeChildId = 'missing-id';
    const { result } = renderHook(() => useStoryPlayback(true));

    // Guest preview limits fables to 1 and falls back to children[0]
    expect(result.current.fables).toHaveLength(1);
    expect(result.current.activeChild?.id).toBe('child-1');

    // Guest hotspot click does not track cloud telemetry; replay without activeCallout passes undefined coords
    act(() => {
      result.current.handleHotspotClick({ id: 'h', wordId: 'word_lagos', xPct: 10, yPct: 20 });
      result.current.handleReplayCalloutWord('word_lagos' as GreekAudioId);
    });
    expect(mockTrackHotspotDiscovery).not.toHaveBeenCalled();

    // Guest non-moral chapter transition skips cloud telemetry
    const guestMultiFable: AesopFable = { ...FABLE_ONE, id: 'custom-guest' };
    mockStoreState.cloudFables = [guestMultiFable];
    const { result: guestMulti } = renderHook(() => useStoryPlayback(true));
    act(() => {
      guestMulti.current.handleNextChapter();
    });
    expect(mockRecordStoryCloudProgress).not.toHaveBeenCalled();

    // Guest moral completion shows sign-up toast once and skips cloud telemetry
    act(() => {
      guestMulti.current.handleChooseBranch(CHOICE_NODE.choices![0]);
      guestMulti.current.handleChooseBranch(CHOICE_NODE.choices![0]);
    });
    expect(mockRecordStoryCloudProgress).not.toHaveBeenCalled();
    expect(mockAwardStoryCompletionStars).not.toHaveBeenCalled();
    expect(mockShowToast).toHaveBeenCalledTimes(1);

    const runImmediate: ScheduleAutoAdvance = (fn) => fn();

    // Guest moral onNodeAudioEnded stops playback instead of rotating fables
    act(() => {
      capturedOnNodeAudioEnded?.({
        fable: FABLE_TWO,
        node: MORAL_NODE,
        lastChoiceId: null,
        scheduleAutoAdvance: runImmediate,
      });
    });
    expect(mockSetIsPlaying).toHaveBeenCalledWith(false);

    // Full mode onNodeAudioEnded: nextNodeKey, choices[0], moral fable rotation, and dead-end node
    mockStoreState.cloudFables = [];
    const { result: fullResult } = renderHook(() => useStoryPlayback(false));
    act(() => {
      capturedOnNodeAudioEnded?.({
        fable: FABLE_ONE,
        node: INTRO_NODE,
        lastChoiceId: null,
        scheduleAutoAdvance: runImmediate,
      });
    });
    expect(fullResult.current.activeNode.nodeKey).toBe('choice_ch');

    act(() => {
      capturedOnNodeAudioEnded?.({
        fable: FABLE_ONE,
        node: CHOICE_NODE,
        lastChoiceId: null,
        scheduleAutoAdvance: runImmediate,
      });
    });
    expect(fullResult.current.activeNode.nodeKey).toBe('moral');

    act(() => {
      capturedOnNodeAudioEnded?.({
        fable: FABLE_ONE,
        node: MORAL_NODE,
        lastChoiceId: 'c-1',
        scheduleAutoAdvance: runImmediate,
      });
    });
    expect(fullResult.current.activeFable.id).toBe('lion-and-mouse');

    // Dead-end non-moral node stops playing
    mockSetIsPlaying.mockClear();
    act(() => {
      capturedOnNodeAudioEnded?.({
        fable: FABLE_ONE,
        node: { ...INTRO_NODE, nextNodeKey: undefined },
        lastChoiceId: null,
        scheduleAutoAdvance: runImmediate,
      });
    });
    expect(mockSetIsPlaying).toHaveBeenCalledWith(false);
  });
});
