import { isCompactViewport } from '../../core/deviceViewportMatrix';
import { getVillageZoneById } from '../../core/villageScavengerHunt';
import type { VillageStarProp, VillageStarPropId } from '../../core/villageStarShop';

export const STAR_PROP_VISIT_POSITIONS: Record<VillageStarPropId, [number, number, number]> = {
  prop_sand_bucket: [0.4, 0, 11.4],
  prop_aegean_kite: [4.8, 0, 11.8],
  prop_pet_treat_bowl: [2.2, 0, -10.5],
  prop_olive_garland: [5.8, 0, -12.2],
  prop_brass_telescope: [14.5, 0, 1.8],
  prop_star_mobile: [14.2, 0, -5.4],
};

export function isDesktopInitialViewport(): boolean {
  return typeof window !== 'undefined'
    ? window.innerWidth >= 768 && !isCompactViewport(window.innerWidth, window.innerHeight)
    : true;
}

export function getStarPropVisitPosition(prop: VillageStarProp): [number, number, number] {
  return (
    STAR_PROP_VISIT_POSITIONS[prop.id] ??
    getVillageZoneById(prop.zoneId)?.targetPos ??
    prop.targetPos
  );
}
