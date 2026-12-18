import { useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import type { PlayfulVillageActionId } from '../../core/villageStarShop';
import { BedroomWing } from './village/BedroomWing';
import { NorthGardenZone } from './village/NorthGardenZone';
import { AgoraWing, OfficeWing } from './village/OfficeAndAgoraWing';
import { SouthBeachZone } from './village/SouthBeachZone';
import { VillageArchitecture } from './village/VillageArchitecture';

/**
 * Full Aegean Village Expansion:
 * - East Wing (Bedroom, Study / Home Office, Agora Food & Colours Room)
 * - North Olive & Pet Garden
 * - South Aegean Sandy Beach & Cove
 */
export function VillageExpansionWorld({
  onWalkTo,
  onWordTap,
  unlockedPropIds = [],
  onPlayfulAction,
}: {
  onWalkTo: (pt: [number, number, number]) => void;
  onWordTap?: (wordId: GreekAudioId) => void;
  unlockedPropIds?: string[];
  onPlayfulAction?: (actionId: PlayfulVillageActionId) => void;
}) {
  const puppyTimerRef = useRef(0);
  const unlockedSet = useMemo(() => new Set(unlockedPropIds), [unlockedPropIds]);

  const handleWalkClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onWalkTo([e.point.x, e.point.y, e.point.z]);
  };

  return (
    <group name="aegean-village-expansion">
      <VillageArchitecture onWalkClick={handleWalkClick} />

      <BedroomWing
        onWalkTo={onWalkTo}
        onWalkClick={handleWalkClick}
        onWordTap={onWordTap}
        onPlayfulAction={onPlayfulAction}
        hasStarMobile={unlockedSet.has('prop_star_mobile')}
      />

      <OfficeWing
        onWalkClick={handleWalkClick}
        onWordTap={onWordTap}
        hasBrassTelescope={unlockedSet.has('prop_brass_telescope')}
      />

      <AgoraWing
        onWalkTo={onWalkTo}
        onWalkClick={handleWalkClick}
        onWordTap={onWordTap}
      />

      <NorthGardenZone
        onWalkClick={handleWalkClick}
        onWordTap={onWordTap}
        onPlayfulAction={onPlayfulAction}
        puppyTimerRef={puppyTimerRef}
        hasPetTreatBowl={unlockedSet.has('prop_pet_treat_bowl')}
        hasOliveGarland={unlockedSet.has('prop_olive_garland')}
      />

      <SouthBeachZone
        onWalkTo={onWalkTo}
        onWalkClick={handleWalkClick}
        onWordTap={onWordTap}
        onPlayfulAction={onPlayfulAction}
        hasSandBucket={unlockedSet.has('prop_sand_bucket')}
        hasAegeanKite={unlockedSet.has('prop_aegean_kite')}
      />
    </group>
  );
}
