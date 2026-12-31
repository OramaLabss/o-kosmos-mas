import { arcPoints, type GreekLetterCurriculum } from './types';
import { voiceAudioPath } from '../audio/voices';

export const LETTERS_ALPHA_THETA: GreekLetterCurriculum[] = [
  // 1. Α α — Άλφα
  {
    id: 'alpha-01',
    index: 1,
    upper: 'Α',
    lower: 'α',
    nameEl: 'Άλφα',
    nameEn: 'Alpha',
    phoneticHint: '"ah" as in father',
    audioPath: voiceAudioPath('letter-sounds/alpha-01.mp3'),
    guideStrokes: [
      [
        { x: 0.5, y: 0.16 },
        { x: 0.2, y: 0.84 },
      ],
      [
        { x: 0.5, y: 0.16 },
        { x: 0.8, y: 0.84 },
      ],
      [
        { x: 0.3, y: 0.6 },
        { x: 0.7, y: 0.6 },
      ],
    ],
    targetWords: [
      { wordEl: 'Αλεπού', wordEn: 'Fox', emoji: '🦊', audioId: 'word_alepou' },
      { wordEl: 'Άλογο', wordEn: 'Horse', emoji: '🐴', audioId: 'word_alogo' },
      { wordEl: 'Αστέρι', wordEn: 'Star', emoji: '⭐', audioId: 'word_asteri' },
    ],
    distractorWords: [
      { wordEl: 'Γάτα', wordEn: 'Cat', emoji: '🐱', audioId: 'word_gata' },
      { wordEl: 'Μήλο', wordEn: 'Apple', emoji: '🍎', audioId: 'word_milo' },
      { wordEl: 'Σπίτι', wordEn: 'House', emoji: '🏠', audioId: 'word_spiti' },
    ],
    spotInWords: [
      { wordEl: 'γατα', wordEn: 'Cat', emoji: '🐱' },
      { wordEl: 'θαλασσα', wordEn: 'Sea', emoji: '🌊' },
      { wordEl: 'μαμα', wordEn: 'Mum', emoji: '👩' },
    ],
  },

  // 2. Β β — Βήτα
  {
    id: 'alpha-02',
    index: 2,
    upper: 'Β',
    lower: 'β',
    nameEl: 'Βήτα',
    nameEn: 'Beta',
    phoneticHint: '"v" as in vase',
    audioPath: voiceAudioPath('letter-sounds/alpha-02.mp3'),
    guideStrokes: [
      [
        { x: 0.26, y: 0.16 },
        { x: 0.26, y: 0.84 },
      ],
      [
        { x: 0.26, y: 0.16 },
        ...arcPoints(0.5, 0.325, 0.22, 0.165, -90, 90, 8),
        { x: 0.26, y: 0.49 },
      ],
      [
        { x: 0.26, y: 0.49 },
        ...arcPoints(0.52, 0.665, 0.24, 0.175, -90, 90, 8),
        { x: 0.26, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Βιβλίο', wordEn: 'Book', emoji: '📖', audioId: 'word_vivlio' },
      { wordEl: 'Βουνό', wordEn: 'Mountain', emoji: '⛰️', audioId: 'word_vouno' },
      { wordEl: 'Βροχή', wordEn: 'Rain', emoji: '🌧️', audioId: 'word_vrochi' },
    ],
    distractorWords: [
      { wordEl: 'Ήλιος', wordEn: 'Sun', emoji: '☀️', audioId: 'word_ilios' },
      { wordEl: 'Νερό', wordEn: 'Water', emoji: '💧', audioId: 'word_nero' },
      { wordEl: 'Ψάρι', wordEn: 'Fish', emoji: '🐟', audioId: 'word_psari' },
    ],
    spotInWords: [
      { wordEl: 'βιβλιο', wordEn: 'Book', emoji: '📖' },
      { wordEl: 'καραβι', wordEn: 'Ship', emoji: '⛵' },
      { wordEl: 'κρεβατι', wordEn: 'Bed', emoji: '🛏️' },
    ],
  },

  // 3. Γ γ — Γάμμα
  {
    id: 'alpha-03',
    index: 3,
    upper: 'Γ',
    lower: 'γ',
    nameEl: 'Γάμμα',
    nameEn: 'Gamma',
    phoneticHint: 'soft "gh" or "y" as in yes',
    audioPath: voiceAudioPath('letter-sounds/alpha-03.mp3'),
    guideStrokes: [
      [
        { x: 0.28, y: 0.16 },
        { x: 0.28, y: 0.84 },
      ],
      [
        { x: 0.28, y: 0.16 },
        { x: 0.76, y: 0.16 },
      ],
    ],
    targetWords: [
      { wordEl: 'Γάτα', wordEn: 'Cat', emoji: '🐱', audioId: 'word_gata' },
      { wordEl: 'Γάλα', wordEn: 'Milk', emoji: '🥛', audioId: 'word_gala' },
      { wordEl: 'Γιαγιά', wordEn: 'Grandma', emoji: '👵', audioId: 'word_giagia' },
    ],
    distractorWords: [
      { wordEl: 'Δέντρο', wordEn: 'Tree', emoji: '🌳', audioId: 'word_dentro' },
      { wordEl: 'Λιοντάρι', wordEn: 'Lion', emoji: '🦁', audioId: 'word_liontari' },
      { wordEl: 'Τυρί', wordEn: 'Cheese', emoji: '🧀', audioId: 'word_tyri' },
    ],
    spotInWords: [
      { wordEl: 'γατα', wordEn: 'Cat', emoji: '🐱' },
      { wordEl: 'αλογο', wordEn: 'Horse', emoji: '🐴' },
      { wordEl: 'λαγος', wordEn: 'Hare', emoji: '🐇' },
    ],
  },

  // 4. Δ δ — Δέλτα
  {
    id: 'alpha-04',
    index: 4,
    upper: 'Δ',
    lower: 'δ',
    nameEl: 'Δέλτα',
    nameEn: 'Delta',
    phoneticHint: '"th" as in this',
    audioPath: voiceAudioPath('letter-sounds/alpha-04.mp3'),
    guideStrokes: [
      [
        { x: 0.5, y: 0.16 },
        { x: 0.2, y: 0.84 },
      ],
      [
        { x: 0.5, y: 0.16 },
        { x: 0.8, y: 0.84 },
      ],
      [
        { x: 0.2, y: 0.84 },
        { x: 0.8, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Δελφίνι', wordEn: 'Dolphin', emoji: '🐬', audioId: 'word_delfini' },
      { wordEl: 'Δέντρο', wordEn: 'Tree', emoji: '🌳', audioId: 'word_dentro' },
      { wordEl: 'Δέκα', wordEn: 'Ten', emoji: '🔟', audioId: 'word_deka' },
    ],
    distractorWords: [
      { wordEl: 'Πουλί', wordEn: 'Bird', emoji: '🐦', audioId: 'word_pouli' },
      { wordEl: 'Φεγγάρι', wordEn: 'Moon', emoji: '🌙', audioId: 'word_feggari' },
      { wordEl: 'Καράβι', wordEn: 'Ship', emoji: '⛵', audioId: 'word_karavi' },
    ],
    spotInWords: [
      { wordEl: 'δελφινι', wordEn: 'Dolphin', emoji: '🐬' },
      { wordEl: 'δεντρο', wordEn: 'Tree', emoji: '🌳' },
      { wordEl: 'λουλουδι', wordEn: 'Flower', emoji: '🌸' },
    ],
  },

  // 5. Ε ε — Έψιλον
  {
    id: 'alpha-05',
    index: 5,
    upper: 'Ε',
    lower: 'ε',
    nameEl: 'Έψιλον',
    nameEn: 'Epsilon',
    phoneticHint: '"eh" as in pet',
    audioPath: voiceAudioPath('letter-sounds/alpha-05.mp3'),
    guideStrokes: [
      [
        { x: 0.26, y: 0.16 },
        { x: 0.26, y: 0.84 },
      ],
      [
        { x: 0.26, y: 0.16 },
        { x: 0.76, y: 0.16 },
      ],
      [
        { x: 0.26, y: 0.5 },
        { x: 0.68, y: 0.5 },
      ],
      [
        { x: 0.26, y: 0.84 },
        { x: 0.76, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Ελιά', wordEn: 'Olive Tree', emoji: '🫒', audioId: 'word_elia' },
      { wordEl: 'Ένα', wordEn: 'One', emoji: '1️⃣', audioId: 'word_ena' },
      { wordEl: 'Επτά', wordEn: 'Seven', emoji: '7️⃣', audioId: 'word_epta' },
    ],
    distractorWords: [
      { wordEl: 'Άμμος', wordEn: 'Sand', emoji: '🏝️', audioId: 'word_ammos' },
      { wordEl: 'Μέλι', wordEn: 'Honey', emoji: '🍯', audioId: 'word_meli' },
      { wordEl: 'Σκύλος', wordEn: 'Dog', emoji: '🐶', audioId: 'word_skilos' },
    ],
    spotInWords: [
      { wordEl: 'ελια', wordEn: 'Olive Tree', emoji: '🫒' },
      { wordEl: 'νερο', wordEn: 'Water', emoji: '💧' },
      { wordEl: 'μελι', wordEn: 'Honey', emoji: '🍯' },
    ],
  },

  // 6. Ζ ζ — Ζήτα
  {
    id: 'alpha-06',
    index: 6,
    upper: 'Ζ',
    lower: 'ζ',
    nameEl: 'Ζήτα',
    nameEn: 'Zeta',
    phoneticHint: '"z" as in zoo',
    audioPath: voiceAudioPath('letter-sounds/alpha-06.mp3'),
    guideStrokes: [
      [
        { x: 0.22, y: 0.16 },
        { x: 0.78, y: 0.16 },
        { x: 0.22, y: 0.84 },
        { x: 0.78, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Ζέβρα', wordEn: 'Zebra', emoji: '🦓' },
      { wordEl: 'Ζάρι', wordEn: 'Dice', emoji: '🎲' },
      { wordEl: 'Ζωγραφιά', wordEn: 'Painting', emoji: '🎨' },
    ],
    distractorWords: [
      { wordEl: 'Βουνό', wordEn: 'Mountain', emoji: '⛰️', audioId: 'word_vouno' },
      { wordEl: 'Καρπούζι', wordEn: 'Watermelon', emoji: '🍉', audioId: 'word_karpouzi' },
      { wordEl: 'Χελώνα', wordEn: 'Tortoise', emoji: '🐢', audioId: 'word_chelona' },
    ],
    spotInWords: [
      { wordEl: 'τραπεζι', wordEn: 'Table', emoji: '🍽️' },
      { wordEl: 'καρπουζι', wordEn: 'Watermelon', emoji: '🍉' },
      { wordEl: 'κουζινα', wordEn: 'Kitchen', emoji: '🍳' },
    ],
  },

  // 7. Η η — Ήτα
  {
    id: 'alpha-07',
    index: 7,
    upper: 'Η',
    lower: 'η',
    nameEl: 'Ήτα',
    nameEn: 'Eta',
    phoneticHint: '"ee" as in see',
    audioPath: voiceAudioPath('letter-sounds/alpha-07.mp3'),
    guideStrokes: [
      [
        { x: 0.24, y: 0.16 },
        { x: 0.24, y: 0.84 },
      ],
      [
        { x: 0.76, y: 0.16 },
        { x: 0.76, y: 0.84 },
      ],
      [
        { x: 0.24, y: 0.5 },
        { x: 0.76, y: 0.5 },
      ],
    ],
    targetWords: [
      { wordEl: 'Ήλιος', wordEn: 'Sun', emoji: '☀️', audioId: 'word_ilios' },
      { wordEl: 'Ηφαίστειο', wordEn: 'Volcano', emoji: '🌋' },
      { wordEl: 'Ήρωας', wordEn: 'Hero', emoji: '🦸' },
    ],
    distractorWords: [
      { wordEl: 'Φεγγάρι', wordEn: 'Moon', emoji: '🌙', audioId: 'word_feggari' },
      { wordEl: 'Αστέρι', wordEn: 'Star', emoji: '⭐', audioId: 'word_asteri' },
      { wordEl: 'Σύννεφο', wordEn: 'Cloud', emoji: '☁️', audioId: 'word_synnefo' },
    ],
    spotInWords: [
      { wordEl: 'ηλιος', wordEn: 'Sun', emoji: '☀️' },
      { wordEl: 'μηλο', wordEn: 'Apple', emoji: '🍎' },
      { wordEl: 'κηπος', wordEn: 'Garden', emoji: '🌻' },
    ],
  },

  // 8. Θ θ — Θήτα
  {
    id: 'alpha-08',
    index: 8,
    upper: 'Θ',
    lower: 'θ',
    nameEl: 'Θήτα',
    nameEn: 'Theta',
    phoneticHint: '"th" as in think',
    audioPath: voiceAudioPath('letter-sounds/alpha-08.mp3'),
    guideStrokes: [
      arcPoints(0.5, 0.5, 0.28, 0.34, -90, 270, 16),
      [
        { x: 0.24, y: 0.5 },
        { x: 0.76, y: 0.5 },
      ],
    ],
    targetWords: [
      { wordEl: 'Θάλασσα', wordEn: 'Sea', emoji: '🌊', audioId: 'word_thalassa' },
      { wordEl: 'Θέατρο', wordEn: 'Theater', emoji: '🎭' },
      { wordEl: 'Θησαυρός', wordEn: 'Treasure', emoji: '💎' },
    ],
    distractorWords: [
      { wordEl: 'Ομπρέλα', wordEn: 'Umbrella', emoji: '⛱️', audioId: 'word_omprela' },
      { wordEl: 'Καράβι', wordEn: 'Ship', emoji: '⛵', audioId: 'word_karavi' },
      { wordEl: 'Κάστρο', wordEn: 'Sandcastle', emoji: '🏰', audioId: 'word_kastro' },
    ],
    spotInWords: [
      { wordEl: 'θαλασσα', wordEn: 'Sea', emoji: '🌊' },
      { wordEl: 'παραθυρο', wordEn: 'Window', emoji: '🪟' },
      { wordEl: 'θησαυρος', wordEn: 'Treasure', emoji: '💎' },
    ],
  },
];
