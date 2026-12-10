export const ALLOWED_HATS = [
  'space_helmet',
  'wizard_hat',
  'pirate_hat',
  'dino_hood',
] as const;

export type HatType = (typeof ALLOWED_HATS)[number];

export const ALLOWED_PROPS = [
  'sofa',
  'dinosaur',
  'beanbag',
  'disco_ball',
  'plant',
  'toy_chest',
] as const;

export type PropType = (typeof ALLOWED_PROPS)[number];

export type ThemeId = 'cozy' | 'space' | 'dino' | 'disco';

export interface PropItem {
  id: string;
  type: PropType;
  position: [number, number, number];
  rotation: number;
  color?: string;
}

export interface RoomInteractables {
  blindsOpen: boolean;
  ovenOn: boolean;
  sinkRunning: boolean;
  fridgeDispensing: boolean;
  tvOn: boolean;
  treeLightsOn: boolean;
  discoActive: boolean;
}

export interface CharacterState {
  position: [number, number, number];
  hat: HatType | null;
  outfitColor: string;
}

export interface RoomState {
  theme: ThemeId;
  wallColor: string;
  floorColor: string;
  rugColor: string;
  interactables: RoomInteractables;
  character: CharacterState;
  props: PropItem[];
}
