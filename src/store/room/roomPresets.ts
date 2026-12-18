import type { HatType, PropItem, PropType, RoomState, ThemeId } from '../../types/room';

export const cloneRoomState = (state: RoomState): RoomState => ({
  ...state,
  interactables: { ...state.interactables },
  character: {
    ...state.character,
    position: [...state.character.position] as [number, number, number],
  },
  props: state.props.map((p) => ({
    ...p,
    position: [...p.position] as [number, number, number],
  })),
});


export const INITIAL_ROOM_STATE: RoomState = {
  theme: 'cozy',
  wallColor: '#F8FAFC', // Whitewashed Cycladic Villa walls
  floorColor: '#D99B66', // Warm terracotta / honey Cycladic floor
  rugColor: '#0B4F9C', // Aegean Cobalt play rug
  interactables: {
    blindsOpen: true,
    ovenOn: false,
    sinkRunning: false,
    fridgeDispensing: false,
    tvOn: false,
    treeLightsOn: false,
    discoActive: false,
  },
  character: {
    position: [-1.5, 0, -1.2],
    hat: 'wizard_hat', // Golden Olive-Laurel Wreath
    outfitColor: '#0B4F9C', // Aegean Cobalt tunic
  },
  props: [
    { id: 'sofa-family', type: 'sofa', position: [4.8, 0, 0.95], rotation: Math.PI, color: '#0B4F9C' },
    { id: 'plant-dining', type: 'plant', position: [7.8, 0, -6.8], rotation: 0.4, color: '#166534' },
    { id: 'beanbag-play', type: 'beanbag', position: [6.4, 0, -2.3], rotation: -0.6, color: '#1D74D2' },
    { id: 'chest-play', type: 'toy_chest', position: [6.8, 0, -4.4], rotation: -Math.PI / 2, color: '#D97706' },
  ],
};


export const THEME_PRESETS: Record<
  ThemeId,
  Pick<RoomState, 'wallColor' | 'floorColor' | 'rugColor' | 'props'> & {
    hat: HatType | null;
    outfitColor: string;
    blindsOpen?: boolean;
  }
> = {
  cozy: {
    // Κυκλάδες (Cycladic Villa)
    wallColor: '#F8FAFC',
    floorColor: '#D99B66',
    rugColor: '#0B4F9C',
    hat: 'wizard_hat',
    outfitColor: '#0B4F9C',
    blindsOpen: true,
    props: [
      { id: 'sofa-cozy', type: 'sofa', position: [4.8, 0, 0.95], rotation: Math.PI, color: '#0B4F9C' },
      { id: 'plant-cozy', type: 'plant', position: [7.8, 0, -6.8], rotation: 0.4, color: '#166534' },
      { id: 'beanbag-cozy', type: 'beanbag', position: [6.4, 0, -2.3], rotation: -0.6, color: '#1D74D2' },
      { id: 'chest-cozy', type: 'toy_chest', position: [6.8, 0, -4.4], rotation: -Math.PI / 2, color: '#D97706' },
    ],
  },
  space: {
    // Νύχτα Αιγαίου (Starry Aegean)
    wallColor: '#162B54',
    floorColor: '#2A406E',
    rugColor: '#FBBF24',
    hat: 'space_helmet',
    outfitColor: '#38BDF8',
    blindsOpen: false,
    props: [
      { id: 'disco-space', type: 'disco_ball', position: [3.6, 3.45, -0.6], rotation: 0, color: '#FDE68A' },
      { id: 'sofa-space', type: 'sofa', position: [4.8, 0, 0.95], rotation: Math.PI, color: '#1D74D2' },
      { id: 'beanbag-space', type: 'beanbag', position: [6.4, 0, -2.3], rotation: -0.6, color: '#38BDF8' },
      { id: 'chest-space', type: 'toy_chest', position: [6.8, 0, -4.4], rotation: -Math.PI / 2, color: '#FBBF24' },
    ],
  },
  dino: {
    // Ελαιώνας (Olive Grove)
    wallColor: '#ECFDF5',
    floorColor: '#B58A52',
    rugColor: '#166534',
    hat: 'dino_hood',
    outfitColor: '#166534',
    blindsOpen: true,
    props: [
      { id: 'sofa-dino', type: 'sofa', position: [4.8, 0, 0.95], rotation: Math.PI, color: '#166534' },
      { id: 'plant-dino-1', type: 'plant', position: [7.8, 0, -6.8], rotation: 0.3, color: '#166534' },
      { id: 'plant-dino-2', type: 'plant', position: [-0.8, 0, 6.6], rotation: 1.1, color: '#15803D' },
      { id: 'beanbag-dino', type: 'beanbag', position: [6.4, 0, -2.3], rotation: -0.5, color: '#65A30D' },
      { id: 'chest-dino', type: 'toy_chest', position: [6.8, 0, -4.4], rotation: -Math.PI / 2, color: '#B45309' },
    ],
  },
  disco: {
    // Όλυμπος (Olympus Gold)
    wallColor: '#FFFBEB',
    floorColor: '#E7C08A',
    rugColor: '#FBBF24',
    hat: 'pirate_hat',
    outfitColor: '#D97706',
    blindsOpen: true,
    props: [
      { id: 'disco-party', type: 'disco_ball', position: [3.6, 3.45, -0.6], rotation: 0, color: '#FBBF24' },
      { id: 'sofa-party', type: 'sofa', position: [4.8, 0, 0.95], rotation: Math.PI, color: '#D97706' },
      { id: 'beanbag-party', type: 'beanbag', position: [6.4, 0, -2.3], rotation: -0.6, color: '#FBBF24' },
      { id: 'plant-party', type: 'plant', position: [7.8, 0, -6.8], rotation: 0.5, color: '#166534' },
      { id: 'chest-party', type: 'toy_chest', position: [6.8, 0, -4.4], rotation: -Math.PI / 2, color: '#B45309' },
    ],
  },
};


export const DEFAULT_PROP_SLOTS: Record<PropType, Omit<PropItem, 'id'>> = {
  sofa: { type: 'sofa', position: [4.8, 0, 0.95], rotation: Math.PI, color: '#64748b' },
  dinosaur: { type: 'dinosaur', position: [2.1, 0, -1.8], rotation: 0.45, color: '#10b981' },
  beanbag: { type: 'beanbag', position: [6.4, 0, -2.3], rotation: -0.6, color: '#a855f7' },
  disco_ball: { type: 'disco_ball', position: [3.6, 3.45, -0.6], rotation: 0, color: '#f8fafc' },
  plant: { type: 'plant', position: [7.8, 0, -6.8], rotation: 0.4, color: '#22c55e' },
  toy_chest: { type: 'toy_chest', position: [6.8, 0, -4.4], rotation: -Math.PI / 2, color: '#ef4444' },
};


export const COLOR_SWATCHES: Record<string, string> = {
  pink: '#fbcfe8',
  blue: '#bae6fd',
  green: '#bbf7d0',
  yellow: '#fef08a',
  purple: '#e9d5ff',
  orange: '#fed7aa',
  red: '#fecaca',
  teal: '#99f6e4',
  white: '#f8fafc',
};
