// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { ChildProfile } from '../../../core/types';
import type { VillageZoneId } from '../../../core/villageScavengerHunt';

const playTactileSfxMock = vi.fn<(kind: 'tap' | 'pop' | 'lock') => void>();

vi.mock('lucide-react', () => ({
  Menu: () => <span data-testid="icon-menu" />,
  X: () => <span data-testid="icon-x" />,
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (kind: 'tap' | 'pop' | 'lock') => playTactileSfxMock(kind),
}));

vi.mock('../VillageFloatingFeedback', () => ({
  VillageFloatingFeedback: ({ onReplayWord }: { onReplayWord: (id: GreekAudioId) => void }) => (
    <button
      type="button"
      data-testid="floating-feedback"
      onClick={() => onReplayWord('cat_gata' as GreekAudioId)}
    >
      replay
    </button>
  ),
}));

vi.mock('../VillageMobileBurgerMenu', () => ({
  VillageMobileBurgerMenu: ({
    menuOpen,
    onCloseMenu,
  }: {
    menuOpen: boolean;
    onCloseMenu: () => void;
  }) => (
    <div data-testid="mobile-burger-menu" data-open={String(menuOpen)}>
      <button type="button" onClick={onCloseMenu}>
        close-mobile-menu
      </button>
    </div>
  ),
}));

vi.mock('../VillageTopBar', () => ({
  VillageTopBar: ({
    hudHidden,
    onNavigateHome,
  }: {
    hudHidden: boolean;
    onNavigateHome: () => void;
  }) => (
    <div data-testid="village-top-bar" data-hidden={String(hudHidden)}>
      <button type="button" onClick={onNavigateHome}>
        nav-home
      </button>
    </div>
  ),
}));

vi.mock('../VillageQuickJumpAndMobileBar', () => ({
  VillageQuickJumpAndMobileBar: ({
    zonesOpen,
    activeZoneId,
    onJumpToZone,
  }: {
    zonesOpen: boolean;
    activeZoneId: VillageZoneId;
    onJumpToZone: (id: VillageZoneId, pos: [number, number, number]) => void;
  }) => (
    <button
      type="button"
      data-testid="quick-jump-bar"
      data-zones-open={String(zonesOpen)}
      data-active-zone={activeZoneId}
      onClick={() => onJumpToZone('harbor' as VillageZoneId, [1, 0, 2])}
    >
      jump
    </button>
  ),
}));

vi.mock('../ScavengerHuntPanel', () => ({
  ScavengerHuntPanel: ({
    childDisplayName,
    onExpand,
    onMinimize,
  }: {
    childDisplayName: string | undefined;
    onExpand: () => void;
    onMinimize: () => void;
  }) => (
    <div data-testid="scavenger-hunt-panel" data-child={childDisplayName ?? ''}>
      <button type="button" onClick={onExpand}>
        expand-hunt
      </button>
      <button type="button" onClick={onMinimize}>
        minimize-hunt
      </button>
    </div>
  ),
}));

import { VillageHudOverlay } from '../VillageHudOverlay';

function makeChild(): ChildProfile {
  return {
    id: 'c-1',
    displayName: 'Ελένη',
    age: 6,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'baby_pegasus',
    starBalance: 15,
    laurelPoints: 5,
    dailyMinutesToday: 4,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
  };
}

