import { GREEK_AUDIO_CATALOG, type GreekAudioId } from './greekAudioCatalog';
import type { MiniGameType, VocabularyWord } from './types';

export type VocabThemeKey =
  | 'all'
  | 'greetings'
  | 'numbers'
  | 'family'
  | 'animals'
  | 'colors_shapes'
  | 'food'
  | 'nature'
  | 'fables';

/**
 * Crisp, child-friendly emoji illustration for every one of the 86 Greek
 * `word_*` entries in `GREEK_AUDIO_CATALOG`.
 */
export const WORD_EMOJI_MAP: Partial<Record<GreekAudioId, string>> = {
  // Core Village & Mythic Vocabulary (24)
  word_delfini: '🐬',
  word_koukouvagia: '🦉',
  word_pigasos: '🦄',
  word_elia: '🫒',
  word_ilios: '☀️',
  word_thalassa: '🌊',
  word_karavi: '⛵',
  word_spiti: '🏠',
  word_feggari: '🌙',
  word_asteri: '⭐',
  word_stefani: '🌿',
  word_amforeas: '🏺',
  word_kanapes: '🛋️',
  word_chali: '🧶',
  word_parathyro: '🪟',
  word_kouzina: '🍳',
  word_chelona: '🐢',
  word_lagos: '🐇',
  word_liontari: '🦁',
  word_pontiki: '🐭',
  word_alepou: '🦊',
  word_stafylia: '🍇',
  word_myrmigki: '🐜',
  word_tzitzikas: '🦗',

  // Island 1: Greetings & Alphabet (7)
  word_kalimera: '🌅',
  word_kalispera: '🌇',
  word_kalinichta: '🌃',
  word_efcharisto: '🙏',
  word_parakalo: '💛',
  word_yia_sou: '👋',
  word_alfa: '🔤',

  // Island 2: Numbers 1–10 (10)
  word_ena: '1️⃣',
  word_dyo: '2️⃣',
  word_tria: '3️⃣',
  word_tessera: '4️⃣',
  word_pente: '5️⃣',
  word_exi: '6️⃣',
  word_epta: '7️⃣',
  word_okto: '8️⃣',
  word_ennea: '9️⃣',
  word_deka: '🔟',

  // Island 3: Family & Home (7)
  word_mama: '👩',
  word_bampas: '👨',
  word_giagia: '👵',
  word_pappous: '👴',
  word_aderfos: '👦',
  word_aderfi: '👧',
  word_trapezi: '🍽️',

  // Island 4: Aegean Animals (8)
  word_skilos: '🐶',
  word_gata: '🐱',
  word_psari: '🐟',
  word_pouli: '🐦',
  word_alogo: '🐴',
  word_provato: '🐑',
  word_katsika: '🐐',
  word_petalouda: '🦋',

  // Island 5: Colours & Shapes (8)
  word_mple: '🔵',
  word_kokkino: '🔴',
  word_kitrino: '🟡',
  word_prasino: '🟢',
  word_aspro: '⚪',
  word_kyklos: '⭕',
  word_trigono: '🔺',
  word_tetragono: '🔲',

  // Island 6: Agora Food & Fruit (8)
  word_milo: '🍎',
  word_psomi: '🍞',
  word_nero: '💧',
  word_gala: '🥛',
  word_meli: '🍯',
  word_portokali: '🍊',
  word_tyri: '🧀',
  word_karpouzi: '🍉',

  // Island 7: Nature & Weather (7)
  word_vrochi: '🌧️',
  word_anemos: '💨',
  word_synnefo: '☁️',
  word_louloudi: '🌸',
  word_vouno: '⛰️',
  word_dentro: '🌳',
  word_chioni: '❄️',

  // Island 8 & New Fables (7)
  word_koraki: '🐦‍⬛',
  word_stamna: '🏺',
  word_petra: '🪨',
  word_voskos: '🧑‍🌾',
  word_lykos: '🐺',
  word_kambana: '🔔',
  word_chorio: '🏘️',
  word_krevati: '🛏️',
  word_ntoulapa: '🚪',
  word_grafeio: '🪑',
  word_ypologistis: '💻',
  word_vivlio: '📖',
  word_kipos: '🌻',
  word_paralia: '🏖️',
  word_ammos: '🏝️',
  word_omprela: '⛱️',
  word_kastro: '🏰',
};

const ALL_WORD_IDS: GreekAudioId[] = Object.values(GREEK_AUDIO_CATALOG)
  .filter((entry) => entry.category === 'word')
  .map((entry) => entry.id);

export interface VocabThemeDef {
  key: VocabThemeKey;
  labelEl: string;
  labelEn: string;
  emoji: string;
  wordIds: GreekAudioId[];
}

