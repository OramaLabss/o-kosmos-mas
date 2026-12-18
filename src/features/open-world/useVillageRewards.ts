import { useCallback, useState } from 'react';
import type { ChildProfile } from '../../core/types';
import type { VillageZoneId } from '../../core/villageScavengerHunt';
import {
  VILLAGE_STAR_PROPS,
  getUnlockedVillagePropIds,
  type VillageStarProp,
} from '../../core/villageStarShop';
import {
  VILLAGE_TROPHIES,
  getUnlockedTrophiesForChild,
  type VillageTrophyDef,
} from '../../core/villageTrophies';
import { playGreekAudio, playTactileSfx } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { useRoomStore } from '../../store/useRoomStore';
import { showToast } from '../../store/useToastStore';
import { getStarPropVisitPosition, isDesktopInitialViewport } from './villageConstants';

interface UseVillageRewardsOptions {
  activeChild: ChildProfile | undefined;
  setStarShopOpen: (open: boolean) => void;
}

export function useVillageRewards({ activeChild, setStarShopOpen }: UseVillageRewardsOptions) {
  const [activeZoneId, setActiveZoneId] = useState<VillageZoneId>('home');
  const [zonesOpen, setZonesOpen] = useState(isDesktopInitialViewport);

  const unlockTrophyWithStars = usePlatformStore((s) => s.unlockTrophyWithStars);
  const unlockVillagePropWithStars = usePlatformStore((s) => s.unlockVillagePropWithStars);
  const moveCharacter = useRoomStore((s) => s.moveCharacter);

  const unlockedTrophiesCount = getUnlockedTrophiesForChild(activeChild).length;
  const unlockedPropIds = getUnlockedVillagePropIds(activeChild);

  const handleJumpToZone = useCallback(
    (zoneId: VillageZoneId, targetPos: [number, number, number]) => {
      playTactileSfx('pop');
      setActiveZoneId(zoneId);
      moveCharacter(targetPos);
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setZonesOpen(false);
      }
    },
    [moveCharacter],
  );

  const handleVisitStarProp = useCallback(
    (prop: VillageStarProp) => {
      playTactileSfx('pop');
      setStarShopOpen(false);
      setActiveZoneId(prop.zoneId);
      moveCharacter(getStarPropVisitPosition(prop));
    },
    [moveCharacter, setStarShopOpen],
  );

  const handleUnlockStarProp = useCallback(
    (prop: VillageStarProp) => {
      if (!activeChild) return;
      const res = unlockVillagePropWithStars(activeChild.id, prop.id);
      if (res.ok) {
        playGreekAudio(prop.audioId);
        showToast({
          message: `Νέο Αντικείμενο! • ${prop.nameEl}`,
          subMessage: `${prop.nameEn} placed in ${prop.zoneLabelEn}!`,
          tone: 'gold',
        });
        setStarShopOpen(false);
        setActiveZoneId(prop.zoneId);
        moveCharacter(getStarPropVisitPosition(prop));
      } else {
        playTactileSfx('lock');
        showToast({
          message: 'Χρειάζονται περισσότερα αστέρια • Need More Stars',
          subMessage: res.error,
          tone: 'danger',
        });
      }
    },
    [activeChild, moveCharacter, setStarShopOpen, unlockVillagePropWithStars],
  );

  const handleUnlockTrophy = useCallback(
    (trophy: VillageTrophyDef) => {
      if (!activeChild) return;
      const res = unlockTrophyWithStars(activeChild.id, trophy.id);
      if (res.ok) {
        playGreekAudio('ui_bravo');
        showToast({
          message: `Ξεκλειδώθηκε! • ${trophy.giftNameEl}`,
          subMessage: `${trophy.giftNameEn} added to your 3D Shelf!`,
          tone: 'gold',
        });
      } else {
        playTactileSfx('lock');
        showToast({
          message: 'Χρειάζονται περισσότερα αστέρια • Need More Stars',
          subMessage: res.error,
          tone: 'danger',
        });
      }
    },
    [activeChild, unlockTrophyWithStars],
  );

  return {
    activeZoneId,
    zonesOpen,
    setZonesOpen,
    unlockedTrophiesCount,
    totalTrophiesCount: VILLAGE_TROPHIES.length,
    unlockedPropIds,
    totalPropsCount: VILLAGE_STAR_PROPS.length,
    handleJumpToZone,
    handleVisitStarProp,
    handleUnlockStarProp,
    handleUnlockTrophy,
  };
}