describe('VillageHudOverlay', () => {
  const onNavigateHome = vi.fn<() => void>();
  const onHideHud = vi.fn<() => void>();
  const onToggleHud = vi.fn<() => void>();
  const onJumpToZone = vi.fn<(id: VillageZoneId, pos: [number, number, number]) => void>();
  const onExpandHunt = vi.fn<() => void>();
  const onMinimizeHunt = vi.fn<() => void>();
  const onStartNewHunt = vi.fn<() => void>();
  const onToggleHint = vi.fn<() => void>();
  const onReplayWord = vi.fn<(id: GreekAudioId) => void>();
  const onOpenTrophies = vi.fn<() => void>();
  const onOpenStarShop = vi.fn<() => void>();
  const onOpenSettings = vi.fn<() => void>();

  beforeEach(() => {
    playTactileSfxMock.mockReset();
    onNavigateHome.mockReset();
    onHideHud.mockReset();
    onToggleHud.mockReset();
    onJumpToZone.mockReset();
    onExpandHunt.mockReset();
    onMinimizeHunt.mockReset();
    onStartNewHunt.mockReset();
    onToggleHint.mockReset();
    onReplayWord.mockReset();
    onOpenTrophies.mockReset();
    onOpenStarShop.mockReset();
    onOpenSettings.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders visible HUD layers, toggles HUD button with tactile audio, and hides secondary panels when hudHidden is true', () => {
    const { rerender } = render(
      <VillageHudOverlay
        hudHidden={false}
        activeChild={makeChild()}
        activeZoneId={'home' as VillageZoneId}
        zonesOpen={true}
        huntExpanded={true}
        huntComplete={false}
        huntIndex={0}
        totalHuntItems={4}
        currentTarget={null}
        currentTargetEntry={null}
        currentTargetZone={null}
        hintVisible={false}
        tappedWordEntry={null}
        activePlayfulReaction={null}
        unlockedTrophiesCount={2}
        totalTrophiesCount={5}
        unlockedPropsCount={1}
        totalPropsCount={6}
        onNavigateHome={onNavigateHome}
        onHideHud={onHideHud}
        onToggleHud={onToggleHud}
        onJumpToZone={onJumpToZone}
        onExpandHunt={onExpandHunt}
        onMinimizeHunt={onMinimizeHunt}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
        onReplayWord={onReplayWord}
        onOpenTrophies={onOpenTrophies}
        onOpenStarShop={onOpenStarShop}
        onOpenSettings={onOpenSettings}
      />,
    );

    const toggle = screen.getByTestId('village-hud-toggle');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-label', 'Απόκρυψη μενού • Hide HUD');
    expect(screen.getByTestId('icon-x')).toBeInTheDocument();
    expect(screen.getByTestId('mobile-burger-menu')).toHaveAttribute('data-open', 'true');
    expect(screen.getByTestId('quick-jump-bar')).toBeInTheDocument();
    expect(screen.getByTestId('scavenger-hunt-panel')).toHaveAttribute('data-child', 'Ελένη');

    fireEvent.click(toggle);
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onToggleHud).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('floating-feedback'));
    expect(onReplayWord).toHaveBeenCalledWith('cat_gata');

    fireEvent.click(screen.getByText('close-mobile-menu'));
    expect(onHideHud).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('nav-home'));
    expect(onNavigateHome).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('quick-jump-bar'));
    expect(onJumpToZone).toHaveBeenCalledWith('harbor', [1, 0, 2]);

    fireEvent.click(screen.getByText('expand-hunt'));
    expect(onExpandHunt).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('minimize-hunt'));
    expect(onMinimizeHunt).toHaveBeenCalledTimes(1);

    // When hudHidden is true and activeChild is undefined
    rerender(
      <VillageHudOverlay
        hudHidden={true}
        activeChild={undefined}
        activeZoneId={'home' as VillageZoneId}
        zonesOpen={true}
        huntExpanded={true}
        huntComplete={false}
        huntIndex={0}
        totalHuntItems={4}
        currentTarget={null}
        currentTargetEntry={null}
        currentTargetZone={null}
        hintVisible={false}
        tappedWordEntry={null}
        activePlayfulReaction={null}
        unlockedTrophiesCount={0}
        totalTrophiesCount={5}
        unlockedPropsCount={0}
        totalPropsCount={6}
        onNavigateHome={onNavigateHome}
        onHideHud={onHideHud}
        onToggleHud={onToggleHud}
        onJumpToZone={onJumpToZone}
        onExpandHunt={onExpandHunt}
        onMinimizeHunt={onMinimizeHunt}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
        onReplayWord={onReplayWord}
        onOpenTrophies={onOpenTrophies}
        onOpenStarShop={onOpenStarShop}
        onOpenSettings={onOpenSettings}
      />,
    );

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-label', 'Μενού • Show HUD');
    expect(screen.getByTestId('icon-menu')).toBeInTheDocument();
    expect(screen.getByTestId('mobile-burger-menu')).toHaveAttribute('data-open', 'false');
    expect(screen.queryByTestId('quick-jump-bar')).not.toBeInTheDocument();
    expect(screen.queryByTestId('scavenger-hunt-panel')).not.toBeInTheDocument();
  });
});