export const VOCAB_THEMES: VocabThemeDef[] = [
  {
    key: 'all',
    labelEl: 'Όλες οι Λέξεις',
    labelEn: 'All 86 Words',
    emoji: '🏛️',
    wordIds: ALL_WORD_IDS,
  },
  {
    key: 'greetings',
    labelEl: 'Χαιρετισμοί',
    labelEn: 'Greetings',
    emoji: '👋',
    wordIds: [
      'word_kalimera',
      'word_kalispera',
      'word_kalinichta',
      'word_efcharisto',
      'word_parakalo',
      'word_yia_sou',
      'word_alfa',
    ],
  },
  {
    key: 'numbers',
    labelEl: 'Αριθμοί 1–10',
    labelEn: 'Numbers 1–10',
    emoji: '🔢',
    wordIds: [
      'word_ena',
      'word_dyo',
      'word_tria',
      'word_tessera',
      'word_pente',
      'word_exi',
      'word_epta',
      'word_okto',
      'word_ennea',
      'word_deka',
    ],
  },
  {
    key: 'family',
    labelEl: 'Οικογένεια & Σπίτι',
    labelEn: 'Family & Home',
    emoji: '🏠',
    wordIds: [
      'word_mama',
      'word_bampas',
      'word_giagia',
      'word_pappous',
      'word_aderfos',
      'word_aderfi',
      'word_spiti',
      'word_trapezi',
      'word_kanapes',
      'word_chali',
      'word_parathyro',
      'word_kouzina',
    ],
  },
  {
    key: 'animals',
    labelEl: 'Ζώα Αιγαίου',
    labelEn: 'Aegean Animals',
    emoji: '🐬',
    wordIds: [
      'word_delfini',
      'word_skilos',
      'word_gata',
      'word_psari',
      'word_pouli',
      'word_alogo',
      'word_provato',
      'word_katsika',
      'word_petalouda',
      'word_chelona',
      'word_liontari',
      'word_alepou',
    ],
  },
  {
    key: 'colors_shapes',
    labelEl: 'Χρώματα & Σχήματα',
    labelEn: 'Colours & Shapes',
    emoji: '🎨',
    wordIds: [
      'word_mple',
      'word_kokkino',
      'word_kitrino',
      'word_prasino',
      'word_aspro',
      'word_kyklos',
      'word_trigono',
      'word_tetragono',
    ],
  },
  {
    key: 'food',
    labelEl: 'Φαγητό Αγοράς',
    labelEn: 'Agora Food',
    emoji: '🍎',
    wordIds: [
      'word_milo',
      'word_psomi',
      'word_nero',
      'word_gala',
      'word_meli',
      'word_portokali',
      'word_tyri',
      'word_karpouzi',
      'word_stafylia',
    ],
  },
  {
    key: 'nature',
    labelEl: 'Φύση & Καιρός',
    labelEn: 'Nature & Weather',
    emoji: '☀️',
    wordIds: [
      'word_ilios',
      'word_thalassa',
      'word_feggari',
      'word_asteri',
      'word_elia',
      'word_vrochi',
      'word_anemos',
      'word_synnefo',
      'word_louloudi',
      'word_vouno',
      'word_dentro',
      'word_chioni',
    ],
  },
  {
    key: 'fables',
    labelEl: 'Μύθοι & Οδύσσεια',
    labelEn: 'Mythic & Fables',
    emoji: '🦉',
    wordIds: [
      'word_koraki',
      'word_stamna',
      'word_petra',
      'word_voskos',
      'word_lykos',
      'word_kambana',
      'word_chorio',
      'word_koukouvagia',
      'word_pigasos',
      'word_karavi',
      'word_stefani',
      'word_amforeas',
    ],
  },
];

export interface IslandQuestOption {
  el: string;
  en: string;
  emoji: string;
  wordId?: GreekAudioId;
  isCorrect: boolean;
}

export interface IslandQuestStep {
  id: string;
  promptEl: string;
  promptEn: string;
  audioId: GreekAudioId;
  hintEl: string;
  hintEn: string;
  options: IslandQuestOption[];
}

export interface IslandQuestDef {
  levelId: string;
  themeKey: Exclude<VocabThemeKey, 'all'>;
  emoji: string;
  wordIds: GreekAudioId[];
  recommendedMiniGame: MiniGameType;
  steps: IslandQuestStep[];
}

