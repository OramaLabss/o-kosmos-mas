import type { GreekAudioId } from './greekAudioCatalog';

export type VillageZoneId = 'home' | 'bedroom' | 'office' | 'agora' | 'garden' | 'beach';

export interface VillageZone {
  id: VillageZoneId;
  labelEl: string;
  labelEn: string;
  emoji: string;
  targetPos: [number, number, number];
}

export interface VillageDiscoveryItem {
  wordId: GreekAudioId;
  zoneId: VillageZoneId;
  emoji: string;
  hintEl: string;
  hintEn: string;
}

export const VILLAGE_ZONES: readonly VillageZone[] = [
  {
    id: 'home',
    labelEl: 'Σπίτι',
    labelEn: 'Home',
    emoji: '🏠',
    targetPos: [0, 0, -1.0],
  },
  {
    id: 'bedroom',
    labelEl: 'Υπνοδωμάτιο',
    labelEn: 'Bedroom',
    emoji: '🛏️',
    targetPos: [12.0, 0, -5.0],
  },
  {
    id: 'office',
    labelEl: 'Γραφείο',
    labelEn: 'Office',
    emoji: '💻',
    targetPos: [12.5, 0, 0.5],
  },
  {
    id: 'agora',
    labelEl: 'Αγορά',
    labelEn: 'Market & Art',
    emoji: '🧺',
    targetPos: [12.8, 0, 5.2],
  },
  {
    id: 'garden',
    labelEl: 'Κήπος',
    labelEn: 'Olive Garden',
    emoji: '🌿',
    targetPos: [2.5, 0, -11.5],
  },
  {
    id: 'beach',
    labelEl: 'Παραλία',
    labelEn: 'Aegean Beach',
    emoji: '🏖️',
    targetPos: [0.5, 0, 10.5],
  },
];

