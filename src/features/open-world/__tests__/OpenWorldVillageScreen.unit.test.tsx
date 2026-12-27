// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { ChildProfile } from '../../../core/types';
import type { VillageZoneId } from '../../../core/villageScavengerHunt';
import type {
  PlayfulVillageActionId,
  VillageStarProp,
  VillageStarPropId,
} from '../../../core/villageStarShop';
import type { VillageTrophyDef } from '../../../core/villageTrophies';

const navigateMock = vi.fn<(to: string) => void>();
const handleEnterPlayCornerMock = vi.fn<() => void>();
const handleVillageWordTapMock = vi.fn<(id: GreekAudioId) => void>();
const handlePlayfulActionMock = vi.fn<(id: PlayfulVillageActionId) => void>();
const handleWorldInteractMock = vi.fn<() => void>();
const handleCloseSettingsMock = vi.fn<() => void>();
const handleCloseTrophiesMock = vi.fn<() => void>();
const handleCloseStarShopMock = vi.fn<() => void>();
const handleUnlockTrophyMock = vi.fn<(t: VillageTrophyDef) => void>();
const handleVisitStarPropMock = vi.fn<(p: VillageStarProp) => void>();
const handleUnlockStarPropMock = vi.fn<(p: VillageStarProp) => void>();

const sessionMock = {
  activeChild: {
    id: 'child-1',
    displayName: 'Eleni',
  } as ChildProfile | undefined,
  trophiesOpen: true,
  starShopOpen: true,
  settingsOpen: true,
  hudHidden: false,
  playCornerCelebrationCount: 2,
  handleEnterPlayCorner: handleEnterPlayCornerMock,
  hunt: {
    huntExpanded: true,
    huntComplete: false,
    huntIndex: 1,
    totalHuntItems: 4,
    currentTarget: null,
    currentTargetEntry: null,
    currentTargetZone: null,
    hintVisible: false,
    tappedWordEntry: null,
    activePlayfulReaction: null,
    handleVillageWordTap: handleVillageWordTapMock,
    handleStartNewHunt: vi.fn<() => void>(),
    handlePlayfulAction: handlePlayfulActionMock,
    handleReplayWord: vi.fn<(id: GreekAudioId) => void>(),
  },
  rewards: {
    activeZoneId: 'harbor' as VillageZoneId,
    zonesOpen: true,
    unlockedTrophiesCount: 2,
    totalTrophiesCount: 5,
    unlockedPropIds: ['prop_sand_bucket', 'prop_aegean_kite'] as VillageStarPropId[],
    totalPropsCount: 6,
    handleJumpToZone: vi.fn<(id: VillageZoneId, pos: [number, number, number]) => void>(),
    handleVisitStarProp: handleVisitStarPropMock,
    handleUnlockStarProp: handleUnlockStarPropMock,
    handleUnlockTrophy: handleUnlockTrophyMock,
  },
  handleWorldInteract: handleWorldInteractMock,
  handleToggleHud: vi.fn<() => void>(),
  handleHideHud: vi.fn<() => void>(),
  handleOpenSettings: vi.fn<() => void>(),
  handleCloseSettings: handleCloseSettingsMock,
  handleOpenTrophies: vi.fn<() => void>(),
  handleCloseTrophies: handleCloseTrophiesMock,
  handleOpenStarShop: vi.fn<() => void>(),
  handleCloseStarShop: handleCloseStarShopMock,
  handleExpandHunt: vi.fn<() => void>(),
  handleMinimizeHunt: vi.fn<() => void>(),
  handleToggleHint: vi.fn<() => void>(),
};

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
}));

vi.mock('../../../components/canvas/RoomScene', () => ({
  RoomScene: (p: {
    onEnterPlayCorner: () => void;
    onWordTap: (id: GreekAudioId) => void;
    unlockedPropIds: VillageStarPropId[];
    onPlayfulAction: (id: PlayfulVillageActionId) => void;
    onWorldInteract: () => void;
  }) => (
    <div data-testid="room-scene" data-props-count={String(p.unlockedPropIds.length)}>
      <button type="button" onClick={p.onEnterPlayCorner}>
        enter-corner
      </button>
      <button type="button" onClick={() => p.onWordTap('cat_gata' as GreekAudioId)}>
        tap-word
      </button>
      <button type="button" onClick={() => p.onPlayfulAction('cat_purr')}>
        playful-action
      </button>
      <button type="button" onClick={p.onWorldInteract}>
        world-interact
      </button>
    </div>
  ),
}));

