// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioEntry, GreekAudioId } from '../../../core/greekAudioCatalog';
import type {
  VillageDiscoveryItem,
  VillageZone,
  VillageZoneId,
} from '../../../core/villageScavengerHunt';
import type {
  PlayfulVillageActionId,
  PlayfulVillageReaction,
} from '../../../core/villageStarShop';
import type { PlatformStoreState } from '../../../store/usePlatformStore';

const { catalogMock, reactionsMock } = vi.hoisted(() => ({
  catalogMock: {
    cat_gata: {
      id: 'cat_gata' as GreekAudioId,
      el: 'Η Γάτα',
      en: 'Cat',
      phonetic: 'ee GAH-tah',
      file: '/audio/cat.mp3',
      category: 'animals',
    },
    olive_elia: {
      id: 'olive_elia' as GreekAudioId,
      el: 'Η Ελιά',
      en: 'Olive Tree',
      phonetic: 'ee eh-LYAH',
      file: '/audio/olive.mp3',
      category: 'nature',
    },
    sea_thalassa: {
      id: 'sea_thalassa' as GreekAudioId,
      el: 'Η Θάλασσα',
      en: 'Sea',
      phonetic: 'ee THAH-lah-sah',
      file: '/audio/sea.mp3',
      category: 'nature',
    },
  } satisfies Record<string, GreekAudioEntry>,
  reactionsMock: {
    cat_purr: {
      id: 'cat_purr',
      emoji: '🐱',
      titleEl: 'Νιάου!',
      titleEn: 'Purr!',
    },
  } satisfies Record<string, PlayfulVillageReaction>,
}));

const buildScavengerHuntRoundMock = vi.fn<() => VillageDiscoveryItem[]>();
const getVillageZoneByIdMock = vi.fn<(id: VillageZoneId) => VillageZone | null>();
const trackChildLearningEventMock = vi.fn<
  (event: {
    childId?: string;
    classroomId?: string;
    eventType: string;
    targetId: string;
  }) => void
>();
const playGreekAudioMock = vi.fn<(id: GreekAudioId) => void>();
const showToastMock = vi.fn<
  (payload: { message: string; subMessage?: string; tone?: string }) => void
>();
const isDesktopInitialViewportMock = vi.fn<() => boolean>();
const recordMiniGameResultMock = vi.fn<PlatformStoreState['recordMiniGameResult']>();

vi.mock('../../../core/greekAudioCatalog', () => ({
  GREEK_AUDIO_CATALOG: catalogMock,
}));

vi.mock('../../../core/villageScavengerHunt', () => ({
  buildScavengerHuntRound: () => buildScavengerHuntRoundMock(),
  getVillageZoneById: (id: VillageZoneId) => getVillageZoneByIdMock(id),
}));

vi.mock('../../../core/villageStarShop', () => ({
  PLAYFUL_VILLAGE_REACTIONS: reactionsMock,
}));

vi.mock('../../../services/analyticsTracker', () => ({
  trackChildLearningEvent: (event: {
    childId?: string;
    classroomId?: string;
    eventType: string;
    targetId: string;
  }) => trackChildLearningEventMock(event),
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: GreekAudioId) => playGreekAudioMock(id),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: { message: string; subMessage?: string; tone?: string }) =>
    showToastMock(payload),
}));

vi.mock('../villageConstants', () => ({
  isDesktopInitialViewport: () => isDesktopInitialViewportMock(),
}));

import { useScavengerHunt } from '../useScavengerHunt';

const twoItemRound: VillageDiscoveryItem[] = [
  {
    wordId: 'cat_gata' as GreekAudioId,
    emoji: '🐱',
    zoneId: 'courtyard' as VillageZoneId,
    hintEl: 'Στην αυλή',
    hintEn: 'In the courtyard',
  },
  {
    wordId: 'olive_elia' as GreekAudioId,
    emoji: '🫒',
    zoneId: 'grove' as VillageZoneId,
    hintEl: 'Στον ελαιώνα',
    hintEn: 'In the olive grove',
  },
];

