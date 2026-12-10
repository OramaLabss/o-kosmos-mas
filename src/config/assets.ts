import type { HatType, PropType } from '../types/room';

const rawR2Base =
  (import.meta.env.VITE_R2_ASSETS_BASE_URL as string | undefined)?.trim().replace(/\/+$/, '') ?? '';

export const isR2AssetsConfigured =
  rawR2Base.startsWith('http://') ||
  rawR2Base.startsWith('https://') ||
  rawR2Base.startsWith('/');

const PROP_GLB_PATHS: Record<PropType, string> = {
  sofa: 'props/sofa.glb',
  dinosaur: 'props/dinosaur.glb',
  beanbag: 'props/beanbag.glb',
  disco_ball: 'props/disco_ball.glb',
  plant: 'props/plant.glb',
  toy_chest: 'props/toy_chest.glb',
};

const HAT_GLB_PATHS: Record<HatType, string> = {
  space_helmet: 'hats/space_helmet.glb',
  wizard_hat: 'hats/wizard_hat.glb',
  pirate_hat: 'hats/pirate_hat.glb',
  dino_hood: 'hats/dino_hood.glb',
};

export function getPropGlbUrl(type: PropType): string | null {
  if (!isR2AssetsConfigured) return null;
  return `${rawR2Base}/${PROP_GLB_PATHS[type]}`;
}

export function getHatGlbUrl(hat: HatType): string | null {
  if (!isR2AssetsConfigured) return null;
  return `${rawR2Base}/${HAT_GLB_PATHS[hat]}`;
}
