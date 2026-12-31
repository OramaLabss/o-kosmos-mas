import type { GreekAudioId } from './greekAudioCatalog';
import type { ChildProfile } from './types';

/**
 * Pure React-Native-compatible Mythiko Chorio Village Trophy & Rewards Catalog
 * - Connects Odyssey Map gifts, Mini-Game 3-star souvenirs, and Star Balance redemptions
 *   directly to clickable 3D trophies inside the Cycladic Open World.
 */

export type TrophyMeshKind =
  | 'amphora'
  | 'owl_statue'
  | 'pegasus_crest'
  | 'sun_crown'
  | 'odyssey_ship'
  | 'golden_lyre'
  | 'wisdom_scroll'
  | 'agora_amphora';

export interface VillageTrophyDef {
  id: string;
  giftNameEn: string;
  giftNameEl: string;
  sourceLabelEn: string;
  sourceLabelEl: string;
  audioId: GreekAudioId;
  starCost: number;
  meshKind: TrophyMeshKind;
  accentHex: string;
  imageSrc: string;
  /** Default 3D slot position along the Cycladic Marble Trophy Alcove (x, y, z) */
  shelfSlot: [number, number, number];
}

export const VILLAGE_TROPHIES: readonly VillageTrophyDef[] = [
  {
    id: 'trophy_cycladic_amphora',
    giftNameEn: 'Cycladic Amphora Chest',
    giftNameEl: 'Αμφορέας Κρήτης',
    sourceLabelEn: 'Odyssey Level 4 • Crete Maze',
    sourceLabelEl: 'Οδύσσεια Επ. 4 • Κρήτη',
    audioId: 'word_amforeas',
    starCost: 8,
    meshKind: 'amphora',
    accentHex: '#D97706',
    imageSrc: '/images/mythiko/map_treasure_chest.webp',
    shelfSlot: [-2.45, 0, -5.85],
  },
  {
    id: 'trophy_golden_lyre',
    giftNameEn: 'Golden Lyre',
    giftNameEl: 'Χρυσή Λύρα',
    sourceLabelEn: '3★ in Listen & Match',
    sourceLabelEl: '3★ στο Ακούω & Βρίσκω',
    audioId: 'word_tzitzikas',
    starCost: 6,
    meshKind: 'golden_lyre',
    accentHex: '#FBBF24',
    imageSrc: '/images/mythiko/fable_ant_grasshopper.webp',
    shelfSlot: [-1.45, 0, -5.85],
  },
  {
    id: 'trophy_wisdom_scroll',
    giftNameEn: 'Scroll of Wisdom',
    giftNameEl: 'Πάπυρος Σοφίας',
    sourceLabelEn: '3★ in Greek Letter Builder',
    sourceLabelEl: '3★ στο Φτιάξε τη Λέξη',
    audioId: 'word_stefani',
    starCost: 6,
    meshKind: 'wisdom_scroll',
    accentHex: '#0B4F9C',
    imageSrc: '/images/mythiko/temple_crest.png',
    shelfSlot: [-0.45, 0, -5.85],
  },
  {
    id: 'trophy_agora_amphora',
    giftNameEn: 'Agora Amphora',
    giftNameEl: 'Αμφορέας Αγοράς',
    sourceLabelEn: '3★ in Agora Memory Pairs',
    sourceLabelEl: '3★ στη Μνήμη Αγοράς',
    audioId: 'word_amforeas',
    starCost: 6,
    meshKind: 'agora_amphora',
    accentHex: '#B45309',
    imageSrc: '/images/mythiko/card_mini_games.webp',
    shelfSlot: [0.55, 0, -5.85],
  },
  {
    id: 'trophy_athena_owl',
    giftNameEn: 'Athena Owl Perch',
    giftNameEl: 'Κουκουβάγια της Αθηνάς',
    sourceLabelEn: 'Odyssey Level 5 • Pattern Island',
    sourceLabelEl: 'Οδύσσεια Επ. 5 • Μοτίβα',
    audioId: 'word_koukouvagia',
    starCost: 10,
    meshKind: 'owl_statue',
    accentHex: '#1D74D2',
    imageSrc: '/images/mythiko/owl.png',
    shelfSlot: [1.55, 0, -5.85],
  },
  {
    id: 'trophy_baby_pegasus',
    giftNameEn: 'Baby Pegasus Plushie',
    giftNameEl: 'Μικρός Πήγασος',
    sourceLabelEn: 'Odyssey Level 6 • Delphi Bay',
    sourceLabelEl: 'Οδύσσεια Επ. 6 • Δελφοί',
    audioId: 'word_pigasos',
    starCost: 12,
    meshKind: 'pegasus_crest',
    accentHex: '#38BDF8',
    imageSrc: '/images/mythiko/pegasus.png',
    shelfSlot: [2.55, 0, -5.85],
  },
  {
    id: 'trophy_helios_crown',
    giftNameEn: 'Helios Sun Crown',
    giftNameEl: 'Στέμμα του Ήλιου',
    sourceLabelEn: 'Odyssey Level 7 • Mount Olympus',
    sourceLabelEl: 'Οδύσσεια Επ. 7 • Όλυμπος',
    audioId: 'word_ilios',
    starCost: 14,
    meshKind: 'sun_crown',
    accentHex: '#F59E0B',
    imageSrc: '/images/mythiko/scene_santorini_corner.png',
    shelfSlot: [3.55, 0, -5.85],
  },
  {
    id: 'trophy_odyssey_ship',
    giftNameEn: 'Golden Odyssey Ship',
    giftNameEl: 'Χρυσό Καράβι Οδύσσειας',
    sourceLabelEn: 'Odyssey Level 8 • Ithaca Harbor',
    sourceLabelEl: 'Οδύσσεια Επ. 8 • Ιθάκη',
    audioId: 'word_karavi',
    starCost: 16,
    meshKind: 'odyssey_ship',
    accentHex: '#166534',
    imageSrc: '/images/mythiko/map_harbor_town.webp',
    shelfSlot: [4.55, 0, -5.85],
  },
];

export function isTrophyUnlockedForChild(
  child: Pick<ChildProfile, 'unlockedGifts'> | null | undefined,
  trophy: VillageTrophyDef,
): boolean {
  if (!child || !Array.isArray(child.unlockedGifts)) return false;
  return child.unlockedGifts.some(
    (g) =>
      typeof g === 'string' &&
      (g.toLowerCase() === trophy.giftNameEn.toLowerCase() || g === trophy.id),
  );
}

export function getUnlockedTrophiesForChild(
  child: Pick<ChildProfile, 'unlockedGifts'> | null | undefined,
): VillageTrophyDef[] {
  return VILLAGE_TROPHIES.filter((t) => isTrophyUnlockedForChild(child, t));
}
