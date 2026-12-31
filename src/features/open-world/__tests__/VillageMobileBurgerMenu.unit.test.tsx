// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioEntry, GreekAudioId } from '../../../core/greekAudioCatalog';
import type { ChildProfile } from '../../../core/types';
import type {
  VillageDiscoveryItem,
  VillageZone,
  VillageZoneId,
} from '../../../core/villageScavengerHunt';

const playGreekAudioMock = vi.fn<(id: GreekAudioId) => void>();
const playTactileSfxMock = vi.fn<(kind: 'tap' | 'pop' | 'lock') => void>();

const { mockZones } = vi.hoisted(() => ({
  mockZones: [
    {
      id: 'home' as VillageZoneId,
      labelEl: 'Σπίτι',
      labelEn: 'Home',
      emoji: '🏠',
      targetPos: [0, 0, 0] as [number, number, number],
    },
    {
      id: 'agora' as VillageZoneId,
      labelEl: 'Αγορά',
      labelEn: 'Agora',
      emoji: '🏛️',
      targetPos: [-4, 0, 7.5] as [number, number, number],
    },
  ] satisfies VillageZone[],
}));

vi.mock('lucide-react', () => ({
  ArrowLeft: () => <span data-testid="icon-arrow-left" />,
  Lightbulb: () => <span data-testid="icon-lightbulb" />,
  RotateCcw: () => <span data-testid="icon-rotate" />,
  Settings: () => <span data-testid="icon-settings" />,
  ShoppingBag: () => <span data-testid="icon-shop" />,
  Sparkles: () => <span data-testid="icon-sparkles" />,
  Trophy: () => <span data-testid="icon-trophy" />,
  Volume2: () => <span data-testid="icon-volume" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode; tone?: string; className?: string }) => (
    <span data-testid="myth-badge">{children}</span>
  ),
  MythButton: ({
    children,
    icon,
    ...rest
  }: ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: string;
    size?: string;
    icon?: ReactNode;
  }) => (
    <button type="button" {...rest}>
      {icon}
      {children}
    </button>
  ),
}));

vi.mock('../../../core/villageScavengerHunt', () => ({
  VILLAGE_ZONES: mockZones,
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: GreekAudioId) => playGreekAudioMock(id),
  playTactileSfx: (kind: 'tap' | 'pop' | 'lock') => playTactileSfxMock(kind),
}));

import { VillageMobileBurgerMenu } from '../VillageMobileBurgerMenu';

const sampleChild: ChildProfile = {
  id: 'c-1',
  displayName: 'Eleni',
  age: 6,
  classroomId: null,
  wearable: 'laurel_wreath',
  companion: 'baby_pegasus',
  starBalance: 18,
  laurelPoints: 4,
  dailyMinutesToday: 3,
  completedLevelIds: [],
  levelStars: {},
  unlockedGifts: [],
};

const sampleTarget: VillageDiscoveryItem = {
  wordId: 'olive_elia' as GreekAudioId,
  emoji: '🫒',
  zoneId: 'agora' as VillageZoneId,
  hintEl: 'Δίπλα στην αγορά',
  hintEn: 'Beside the market',
};

const sampleEntry: GreekAudioEntry = {
  id: 'olive_elia' as GreekAudioId,
  el: 'Η Ελιά',
  en: 'Olive Tree',
  phonetic: 'ee eh-LYAH',
  file: '/audio/olive.mp3',
  category: 'nature',
};

