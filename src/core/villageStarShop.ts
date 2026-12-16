import type { GreekAudioId } from './greekAudioCatalog';
import type { ChildProfile } from './types';

/**
 * Mythiko Chorio Village Star Shop Catalog & Playful Reactions Data
 * - Pure TypeScript module (React-Native-compatible) defining unlockable 3D village
 *   props purchasable with stars and bilingual celebratory reactions for playful world actions.
 */

export type PlayfulVillageActionId =
  | 'pet_puppy'
  | 'pet_cat'
  | 'pet_sheep'
  | 'bounce_bed'
  | 'sail_boat';

export interface PlayfulVillageReaction {
  emoji: string;
  titleEl: string;
  titleEn: string;
  audioId: GreekAudioId;
}

export const PLAYFUL_VILLAGE_REACTIONS: Record<
  PlayfulVillageActionId,
  PlayfulVillageReaction
> = {
  pet_puppy: {
    emoji: '🐾❤️',
    titleEl: 'Ο σκύλος χάρηκε!',
    titleEn: 'Puppy loves the treats!',
    audioId: 'word_skilos',
  },
  pet_cat: {
    emoji: '🐱💛',
    titleEl: 'Η γάτα γουργουρίζει!',
    titleEn: 'Kitty is purring happily!',
    audioId: 'word_gata',
  },
  pet_sheep: {
    emoji: '🐑🌿',
    titleEl: 'Το πρόβατο χοροπηδά!',
    titleEn: 'Little sheep is hopping!',
    audioId: 'word_provato',
  },
  bounce_bed: {
    emoji: '🛏️✨',
    titleEl: 'Μπόινγκ! Χοροπηδάμε στο κρεβάτι!',
    titleEn: 'Boing! Bouncy bedtime fun!',
    audioId: 'word_krevati',
  },
  sail_boat: {
    emoji: '⛵🌊',
    titleEl: 'Σαλπάρουμε στο Αιγαίο!',
    titleEn: 'Ahoy! Sailing the Aegean!',
    audioId: 'word_karavi',
  },
};

export type VillageStarPropId =
  | 'prop_sand_bucket'
  | 'prop_aegean_kite'
  | 'prop_pet_treat_bowl'
  | 'prop_brass_telescope'
  | 'prop_olive_garland'
  | 'prop_star_mobile';

export type VillageStarZoneId = 'beach' | 'garden' | 'office' | 'bedroom';

export interface VillageStarProp {
  id: VillageStarPropId;
  nameEl: string;
  nameEn: string;
  zoneId: VillageStarZoneId;
  zoneLabelEl: string;
  zoneLabelEn: string;
  emoji: string;
  starCost: number;
  audioId: GreekAudioId;
  descriptionEl: string;
  descriptionEn: string;
  targetPos: [number, number, number];
}

export const VILLAGE_STAR_PROPS: VillageStarProp[] = [
  {
    id: 'prop_sand_bucket',
    nameEl: 'Κουβαδάκι Άμμου',
    nameEn: 'Sandcastle Bucket',
    zoneId: 'beach',
    zoneLabelEl: 'Παραλία',
    zoneLabelEn: 'Aegean Beach',
    emoji: '🪣',
    starCost: 2,
    audioId: 'word_ammos',
    descriptionEl: 'Χρωματιστό κουβαδάκι και φτυαράκι δίπλα στο κάστρο της άμμου!',
    descriptionEn: 'Colorful bucket and spade right beside the beach sandcastle!',
    targetPos: [-2.8, 0.3, 14.2],
  },
  {
    id: 'prop_aegean_kite',
    nameEl: 'Χαρταετός Αιγαίου',
    nameEn: 'Aegean Kite',
    zoneId: 'beach',
    zoneLabelEl: 'Παραλία',
    zoneLabelEn: 'Aegean Beach',
    emoji: '🪁',
    starCost: 3,
    audioId: 'word_paralia',
    descriptionEl: 'Γαλάζιος χαρταετός που χορεύει στο καλοκαιρινό αεράκι της παραλίας!',
    descriptionEn: 'A bright Aegean kite dancing in the sunny beach breeze!',
    targetPos: [2.4, 2.2, 13.6],
  },
  {
    id: 'prop_pet_treat_bowl',
    nameEl: 'Μπολ Λιχουδιών',
    nameEn: 'Pet Treat Bowl',
    zoneId: 'garden',
    zoneLabelEl: 'Κήπος',
    zoneLabelEn: 'Olive Garden',
    emoji: '🥣',
    starCost: 3,
    audioId: 'word_skilos',
    descriptionEl: 'Κεραμικό μπολ με λιχουδιές για το σκυλάκι και τη γατούλα του κήπου!',
    descriptionEn: 'A ceramic treat bowl for the playful puppy and kitty in the garden!',
    targetPos: [-9.2, 0.25, 3.4],
  },
  {
    id: 'prop_brass_telescope',
    nameEl: 'Χάλκινο Τηλεσκόπιο',
    nameEn: 'Brass Telescope',
    zoneId: 'office',
    zoneLabelEl: 'Γραφείο',
    zoneLabelEn: 'Study Office',
    emoji: '🔭',
    starCost: 4,
    audioId: 'word_asteri',
    descriptionEl: 'Τηλεσκόπιο εξερευνητή για να μετράμε τα αστέρια του Αιγαίου!',
    descriptionEn: 'An explorer brass telescope for spotting glowing Aegean stars!',
    targetPos: [5.4, 1.1, -3.2],
  },
  {
    id: 'prop_olive_garland',
    nameEl: 'Γιρλάντα Ελιάς',
    nameEn: 'Olive Garland',
    zoneId: 'garden',
    zoneLabelEl: 'Κήπος',
    zoneLabelEn: 'Olive Garden',
    emoji: '🌿',
    starCost: 4,
    audioId: 'word_elia',
    descriptionEl: 'Γιορτινή γιρλάντα με φύλλα ελιάς και φωτάκια για τον κήπο!',
    descriptionEn: 'A festive olive-leaf and fairy-light garland across the garden!',
    targetPos: [-7.5, 2.1, 1.2],
  },
  {
    id: 'prop_star_mobile',
    nameEl: 'Μόμπιλε Αστεριών',
    nameEn: 'Starlight Mobile',
    zoneId: 'bedroom',
    zoneLabelEl: 'Υπνοδωμάτιο',
    zoneLabelEn: 'Cozy Bedroom',
    emoji: '🌙',
    starCost: 5,
    audioId: 'word_feggari',
    descriptionEl: 'Λαμπερό φεγγαράκι και χρυσά αστεράκια πάνω από το κρεβάτι!',
    descriptionEn: 'A glowing crescent moon and golden stars spinning above the bed!',
    targetPos: [-4.6, 2.4, -3.4],
  },
];

export function isVillagePropUnlocked(
  child: Pick<ChildProfile, 'unlockedGifts'> | null | undefined,
  prop: VillageStarProp,
): boolean {
  if (!child || !Array.isArray(child.unlockedGifts)) return false;
  return (
    child.unlockedGifts.includes(prop.id) ||
    child.unlockedGifts.includes(prop.nameEn)
  );
}

export function getUnlockedVillagePropIds(
  child: Pick<ChildProfile, 'unlockedGifts'> | null | undefined,
): string[] {
  return VILLAGE_STAR_PROPS.filter((prop) => isVillagePropUnlocked(child, prop)).map(
    (prop) => prop.id,
  );
}
