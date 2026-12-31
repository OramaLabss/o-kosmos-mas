// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { StoryTextToken, ActiveStoryWordResolution } from '../../../core/storyReadAlong';
import type { AesopFable, StoryChapterNode, StoryImageHotspot } from '../../../core/types';

const mockGetWordStartFraction = vi.fn<(params: Record<string, unknown>) => number | null>();
const mockResolveActiveStoryWord =
  vi.fn<(params: Record<string, unknown>) => ActiveStoryWordResolution>();
const mockTokenizeStoryText = vi.fn<(text: string) => StoryTextToken[]>();
const mockGetActiveAudioId = vi.fn<() => string | null>();
const mockResumeGreekAudio = vi.fn<() => boolean>();
const mockSeekGreekAudio = vi.fn<(fraction: number) => void>();
const mockSetGreekAudioVolume = vi.fn<(volume: number) => void>();
const mockIsCatalogWordId = vi.fn<(id: string) => boolean>();

vi.mock('../../../core/storyReadAlong', () => ({
  getWordStartFraction: (params: Record<string, unknown>) => mockGetWordStartFraction(params),
  resolveActiveStoryWord: (params: Record<string, unknown>) => mockResolveActiveStoryWord(params),
  tokenizeStoryText: (text: string) => mockTokenizeStoryText(text),
}));

vi.mock('../../../core/storyWordTimings', () => ({
  STORY_WORD_TIMINGS: {
    story_lion_intro: [{ word: 'Ψηλά', start: 0, end: 0.5 }],
  },
}));

vi.mock('../../../services/mythAudio', () => ({
  getActiveAudioId: () => mockGetActiveAudioId(),
  resumeGreekAudio: () => mockResumeGreekAudio(),
  seekGreekAudio: (fraction: number) => mockSeekGreekAudio(fraction),
  setGreekAudioVolume: (volume: number) => mockSetGreekAudioVolume(volume),
}));

vi.mock('../storyTimeHelpers', () => ({
  isCatalogWordId: (id: string) => mockIsCatalogWordId(id),
}));

import { useStoryReadAlong } from '../useStoryReadAlong';

const SAMPLE_TOKENS: StoryTextToken[] = [
  { raw: 'Ψηλά', isWord: true, wordIndex: 0 },
  { raw: ' ', isWord: false, wordIndex: -1 },
  { raw: 'λιοντάρι', isWord: true, wordIndex: 1 },
];

const INTRO_NODE: StoryChapterNode = {
  nodeKey: 'intro',
  nodeType: 'intro',
  chapterNumber: 1,
  totalChapters: 3,
  textEl: 'Ψηλά λιοντάρι',
  textEn: 'High lion',
  audioId: 'story_lion_intro',
  wordIds: ['word_liontari', 'invalid_word' as GreekAudioId],
  hotspots: [{ id: 'hs-node-1', wordId: 'word_pontiki', xPct: 40, yPct: 50 }],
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
  moralEl: 'Ηθικό κείμενο',
  paletteAccent: '#60A5FA',
  promptQuestion: 'Q?',
  promptQuestionEl: 'Ε;',
  introAudioId: 'story_lion_intro',
  moralAudioId: 'story_lion_moral',
  featuredWordIds: ['word_liontari', 'invalid_feat' as GreekAudioId],
  hotspots: [{ id: 'hs-fab-1', wordId: 'word_elia', xPct: 20, yPct: 30 }],
  choices: [],
  startNodeKey: 'intro',
  nodes: {
    intro: INTRO_NODE,
    bare: { ...INTRO_NODE, nodeKey: 'bare', hotspots: undefined },
  },
};

