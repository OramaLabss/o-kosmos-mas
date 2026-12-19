import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RoomScene } from '../../components/canvas/RoomScene';
import { KidControls } from '../../components/ui/KidControls';
import { usePlatformStore } from '../../store/usePlatformStore';
import { useScavengerHunt } from './useScavengerHunt';
import { useVillagePersistence } from './useVillagePersistence';
import { useVillageRewards } from './useVillageRewards';
import { VillageHudOverlay } from './VillageHudOverlay';
import { VillageSettingsModal } from './VillageSettingsModal';
import { VillageStarShopModal } from './VillageStarShopModal';
import { VillageTrophiesModal } from './VillageTrophiesModal';

const HUD_INITIAL_AUTOHIDE_MS = 4000;

export function OpenWorldVillageScreen() {
  const navigate = useNavigate();
  const [trophiesOpen, setTrophiesOpen] = useState(false);
  const [starShopOpen, setStarShopOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Start visible briefly on open, then auto-hide after a few seconds so the 3D village is unobstructed
  const [hudHidden, setHudHidden] = useState(false);
  const autoHideTimerRef = useRef<number | null>(null);

  const cancelAutoHide = useCallback(() => {
    if (autoHideTimerRef.current !== null) {
      window.clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    autoHideTimerRef.current = window.setTimeout(() => {
      autoHideTimerRef.current = null;
      setHudHidden(true);
    }, HUD_INITIAL_AUTOHIDE_MS);

    return () => {
      cancelAutoHide();
    };
  }, [cancelAutoHide]);

  // Pause auto-hide if the user opens any modal
  useEffect(() => {
    if (settingsOpen || trophiesOpen || starShopOpen) {
      cancelAutoHide();
    }
  }, [settingsOpen, trophiesOpen, starShopOpen, cancelAutoHide]);

  const childrenList = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const authUser = usePlatformStore((s) => s.authUser);
  const recordMiniGameResult = usePlatformStore((s) => s.recordMiniGameResult);
  const activeChild = childrenList.find((c) => c.id === activeChildId) ?? childrenList[0];

  const { playCornerCelebrationCount, handleEnterPlayCorner } = useVillagePersistence({
    childId: activeChild?.id,
    authUserEmail: authUser?.email ?? null,
    isAuthenticated: Boolean(authUser),
  });

  const hunt = useScavengerHunt({
    childId: activeChild?.id,
    classroomId: activeChild?.classroomId ?? undefined,
    recordMiniGameResult,
  });

  const rewards = useVillageRewards({
    activeChild,
    setStarShopOpen,
  });

  const handleNavigateHome = useCallback(() => {
    navigate('/kid/home');
  }, [navigate]);

  // Auto-hide HUD whenever the player taps/interacts with the 3D world on compact screens
  const handleWorldInteract = useCallback(() => {
    cancelAutoHide();
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setHudHidden(true);
    }
  }, [cancelAutoHide]);

  const handleToggleHud = useCallback(() => {
    cancelAutoHide();
    setHudHidden((prev) => !prev);
  }, [cancelAutoHide]);

  const handleHideHud = useCallback(() => {
    cancelAutoHide();
    setHudHidden(true);
  }, [cancelAutoHide]);

  const handleOpenSettings = useCallback(() => {
    cancelAutoHide();
    setHudHidden(true);
    setSettingsOpen(true);
  }, [cancelAutoHide]);

  const handleExpandHunt = useCallback(() => {
    hunt.setHuntExpanded(true);
    hunt.setHuntActive(true);
  }, [hunt]);

  const handleMinimizeHunt = useCallback(() => {
    hunt.setHuntExpanded(false);
  }, [hunt]);

  const handleToggleHint = useCallback(() => {
    hunt.setHintVisible((visible) => !visible);
  }, [hunt]);

  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden bg-amber-50">
      <RoomScene
        onEnterPlayCorner={handleEnterPlayCorner}
        onWordTap={hunt.handleVillageWordTap}
        unlockedPropIds={rewards.unlockedPropIds}
        onPlayfulAction={hunt.handlePlayfulAction}
        onWorldInteract={handleWorldInteract}
      />
      <KidControls
        playCornerCelebrationCount={playCornerCelebrationCount}
        hudHidden={hudHidden}
      />

      <VillageHudOverlay
        hudHidden={hudHidden}
        activeChild={activeChild}
        activeZoneId={rewards.activeZoneId}
        zonesOpen={rewards.zonesOpen}
        huntExpanded={hunt.huntExpanded}
        huntComplete={hunt.huntComplete}
        huntIndex={hunt.huntIndex}
        totalHuntItems={hunt.totalHuntItems}
        currentTarget={hunt.currentTarget}
        currentTargetEntry={hunt.currentTargetEntry}
        currentTargetZone={hunt.currentTargetZone}
        hintVisible={hunt.hintVisible}
        tappedWordEntry={hunt.tappedWordEntry}
        activePlayfulReaction={hunt.activePlayfulReaction}
        unlockedTrophiesCount={rewards.unlockedTrophiesCount}
        totalTrophiesCount={rewards.totalTrophiesCount}
        unlockedPropsCount={rewards.unlockedPropIds.length}
        totalPropsCount={rewards.totalPropsCount}
        onNavigateHome={handleNavigateHome}
        onHideHud={handleHideHud}
        onToggleHud={handleToggleHud}
        onJumpToZone={rewards.handleJumpToZone}
        onExpandHunt={handleExpandHunt}
        onMinimizeHunt={handleMinimizeHunt}
        onStartNewHunt={hunt.handleStartNewHunt}
        onToggleHint={handleToggleHint}
        onReplayWord={hunt.handleReplayWord}
        onOpenTrophies={() => {
          cancelAutoHide();
          setTrophiesOpen(true);
        }}
        onOpenStarShop={() => {
          cancelAutoHide();
          setStarShopOpen(true);
        }}
        onOpenSettings={handleOpenSettings}
      />

      <VillageSettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      <VillageTrophiesModal
        open={trophiesOpen}
        onClose={() => setTrophiesOpen(false)}
        activeChild={activeChild}
        onUnlockTrophy={rewards.handleUnlockTrophy}
      />

      <VillageStarShopModal
        open={starShopOpen}
        onClose={() => setStarShopOpen(false)}
        activeChild={activeChild}
        onVisitStarProp={rewards.handleVisitStarProp}
        onUnlockStarProp={rewards.handleUnlockStarProp}
      />
    </main>
  );
}

export default OpenWorldVillageScreen;