export const VILLAGE_DISCOVERY_ITEMS: readonly VillageDiscoveryItem[] = [
  // Home
  {
    wordId: 'word_kanapes',
    zoneId: 'home',
    emoji: '🛋️',
    hintEl: 'Στο ζεστό σαλόνι του σπιτιού',
    hintEn: 'Inside the cozy living room',
  },
  {
    wordId: 'word_amforeas',
    zoneId: 'home',
    emoji: '🏺',
    hintEl: 'Στην είσοδο ή στη βιτρίνα του σπιτιού',
    hintEn: 'Inside the Cycladic home alcove',
  },
  {
    wordId: 'word_trapezi',
    zoneId: 'home',
    emoji: '🪑',
    hintEl: 'Δίπλα στην κουζίνα και την τραπεζαρία',
    hintEn: 'By the kitchen & dining area',
  },

  // Bedroom
  {
    wordId: 'word_krevati',
    zoneId: 'bedroom',
    emoji: '🛏️',
    hintEl: 'Ψάξε στο Υπνοδωμάτιο για ύπνο',
    hintEn: 'Look inside the Bedroom for bedtime',
  },
  {
    wordId: 'word_ntoulapa',
    zoneId: 'bedroom',
    emoji: '🚪',
    hintEl: 'Στο Υπνοδωμάτιο, όπου φυλάμε τα ρούχα',
    hintEn: 'In the Bedroom, where clothes are kept',
  },
  {
    wordId: 'word_feggari',
    zoneId: 'bedroom',
    emoji: '🌙',
    hintEl: 'Λάμπει απαλά στο Υπνοδωμάτιο',
    hintEn: 'Glowing softly in the Bedroom',
  },

  // Office
  {
    wordId: 'word_grafeio',
    zoneId: 'office',
    emoji: '🪑',
    hintEl: 'Στο Γραφείο, για διάβασμα και ζωγραφική',
    hintEn: 'In the Office, for study and drawing',
  },
  {
    wordId: 'word_ypologistis',
    zoneId: 'office',
    emoji: '💻',
    hintEl: 'Πάνω στο γραφείο του δωματίου μελέτης',
    hintEn: 'Sitting on the desk in the Office',
  },
  {
    wordId: 'word_vivlio',
    zoneId: 'office',
    emoji: '📖',
    hintEl: 'Ανάμεσα στα παραμύθια του Γραφείου',
    hintEn: 'Among the storybooks in the Office',
  },

  // Agora (Market & Art)
  {
    wordId: 'word_milo',
    zoneId: 'agora',
    emoji: '🍎',
    hintEl: 'Κόκκινο φρούτο στον πάγκο της Αγοράς',
    hintEn: 'Fresh fruit at the Agora market stall',
  },
  {
    wordId: 'word_psomi',
    zoneId: 'agora',
    emoji: '🍞',
    hintEl: 'Φρεσκοψημένο στον φούρνο της Αγοράς',
    hintEn: 'Warm loaf at the Agora bakery stall',
  },
  {
    wordId: 'word_meli',
    zoneId: 'agora',
    emoji: '🍯',
    hintEl: 'Χρυσό βαζάκι στον πάγκο της Αγοράς',
    hintEn: 'Golden jar at the Agora market',
  },
  {
    wordId: 'word_kyklos',
    zoneId: 'agora',
    emoji: '🔵',
    hintEl: 'Στη γωνιά ζωγραφικής της Αγοράς',
    hintEn: 'At the Art & Shapes corner in Agora',
  },
  {
    wordId: 'word_mple',
    zoneId: 'agora',
    emoji: '🎨',
    hintEl: 'Αιγαιοπελαγίτικο χρώμα στην Αγορά',
    hintEn: 'Aegean paint color in Market & Art',
  },

  // Garden (Olive Garden)
  {
    wordId: 'word_skilos',
    zoneId: 'garden',
    emoji: '🐶',
    hintEl: 'Φιλικό κουτάβι που παίζει στον Κήπο',
    hintEn: 'Playful puppy in the Olive Garden',
  },
  {
    wordId: 'word_gata',
    zoneId: 'garden',
    emoji: '🐱',
    hintEl: 'Γατούλα που λιάζεται στον Κήπο',
    hintEn: 'Sunny kitty resting in the Olive Garden',
  },
  {
    wordId: 'word_provato',
    zoneId: 'garden',
    emoji: '🐑',
    hintEl: 'Απαλό προβατάκι στο χορτάρι του Κήπου',
    hintEn: 'Fluffy sheep grazing in the Olive Garden',
  },
  {
    wordId: 'word_petalouda',
    zoneId: 'garden',
    emoji: '🦋',
    hintEl: 'Πετάει πάνω από τα λουλούδια του Κήπου',
    hintEn: 'Fluttering above the Olive Garden flowers',
  },
  {
    wordId: 'word_elia',
    zoneId: 'garden',
    emoji: '🫒',
    hintEl: 'Ασημένιο δέντρο στον Κήπο',
    hintEn: 'Ancient silver tree in the Olive Garden',
  },
  {
    wordId: 'word_louloudi',
    zoneId: 'garden',
    emoji: '🌸',
    hintEl: 'Ανθίζει όμορφα στον Κήπο',
    hintEn: 'Blooming brightly in the Olive Garden',
  },
  {
    wordId: 'word_stamna',
    zoneId: 'garden',
    emoji: '🏺',
    hintEl: 'Πήλινη κανάτα κοντά στις ελιές του Κήπου',
    hintEn: 'Clay pitcher near the Olive Garden',
  },

  // Beach (Aegean Beach)
  {
    wordId: 'word_omprela',
    zoneId: 'beach',
    emoji: '⛱️',
    hintEl: 'Προσφέρει σκιά πάνω στην Παραλία',
    hintEn: 'Giving shade on the Aegean Beach',
  },
  {
    wordId: 'word_kastro',
    zoneId: 'beach',
    emoji: '🏰',
    hintEl: 'Χτισμένο στην άμμο της Παραλίας',
    hintEn: 'Built on the golden Aegean Beach',
  },
  {
    wordId: 'word_karavi',
    zoneId: 'beach',
    emoji: '⛵',
    hintEl: 'Πλέει κοντά στην ακτή της Παραλίας',
    hintEn: 'Sailing near the Aegean Beach shore',
  },
  {
    wordId: 'word_delfini',
    zoneId: 'beach',
    emoji: '🐬',
    hintEl: 'Χοροπηδάει στα κύματα της Παραλίας',
    hintEn: 'Leaping in the Aegean Beach waves',
  },
  {
    wordId: 'word_ammos',
    zoneId: 'beach',
    emoji: '🏖️',
    hintEl: 'Χρυσή ακρογιαλιά στην Παραλία',
    hintEn: 'Warm golden shore at the Aegean Beach',
  },
  {
    wordId: 'word_thalassa',
    zoneId: 'beach',
    emoji: '🌊',
    hintEl: 'Καταγάλανο νερό μπροστά στην Παραλία',
    hintEn: 'Sparkling blue water at the Aegean Beach',
  },
];

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickRandom<T>(items: readonly T[], rng: () => number): T {
  const index = Math.floor(rng() * items.length);
  return items[Math.min(index, items.length - 1)];
}

export function getVillageZoneById(zoneId: VillageZoneId): VillageZone {
  return VILLAGE_ZONES.find((z) => z.id === zoneId) ?? VILLAGE_ZONES[0];
}

/**
 * Builds a 4-item bilingual scavenger hunt spanning 4 distinct zones across the estate:
 * 1 Bedroom/Office item, 1 Agora item, 1 Garden item, and 1 Beach item.
 */
export function buildScavengerHuntRound(seed?: number): VillageDiscoveryItem[] {
  const rng =
    typeof seed === 'number' && Number.isFinite(seed)
      ? createSeededRng(seed)
      : () => Math.random();

  const indoorItems = VILLAGE_DISCOVERY_ITEMS.filter(
    (item) => item.zoneId === 'bedroom' || item.zoneId === 'office',
  );
  const agoraItems = VILLAGE_DISCOVERY_ITEMS.filter((item) => item.zoneId === 'agora');
  const gardenItems = VILLAGE_DISCOVERY_ITEMS.filter((item) => item.zoneId === 'garden');
  const beachItems = VILLAGE_DISCOVERY_ITEMS.filter((item) => item.zoneId === 'beach');

  const round: VillageDiscoveryItem[] = [
    pickRandom(indoorItems, rng),
    pickRandom(agoraItems, rng),
    pickRandom(gardenItems, rng),
    pickRandom(beachItems, rng),
  ];

  // Fisher-Yates shuffle so the starting zone varies naturally per round
  for (let i = round.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [round[i], round[j]] = [round[j], round[i]];
  }

  return round;
}