describe('useStoryReadAlong', () => {
  const clearAutoAdvanceTimer = vi.fn<() => void>();
  const resetSleepExpired = vi.fn<() => void>();
  const getSleepFadeVolume = vi.fn<() => number>();
  const setAudioPosition = vi.fn<(key: string, seconds: number) => void>();
  const setIsPlaying = vi.fn<(playing: boolean) => void>();
  const startNodeAudio = vi.fn<
    (
      fable: AesopFable,
      node: StoryChapterNode,
      lastChoiceId?: string | null,
      seekWordIndex?: number,
    ) => void
  >();

  beforeEach(() => {
    clearAutoAdvanceTimer.mockReset();
    resetSleepExpired.mockReset();
    getSleepFadeVolume.mockReset().mockReturnValue(0.75);
    setAudioPosition.mockReset();
    setIsPlaying.mockReset();
    startNodeAudio.mockReset();

    mockIsCatalogWordId.mockImplementation((id) => id.startsWith('word_'));
    mockTokenizeStoryText.mockReset().mockReturnValue(SAMPLE_TOKENS);
    mockResolveActiveStoryWord.mockReset().mockReturnValue({
      activeWordIndex: -1,
      spokenThroughIndex: -1,
      inPromptOrOutro: false,
    });
    mockGetWordStartFraction.mockReset().mockReturnValue(0.25);
    mockGetActiveAudioId.mockReset().mockReturnValue('story_lion_intro');
    mockResumeGreekAudio.mockReset().mockReturnValue(true);
    mockSeekGreekAudio.mockReset();
    mockSetGreekAudioVolume.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('computes chapterWords, candidates, unique hotspot counts, moral text tokenization, and scrolls active word into view', () => {
    const activeHotspots: StoryImageHotspot[] = [
      { id: 'hs-1', wordId: 'word_feggari', xPct: 80, yPct: 20 },
      { id: 'hs-bad', wordId: 'bad_id' as GreekAudioId, xPct: 10, yPct: 10 },
    ];
    mockResolveActiveStoryWord.mockReturnValue({
      activeWordIndex: 1,
      spokenThroughIndex: 1,
      inPromptOrOutro: false,
    });

    const scrollIntoView = vi.fn<() => void>();
    const soundMutedRef = { current: false };

    const { result, rerender } = renderHook(
      ({
        node,
        fable,
        isMoral,
        isPlaying,
        liveAudioTime,
      }: {
        node: StoryChapterNode;
        fable: AesopFable;
        isMoral: boolean;
        isPlaying: boolean;
        liveAudioTime: number;
      }) =>
        useStoryReadAlong({
          activeFable: fable,
          activeNode: node,
          activeHotspots,
          discoveredWordsByFable: {
            'lion-and-mouse': ['word_elia', 'word_pontiki'],
          },
          isMoralNode: isMoral,
          isPlaying,
          liveAudioTime,
          duration: 20,
          nodeInstanceKey: 'lion-and-mouse::intro',
          visitedChoices: [],
          soundMutedRef,
          clearAutoAdvanceTimer,
          resetSleepExpired,
          getSleepFadeVolume,
          setAudioPosition,
          setIsPlaying,
          startNodeAudio,
        }),
      {
        initialProps: {
          node: INTRO_NODE,
          fable: FABLE,
          isMoral: false,
          isPlaying: false,
          liveAudioTime: 1.5,
        },
      },
    );

    expect(result.current.chapterWords).toEqual(['word_liontari']);
    expect(result.current.highlightCandidateWordIds).toEqual(['word_liontari', 'word_feggari']);
    expect(result.current.uniqueFableHotspotWords).toEqual(['word_elia', 'word_pontiki']);
    expect(result.current.discoveredHotspotCount).toBe(2);
    expect(mockTokenizeStoryText).toHaveBeenCalledWith('Ψηλά λιοντάρι');
    // Paused with liveAudioTime > 0.01 and matching audioId keeps narration active
    expect(mockResolveActiveStoryWord).toHaveBeenLastCalledWith(
      expect.objectContaining({ isActive: true }),
    );

    // Attach activeWordRef and change activeWordIndex to trigger scrollIntoView
    result.current.activeWordRef.current = {
      scrollIntoView,
    } as unknown as HTMLButtonElement;
    mockResolveActiveStoryWord.mockReturnValue({
      activeWordIndex: 0,
      spokenThroughIndex: 0,
      inPromptOrOutro: false,
    });

    // Fallback to featuredWordIds when node.wordIds is undefined, moral text when isMoralNode, and bare fable hotspots
    const bareFable: AesopFable = {
      ...FABLE,
      id: 'other-fable',
      hotspots: undefined,
      nodes: undefined as unknown as AesopFable['nodes'],
    };
    const nodeWithoutWordIds: StoryChapterNode = { ...INTRO_NODE, wordIds: undefined };
    rerender({
      node: nodeWithoutWordIds,
      fable: bareFable,
      isMoral: true,
      isPlaying: false,
      liveAudioTime: 0,
    });

    expect(result.current.chapterWords).toEqual(['word_liontari']);
    expect(result.current.discoveredHotspotCount).toBe(0);
    expect(mockTokenizeStoryText).toHaveBeenLastCalledWith('Ηθικό κείμενο');
    expect(mockResolveActiveStoryWord).toHaveBeenLastCalledWith(
      expect.objectContaining({ isActive: false }),
    );
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', behavior: 'smooth' });
  });

  it('seeks active audio in-place (resuming when paused) or starts node audio when inactive, and ignores seeks while muted', () => {
    const soundMutedRef = { current: true };
    const { result, rerender } = renderHook(
      ({
        isPlaying,
        duration,
        visitedChoices,
      }: {
        isPlaying: boolean;
        duration: number;
        visitedChoices: string[];
      }) =>
        useStoryReadAlong({
          activeFable: FABLE,
          activeNode: INTRO_NODE,
          activeHotspots: [],
          discoveredWordsByFable: {},
          isMoralNode: false,
          isPlaying,
          liveAudioTime: 2,
          duration,
          nodeInstanceKey: 'lion-and-mouse::intro',
          visitedChoices,
          soundMutedRef,
          clearAutoAdvanceTimer,
          resetSleepExpired,
          getSleepFadeVolume,
          setAudioPosition,
          setIsPlaying,
          startNodeAudio,
        }),
      {
        initialProps: { isPlaying: false, duration: 20, visitedChoices: ['choice-1'] },
      },
    );

    // 1. Muted -> early return
    act(() => {
      result.current.handleSeekToWord(1);
    });
    expect(clearAutoAdvanceTimer).not.toHaveBeenCalled();

    // 2. Unmuted, active audio loaded, paused, resume succeeds -> seeks and resumes
    soundMutedRef.current = false;
    act(() => {
      result.current.handleSeekToWord(1);
    });
    expect(clearAutoAdvanceTimer).toHaveBeenCalledTimes(1);
    expect(resetSleepExpired).toHaveBeenCalledTimes(1);
    expect(setAudioPosition).toHaveBeenCalledWith('lion-and-mouse::intro', 5);
    expect(mockSeekGreekAudio).toHaveBeenCalledWith(0.25);
    expect(mockSetGreekAudioVolume).toHaveBeenCalledWith(0.75);
    expect(setIsPlaying).toHaveBeenCalledWith(true);

    // 3. Already playing -> seeks in-place without calling resumeGreekAudio
    mockResumeGreekAudio.mockClear();
    rerender({ isPlaying: true, duration: 20, visitedChoices: ['choice-1'] });
    act(() => {
      result.current.handleSeekToWord(0);
    });
    expect(mockResumeGreekAudio).not.toHaveBeenCalled();

    // 4. Paused but resumeGreekAudio returns false -> does not setIsPlaying(true)
    setIsPlaying.mockClear();
    mockResumeGreekAudio.mockReturnValue(false);
    rerender({ isPlaying: false, duration: 20, visitedChoices: ['choice-1'] });
    act(() => {
      result.current.handleSeekToWord(0);
    });
    expect(setIsPlaying).not.toHaveBeenCalled();

    // 5. getWordStartFraction returns null -> falls back to startNodeAudio with lastChoice
    mockGetWordStartFraction.mockReturnValue(null);
    act(() => {
      result.current.handleSeekToWord(1);
    });
    expect(startNodeAudio).toHaveBeenCalledWith(FABLE, INTRO_NODE, 'choice-1', 1);

    // 6. Different active audio ID and empty visitedChoices -> passes null choice to startNodeAudio
    mockGetActiveAudioId.mockReturnValue('other_audio');
    rerender({ isPlaying: false, duration: 0, visitedChoices: [] });
    act(() => {
      result.current.handleSeekToWord(0);
    });
    expect(startNodeAudio).toHaveBeenLastCalledWith(FABLE, INTRO_NODE, null, 0);
  });
});