describe('VillageMobileBurgerMenu', () => {
  const onCloseMenu = vi.fn<() => void>();
  const onNavigateHome = vi.fn<() => void>();
  const onJumpToZone = vi.fn<(id: VillageZoneId, pos: [number, number, number]) => void>();
  const onStartNewHunt = vi.fn<() => void>();
  const onToggleHint = vi.fn<() => void>();
  const onOpenTrophies = vi.fn<() => void>();
  const onOpenStarShop = vi.fn<() => void>();
  const onOpenSettings = vi.fn<() => void>();

  beforeEach(() => {
    playGreekAudioMock.mockReset();
    playTactileSfxMock.mockReset();
    onCloseMenu.mockReset();
    onNavigateHome.mockReset();
    onJumpToZone.mockReset();
    onStartNewHunt.mockReset();
    onToggleHint.mockReset();
    onOpenTrophies.mockReset();
    onOpenStarShop.mockReset();
    onOpenSettings.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('returns null when menuOpen is false', () => {
    const { container } = render(
      <VillageMobileBurgerMenu
        menuOpen={false}
        activeChild={sampleChild}
        activeZoneId="home"
        huntComplete={false}
        huntIndex={0}
        totalHuntItems={4}
        currentTarget={sampleTarget}
        currentTargetEntry={sampleEntry}
        currentTargetZone={mockZones[1]!}
        hintVisible={false}
        unlockedTrophiesCount={1}
        totalTrophiesCount={5}
        unlockedPropsCount={2}
        totalPropsCount={6}
        onCloseMenu={onCloseMenu}
        onNavigateHome={onNavigateHome}
        onJumpToZone={onJumpToZone}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
        onOpenTrophies={onOpenTrophies}
        onOpenStarShop={onOpenStarShop}
        onOpenSettings={onOpenSettings}
      />,
    );

    expect(container.firstChild).toBeNull();
  });

  it('handles backdrop dismiss, home, settings, trophies, star shop, and quick-jump actions', () => {
    const { container } = render(
      <VillageMobileBurgerMenu
        menuOpen={true}
        activeChild={sampleChild}
        activeZoneId="home"
        huntComplete={false}
        huntIndex={0}
        totalHuntItems={4}
        currentTarget={sampleTarget}
        currentTargetEntry={sampleEntry}
        currentTargetZone={mockZones[1]!}
        hintVisible={false}
        unlockedTrophiesCount={1}
        totalTrophiesCount={5}
        unlockedPropsCount={2}
        totalPropsCount={6}
        onCloseMenu={onCloseMenu}
        onNavigateHome={onNavigateHome}
        onJumpToZone={onJumpToZone}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
        onOpenTrophies={onOpenTrophies}
        onOpenStarShop={onOpenStarShop}
        onOpenSettings={onOpenSettings}
      />,
    );

    expect(screen.getByLabelText('Eleni, 18 αστέρια')).toHaveTextContent('18 ★');

    // Backdrop dismiss on pointerDown
    const backdrop = container.querySelector('[aria-hidden="true"]')!;
    fireEvent.pointerDown(backdrop);
    expect(onCloseMenu).toHaveBeenCalledTimes(1);

    // Home
    fireEvent.click(screen.getByRole('button', { name: 'Αρχική' }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onNavigateHome).toHaveBeenCalledTimes(1);

    // Settings closes menu + opens settings
    onCloseMenu.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Ρυθμίσεις • Village Settings/i }));
    expect(onCloseMenu).toHaveBeenCalledTimes(1);
    expect(onOpenSettings).toHaveBeenCalledTimes(1);

    // Trophies & Star Shop close menu + open modals
    onCloseMenu.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Έπαθλα \(1\/5\)/i }));
    expect(onCloseMenu).toHaveBeenCalledTimes(1);
    expect(onOpenTrophies).toHaveBeenCalledTimes(1);

    onCloseMenu.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Κατάστημα \(2\/6\)/i }));
    expect(onCloseMenu).toHaveBeenCalledTimes(1);
    expect(onOpenStarShop).toHaveBeenCalledTimes(1);

    // Quick jump marks active zone and dispatches jump + close
    const homeZoneBtn = screen.getByRole('button', { name: 'Σπίτι' });
    const agoraZoneBtn = screen.getByRole('button', { name: 'Αγορά' });
    expect(homeZoneBtn).toHaveAttribute('aria-pressed', 'true');
    expect(agoraZoneBtn).toHaveAttribute('aria-pressed', 'false');

    onCloseMenu.mockClear();
    fireEvent.click(agoraZoneBtn);
    expect(onJumpToZone).toHaveBeenCalledWith('agora', [-4, 0, 7.5]);
    expect(onCloseMenu).toHaveBeenCalledTimes(1);
  });

  it('renders active, hinted, completed, and null-target scavenger hunt states and handles undefined activeChild', () => {
    const { rerender } = render(
      <VillageMobileBurgerMenu
        menuOpen={true}
        activeChild={undefined}
        activeZoneId="agora"
        huntComplete={false}
        huntIndex={1}
        totalHuntItems={4}
        currentTarget={sampleTarget}
        currentTargetEntry={sampleEntry}
        currentTargetZone={mockZones[1]!}
        hintVisible={true}
        unlockedTrophiesCount={0}
        totalTrophiesCount={5}
        unlockedPropsCount={0}
        totalPropsCount={6}
        onCloseMenu={onCloseMenu}
        onNavigateHome={onNavigateHome}
        onJumpToZone={onJumpToZone}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
        onOpenTrophies={onOpenTrophies}
        onOpenStarShop={onOpenStarShop}
        onOpenSettings={onOpenSettings}
      />,
    );

    expect(screen.queryByLabelText(/αστέρια/)).not.toBeInTheDocument();
    expect(screen.getByText('Βρες: Η Ελιά • Olive Tree 🫒')).toBeInTheDocument();
    expect(screen.getByText('Δίπλα στην αγορά')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Άκου • Hear/i }));
    expect(playGreekAudioMock).toHaveBeenCalledWith('olive_elia');

    fireEvent.click(screen.getByRole('button', { name: 'Βοήθεια' }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onToggleHint).toHaveBeenCalledTimes(1);

    // Completed hunt state
    rerender(
      <VillageMobileBurgerMenu
        menuOpen={true}
        activeChild={undefined}
        activeZoneId="agora"
        huntComplete={true}
        huntIndex={3}
        totalHuntItems={4}
        currentTarget={null}
        currentTargetEntry={null}
        currentTargetZone={null}
        hintVisible={false}
        unlockedTrophiesCount={0}
        totalTrophiesCount={5}
        unlockedPropsCount={0}
        totalPropsCount={6}
        onCloseMenu={onCloseMenu}
        onNavigateHome={onNavigateHome}
        onJumpToZone={onJumpToZone}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
        onOpenTrophies={onOpenTrophies}
        onOpenStarShop={onOpenStarShop}
        onOpenSettings={onOpenSettings}
      />,
    );
    expect(screen.getByTestId('myth-badge')).toHaveTextContent('4/4 • Μπράβο! +3 ★');
    fireEvent.click(screen.getByRole('button', { name: /Νέα Αποστολή • New Hunt/i }));
    expect(onStartNewHunt).toHaveBeenCalledTimes(1);

    // Null target while incomplete renders empty hunt card without crashing
    rerender(
      <VillageMobileBurgerMenu
        menuOpen={true}
        activeChild={undefined}
        activeZoneId="agora"
        huntComplete={false}
        huntIndex={0}
        totalHuntItems={0}
        currentTarget={null}
        currentTargetEntry={null}
        currentTargetZone={null}
        hintVisible={false}
        unlockedTrophiesCount={0}
        totalTrophiesCount={5}
        unlockedPropsCount={0}
        totalPropsCount={6}
        onCloseMenu={onCloseMenu}
        onNavigateHome={onNavigateHome}
        onJumpToZone={onJumpToZone}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
        onOpenTrophies={onOpenTrophies}
        onOpenStarShop={onOpenStarShop}
        onOpenSettings={onOpenSettings}
      />,
    );
    expect(screen.queryByText(/Βρες:/)).not.toBeInTheDocument();
  });
});
