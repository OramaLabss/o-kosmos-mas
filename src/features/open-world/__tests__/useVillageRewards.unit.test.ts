// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { ChildProfile } from '../../../core/types';
import type { VillageStarProp, VillageStarPropId } from '../../../core/villageStarShop';
import type { VillageTrophyDef, VillageTrophyId } from '../../../core/villageTrophies';

const getUnlockedVillagePropIdsMock = vi.fn<(child: ChildProfile | undefined) => VillageStarPropId[]>();
const getUnlockedTrophiesForChildMock = vi.fn<(child: ChildProfile | undefined) => VillageTrophyDef[]>();
const playGreekAudioMock = vi.fn<(id: GreekAudioId) => void>();
const playTactileSfxMock = vi.fn<(kind: 'tap' | 'pop' | 'lock') => void>();
const unlockTrophyWithStarsMock = vi.fn<
  (childId: string, trophyId: VillageTrophyId) => { ok: boolean; error?: string }
>();
const unlockVillagePropWithStarsMock = vi.fn<
  (childId: string, propId: VillageStarPropId) => { ok: boolean; error?: string }
>();
const moveCharacterMock = vi.fn<(pos: [number, number, number]) => void>();
const showToastMock = vi.fn<
  (payload: { message: string; subMessage?: string; tone?: string }) => void
>();
const isDesktopInitialViewportMock = vi.fn<() => boolean>();
const getStarPropVisitPositionMock = vi.fn<(prop: VillageStarProp) => [number, number, number]>();

const sampleProp: VillageStarProp = {
  id: 'prop_sand_bucket',
  nameEl: 'Κουβαδάκι Παραλίας',
  nameEn: 'Beach Bucket',
  descriptionEl: 'Για κάστρα στην άμμο',
  emoji: '🪣',
  starCost: 6,
  audioId: 'sea_thalassa',
  zoneId: 'harbor',
  zoneLabelEl: 'Λιμάνι',
  zoneLabelEn: 'Harbor',
  targetPos: [0.4, 0, 11.4],
};

const sampleTrophy: VillageTrophyDef = {
  id: 'trophy_olive_owl',
  giftNameEl: 'Χρυσή Κουκουβάγια',
  giftNameEn: 'Golden Owl',
  sourceLabelEl: 'Αλφάβητο',
  sourceLabelEn: 'Alphabet Island',
  imageSrc: '/images/owl.png',
  audioId: 'owl_koukouvagia',
  starCost: 10,
};

vi.mock('../../../core/villageStarShop', () => ({
  VILLAGE_STAR_PROPS: [
    { id: 'prop_sand_bucket' },
    { id: 'prop_aegean_kite' },
    { id: 'prop_brass_telescope' },
  ],
  getUnlockedVillagePropIds: (child: ChildProfile | undefined) =>
    getUnlockedVillagePropIdsMock(child),
}));

vi.mock('../../../core/villageTrophies', () => ({
  VILLAGE_TROPHIES: [{ id: 'trophy_olive_owl' }, { id: 'trophy_lyre' }],
  getUnlockedTrophiesForChild: (child: ChildProfile | undefined) =>
    getUnlockedTrophiesForChildMock(child),
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: GreekAudioId) => playGreekAudioMock(id),
  playTactileSfx: (kind: 'tap' | 'pop' | 'lock') => playTactileSfxMock(kind),
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: <T,>(
    selector: (s: {
      unlockTrophyWithStars: typeof unlockTrophyWithStarsMock;
      unlockVillagePropWithStars: typeof unlockVillagePropWithStarsMock;
    }) => T,
  ): T =>
    selector({
      unlockTrophyWithStars: unlockTrophyWithStarsMock,
      unlockVillagePropWithStars: unlockVillagePropWithStarsMock,
    }),
}));

vi.mock('../../../store/useRoomStore', () => ({
  useRoomStore: <T,>(selector: (s: { moveCharacter: typeof moveCharacterMock }) => T): T =>
    selector({ moveCharacter: moveCharacterMock }),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: { message: string; subMessage?: string; tone?: string }) =>
    showToastMock(payload),
}));

