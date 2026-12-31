import { useCallback, useEffect, useRef, useState } from 'react';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../../core/greekAudioCatalog';
import {
  buildScavengerHuntRound,
  getVillageZoneById,
  type VillageDiscoveryItem,
} from '../../core/villageScavengerHunt';
import {
  PLAYFUL_VILLAGE_REACTIONS,
  type PlayfulVillageActionId,
} from '../../core/villageStarShop';
import { trackChildLearningEvent } from '../../services/analyticsTracker';
import { playGreekAudio } from '../../services/mythAudio';
import { showToast } from '../../store/useToastStore';
import type { PlatformStoreState } from '../../store/usePlatformStore';
import { isDesktopInitialViewport } from './villageConstants';

interface UseScavengerHuntOptions {
  childId: string | undefined;
  classroomId: string | undefined;
  recordMiniGameResult: PlatformStoreState['recordMiniGameResult'];
}

export function useScavengerHunt({
  childId,
  classroomId,
  recordMiniGameResult,
}: UseScavengerHuntOptions) {
  const [tappedWord, setTappedWord] = useState<{ wordId: GreekAudioId; stamp: number } | null>(
    null,
  );
  const [playfulReaction, setPlayfulReaction] = useState<{
    actionId: PlayfulVillageActionId;
    stamp: number;
  } | null>(null);
  const [huntActive, setHuntActive] = useState(true);
  const [huntExpanded, setHuntExpanded] = useState(isDesktopInitialViewport);
  const [huntItems, setHuntItems] = useState<VillageDiscoveryItem[]>(() =>
    buildScavengerHuntRound(),
  );
  const [huntIndex, setHuntIndex] = useState(0);
  const [huntComplete, setHuntComplete] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const huntAudioTimerRef = useRef<number | null>(null);

  // Auto-clear the floating bilingual word pill after 4.5s
  useEffect(() => {
    if (!tappedWord) return;
    const timer = window.setTimeout(() => {
      setTappedWord(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [tappedWord]);

  // Auto-clear the cheerful playful reaction pill after 2.6s
  useEffect(() => {
    if (!playfulReaction) return;
    const timer = window.setTimeout(() => {
      setPlayfulReaction(null);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [playfulReaction]);

  // Clean up any delayed celebration cue on unmount
  useEffect(() => {
    return () => {
      if (huntAudioTimerRef.current !== null) {
        window.clearTimeout(huntAudioTimerRef.current);
      }
    };
  }, []);

  const scheduleDelayedGreekCue = useCallback((cueId: GreekAudioId) => {
    if (huntAudioTimerRef.current !== null) {
      window.clearTimeout(huntAudioTimerRef.current);
    }
    huntAudioTimerRef.current = window.setTimeout(() => {
      playGreekAudio(cueId);
      huntAudioTimerRef.current = null;
    }, 450);
  }, []);

  const handleVillageWordTap = useCallback(
    (wordId: GreekAudioId) => {
      const entry = GREEK_AUDIO_CATALOG[wordId];
      if (!entry) return;

      playGreekAudio(wordId);
      setTappedWord({ wordId, stamp: Date.now() });

      trackChildLearningEvent({
        childId,
        classroomId,
        eventType: 'village_interaction',
        targetId: wordId,
      });

      const target = huntActive && !huntComplete ? huntItems[huntIndex] : null;
      if (!target || wordId !== target.wordId) return;

      const isFinalTarget = huntIndex >= huntItems.length - 1;
      showToast({
        message: `Βρήκες: ${entry.el}!`,
        subMessage: `${entry.en} • ${huntIndex + 1}/${huntItems.length}`,
        tone: 'olive',
      });

      if (isFinalTarget) {
        setHuntComplete(true);
        setHintVisible(false);
        if (childId) {
          recordMiniGameResult(childId, {
            gameType: 'listen_match',
            islandId: 'open_world_village',
            levelId: 'village_scavenger_hunt',
            starsEarned: 3,
            score: 100,
            accuracy: 1,
            timeSpentSecs: 90,
            hintsUsed: 0,
            attempts: huntItems.length,
          });
        }
        scheduleDelayedGreekCue('ui_telos_paichnidiou');
      } else {
        setHuntIndex((idx) => idx + 1);
        setHintVisible(false);
        scheduleDelayedGreekCue('ui_bravo');
      }
    },
    [
      childId,
      classroomId,
      huntActive,
      huntComplete,
      huntItems,
      huntIndex,
      recordMiniGameResult,
      scheduleDelayedGreekCue,
    ],
  );

  const handleStartNewHunt = useCallback(() => {
    playGreekAudio('ui_pame');
    setHuntItems(buildScavengerHuntRound());
    setHuntIndex(0);
    setHuntComplete(false);
    setHintVisible(false);
    setHuntActive(true);
    setHuntExpanded(true);
  }, []);

  const handlePlayfulAction = useCallback(
    (actionId: PlayfulVillageActionId) => {
      if (!PLAYFUL_VILLAGE_REACTIONS[actionId]) return;
      setPlayfulReaction({ actionId, stamp: Date.now() });
      trackChildLearningEvent({
        childId,
        classroomId,
        eventType: 'village_interaction',
        targetId: actionId,
      });
    },
    [childId, classroomId],
  );

  const handleReplayWord = useCallback((wordId: GreekAudioId) => {
    if (!GREEK_AUDIO_CATALOG[wordId]) return;
    playGreekAudio(wordId);
    setTappedWord({ wordId, stamp: Date.now() });
  }, []);

  const currentTarget = !huntComplete ? huntItems[huntIndex] ?? null : null;
  const currentTargetEntry = currentTarget
    ? (GREEK_AUDIO_CATALOG[currentTarget.wordId] ?? null)
    : null;
  const currentTargetZone = currentTarget ? getVillageZoneById(currentTarget.zoneId) : null;
  const tappedWordEntry = tappedWord ? (GREEK_AUDIO_CATALOG[tappedWord.wordId] ?? null) : null;
  const activePlayfulReaction = playfulReaction
    ? (PLAYFUL_VILLAGE_REACTIONS[playfulReaction.actionId] ?? null)
    : null;

  return {
    huntExpanded,
    setHuntExpanded,
    setHuntActive,
    huntIndex,
    totalHuntItems: huntItems.length,
    huntComplete,
    hintVisible,
    setHintVisible,
    currentTarget,
    currentTargetEntry,
    currentTargetZone,
    tappedWordEntry,
    activePlayfulReaction,
    handleVillageWordTap,
    handleStartNewHunt,
    handlePlayfulAction,
    handleReplayWord,
  };
}
