import type { GreekAudioEntry, GreekAudioId } from '../../core/greekAudioCatalog';
import type { ChildProfile } from '../../core/types';
import type {
  VillageDiscoveryItem,
  VillageZone,
  VillageZoneId,
} from '../../core/villageScavengerHunt';
import type { PlayfulVillageReaction } from '../../core/villageStarShop';
import { ScavengerHuntPanel } from './ScavengerHuntPanel';
import { VillageFloatingFeedback } from './VillageFloatingFeedback';
import { VillageQuickJumpAndMobileBar } from './VillageQuickJumpAndMobileBar';
import { VillageTopBar } from './VillageTopBar';

interface VillageHudOverlayProps {
  hudHidden: boolean;
  activeChild: ChildProfile | undefined;
  activeZoneId: VillageZoneId;
  zonesOpen: boolean;
  huntExpanded: boolean;
  huntComplete: boolean;
  huntIndex: number;
  totalHuntItems: number;
  currentTarget: VillageDiscoveryItem | null;
  currentTargetEntry: GreekAudioEntry | null;
  currentTargetZone: VillageZone | null;
  hintVisible: boolean;
  tappedWordEntry: GreekAudioEntry | null;
  activePlayfulReaction: PlayfulVillageReaction | null;
  unlockedTrophiesCount: number;
  totalTrophiesCount: number;
  unlockedPropsCount: number;
  totalPropsCount: number;
  onNavigateHome: () => void;
  onShowHud: () => void;
  onHideHud: () => void;
  onToggleZones: () => void;
  onCloseZones: () => void;
  onJumpToZone: (zoneId: VillageZoneId, targetPos: [number, number, number]) => void;
  onToggleHunt: () => void;
  onExpandHunt: () => void;
  onMinimizeHunt: () => void;
  onStartNewHunt: () => void;
  onToggleHint: () => void;
  onReplayWord: (wordId: GreekAudioId) => void;
  onOpenTrophies: () => void;
  onOpenStarShop: () => void;
}

export function VillageHudOverlay({
  hudHidden,
  activeChild,
  activeZoneId,
  zonesOpen,
  huntExpanded,
  huntComplete,
  huntIndex,
  totalHuntItems,
  currentTarget,
  currentTargetEntry,
  currentTargetZone,
  hintVisible,
  tappedWordEntry,
  activePlayfulReaction,
  unlockedTrophiesCount,
  totalTrophiesCount,
  unlockedPropsCount,
  totalPropsCount,
  onNavigateHome,
  onShowHud,
  onHideHud,
  onToggleZones,
  onCloseZones,
  onJumpToZone,
  onToggleHunt,
  onExpandHunt,
  onMinimizeHunt,
  onStartNewHunt,
  onToggleHint,
  onReplayWord,
  onOpenTrophies,
  onOpenStarShop,
}: VillageHudOverlayProps) {
  return (
    <>
      <VillageFloatingFeedback
        tappedWordEntry={tappedWordEntry}
        activePlayfulReaction={activePlayfulReaction}
        onReplayWord={onReplayWord}
      />

      <VillageTopBar
        hudHidden={hudHidden}
        activeChild={activeChild}
        zonesOpen={zonesOpen}
        huntExpanded={huntExpanded}
        unlockedTrophiesCount={unlockedTrophiesCount}
        totalTrophiesCount={totalTrophiesCount}
        unlockedPropsCount={unlockedPropsCount}
        totalPropsCount={totalPropsCount}
        onNavigateHome={onNavigateHome}
        onShowHud={onShowHud}
        onHideHud={onHideHud}
        onToggleZones={onToggleZones}
        onToggleHunt={onToggleHunt}
        onOpenTrophies={onOpenTrophies}
        onOpenStarShop={onOpenStarShop}
      />

      {!hudHidden && (
        <>
          <VillageQuickJumpAndMobileBar
            zonesOpen={zonesOpen}
            activeZoneId={activeZoneId}
            unlockedTrophiesCount={unlockedTrophiesCount}
            totalTrophiesCount={totalTrophiesCount}
            unlockedPropsCount={unlockedPropsCount}
            totalPropsCount={totalPropsCount}
            onJumpToZone={onJumpToZone}
            onCloseZones={onCloseZones}
            onOpenTrophies={onOpenTrophies}
            onOpenStarShop={onOpenStarShop}
            onHideHud={onHideHud}
          />

          <ScavengerHuntPanel
            huntExpanded={huntExpanded}
            huntComplete={huntComplete}
            huntIndex={huntIndex}
            totalHuntItems={totalHuntItems}
            currentTarget={currentTarget}
            currentTargetEntry={currentTargetEntry}
            currentTargetZone={currentTargetZone}
            hintVisible={hintVisible}
            childDisplayName={activeChild?.displayName}
            onExpand={onExpandHunt}
            onMinimize={onMinimizeHunt}
            onStartNewHunt={onStartNewHunt}
            onToggleHint={onToggleHint}
          />
        </>
      )}
    </>
  );
}
