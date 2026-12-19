import { Menu, X } from 'lucide-react';
import type { GreekAudioEntry, GreekAudioId } from '../../core/greekAudioCatalog';
import type { ChildProfile } from '../../core/types';
import type {
  VillageDiscoveryItem,
  VillageZone,
  VillageZoneId,
} from '../../core/villageScavengerHunt';
import type { PlayfulVillageReaction } from '../../core/villageStarShop';
import { playTactileSfx } from '../../services/mythAudio';
import { ScavengerHuntPanel } from './ScavengerHuntPanel';
import { VillageFloatingFeedback } from './VillageFloatingFeedback';
import { VillageMobileBurgerMenu } from './VillageMobileBurgerMenu';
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
  onHideHud: () => void;
  onToggleHud: () => void;
  onJumpToZone: (zoneId: VillageZoneId, targetPos: [number, number, number]) => void;
  onExpandHunt: () => void;
  onMinimizeHunt: () => void;
  onStartNewHunt: () => void;
  onToggleHint: () => void;
  onReplayWord: (wordId: GreekAudioId) => void;
  onOpenTrophies: () => void;
  onOpenStarShop: () => void;
  onOpenSettings: () => void;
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
  onHideHud,
  onToggleHud,
  onJumpToZone,
  onExpandHunt,
  onMinimizeHunt,
  onStartNewHunt,
  onToggleHint,
  onReplayWord,
  onOpenTrophies,
  onOpenStarShop,
  onOpenSettings,
}: VillageHudOverlayProps) {
  return (
    <>
      <VillageFloatingFeedback
        tappedWordEntry={tappedWordEntry}
        activePlayfulReaction={activePlayfulReaction}
        onReplayWord={onReplayWord}
      />

      {/* Single Fixed-Position Show/Hide HUD Toggle Button — NEVER moves across states or viewports */}
      <div className="pointer-events-none fixed top-[calc(env(safe-area-inset-top)+0.75rem)] right-[max(env(safe-area-inset-right),0.75rem)] z-50">
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onToggleHud();
          }}
          aria-expanded={!hudHidden}
          aria-label={hudHidden ? 'Μενού • Show HUD' : 'Απόκρυψη μενού • Hide HUD'}
          title={hudHidden ? 'Show HUD' : 'Hide HUD'}
          data-testid="village-hud-toggle"
          className="myth-tactile pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border-2 border-aegean-cobalt/45 bg-cycladic-white/95 text-aegean-navy shadow-[0_3px_0_#072F63] backdrop-blur-md"
        >
          {hudHidden ? (
            <Menu className="h-5 w-5" strokeWidth={2.8} aria-hidden="true" />
          ) : (
            <X className="h-5 w-5" strokeWidth={2.8} aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile Compact Menu Drawer (below the fixed toggle button) */}
      <VillageMobileBurgerMenu
        menuOpen={!hudHidden}
        activeChild={activeChild}
        activeZoneId={activeZoneId}
        huntComplete={huntComplete}
        huntIndex={huntIndex}
        totalHuntItems={totalHuntItems}
        currentTarget={currentTarget}
        currentTargetEntry={currentTargetEntry}
        currentTargetZone={currentTargetZone}
        hintVisible={hintVisible}
        unlockedTrophiesCount={unlockedTrophiesCount}
        totalTrophiesCount={totalTrophiesCount}
        unlockedPropsCount={unlockedPropsCount}
        totalPropsCount={totalPropsCount}
        onCloseMenu={onHideHud}
        onNavigateHome={onNavigateHome}
        onJumpToZone={onJumpToZone}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
        onOpenTrophies={onOpenTrophies}
        onOpenStarShop={onOpenStarShop}
        onOpenSettings={onOpenSettings}
      />

      {/* Desktop Compact Top Bar */}
      <VillageTopBar
        hudHidden={hudHidden}
        activeChild={activeChild}
        unlockedTrophiesCount={unlockedTrophiesCount}
        totalTrophiesCount={totalTrophiesCount}
        unlockedPropsCount={unlockedPropsCount}
        totalPropsCount={totalPropsCount}
        onNavigateHome={onNavigateHome}
        onOpenTrophies={onOpenTrophies}
        onOpenStarShop={onOpenStarShop}
        onOpenSettings={onOpenSettings}
      />

      {!hudHidden && (
        <>
          <VillageQuickJumpAndMobileBar
            zonesOpen={zonesOpen}
            activeZoneId={activeZoneId}
            onJumpToZone={onJumpToZone}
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