vi.mock('../villageConstants', () => ({
  isDesktopInitialViewport: () => isDesktopInitialViewportMock(),
  getStarPropVisitPosition: (prop: VillageStarProp) => getStarPropVisitPositionMock(prop),
}));

import { useVillageRewards } from '../useVillageRewards';

function makeChild(overrides: Partial<ChildProfile> = {}): ChildProfile {
  return {
    id: 'child-1',
    displayName: 'Eleni',
    age: 7,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'baby_pegasus',
    starBalance: 20,
    laurelPoints: 10,
    dailyMinutesToday: 5,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
    ...overrides,
  };
}

describe('useVillageRewards', () => {
  const originalInnerWidth = window.innerWidth;
  const setStarShopOpenMock = vi.fn<(open: boolean) => void>();

  beforeEach(() => {
    setStarShopOpenMock.mockReset();
    getUnlockedVillagePropIdsMock.mockReset().mockReturnValue(['prop_sand_bucket']);
    getUnlockedTrophiesForChildMock.mockReset().mockReturnValue([sampleTrophy]);
    playGreekAudioMock.mockReset();
    playTactileSfxMock.mockReset();
    unlockTrophyWithStarsMock.mockReset();
    unlockVillagePropWithStarsMock.mockReset();
    moveCharacterMock.mockReset();
    showToastMock.mockReset();
    isDesktopInitialViewportMock.mockReset().mockReturnValue(true);
    getStarPropVisitPositionMock.mockReset().mockReturnValue([0.4, 0, 11.4]);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
  });

  afterEach(() => {
    cleanup();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
    vi.restoreAllMocks();
  });

  it('exposes initial zone state, unlocked reward counts, and zonesOpen toggling across desktop and mobile jumps', () => {
    const child = makeChild();
    const { result } = renderHook(() =>
      useVillageRewards({ activeChild: child, setStarShopOpen: setStarShopOpenMock }),
    );

    expect(result.current.activeZoneId).toBe('home');
    expect(result.current.zonesOpen).toBe(true);
    expect(result.current.unlockedTrophiesCount).toBe(1);
    expect(result.current.totalTrophiesCount).toBe(2);
    expect(result.current.unlockedPropIds).toEqual(['prop_sand_bucket']);
    expect(result.current.totalPropsCount).toBe(3);

    // Desktop jump keeps zonesOpen true
    act(() => {
      result.current.handleJumpToZone('agora', [-4, 0, 7.5]);
    });
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(moveCharacterMock).toHaveBeenCalledWith([-4, 0, 7.5]);
    expect(result.current.activeZoneId).toBe('agora');
    expect(result.current.zonesOpen).toBe(true);

    // Mobile jump (< 768px) collapses zonesOpen to false
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    act(() => {
      result.current.handleJumpToZone('harbor', [2, 0, 12]);
    });
    expect(result.current.activeZoneId).toBe('harbor');
    expect(result.current.zonesOpen).toBe(false);

    // Direct setter can re-open zones
    act(() => {
      result.current.setZonesOpen(true);
    });
    expect(result.current.zonesOpen).toBe(true);
  });

  it('visits an unlocked star prop by closing Star Shop, activating its zone, and moving the character', () => {
    const { result } = renderHook(() =>
      useVillageRewards({ activeChild: makeChild(), setStarShopOpen: setStarShopOpenMock }),
    );

    getStarPropVisitPositionMock.mockReturnValueOnce([1.5, 0, 11.2]);
    act(() => {
      result.current.handleVisitStarProp(sampleProp);
    });

    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(setStarShopOpenMock).toHaveBeenCalledWith(false);
    expect(result.current.activeZoneId).toBe('harbor');
    expect(getStarPropVisitPositionMock).toHaveBeenCalledWith(sampleProp);
    expect(moveCharacterMock).toHaveBeenCalledWith([1.5, 0, 11.2]);
  });

  it('handles star prop unlock for missing child, successful purchase, and insufficient stars', () => {
    // 1. Missing activeChild -> safe no-op
    const { result: guestResult } = renderHook(() =>
      useVillageRewards({ activeChild: undefined, setStarShopOpen: setStarShopOpenMock }),
    );
    act(() => {
      guestResult.current.handleUnlockStarProp(sampleProp);
    });
    expect(unlockVillagePropWithStarsMock).not.toHaveBeenCalled();
    expect(showToastMock).not.toHaveBeenCalled();

    // 2. Successful purchase
    const child = makeChild();
    const { result } = renderHook(() =>
      useVillageRewards({ activeChild: child, setStarShopOpen: setStarShopOpenMock }),
    );
    unlockVillagePropWithStarsMock.mockReturnValueOnce({ ok: true });
    getStarPropVisitPositionMock.mockReturnValueOnce([0.4, 0, 11.4]);

    act(() => {
      result.current.handleUnlockStarProp(sampleProp);
    });

    expect(unlockVillagePropWithStarsMock).toHaveBeenCalledWith('child-1', 'prop_sand_bucket');
    expect(playGreekAudioMock).toHaveBeenCalledWith('sea_thalassa');
    expect(showToastMock).toHaveBeenCalledWith({
      message: 'Νέο Αντικείμενο! • Κουβαδάκι Παραλίας',
      subMessage: 'Beach Bucket placed in Harbor!',
      tone: 'gold',
    });
    expect(setStarShopOpenMock).toHaveBeenCalledWith(false);
    expect(result.current.activeZoneId).toBe('harbor');
    expect(moveCharacterMock).toHaveBeenCalledWith([0.4, 0, 11.4]);

    // 3. Failed purchase (insufficient stars)
    setStarShopOpenMock.mockClear();
    moveCharacterMock.mockClear();
    unlockVillagePropWithStarsMock.mockReturnValueOnce({
      ok: false,
      error: 'Need 4 more stars',
    });

    act(() => {
      result.current.handleUnlockStarProp(sampleProp);
    });

    expect(playTactileSfxMock).toHaveBeenCalledWith('lock');
    expect(showToastMock).toHaveBeenLastCalledWith({
      message: 'Χρειάζονται περισσότερα αστέρια • Need More Stars',
      subMessage: 'Need 4 more stars',
      tone: 'danger',
    });
    expect(setStarShopOpenMock).not.toHaveBeenCalled();
    expect(moveCharacterMock).not.toHaveBeenCalled();
  });

  it('handles trophy unlock for missing child, successful unlock, and failed unlock', () => {
    const { result: guestResult } = renderHook(() =>
      useVillageRewards({ activeChild: undefined, setStarShopOpen: setStarShopOpenMock }),
    );
    act(() => {
      guestResult.current.handleUnlockTrophy(sampleTrophy);
    });
    expect(unlockTrophyWithStarsMock).not.toHaveBeenCalled();

    const { result } = renderHook(() =>
      useVillageRewards({ activeChild: makeChild(), setStarShopOpen: setStarShopOpenMock }),
    );

    unlockTrophyWithStarsMock.mockReturnValueOnce({ ok: true });
    act(() => {
      result.current.handleUnlockTrophy(sampleTrophy);
    });
    expect(unlockTrophyWithStarsMock).toHaveBeenCalledWith('child-1', 'trophy_olive_owl');
    expect(playGreekAudioMock).toHaveBeenCalledWith('ui_bravo');
    expect(showToastMock).toHaveBeenCalledWith({
      message: 'Ξεκλειδώθηκε! • Χρυσή Κουκουβάγια',
      subMessage: 'Golden Owl added to your 3D Shelf!',
      tone: 'gold',
    });

    unlockTrophyWithStarsMock.mockReturnValueOnce({ ok: false, error: 'Insufficient balance' });
    act(() => {
      result.current.handleUnlockTrophy(sampleTrophy);
    });
    expect(playTactileSfxMock).toHaveBeenCalledWith('lock');
    expect(showToastMock).toHaveBeenLastCalledWith({
      message: 'Χρειάζονται περισσότερα αστέρια • Need More Stars',
      subMessage: 'Insufficient balance',
      tone: 'danger',
    });
  });
});