export const ISLAND_QUESTS: Record<string, IslandQuestDef> = {
  'level-1': {
    levelId: 'level-1',
    themeKey: 'greetings',
    emoji: '👋',
    wordIds: [
      'word_kalimera',
      'word_efcharisto',
      'word_yia_sou',
      'word_kalinichta',
      'word_parakalo',
      'word_kalispera',
      'word_alfa',
    ],
    recommendedMiniGame: 'listen_match',
    steps: [
      {
        id: 'l1-step-1',
        promptEl: 'Άκουσε το πρωινό χαιρετισμό στο λιμάνι! Ποια λέξη άκουσες;',
        promptEn: 'Listen to the morning harbor greeting! Which Greek phrase did you hear?',
        audioId: 'word_kalimera',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: «Καλημέρα» (ka-lee-MEH-ra) λέμε το πρωί!',
        hintEn: "Athena's Owl whispers: «Καλημέρα» (ka-lee-MEH-ra) means Good Morning!",
        options: [
          { el: 'Καληνύχτα', en: 'Good Night', emoji: '🌃', wordId: 'word_kalinichta', isCorrect: false },
          { el: 'Καλημέρα', en: 'Good Morning', emoji: '🌅', wordId: 'word_kalimera', isCorrect: true },
          { el: 'Παρακαλώ', en: 'Please', emoji: '💛', wordId: 'word_parakalo', isCorrect: false },
        ],
      },
      {
        id: 'l1-step-2',
        promptEl: 'Όταν μας δίνουν ένα δώρο στο χωριό, τι λέμε;',
        promptEn: 'When someone gives us a kind gift in the village, what do we say?',
        audioId: 'word_efcharisto',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: «Ευχαριστώ» (ef-ha-ree-STO) σημαίνει Thank You!',
        hintEn: "Athena's Owl whispers: «Ευχαριστώ» (ef-ha-ree-STO) means Thank You!",
        options: [
          { el: 'Ευχαριστώ', en: 'Thank You', emoji: '🙏', wordId: 'word_efcharisto', isCorrect: true },
          { el: 'Γεια σου', en: 'Hello', emoji: '👋', wordId: 'word_yia_sou', isCorrect: false },
          { el: 'Άλφα', en: 'Alpha', emoji: '🔤', wordId: 'word_alfa', isCorrect: false },
        ],
      },
      {
        id: 'l1-step-3',
        promptEl: 'Άκουσε! Πώς χαιρετάμε έναν φίλο με χαμόγελο;',
        promptEn: 'Listen closely! How do we say a friendly Hello to a friend?',
        audioId: 'word_yia_sou',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: «Γεια σου» (YAH-soo) είναι ο φιλικός χαιρετισμός!',
        hintEn: "Athena's Owl whispers: «Γεια σου» (YAH-soo) is a warm, friendly Hello!",
        options: [
          { el: 'Καλησπέρα', en: 'Good Evening', emoji: '🌇', wordId: 'word_kalispera', isCorrect: false },
          { el: 'Παρακαλώ', en: 'Please', emoji: '💛', wordId: 'word_parakalo', isCorrect: false },
          { el: 'Γεια σου', en: 'Hello', emoji: '👋', wordId: 'word_yia_sou', isCorrect: true },
        ],
      },
      {
        id: 'l1-step-4',
        promptEl: 'Τα αστέρια έλαμψαν! Τι ευχόμαστε πριν τον ύπνο;',
        promptEn: 'The stars are twinkling! What do we wish everyone at bedtime?',
        audioId: 'word_kalinichta',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: «Καληνύχτα» (ka-lee-NEEH-ta) λέμε τη νύχτα!',
        hintEn: "Athena's Owl whispers: «Καληνύχτα» (ka-lee-NEEH-ta) means Good Night!",
        options: [
          { el: 'Καληνύχτα', en: 'Good Night', emoji: '🌃', wordId: 'word_kalinichta', isCorrect: true },
          { el: 'Καλημέρα', en: 'Good Morning', emoji: '🌅', wordId: 'word_kalimera', isCorrect: false },
          { el: 'Ευχαριστώ', en: 'Thank You', emoji: '🙏', wordId: 'word_efcharisto', isCorrect: false },
        ],
      },
    ],
  },

  'level-2': {
    levelId: 'level-2',
    themeKey: 'numbers',
    emoji: '🔢',
    wordIds: [
      'word_ena',
      'word_dyo',
      'word_tria',
      'word_tessera',
      'word_pente',
      'word_exi',
      'word_epta',
      'word_okto',
      'word_ennea',
      'word_deka',
    ],
    recommendedMiniGame: 'letter_builder',
    steps: [
      {
        id: 'l2-step-1',
        promptEl: 'Άκουσε τον πρώτο αριθμό στον ελαιώνα! Ποιος αριθμός είναι;',
        promptEn: 'Listen to the first number in the olive grove! Which number is it?',
        audioId: 'word_ena',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: «Ένα» (EH-na) είναι ο αριθμός 1!',
        hintEn: "Athena's Owl whispers: «Ένα» (EH-na) is the number One (1)!",
        options: [
          { el: 'Ένα', en: 'One (1)', emoji: '1️⃣', wordId: 'word_ena', isCorrect: true },
          { el: 'Δύο', en: 'Two (2)', emoji: '2️⃣', wordId: 'word_dyo', isCorrect: false },
          { el: 'Τρία', en: 'Three (3)', emoji: '3️⃣', wordId: 'word_tria', isCorrect: false },
        ],
      },
      {
        id: 'l2-step-2',
        promptEl: 'Μέτρα τις ελιές στο καλάθι! Ποιον αριθμό ακούς;',
        promptEn: 'Count the olives in the basket! Which Greek number do you hear?',
        audioId: 'word_tria',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Ένα, δύο, «Τρία» (TREE-a) = 3!',
        hintEn: "Athena's Owl whispers: One, two, «Τρία» (TREE-a) = Three (3)!",
        options: [
          { el: 'Τέσσερα', en: 'Four (4)', emoji: '4️⃣', wordId: 'word_tessera', isCorrect: false },
          { el: 'Τρία', en: 'Three (3)', emoji: '3️⃣', wordId: 'word_tria', isCorrect: true },
          { el: 'Έξι', en: 'Six (6)', emoji: '6️⃣', wordId: 'word_exi', isCorrect: false },
        ],
      },
      {
        id: 'l2-step-3',
        promptEl: 'Άκουσε προσεκτικά! Πόσα χρυσά αστέρια λάμπουν;',
        promptEn: 'Listen closely! How many golden stars are shining?',
        audioId: 'word_pente',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: «Πέντε» (PEN-deh) είναι όσα τα δάχτυλα ενός χεριού: 5!',
        hintEn: "Athena's Owl whispers: «Πέντε» (PEN-deh) is Five (5)!",
        options: [
          { el: 'Επτά', en: 'Seven (7)', emoji: '7️⃣', wordId: 'word_epta', isCorrect: false },
          { el: 'Τέσσερα', en: 'Four (4)', emoji: '4️⃣', wordId: 'word_tessera', isCorrect: false },
          { el: 'Πέντε', en: 'Five (5)', emoji: '5️⃣', wordId: 'word_pente', isCorrect: true },
        ],
      },
      {
        id: 'l2-step-4',
        promptEl: 'Τελευταίος αριθμός! Ποιος είναι ο μεγαλύτερος από το 1 ως το 10;',
        promptEn: 'Final number! Which Greek number did you hear?',
        audioId: 'word_deka',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: «Δέκα» (THEH-ka) είναι το 10!',
        hintEn: "Athena's Owl whispers: «Δέκα» (THEH-ka) means Ten (10)!",
        options: [
          { el: 'Οκτώ', en: 'Eight (8)', emoji: '8️⃣', wordId: 'word_okto', isCorrect: false },
          { el: 'Δέκα', en: 'Ten (10)', emoji: '🔟', wordId: 'word_deka', isCorrect: true },
          { el: 'Εννέα', en: 'Nine (9)', emoji: '9️⃣', wordId: 'word_ennea', isCorrect: false },
        ],
      },
    ],
  },

  'level-3': {
    levelId: 'level-3',
    themeKey: 'family',
    emoji: '🏠',
    wordIds: [
      'word_mama',
      'word_bampas',
      'word_giagia',
      'word_pappous',
      'word_spiti',
      'word_trapezi',
      'word_aderfos',
      'word_aderfi',
    ],
    recommendedMiniGame: 'agora_memory',
    steps: [
      {
        id: 'l3-step-1',
        promptEl: 'Άκουσε τη φωνή από το σπιτάκι! Ποιον από την οικογένεια ακούς;',
        promptEn: 'Listen to the call from the cottage! Which family member do you hear?',
        audioId: 'word_mama',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: «Μαμά» (ma-MAH) σημαίνει Mum!',
        hintEn: "Athena's Owl whispers: «Μαμά» (ma-MAH) means Mum!",
        options: [
          { el: 'Μαμά', en: 'Mum', emoji: '👩', wordId: 'word_mama', isCorrect: true },
          { el: 'Μπαμπάς', en: 'Dad', emoji: '👨', wordId: 'word_bampas', isCorrect: false },
          { el: 'Αδερφή', en: 'Sister', emoji: '👧', wordId: 'word_aderfi', isCorrect: false },
        ],
      },
      {
        id: 'l3-step-2',
        promptEl: 'Ποιος φτιάχνει τα πιο γλυκά παραμύθια στο χωριό;',
        promptEn: 'Listen closely! Who tells the sweetest stories in the village?',
        audioId: 'word_giagia',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: «Γιαγιά» (ya-YAH) σημαίνει Grandma!',
        hintEn: "Athena's Owl whispers: «Γιαγιά» (ya-YAH) means Grandma!",
        options: [
          { el: 'Παππούς', en: 'Grandpa', emoji: '👴', wordId: 'word_pappous', isCorrect: false },
          { el: 'Αδερφός', en: 'Brother', emoji: '👦', wordId: 'word_aderfos', isCorrect: false },
          { el: 'Γιαγιά', en: 'Grandma', emoji: '👵', wordId: 'word_giagia', isCorrect: true },
        ],
      },
      {
        id: 'l3-step-3',
        promptEl: 'Άκουσε! Πού μένει όλη η οικογένεια μαζί;',
        promptEn: 'Listen! Where does the whole family live together?',
        audioId: 'word_spiti',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: «Σπίτι» (SPEE-tee) είναι το House!',
        hintEn: "Athena's Owl whispers: «Σπίτι» (SPEE-tee) means House!",
        options: [
          { el: 'Παράθυρο', en: 'Window', emoji: '🪟', wordId: 'word_parathyro', isCorrect: false },
          { el: 'Σπίτι', en: 'House', emoji: '🏠', wordId: 'word_spiti', isCorrect: true },
          { el: 'Κουζίνα', en: 'Kitchen', emoji: '🍳', wordId: 'word_kouzina', isCorrect: false },
        ],
      },
      {
        id: 'l3-step-4',
        promptEl: 'Ώρα για οικογενειακό δείπνο! Πού βάζουμε τα πιάτα;',
        promptEn: 'Time for family dinner! Where do we set the plates?',
        audioId: 'word_trapezi',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: «Τραπέζι» (tra-PEH-zee) είναι το Table!',
        hintEn: "Athena's Owl whispers: «Τραπέζι» (tra-PEH-zee) means Table!",
        options: [
          { el: 'Τραπέζι', en: 'Table', emoji: '🍽️', wordId: 'word_trapezi', isCorrect: true },
          { el: 'Καναπές', en: 'Sofa', emoji: '🛋️', wordId: 'word_kanapes', isCorrect: false },
          { el: 'Χαλί', en: 'Rug', emoji: '🧶', wordId: 'word_chali', isCorrect: false },
        ],
      },
    ],
  },

  'level-4': {
    levelId: 'level-4',
    themeKey: 'animals',
    emoji: '🐬',
    wordIds: [
      'word_delfini',
      'word_skilos',
      'word_provato',
      'word_petalouda',
      'word_gata',
      'word_psari',
      'word_katsika',
      'word_alogo',
    ],
    recommendedMiniGame: 'listen_match',
    steps: [
      {
        id: 'l4-step-1',
        promptEl: 'Πλατς-πλουτς στα κύματα! Ποιο θαλάσσιο ζώο άκουσες;',
        promptEn: 'Splash in the Aegean waves! Which friendly sea animal did you hear?',
        audioId: 'word_delfini',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Το «Δελφίνι» (thel-FEE-nee) πηδάει χαρούμενο στη θάλασσα!',
        hintEn: "Athena's Owl whispers: «Δελφίνι» (thel-FEE-nee) is the playful Dolphin!",
        options: [
          { el: 'Ψάρι', en: 'Fish', emoji: '🐟', wordId: 'word_psari', isCorrect: false },
          { el: 'Δελφίνι', en: 'Dolphin', emoji: '🐬', wordId: 'word_delfini', isCorrect: true },
          { el: 'Χελώνα', en: 'Tortoise', emoji: '🐢', wordId: 'word_chelona', isCorrect: false },
        ],
      },
      {
        id: 'l4-step-2',
        promptEl: 'Άκουσε ποιο ζωάκι κουνάει την ουρά του στην αυλή!',
        promptEn: 'Listen! Which animal wags its tail in the courtyard?',
        audioId: 'word_skilos',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Ο «Σκύλος» (SKEE-los) είναι ο πιστός μας Dog!',
        hintEn: "Athena's Owl whispers: «Σκύλος» (SKEE-los) means Dog!",
        options: [
          { el: 'Σκύλος', en: 'Dog', emoji: '🐶', wordId: 'word_skilos', isCorrect: true },
          { el: 'Γάτα', en: 'Cat', emoji: '🐱', wordId: 'word_gata', isCorrect: false },
          { el: 'Άλογο', en: 'Horse', emoji: '🐴', wordId: 'word_alogo', isCorrect: false },
        ],
      },
      {
        id: 'l4-step-3',
        promptEl: 'Ποιο αφράτο ζωάκι βόσκει στα λιβάδια της Κρήτης;',
        promptEn: 'Which fluffy animal grazes on the green hills of Crete?',
        audioId: 'word_provato',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Το «Πρόβατο» (PRO-va-to) κάνει μπεε και είναι Sheep!',
        hintEn: "Athena's Owl whispers: «Πρόβατο» (PRO-va-to) means Sheep!",
        options: [
          { el: 'Κατσίκα', en: 'Goat', emoji: '🐐', wordId: 'word_katsika', isCorrect: false },
          { el: 'Λιοντάρι', en: 'Lion', emoji: '🦁', wordId: 'word_liontari', isCorrect: false },
          { el: 'Πρόβατο', en: 'Sheep', emoji: '🐑', wordId: 'word_provato', isCorrect: true },
        ],
      },
      {
        id: 'l4-step-4',
        promptEl: 'Πετάει ανάμεσα στα λουλούδια! Ποιο ζωάκι άκουσες;',
        promptEn: 'It flutters gently among the flowers! Which animal did you hear?',
        audioId: 'word_petalouda',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Η «Πεταλούδα» (pe-ta-LOO-tha) έχει πολύχρωμα φτερά!',
        hintEn: "Athena's Owl whispers: «Πεταλούδα» (pe-ta-LOO-tha) means Butterfly!",
        options: [
          { el: 'Πεταλούδα', en: 'Butterfly', emoji: '🦋', wordId: 'word_petalouda', isCorrect: true },
          { el: 'Πουλί', en: 'Bird', emoji: '🐦', wordId: 'word_pouli', isCorrect: false },
          { el: 'Αλεπού', en: 'Fox', emoji: '🦊', wordId: 'word_alepou', isCorrect: false },
        ],
      },
    ],
  },

  'level-5': {
    levelId: 'level-5',
    themeKey: 'colors_shapes',
    emoji: '🎨',
    wordIds: [
      'word_mple',
      'word_kitrino',
      'word_kyklos',
      'word_trigono',
      'word_kokkino',
      'word_prasino',
      'word_aspro',
      'word_tetragono',
    ],
    recommendedMiniGame: 'letter_builder',
    steps: [
      {
        id: 'l5-step-1',
        promptEl: 'Τι χρώμα έχει η θάλασσα του Αιγαίου; Άκουσε τη λέξη!',
        promptEn: 'What colour is the Aegean Sea? Listen and pick the matching colour!',
        audioId: 'word_mple',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: «Μπλε» (BLEH) είναι το χρώμα Blue!',
        hintEn: "Athena's Owl whispers: «Μπλε» (BLEH) means Blue!",
        options: [
          { el: 'Κόκκινο', en: 'Red', emoji: '🔴', wordId: 'word_kokkino', isCorrect: false },
          { el: 'Μπλε', en: 'Blue', emoji: '🔵', wordId: 'word_mple', isCorrect: true },
          { el: 'Πράσινο', en: 'Green', emoji: '🟢', wordId: 'word_prasino', isCorrect: false },
        ],
      },
      {
        id: 'l5-step-2',
        promptEl: 'Άκουσε το χρώμα του χρυσού ήλιου!',
        promptEn: 'Listen to the colour of the bright golden sun!',
        audioId: 'word_kitrino',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: «Κίτρινο» (KEE-tree-no) σημαίνει Yellow!',
        hintEn: "Athena's Owl whispers: «Κίτρινο» (KEE-tree-no) means Yellow!",
        options: [
          { el: 'Κίτρινο', en: 'Yellow', emoji: '🟡', wordId: 'word_kitrino', isCorrect: true },
          { el: 'Άσπρο', en: 'White', emoji: '⚪', wordId: 'word_aspro', isCorrect: false },
          { el: 'Μπλε', en: 'Blue', emoji: '🔵', wordId: 'word_mple', isCorrect: false },
        ],
      },
      {
        id: 'l5-step-3',
        promptEl: 'Ποιο στρογγυλό σχήμα άκουσες;',
        promptEn: 'Listen! Which round shape did you hear?',
        audioId: 'word_kyklos',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Ο «Κύκλος» (KEE-klos) είναι στρογγυλός σαν ρόδα — Circle!',
        hintEn: "Athena's Owl whispers: «Κύκλος» (KEE-klos) means Circle!",
        options: [
          { el: 'Τρίγωνο', en: 'Triangle', emoji: '🔺', wordId: 'word_trigono', isCorrect: false },
          { el: 'Τετράγωνο', en: 'Square', emoji: '🔲', wordId: 'word_tetragono', isCorrect: false },
          { el: 'Κύκλος', en: 'Circle', emoji: '⭕', wordId: 'word_kyklos', isCorrect: true },
        ],
      },
      {
        id: 'l5-step-4',
        promptEl: 'Έχει τρεις πλευρές σαν στέγη ναού! Ποιο σχήμα είναι;',
        promptEn: 'It has three sides like a temple roof! Which Greek shape did you hear?',
        audioId: 'word_trigono',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: «Τρίγωνο» (TREE-go-no) έχει τρεις γωνίες — Triangle!',
        hintEn: "Athena's Owl whispers: «Τρίγωνο» (TREE-go-no) means Triangle!",
        options: [
          { el: 'Τρίγωνο', en: 'Triangle', emoji: '🔺', wordId: 'word_trigono', isCorrect: true },
          { el: 'Κύκλος', en: 'Circle', emoji: '⭕', wordId: 'word_kyklos', isCorrect: false },
          { el: 'Τετράγωνο', en: 'Square', emoji: '🔲', wordId: 'word_tetragono', isCorrect: false },
        ],
      },
    ],
  },

  'level-6': {
    levelId: 'level-6',
    themeKey: 'food',
    emoji: '🍎',
    wordIds: [
      'word_milo',
      'word_psomi',
      'word_meli',
      'word_nero',
      'word_gala',
      'word_portokali',
      'word_tyri',
      'word_karpouzi',
    ],
    recommendedMiniGame: 'agora_memory',
    steps: [
      {
        id: 'l6-step-1',
        promptEl: 'Καλώς ήρθες στην αγορά! Ποιο τραγανό φρούτο άκουσες;',
        promptEn: 'Welcome to the Agora market! Which crisp fruit did you hear?',
        audioId: 'word_milo',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Το «Μήλο» (MEE-lo) είναι το κόκκινο Apple!',
        hintEn: "Athena's Owl whispers: «Μήλο» (MEE-lo) means Apple!",
        options: [
          { el: 'Πορτοκάλι', en: 'Orange', emoji: '🍊', wordId: 'word_portokali', isCorrect: false },
          { el: 'Μήλο', en: 'Apple', emoji: '🍎', wordId: 'word_milo', isCorrect: true },
          { el: 'Καρπούζι', en: 'Watermelon', emoji: '🍉', wordId: 'word_karpouzi', isCorrect: false },
        ],
      },
      {
        id: 'l6-step-2',
        promptEl: 'Ζεστό από τον φούρνο του χωριού! Τι άκουσες;',
        promptEn: 'Warm from the village bakery! Which food did you hear?',
        audioId: 'word_psomi',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Το «Ψωμί» (pso-MEE) σημαίνει Bread!',
        hintEn: "Athena's Owl whispers: «Ψωμί» (pso-MEE) means Bread!",
        options: [
          { el: 'Ψωμί', en: 'Bread', emoji: '🍞', wordId: 'word_psomi', isCorrect: true },
          { el: 'Τυρί', en: 'Cheese', emoji: '🧀', wordId: 'word_tyri', isCorrect: false },
          { el: 'Μέλι', en: 'Honey', emoji: '🍯', wordId: 'word_meli', isCorrect: false },
        ],
      },
      {
        id: 'l6-step-3',
        promptEl: 'Γλυκό και χρυσαφένιο από τις μέλισσες! Ποιο είναι;',
        promptEn: 'Sweet and golden from the bees! Which treat did you hear?',
        audioId: 'word_meli',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Το «Μέλι» (MEH-lee) σημαίνει Honey!',
        hintEn: "Athena's Owl whispers: «Μέλι» (MEH-lee) means Honey!",
        options: [
          { el: 'Γάλα', en: 'Milk', emoji: '🥛', wordId: 'word_gala', isCorrect: false },
          { el: 'Ψωμί', en: 'Bread', emoji: '🍞', wordId: 'word_psomi', isCorrect: false },
          { el: 'Μέλι', en: 'Honey', emoji: '🍯', wordId: 'word_meli', isCorrect: true },
        ],
      },
      {
        id: 'l6-step-4',
        promptEl: 'Δροσερό και καθαρό από την πηγή των Δελφών! Τι πίνουμε;',
        promptEn: 'Cool and fresh from the Delphi spring! What are we drinking?',
        audioId: 'word_nero',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Το «Νερό» (ne-RO) σημαίνει Water!',
        hintEn: "Athena's Owl whispers: «Νερό» (ne-RO) means Water!",
        options: [
          { el: 'Νερό', en: 'Water', emoji: '💧', wordId: 'word_nero', isCorrect: true },
          { el: 'Γάλα', en: 'Milk', emoji: '🥛', wordId: 'word_gala', isCorrect: false },
          { el: 'Μήλο', en: 'Apple', emoji: '🍎', wordId: 'word_milo', isCorrect: false },
        ],
      },
    ],
  },

  'level-7': {
    levelId: 'level-7',
    themeKey: 'nature',
    emoji: '☀️',
    wordIds: [
      'word_ilios',
      'word_vrochi',
      'word_louloudi',
      'word_vouno',
      'word_anemos',
      'word_synnefo',
      'word_dentro',
      'word_chioni',
    ],
    recommendedMiniGame: 'listen_match',
    steps: [
      {
        id: 'l7-step-1',
        promptEl: 'Φωτίζει όλο τον Όλυμπο! Ποια λέξη άκουσες;',
        promptEn: 'It lights up all of Mount Olympus! Which Greek word did you hear?',
        audioId: 'word_ilios',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Ο «Ήλιος» (EE-lyos) είναι ο λαμπερός Sun!',
        hintEn: "Athena's Owl whispers: «Ήλιος» (EE-lyos) means Sun!",
        options: [
          { el: 'Φεγγάρι', en: 'Moon', emoji: '🌙', wordId: 'word_feggari', isCorrect: false },
          { el: 'Ήλιος', en: 'Sun', emoji: '☀️', wordId: 'word_ilios', isCorrect: true },
          { el: 'Σύννεφο', en: 'Cloud', emoji: '☁️', wordId: 'word_synnefo', isCorrect: false },
        ],
      },
      {
        id: 'l7-step-2',
        promptEl: 'Πέφτουν δροσερές σταγόνες από τον ουρανό! Τι είναι;',
        promptEn: 'Cool drops are falling from the sky! Which weather word did you hear?',
        audioId: 'word_vrochi',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Η «Βροχή» (vro-HEE) σημαίνει Rain!',
        hintEn: "Athena's Owl whispers: «Βροχή» (vro-HEE) means Rain!",
        options: [
          { el: 'Βροχή', en: 'Rain', emoji: '🌧️', wordId: 'word_vrochi', isCorrect: true },
          { el: 'Άνεμος', en: 'Wind', emoji: '💨', wordId: 'word_anemos', isCorrect: false },
          { el: 'Χιόνι', en: 'Snow', emoji: '❄️', wordId: 'word_chioni', isCorrect: false },
        ],
      },
      {
        id: 'l7-step-3',
        promptEl: 'Μυρίζει όμορφα στον κήπο του Ολύμπου! Τι άκουσες;',
        promptEn: 'It smells lovely in the Olympus garden! Which nature word did you hear?',
        audioId: 'word_louloudi',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Το «Λουλούδι» (loo-LOO-thee) είναι το Flower!',
        hintEn: "Athena's Owl whispers: «Λουλούδι» (loo-LOO-thee) means Flower!",
        options: [
          { el: 'Δέντρο', en: 'Tree', emoji: '🌳', wordId: 'word_dentro', isCorrect: false },
          { el: 'Ελιά', en: 'Olive Tree', emoji: '🫒', wordId: 'word_elia', isCorrect: false },
          { el: 'Λουλούδι', en: 'Flower', emoji: '🌸', wordId: 'word_louloudi', isCorrect: true },
        ],
      },
      {
        id: 'l7-step-4',
        promptEl: 'Ψηλό και περήφανο με χιόνι στην κορυφή! Τι είναι;',
        promptEn: 'Tall and proud with snow on its peak! Which word did you hear?',
        audioId: 'word_vouno',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Το «Βουνό» (voo-NO) σημαίνει Mountain!',
        hintEn: "Athena's Owl whispers: «Βουνό» (voo-NO) means Mountain!",
        options: [
          { el: 'Βουνό', en: 'Mountain', emoji: '⛰️', wordId: 'word_vouno', isCorrect: true },
          { el: 'Θάλασσα', en: 'Sea', emoji: '🌊', wordId: 'word_thalassa', isCorrect: false },
          { el: 'Αστέρι', en: 'Star', emoji: '⭐', wordId: 'word_asteri', isCorrect: false },
        ],
      },
    ],
  },

  'level-8': {
    levelId: 'level-8',
    themeKey: 'fables',
    emoji: '🦉',
    wordIds: [
      'word_koraki',
      'word_stamna',
      'word_karavi',
      'word_asteri',
      'word_petra',
      'word_voskos',
      'word_lykos',
      'word_chorio',
    ],
    recommendedMiniGame: 'agora_memory',
    steps: [
      {
        id: 'l8-step-1',
        promptEl: 'Ποιος έξυπνος ήρωας από τον μύθο του Αισώπου έψαχνε νερό;',
        promptEn: 'Which clever Aesop fable hero was looking for cool water?',
        audioId: 'word_koraki',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Το «Κοράκι» (ko-RAH-kee) σημαίνει Crow!',
        hintEn: "Athena's Owl whispers: «Κοράκι» (ko-RAH-kee) means Crow!",
        options: [
          { el: 'Κουκουβάγια', en: 'Owl', emoji: '🦉', wordId: 'word_koukouvagia', isCorrect: false },
          { el: 'Κοράκι', en: 'Crow', emoji: '🐦‍⬛', wordId: 'word_koraki', isCorrect: true },
          { el: 'Λύκος', en: 'Wolf', emoji: '🐺', wordId: 'word_lykos', isCorrect: false },
        ],
      },
      {
        id: 'l8-step-2',
        promptEl: 'Πού φύλαγαν το δροσερό νερό στον μύθο; Άκουσε τη λέξη!',
        promptEn: 'Where was the cool water kept in the fable? Listen closely!',
        audioId: 'word_stamna',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Η «Στάμνα» (STAHM-na) είναι το πήλινο Pitcher!',
        hintEn: "Athena's Owl whispers: «Στάμνα» (STAHM-na) means Pitcher!",
        options: [
          { el: 'Στάμνα', en: 'Pitcher', emoji: '🏺', wordId: 'word_stamna', isCorrect: true },
          { el: 'Πέτρα', en: 'Stone / Pebble', emoji: '🪨', wordId: 'word_petra', isCorrect: false },
          { el: 'Καμπάνα', en: 'Bell', emoji: '🔔', wordId: 'word_kambana', isCorrect: false },
        ],
      },
      {
        id: 'l8-step-3',
        promptEl: 'Με τι ταξιδεύει ο Οδυσσέας πίσω στην Ιθάκη;',
        promptEn: 'How does Odysseus sail home to Ithaca? Listen and pick!',
        audioId: 'word_karavi',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Το «Καράβι» (ka-RAH-vee) ταξιδεύει στη θάλασσα — Ship!',
        hintEn: "Athena's Owl whispers: «Καράβι» (ka-RAH-vee) means Ship!",
        options: [
          { el: 'Χωριό', en: 'Village', emoji: '🏘️', wordId: 'word_chorio', isCorrect: false },
          { el: 'Πήγασος', en: 'Pegasus', emoji: '🦄', wordId: 'word_pigasos', isCorrect: false },
          { el: 'Καράβι', en: 'Ship', emoji: '⛵', wordId: 'word_karavi', isCorrect: true },
        ],
      },
      {
        id: 'l8-step-4',
        promptEl: 'Τι οδηγεί τους ναυτικούς στον νυχτερινό ουρανό της Ιθάκης;',
        promptEn: 'What guides sailors across the night sky of Ithaca?',
        audioId: 'word_asteri',
        hintEl: 'Η Κουκουβάγια ψιθυρίζει: Το «Αστέρι» (a-STEH-ree) λάμπει ψηλά — Star!',
        hintEn: "Athena's Owl whispers: «Αστέρι» (a-STEH-ree) means Star!",
        options: [
          { el: 'Αστέρι', en: 'Star', emoji: '⭐', wordId: 'word_asteri', isCorrect: true },
          { el: 'Δάφνινο στεφάνι', en: 'Laurel Wreath', emoji: '🌿', wordId: 'word_stefani', isCorrect: false },
          { el: 'Βοσκός', en: 'Shepherd', emoji: '🧑‍🌾', wordId: 'word_voskos', isCorrect: false },
        ],
      },
    ],
  },
};

/**
 * Pure helper to filter any VocabularyWord list by a curriculum theme key.
 * Returns the full array when `theme === 'all'`.
 */
export function filterWordsByTheme(
  words: readonly VocabularyWord[],
  theme: VocabThemeKey,
): VocabularyWord[] {
  if (theme === 'all') {
    return [...words];
  }
  const themeDef = VOCAB_THEMES.find((t) => t.key === theme);
  if (!themeDef) {
    return [...words];
  }
  const allowed = new Set<GreekAudioId>(themeDef.wordIds);
  return words.filter((w) => allowed.has(w.id));
}