vi.mock('../../../components/ui/KidControls', () => ({
  KidControls: (p: { playCornerCelebrationCount: number; hudHidden: boolean }) => (
    <div
      data-testid="kid-controls"
      data-celebrations={String(p.playCornerCelebrationCount)}
      data-hud-hidden={String(p.hudHidden)}
    />
  ),
}));

vi.mock('../useVillageRoomSession', () => ({
  useVillageRoomSession: () => sessionMock,
}));

vi.mock('../VillageHudOverlay', () => ({
  VillageHudOverlay: (p: { unlockedPropsCount: number; onNavigateHome: () => void }) => (
    <div data-testid="hud-overlay" data-unlocked-props={String(p.unlockedPropsCount)}>
      <button type="button" onClick={p.onNavigateHome}>
        go-home
      </button>
    </div>
  ),
}));

vi.mock('../VillageSettingsModal', () => ({
  VillageSettingsModal: (p: { open: boolean; onClose: () => void }) => (
    <button type="button" data-testid="settings-modal" data-open={String(p.open)} onClick={p.onClose}>
      close-settings
    </button>
  ),
}));

vi.mock('../VillageTrophiesModal', () => ({
  VillageTrophiesModal: (p: { open: boolean; onClose: () => void }) => (
    <button type="button" data-testid="trophies-modal" data-open={String(p.open)} onClick={p.onClose}>
      close-trophies
    </button>
  ),
}));

vi.mock('../VillageStarShopModal', () => ({
  VillageStarShopModal: (p: { open: boolean; onClose: () => void }) => (
    <button type="button" data-testid="star-shop-modal" data-open={String(p.open)} onClick={p.onClose}>
      close-star-shop
    </button>
  ),
}));

import DefaultOpenWorldVillageScreen, { OpenWorldVillageScreen } from '../OpenWorldVillageScreen';

describe('OpenWorldVillageScreen', () => {
  beforeEach(() => {
    navigateMock.mockReset();
    handleEnterPlayCornerMock.mockReset();
    handleVillageWordTapMock.mockReset();
    handlePlayfulActionMock.mockReset();
    handleWorldInteractMock.mockReset();
    handleCloseSettingsMock.mockReset();
    handleCloseTrophiesMock.mockReset();
    handleCloseStarShopMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('exports both named and default component, wires 3D RoomScene & HUD props, and navigates home to /kid/home', () => {
    expect(DefaultOpenWorldVillageScreen).toBe(OpenWorldVillageScreen);

    render(<OpenWorldVillageScreen />);

    expect(screen.getByTestId('room-scene')).toHaveAttribute('data-props-count', '2');
    expect(screen.getByTestId('kid-controls')).toHaveAttribute('data-celebrations', '2');
    expect(screen.getByTestId('hud-overlay')).toHaveAttribute('data-unlocked-props', '2');
    expect(screen.getByTestId('settings-modal')).toHaveAttribute('data-open', 'true');
    expect(screen.getByTestId('trophies-modal')).toHaveAttribute('data-open', 'true');
    expect(screen.getByTestId('star-shop-modal')).toHaveAttribute('data-open', 'true');

    fireEvent.click(screen.getByText('enter-corner'));
    expect(handleEnterPlayCornerMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('tap-word'));
    expect(handleVillageWordTapMock).toHaveBeenCalledWith('cat_gata');

    fireEvent.click(screen.getByText('playful-action'));
    expect(handlePlayfulActionMock).toHaveBeenCalledWith('cat_purr');

    fireEvent.click(screen.getByText('world-interact'));
    expect(handleWorldInteractMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('go-home'));
    expect(navigateMock).toHaveBeenCalledWith('/kid/home');

    fireEvent.click(screen.getByTestId('settings-modal'));
    expect(handleCloseSettingsMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('trophies-modal'));
    expect(handleCloseTrophiesMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('star-shop-modal'));
    expect(handleCloseStarShopMock).toHaveBeenCalledTimes(1);
  });
});
