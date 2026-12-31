import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { RoomScene } from '../../components/canvas/RoomScene';
import { KidControls } from '../../components/ui/KidControls';
import { useVillageRoomSession } from './useVillageRoomSession';
import { VillageHudOverlay } from './VillageHudOverlay';
import { VillageSettingsModal } from './VillageSettingsModal';
import { VillageStarShopModal } from './VillageStarShopModal';
import { VillageTrophiesModal } from './VillageTrophiesModal';

export function OpenWorldVillageScreen() {
  const navigate = useNavigate();
  const {
    activeChild,
    trophiesOpen,
    starShopOpen,
    settingsOpen,
    hudHidden,
    playCornerCelebrationCount,
    handleEnterPlayCorner,
    hunt,
    rewards,
    handleWorldInteract,
    handleToggleHud,
    handleHideHud,
    handleOpenSettings,
    handleCloseSettings,
    handleOpenTrophies,
    handleCloseTrophies,
    handleOpenStarShop,
    handleCloseStarShop,
    handleExpandHunt,
    handleMinimizeHunt,
    handleToggleHint,
  } = useVillageRoomSession();

  const handleNavigateHome = useCallback(() => {
    navigate('/kid/home');
  }, [navigate]);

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
        onOpenTrophies={handleOpenTrophies}
        onOpenStarShop={handleOpenStarShop}
        onOpenSettings={handleOpenSettings}
      />

      <VillageSettingsModal open={settingsOpen} onClose={handleCloseSettings} />

      <VillageTrophiesModal
        open={trophiesOpen}
        onClose={handleCloseTrophies}
        activeChild={activeChild}
        onUnlockTrophy={rewards.handleUnlockTrophy}
      />

      <VillageStarShopModal
        open={starShopOpen}
        onClose={handleCloseStarShop}
        activeChild={activeChild}
        onVisitStarProp={rewards.handleVisitStarProp}
        onUnlockStarProp={rewards.handleUnlockStarProp}
      />
    </main>
  );
}

export default OpenWorldVillageScreen;