describe('useScavengerHunt', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    buildScavengerHuntRoundMock.mockReset().mockReturnValue(twoItemRound);
    getVillageZoneByIdMock.mockReset().mockImplementation((id) => ({
      id,
      labelEl: 'Αυλή',
      labelEn: 'Courtyard',
      emoji: '🏡',
      targetPos: [0, 0, 0],
    }));
    trackChildLearningEventMock.mockReset();
    playGreekAudioMock.mockReset();
    showToastMock.mockReset();
    isDesktopInitialViewportMock.mockReset().mockReturnValue(true);
    recordMiniGameResultMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.restoreAllMocks();
  });

  it('ignores unknown words, displays & auto-clears floating word pills for non-target or paused taps, and validates replay', () => {
    const { result } = renderHook(() =>
      useScavengerHunt({
        childId: 'child-1',
        classroomId: 'class-1',
        recordMiniGameResult: recordMiniGameResultMock,
      }),
    );

    // Unknown wordId is ignored completely
    act(() => {
      result.current.handleVillageWordTap('unknown_word' as GreekAudioId);
      result.current.handleReplayWord('unknown_word' as GreekAudioId);
    });
    expect(playGreekAudioMock).not.toHaveBeenCalled();
    expect(trackChildLearningEventMock).not.toHaveBeenCalled();
    expect(result.current.tappedWordEntry).toBeNull();

    // Non-target valid word plays audio, tracks interaction, shows pill, and auto-clears after 4.5s
    act(() => {
      result.current.handleVillageWordTap('sea_thalassa' as GreekAudioId);
    });
    expect(playGreekAudioMock).toHaveBeenCalledWith('sea_thalassa');
    expect(trackChildLearningEventMock).toHaveBeenCalledWith({
      childId: 'child-1',
      classroomId: 'class-1',
      eventType: 'village_interaction',
      targetId: 'sea_thalassa',
    });
    expect(result.current.tappedWordEntry?.el).toBe('Η Θάλασσα');
    expect(result.current.huntIndex).toBe(0);
    expect(showToastMock).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(4500);
    });
    expect(result.current.tappedWordEntry).toBeNull();

    // Replay re-triggers audio and pill
    act(() => {
      result.current.handleReplayWord('sea_thalassa' as GreekAudioId);
    });
    expect(result.current.tappedWordEntry?.en).toBe('Sea');

    // When huntActive is false, tapping the target word does NOT advance the hunt
    act(() => {
      result.current.setHuntActive(false);
    });
    act(() => {
      result.current.handleVillageWordTap('cat_gata' as GreekAudioId);
    });
    expect(result.current.huntIndex).toBe(0);
    expect(showToastMock).not.toHaveBeenCalled();
  });

  it('progresses through hunt targets, supersedes rapid delayed cues, records completion, and restarts a new hunt', () => {
    const { result } = renderHook(() =>
      useScavengerHunt({
        childId: 'child-1',
        classroomId: undefined,
        recordMiniGameResult: recordMiniGameResultMock,
      }),
    );

    act(() => {
      result.current.setHintVisible(true);
    });
    expect(result.current.hintVisible).toBe(true);

    // Tap target 1 -> advances to index 1, hides hint, queues ui_bravo in 450ms
    act(() => {
      result.current.handleVillageWordTap('cat_gata' as GreekAudioId);
    });
    expect(showToastMock).toHaveBeenCalledWith({
      message: 'Βρήκες: Η Γάτα!',
      subMessage: 'Cat • 1/2',
      tone: 'olive',
    });
    expect(result.current.huntIndex).toBe(1);
    expect(result.current.hintVisible).toBe(false);

    // Tap target 2 BEFORE 450ms expires -> cancels ui_bravo timer, completes hunt, records 3 stars, queues ui_telos_paichnidiou
    act(() => {
      vi.advanceTimersByTime(200);
      result.current.handleVillageWordTap('olive_elia' as GreekAudioId);
    });

    expect(result.current.huntComplete).toBe(true);
    expect(result.current.currentTarget).toBeNull();
    expect(result.current.currentTargetEntry).toBeNull();
    expect(result.current.currentTargetZone).toBeNull();
    expect(recordMiniGameResultMock).toHaveBeenCalledWith('child-1', {
      gameType: 'listen_match',
      islandId: 'open_world_village',
      levelId: 'village_scavenger_hunt',
      starsEarned: 3,
      score: 100,
      accuracy: 1,
      timeSpentSecs: 90,
      hintsUsed: 0,
      attempts: 2,
    });

    playGreekAudioMock.mockClear();
    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(playGreekAudioMock).toHaveBeenCalledTimes(1);
    expect(playGreekAudioMock).toHaveBeenCalledWith('ui_telos_paichnidiou');

    // Start new hunt resets progress and plays ui_pame
    act(() => {
      result.current.setHuntExpanded(false);
      result.current.handleStartNewHunt();
    });
    expect(playGreekAudioMock).toHaveBeenLastCalledWith('ui_pame');
    expect(result.current.huntComplete).toBe(false);
    expect(result.current.huntIndex).toBe(0);
    expect(result.current.huntExpanded).toBe(true);
  });

  it('completes hunt without recording result for guest (undefined childId) and cleans up pending audio timer on unmount', () => {
    const { result, unmount } = renderHook(() =>
      useScavengerHunt({
        childId: undefined,
        classroomId: undefined,
        recordMiniGameResult: recordMiniGameResultMock,
      }),
    );

    act(() => {
      result.current.handleVillageWordTap('cat_gata' as GreekAudioId);
    });
    // Advance 450ms so intermediate ui_bravo fires
    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(playGreekAudioMock).toHaveBeenLastCalledWith('ui_bravo');

    // Tap final target, then unmount BEFORE 450ms completion cue fires
    act(() => {
      result.current.handleVillageWordTap('olive_elia' as GreekAudioId);
    });
    expect(result.current.huntComplete).toBe(true);
    expect(recordMiniGameResultMock).not.toHaveBeenCalled();

    playGreekAudioMock.mockClear();
    unmount();
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(playGreekAudioMock).not.toHaveBeenCalled();
  });

  it('handles playful reactions with 2.6s auto-clear, rejects unknown actionIds, and safely handles empty/unmapped rounds', () => {
    buildScavengerHuntRoundMock.mockReturnValueOnce([
      {
        wordId: 'unmapped_entry' as GreekAudioId,
        emoji: '❓',
        zoneId: 'courtyard' as VillageZoneId,
        hintEl: 'Χιντ',
        hintEn: 'Hint',
      },
    ]);

    const { result } = renderHook(() =>
      useScavengerHunt({
        childId: 'child-1',
        classroomId: 'class-2',
        recordMiniGameResult: recordMiniGameResultMock,
      }),
    );

    expect(result.current.currentTargetEntry).toBeNull();

    // Unknown playful actionId is ignored
    act(() => {
      result.current.handlePlayfulAction('invalid_action' as PlayfulVillageActionId);
    });
    expect(result.current.activePlayfulReaction).toBeNull();
    expect(trackChildLearningEventMock).not.toHaveBeenCalled();

    // Valid playful action shows reaction pill, tracks analytics, and auto-clears after 2600ms
    act(() => {
      result.current.handlePlayfulAction('cat_purr');
    });
    expect(result.current.activePlayfulReaction?.titleEl).toBe('Νιάου!');
    expect(trackChildLearningEventMock).toHaveBeenCalledWith({
      childId: 'child-1',
      classroomId: 'class-2',
      eventType: 'village_interaction',
      targetId: 'cat_purr',
    });

    act(() => {
      vi.advanceTimersByTime(2600);
    });
    expect(result.current.activePlayfulReaction).toBeNull();

    // Empty round boundary
    buildScavengerHuntRoundMock.mockReturnValueOnce([]);
    act(() => {
      result.current.handleStartNewHunt();
    });
    expect(result.current.currentTarget).toBeNull();
    expect(result.current.totalHuntItems).toBe(0);
  });
});
