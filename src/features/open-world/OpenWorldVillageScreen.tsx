import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RoomScene } from '../../components/canvas/RoomScene';
import { KidControls } from '../../components/ui/KidControls';
import { usePlatformStore } from '../../store/usePlatformStore';
import { useScavengerHunt } from './useScavengerHunt';
import { useVillagePersistence } from './useVillagePersistence';
import { useVillageRewards } from './useVillageRewards';
import { VillageHudOverlay } from './VillageHudOverlay';
import { VillageStarShopModal } from './VillageStarShopModal';
import { VillageTrophiesModal } from './VillageTrophiesModal';

export function OpenWorldVillageScreen() {
  const navigate = useNavigate();
  const [trophiesOpen, setTrophiesOpen] = useState(false);
  const [starShopOpen, setStarShopOpen] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);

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

  const handleToggleZones = useCallback(() => {
    rewards.setZonesOpen((open) => {
      const next = !open;
      if (next && typeof window !== 'undefined' && window.innerWidth < 768) {
        hunt.setHuntExpanded(false);
      }
      return next;
    });
  }, [hunt, rewards]);

  const handleToggleHunt = useCallback(() => {
    hunt.setHuntActive(true);
    hunt.setHuntExpanded((open) => {
      const next = !open;
      if (next && typeof window !== 'undefined' && window.innerWidth < 768) {
        rewards.setZonesOpen(false);
      }
      return next;
    });
  }, [hunt, rewards]);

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
        onShowHud={() => setHudHidden(false)}
        onHideHud={() => setHudHidden(true)}
        onToggleZones={handleToggleZones}
        onCloseZones={() => rewards.setZonesOpen(false)}
        onJumpToZone={rewards.handleJumpToZone}
        onToggleHunt={handleToggleHunt}
        onExpandHunt={handleExpandHunt}
        onMinimizeHunt={handleMinimizeHunt}
        onStartNewHunt={hunt.handleStartNewHunt}
        onToggleHint={handleToggleHint}
        onReplayWord={hunt.handleReplayWord}
        onOpenTrophies={() => setTrophiesOpen(true)}
        onOpenStarShop={() => setStarShopOpen(true)}
      />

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
