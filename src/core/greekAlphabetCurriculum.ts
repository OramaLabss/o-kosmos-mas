import type { GreekAudioId } from './greekAudioCatalog';

export interface StrokePoint {
  x: number;
  y: number;
}

export interface AlphabetWordCard {
  wordEl: string;
  wordEn: string;
  emoji: string;
  audioId?: GreekAudioId;
}

export interface SpotInWordEntry {
  wordEl: string;
  wordEn: string;
  emoji: string;
}

export interface GreekLetterCurriculum {
  id: string;
  index: number;
  upper: string;
  lower: string;
  nameEl: string;
  nameEn: string;
  phoneticHint: string;
  audioPath: string;
  guideStrokes: StrokePoint[][];
  targetWords: AlphabetWordCard[];
  distractorWords: AlphabetWordCard[];
  spotInWords: SpotInWordEntry[];
}

/**
 * Generates evenly-spaced points along an elliptical arc in normalized 0..1 space.
 * Angles are in degrees where 0° is 3 o'clock (right), 90° is 6 o'clock (down),
 * 180° is 9 o'clock (left), and 270° / -90° is 12 o'clock (top).
 */
function arcPoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startDeg: number,
  endDeg: number,
  steps: number,
): StrokePoint[] {
  const pts: StrokePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const rad = ((startDeg + (endDeg - startDeg) * t) * Math.PI) / 180;
    pts.push({
      x: Number((cx + Math.cos(rad) * rx).toFixed(3)),
      y: Number((cy + Math.sin(rad) * ry).toFixed(3)),
    });
  }
  return pts;
}

export const GREEK_ALPHABET_CURRICULUM: GreekLetterCurriculum[] = [
  // 1. Α α — Άλφα
  {
    id: 'alpha-01',
    index: 1,
    upper: 'Α',
    lower: 'α',
    nameEl: 'Άλφα',
    nameEn: 'Alpha',
    phoneticHint: '"ah" as in father',
    audioPath: '/audio/el/letters/alpha-01.mp3',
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
      { wordEl: 'ΓΑΤΑ', wordEn: 'Cat', emoji: '🐱' },
      { wordEl: 'ΘΑΛΑΣΣΑ', wordEn: 'Sea', emoji: '🌊' },
      { wordEl: 'ΜΑΜΑ', wordEn: 'Mum', emoji: '👩' },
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
    audioPath: '/audio/el/letters/alpha-02.mp3',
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
      { wordEl: 'ΒΙΒΛΙΟ', wordEn: 'Book', emoji: '📖' },
      { wordEl: 'ΚΑΡΑΒΙ', wordEn: 'Ship', emoji: '⛵' },
      { wordEl: 'ΚΡΕΒΑΤΙ', wordEn: 'Bed', emoji: '🛏️' },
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
    audioPath: '/audio/el/letters/alpha-03.mp3',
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
      { wordEl: 'ΓΑΤΑ', wordEn: 'Cat', emoji: '🐱' },
      { wordEl: 'ΑΛΟΓΟ', wordEn: 'Horse', emoji: '🐴' },
      { wordEl: 'ΛΑΓΟΣ', wordEn: 'Hare', emoji: '🐇' },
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
    audioPath: '/audio/el/letters/alpha-04.mp3',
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
      { wordEl: 'ΔΕΛΦΙΝΙ', wordEn: 'Dolphin', emoji: '🐬' },
      { wordEl: 'ΔΕΝΤΡΟ', wordEn: 'Tree', emoji: '🌳' },
      { wordEl: 'ΛΟΥΛΟΥΔΙ', wordEn: 'Flower', emoji: '🌸' },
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
    audioPath: '/audio/el/letters/alpha-05.mp3',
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
      { wordEl: 'ΕΛΙΑ', wordEn: 'Olive Tree', emoji: '🫒' },
      { wordEl: 'ΝΕΡΟ', wordEn: 'Water', emoji: '💧' },
      { wordEl: 'ΜΕΛΙ', wordEn: 'Honey', emoji: '🍯' },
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
    audioPath: '/audio/el/letters/alpha-06.mp3',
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
      { wordEl: 'ΤΡΑΠΕΖΙ', wordEn: 'Table', emoji: '🍽️' },
      { wordEl: 'ΚΑΡΠΟΥΖΙ', wordEn: 'Watermelon', emoji: '🍉' },
      { wordEl: 'ΚΟΥΖΙΝΑ', wordEn: 'Kitchen', emoji: '🍳' },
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
    audioPath: '/audio/el/letters/alpha-07.mp3',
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
      { wordEl: 'ΗΛΙΟΣ', wordEn: 'Sun', emoji: '☀️' },
      { wordEl: 'ΜΗΛΟ', wordEn: 'Apple', emoji: '🍎' },
      { wordEl: 'ΚΗΠΟΣ', wordEn: 'Garden', emoji: '🌻' },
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
    audioPath: '/audio/el/letters/alpha-08.mp3',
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
      { wordEl: 'ΘΑΛΑΣΣΑ', wordEn: 'Sea', emoji: '🌊' },
      { wordEl: 'ΠΑΡΑΘΥΡΟ', wordEn: 'Window', emoji: '🪟' },
      { wordEl: 'ΘΗΣΑΥΡΟΣ', wordEn: 'Treasure', emoji: '💎' },
    ],
  },

  // 9. Ι ι — Ιώτα
  {
    id: 'alpha-09',
    index: 9,
    upper: 'Ι',
    lower: 'ι',
    nameEl: 'Ιώτα',
    nameEn: 'Iota',
    phoneticHint: '"ee" as in ski',
    audioPath: '/audio/el/letters/alpha-09.mp3',
    guideStrokes: [
      [
        { x: 0.5, y: 0.16 },
        { x: 0.5, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Ιπποπόταμος', wordEn: 'Hippo', emoji: '🦛' },
      { wordEl: 'Ιππότης', wordEn: 'Knight', emoji: '🛡️' },
      { wordEl: 'Ιγκλού', wordEn: 'Igloo', emoji: '🧊' },
    ],
    distractorWords: [
      { wordEl: 'Αλεπού', wordEn: 'Fox', emoji: '🦊', audioId: 'word_alepou' },
      { wordEl: 'Πρόβατο', wordEn: 'Sheep', emoji: '🐑', audioId: 'word_provato' },
      { wordEl: 'Χιόνι', wordEn: 'Snow', emoji: '❄️', audioId: 'word_chioni' },
    ],
    spotInWords: [
      { wordEl: 'ΣΠΙΤΙ', wordEn: 'House', emoji: '🏠' },
      { wordEl: 'ΨΑΡΙ', wordEn: 'Fish', emoji: '🐟' },
      { wordEl: 'ΠΟΥΛΙ', wordEn: 'Bird', emoji: '🐦' },
    ],
  },

  // 10. Κ κ — Κάππα
  {
    id: 'alpha-10',
    index: 10,
    upper: 'Κ',
    lower: 'κ',
    nameEl: 'Κάππα',
    nameEn: 'Kappa',
    phoneticHint: '"k" as in kite',
    audioPath: '/audio/el/letters/alpha-10.mp3',
    guideStrokes: [
      [
        { x: 0.26, y: 0.16 },
        { x: 0.26, y: 0.84 },
      ],
      [
        { x: 0.74, y: 0.16 },
        { x: 0.26, y: 0.52 },
      ],
      [
        { x: 0.38, y: 0.43 },
        { x: 0.76, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Καράβι', wordEn: 'Ship', emoji: '⛵', audioId: 'word_karavi' },
      { wordEl: 'Κουκουβάγια', wordEn: 'Owl', emoji: '🦉', audioId: 'word_koukouvagia' },
      { wordEl: 'Καρπούζι', wordEn: 'Watermelon', emoji: '🍉', audioId: 'word_karpouzi' },
    ],
    distractorWords: [
      { wordEl: 'Γάλα', wordEn: 'Milk', emoji: '🥛', audioId: 'word_gala' },
      { wordEl: 'Πορτοκάλι', wordEn: 'Orange', emoji: '🍊', audioId: 'word_portokali' },
      { wordEl: 'Μαμά', wordEn: 'Mum', emoji: '👩', audioId: 'word_mama' },
    ],
    spotInWords: [
      { wordEl: 'ΚΑΡΑΒΙ', wordEn: 'Ship', emoji: '⛵' },
      { wordEl: 'ΣΚΥΛΟΣ', wordEn: 'Dog', emoji: '🐶' },
      { wordEl: 'ΚΑΣΤΡΟ', wordEn: 'Sandcastle', emoji: '🏰' },
    ],
  },

  // 11. Λ λ — Λάμδα
  {
    id: 'alpha-11',
    index: 11,
    upper: 'Λ',
    lower: 'λ',
    nameEl: 'Λάμδα',
    nameEn: 'Lambda',
    phoneticHint: '"l" as in lion',
    audioPath: '/audio/el/letters/alpha-11.mp3',
    guideStrokes: [
      [
        { x: 0.5, y: 0.16 },
        { x: 0.2, y: 0.84 },
      ],
      [
        { x: 0.5, y: 0.16 },
        { x: 0.8, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Λιοντάρι', wordEn: 'Lion', emoji: '🦁', audioId: 'word_liontari' },
      { wordEl: 'Λουλούδι', wordEn: 'Flower', emoji: '🌸', audioId: 'word_louloudi' },
      { wordEl: 'Λαγός', wordEn: 'Hare', emoji: '🐇', audioId: 'word_lagos' },
    ],
    distractorWords: [
      { wordEl: 'Αστέρι', wordEn: 'Star', emoji: '⭐', audioId: 'word_asteri' },
      { wordEl: 'Δελφίνι', wordEn: 'Dolphin', emoji: '🐬', audioId: 'word_delfini' },
      { wordEl: 'Ψωμί', wordEn: 'Bread', emoji: '🍞', audioId: 'word_psomi' },
    ],
    spotInWords: [
      { wordEl: 'ΛΙΟΝΤΑΡΙ', wordEn: 'Lion', emoji: '🦁' },
      { wordEl: 'ΓΑΛΑ', wordEn: 'Milk', emoji: '🥛' },
      { wordEl: 'ΜΗΛΟ', wordEn: 'Apple', emoji: '🍎' },
    ],
  },

  // 12. Μ μ — Μυ
  {
    id: 'alpha-12',
    index: 12,
    upper: 'Μ',
    lower: 'μ',
    nameEl: 'Μυ',
    nameEn: 'Mu',
    phoneticHint: '"m" as in moon',
    audioPath: '/audio/el/letters/alpha-12.mp3',
    guideStrokes: [
      [
        { x: 0.2, y: 0.16 },
        { x: 0.2, y: 0.84 },
      ],
      [
        { x: 0.2, y: 0.16 },
        { x: 0.5, y: 0.6 },
      ],
      [
        { x: 0.5, y: 0.6 },
        { x: 0.8, y: 0.16 },
      ],
      [
        { x: 0.8, y: 0.16 },
        { x: 0.8, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Μαμά', wordEn: 'Mum', emoji: '👩', audioId: 'word_mama' },
      { wordEl: 'Μήλο', wordEn: 'Apple', emoji: '🍎', audioId: 'word_milo' },
      { wordEl: 'Μέλι', wordEn: 'Honey', emoji: '🍯', audioId: 'word_meli' },
    ],
    distractorWords: [
      { wordEl: 'Νερό', wordEn: 'Water', emoji: '💧', audioId: 'word_nero' },
      { wordEl: 'Παππούς', wordEn: 'Grandpa', emoji: '👴', audioId: 'word_pappous' },
      { wordEl: 'Τραπέζι', wordEn: 'Table', emoji: '🍽️', audioId: 'word_trapezi' },
    ],
    spotInWords: [
      { wordEl: 'ΜΑΜΑ', wordEn: 'Mum', emoji: '👩' },
      { wordEl: 'ΑΜΜΟΣ', wordEn: 'Sand', emoji: '🏝️' },
      { wordEl: 'ΨΩΜΙ', wordEn: 'Bread', emoji: '🍞' },
    ],
  },

  // 13. Ν ν — Νυ
  {
    id: 'alpha-13',
    index: 13,
    upper: 'Ν',
    lower: 'ν',
    nameEl: 'Νυ',
    nameEn: 'Nu',
    phoneticHint: '"n" as in nest',
    audioPath: '/audio/el/letters/alpha-13.mp3',
    guideStrokes: [
      [
        { x: 0.24, y: 0.16 },
        { x: 0.24, y: 0.84 },
      ],
      [
        { x: 0.24, y: 0.16 },
        { x: 0.76, y: 0.84 },
      ],
      [
        { x: 0.76, y: 0.16 },
        { x: 0.76, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Νερό', wordEn: 'Water', emoji: '💧', audioId: 'word_nero' },
      { wordEl: 'Ντουλάπα', wordEn: 'Wardrobe', emoji: '🚪', audioId: 'word_ntoulapa' },
      { wordEl: 'Νησί', wordEn: 'Island', emoji: '🏝️' },
    ],
    distractorWords: [
      { wordEl: 'Μέλι', wordEn: 'Honey', emoji: '🍯', audioId: 'word_meli' },
      { wordEl: 'Βιβλίο', wordEn: 'Book', emoji: '📖', audioId: 'word_vivlio' },
      { wordEl: 'Κήπος', wordEn: 'Garden', emoji: '🌻', audioId: 'word_kipos' },
    ],
    spotInWords: [
      { wordEl: 'ΝΕΡΟ', wordEn: 'Water', emoji: '💧' },
      { wordEl: 'ΒΟΥΝΟ', wordEn: 'Mountain', emoji: '⛰️' },
      { wordEl: 'ΧΙΟΝΙ', wordEn: 'Snow', emoji: '❄️' },
    ],
  },

  // 14. Ξ ξ — Ξι
  {
    id: 'alpha-14',
    index: 14,
    upper: 'Ξ',
    lower: 'ξ',
    nameEl: 'Ξι',
    nameEn: 'Xi',
    phoneticHint: '"ks" as in box',
    audioPath: '/audio/el/letters/alpha-14.mp3',
    guideStrokes: [
      [
        { x: 0.22, y: 0.16 },
        { x: 0.78, y: 0.16 },
      ],
      [
        { x: 0.28, y: 0.5 },
        { x: 0.72, y: 0.5 },
      ],
      [
        { x: 0.22, y: 0.84 },
        { x: 0.78, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Ξυλόφωνο', wordEn: 'Xylophone', emoji: '🎶' },
      { wordEl: 'Ξύλο', wordEn: 'Wood', emoji: '🪵' },
      { wordEl: 'Ξυπνητήρι', wordEn: 'Alarm Clock', emoji: '⏰' },
    ],
    distractorWords: [
      { wordEl: 'Ελιά', wordEn: 'Olive Tree', emoji: '🫒', audioId: 'word_elia' },
      { wordEl: 'Σταφύλια', wordEn: 'Grapes', emoji: '🍇', audioId: 'word_stafylia' },
      { wordEl: 'Πέτρα', wordEn: 'Stone', emoji: '🪨', audioId: 'word_petra' },
    ],
    spotInWords: [
      { wordEl: 'ΕΞΙ', wordEn: 'Six', emoji: '6️⃣' },
      { wordEl: 'ΞΥΛΟ', wordEn: 'Wood', emoji: '🪵' },
      { wordEl: 'ΤΑΞΙΔΙ', wordEn: 'Journey', emoji: '⛵' },
    ],
  },

  // 15. Ο ο — Όμικρον
  {
    id: 'alpha-15',
    index: 15,
    upper: 'Ο',
    lower: 'ο',
    nameEl: 'Όμικρον',
    nameEn: 'Omicron',
    phoneticHint: '"oh" as in olive',
    audioPath: '/audio/el/letters/alpha-15.mp3',
    guideStrokes: [arcPoints(0.5, 0.5, 0.28, 0.34, -90, 270, 16)],
    targetWords: [
      { wordEl: 'Ομπρέλα', wordEn: 'Umbrella', emoji: '⛱️', audioId: 'word_omprela' },
      { wordEl: 'Οκτώ', wordEn: 'Eight', emoji: '8️⃣', audioId: 'word_okto' },
      { wordEl: 'Ουρανός', wordEn: 'Sky', emoji: '🌤️' },
    ],
    distractorWords: [
      { wordEl: 'Θάλασσα', wordEn: 'Sea', emoji: '🌊', audioId: 'word_thalassa' },
      { wordEl: 'Άλογο', wordEn: 'Horse', emoji: '🐴', audioId: 'word_alogo' },
      { wordEl: 'Χωριό', wordEn: 'Village', emoji: '🏘️', audioId: 'word_chorio' },
    ],
    spotInWords: [
      { wordEl: 'ΟΜΠΡΕΛΑ', wordEn: 'Umbrella', emoji: '⛱️' },
      { wordEl: 'ΑΛΟΓΟ', wordEn: 'Horse', emoji: '🐴' },
      { wordEl: 'ΜΗΛΟ', wordEn: 'Apple', emoji: '🍎' },
    ],
  },

  // 16. Π π — Πι
  {
    id: 'alpha-16',
    index: 16,
    upper: 'Π',
    lower: 'π',
    nameEl: 'Πι',
    nameEn: 'Pi',
    phoneticHint: '"p" as in apple',
    audioPath: '/audio/el/letters/alpha-16.mp3',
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
        { x: 0.2, y: 0.16 },
        { x: 0.8, y: 0.16 },
      ],
    ],
    targetWords: [
      { wordEl: 'Πεταλούδα', wordEn: 'Butterfly', emoji: '🦋', audioId: 'word_petalouda' },
      { wordEl: 'Πουλί', wordEn: 'Bird', emoji: '🐦', audioId: 'word_pouli' },
      { wordEl: 'Πορτοκάλι', wordEn: 'Orange', emoji: '🍊', audioId: 'word_portokali' },
    ],
    distractorWords: [
      { wordEl: 'Βροχή', wordEn: 'Rain', emoji: '🌧️', audioId: 'word_vrochi' },
      { wordEl: 'Λύκος', wordEn: 'Wolf', emoji: '🐺', audioId: 'word_lykos' },
      { wordEl: 'Τρίγωνο', wordEn: 'Triangle', emoji: '🔺', audioId: 'word_trigono' },
    ],
    spotInWords: [
      { wordEl: 'ΠΟΥΛΙ', wordEn: 'Bird', emoji: '🐦' },
      { wordEl: 'ΣΠΙΤΙ', wordEn: 'House', emoji: '🏠' },
      { wordEl: 'ΚΗΠΟΣ', wordEn: 'Garden', emoji: '🌻' },
    ],
  },

  // 17. Ρ ρ — Ρω
  {
    id: 'alpha-17',
    index: 17,
    upper: 'Ρ',
    lower: 'ρ',
    nameEl: 'Ρω',
    nameEn: 'Rho',
    phoneticHint: 'rolled "r" as in rain',
    audioPath: '/audio/el/letters/alpha-17.mp3',
    guideStrokes: [
      [
        { x: 0.28, y: 0.16 },
        { x: 0.28, y: 0.84 },
      ],
      [
        { x: 0.28, y: 0.16 },
        ...arcPoints(0.52, 0.35, 0.22, 0.19, -90, 90, 10),
        { x: 0.28, y: 0.54 },
      ],
    ],
    targetWords: [
      { wordEl: 'Ρολόι', wordEn: 'Clock', emoji: '🕰️' },
      { wordEl: 'Ρομπότ', wordEn: 'Robot', emoji: '🤖' },
      { wordEl: 'Ροδάκινο', wordEn: 'Peach', emoji: '🍑' },
    ],
    distractorWords: [
      { wordEl: 'Πήγασος', wordEn: 'Pegasus', emoji: '🦄', audioId: 'word_pigasos' },
      { wordEl: 'Βιβλίο', wordEn: 'Book', emoji: '📖', audioId: 'word_vivlio' },
      { wordEl: 'Κύκλος', wordEn: 'Circle', emoji: '⭕', audioId: 'word_kyklos' },
    ],
    spotInWords: [
      { wordEl: 'ΝΕΡΟ', wordEn: 'Water', emoji: '💧' },
      { wordEl: 'ΨΑΡΙ', wordEn: 'Fish', emoji: '🐟' },
      { wordEl: 'ΑΣΤΕΡΙ', wordEn: 'Star', emoji: '⭐' },
    ],
  },

  // 18. Σ σ/ς — Σίγμα
  {
    id: 'alpha-18',
    index: 18,
    upper: 'Σ',
    lower: 'σ',
    nameEl: 'Σίγμα',
    nameEn: 'Sigma',
    phoneticHint: '"s" as in sun',
    audioPath: '/audio/el/letters/alpha-18.mp3',
    guideStrokes: [
      [
        { x: 0.76, y: 0.16 },
        { x: 0.22, y: 0.16 },
        { x: 0.56, y: 0.5 },
        { x: 0.22, y: 0.84 },
        { x: 0.76, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Σπίτι', wordEn: 'House', emoji: '🏠', audioId: 'word_spiti' },
      { wordEl: 'Σκύλος', wordEn: 'Dog', emoji: '🐶', audioId: 'word_skilos' },
      { wordEl: 'Σύννεφο', wordEn: 'Cloud', emoji: '☁️', audioId: 'word_synnefo' },
    ],
    distractorWords: [
      { wordEl: 'Κουκουβάγια', wordEn: 'Owl', emoji: '🦉', audioId: 'word_koukouvagia' },
      { wordEl: 'Μήλο', wordEn: 'Apple', emoji: '🍎', audioId: 'word_milo' },
      { wordEl: 'Φεγγάρι', wordEn: 'Moon', emoji: '🌙', audioId: 'word_feggari' },
    ],
    spotInWords: [
      { wordEl: 'ΣΠΙΤΙ', wordEn: 'House', emoji: '🏠' },
      { wordEl: 'ΗΛΙΟΣ', wordEn: 'Sun', emoji: '☀️' },
      { wordEl: 'ΑΣΤΕΡΙ', wordEn: 'Star', emoji: '⭐' },
    ],
  },

  // 19. Τ τ — Ταυ
  {
    id: 'alpha-19',
    index: 19,
    upper: 'Τ',
    lower: 'τ',
    nameEl: 'Ταυ',
    nameEn: 'Tau',
    phoneticHint: '"t" as in star',
    audioPath: '/audio/el/letters/alpha-19.mp3',
    guideStrokes: [
      [
        { x: 0.2, y: 0.16 },
        { x: 0.8, y: 0.16 },
      ],
      [
        { x: 0.5, y: 0.16 },
        { x: 0.5, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Τραπέζι', wordEn: 'Table', emoji: '🍽️', audioId: 'word_trapezi' },
      { wordEl: 'Τυρί', wordEn: 'Cheese', emoji: '🧀', audioId: 'word_tyri' },
      { wordEl: 'Τρίγωνο', wordEn: 'Triangle', emoji: '🔺', audioId: 'word_trigono' },
    ],
    distractorWords: [
      { wordEl: 'Ποντίκι', wordEn: 'Mouse', emoji: '🐭', audioId: 'word_pontiki' },
      { wordEl: 'Γάτα', wordEn: 'Cat', emoji: '🐱', audioId: 'word_gata' },
      { wordEl: 'Λουλούδι', wordEn: 'Flower', emoji: '🌸', audioId: 'word_louloudi' },
    ],
    spotInWords: [
      { wordEl: 'ΤΥΡΙ', wordEn: 'Cheese', emoji: '🧀' },
      { wordEl: 'ΓΑΤΑ', wordEn: 'Cat', emoji: '🐱' },
      { wordEl: 'ΠΕΤΡΑ', wordEn: 'Stone', emoji: '🪨' },
    ],
  },

  // 20. Υ υ — Ύψιλον
  {
    id: 'alpha-20',
    index: 20,
    upper: 'Υ',
    lower: 'υ',
    nameEl: 'Ύψιλον',
    nameEn: 'Upsilon',
    phoneticHint: '"ee" as in tree',
    audioPath: '/audio/el/letters/alpha-20.mp3',
    guideStrokes: [
      [
        { x: 0.22, y: 0.16 },
        { x: 0.5, y: 0.5 },
      ],
      [
        { x: 0.78, y: 0.16 },
        { x: 0.5, y: 0.5 },
      ],
      [
        { x: 0.5, y: 0.5 },
        { x: 0.5, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Υπολογιστής', wordEn: 'Computer', emoji: '💻', audioId: 'word_ypologistis' },
      { wordEl: 'Υδρόγειος', wordEn: 'Globe', emoji: '🌍' },
      { wordEl: 'Ύπνος', wordEn: 'Sleep', emoji: '😴' },
    ],
    distractorWords: [
      { wordEl: 'Οκτώ', wordEn: 'Eight', emoji: '8️⃣', audioId: 'word_okto' },
      { wordEl: 'Άνεμος', wordEn: 'Wind', emoji: '💨', audioId: 'word_anemos' },
      { wordEl: 'Κατσίκα', wordEn: 'Goat', emoji: '🐐', audioId: 'word_katsika' },
    ],
    spotInWords: [
      { wordEl: 'ΤΥΡΙ', wordEn: 'Cheese', emoji: '🧀' },
      { wordEl: 'ΣΚΥΛΟΣ', wordEn: 'Dog', emoji: '🐶' },
      { wordEl: 'ΛΥΚΟΣ', wordEn: 'Wolf', emoji: '🐺' },
    ],
  },

  // 21. Φ φ — Φι
  {
    id: 'alpha-21',
    index: 21,
    upper: 'Φ',
    lower: 'φ',
    nameEl: 'Φι',
    nameEn: 'Phi',
    phoneticHint: '"f" as in fish',
    audioPath: '/audio/el/letters/alpha-21.mp3',
    guideStrokes: [
      [
        { x: 0.5, y: 0.14 },
        { x: 0.5, y: 0.86 },
      ],
      arcPoints(0.5, 0.5, 0.26, 0.22, -90, 270, 16),
    ],
    targetWords: [
      { wordEl: 'Φεγγάρι', wordEn: 'Moon', emoji: '🌙', audioId: 'word_feggari' },
      { wordEl: 'Φάλαινα', wordEn: 'Whale', emoji: '🐋' },
      { wordEl: 'Φράουλα', wordEn: 'Strawberry', emoji: '🍓' },
    ],
    distractorWords: [
      { wordEl: 'Ήλιος', wordEn: 'Sun', emoji: '☀️', audioId: 'word_ilios' },
      { wordEl: 'Πεταλούδα', wordEn: 'Butterfly', emoji: '🦋', audioId: 'word_petalouda' },
      { wordEl: 'Δέντρο', wordEn: 'Tree', emoji: '🌳', audioId: 'word_dentro' },
    ],
    spotInWords: [
      { wordEl: 'ΦΕΓΓΑΡΙ', wordEn: 'Moon', emoji: '🌙' },
      { wordEl: 'ΔΕΛΦΙΝΙ', wordEn: 'Dolphin', emoji: '🐬' },
      { wordEl: 'ΣΥΝΝΕΦΟ', wordEn: 'Cloud', emoji: '☁️' },
    ],
  },

  // 22. Χ χ — Χι
  {
    id: 'alpha-22',
    index: 22,
    upper: 'Χ',
    lower: 'χ',
    nameEl: 'Χι',
    nameEn: 'Chi',
    phoneticHint: '"h" as in hello',
    audioPath: '/audio/el/letters/alpha-22.mp3',
    guideStrokes: [
      [
        { x: 0.22, y: 0.16 },
        { x: 0.78, y: 0.84 },
      ],
      [
        { x: 0.78, y: 0.16 },
        { x: 0.22, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Χελώνα', wordEn: 'Tortoise', emoji: '🐢', audioId: 'word_chelona' },
      { wordEl: 'Χιόνι', wordEn: 'Snow', emoji: '❄️', audioId: 'word_chioni' },
      { wordEl: 'Χωριό', wordEn: 'Village', emoji: '🏘️', audioId: 'word_chorio' },
    ],
    distractorWords: [
      { wordEl: 'Λαγός', wordEn: 'Hare', emoji: '🐇', audioId: 'word_lagos' },
      { wordEl: 'Κοράκι', wordEn: 'Crow', emoji: '🐦‍⬛', audioId: 'word_koraki' },
      { wordEl: 'Αμφορέας', wordEn: 'Amphora', emoji: '🏺', audioId: 'word_amforeas' },
    ],
    spotInWords: [
      { wordEl: 'ΧΕΛΩΝΑ', wordEn: 'Tortoise', emoji: '🐢' },
      { wordEl: 'ΧΙΟΝΙ', wordEn: 'Snow', emoji: '❄️' },
      { wordEl: 'ΒΡΟΧΗ', wordEn: 'Rain', emoji: '🌧️' },
    ],
  },

  // 23. Ψ ψ — Ψι
  {
    id: 'alpha-23',
    index: 23,
    upper: 'Ψ',
    lower: 'ψ',
    nameEl: 'Ψι',
    nameEn: 'Psi',
    phoneticHint: '"ps" as in lips',
    audioPath: '/audio/el/letters/alpha-23.mp3',
    guideStrokes: [
      [
        { x: 0.5, y: 0.16 },
        { x: 0.5, y: 0.84 },
      ],
      [
        { x: 0.22, y: 0.22 },
        ...arcPoints(0.5, 0.42, 0.28, 0.2, 180, 0, 10),
        { x: 0.78, y: 0.22 },
      ],
    ],
    targetWords: [
      { wordEl: 'Ψάρι', wordEn: 'Fish', emoji: '🐟', audioId: 'word_psari' },
      { wordEl: 'Ψωμί', wordEn: 'Bread', emoji: '🍞', audioId: 'word_psomi' },
      { wordEl: 'Ψαλίδι', wordEn: 'Scissors', emoji: '✂️' },
    ],
    distractorWords: [
      { wordEl: 'Παραλία', wordEn: 'Beach', emoji: '🏖️', audioId: 'word_paralia' },
      { wordEl: 'Στάμνα', wordEn: 'Pitcher', emoji: '🏺', audioId: 'word_stamna' },
      { wordEl: 'Μυρμήγκι', wordEn: 'Ant', emoji: '🐜', audioId: 'word_myrmigki' },
    ],
    spotInWords: [
      { wordEl: 'ΨΑΡΙ', wordEn: 'Fish', emoji: '🐟' },
      { wordEl: 'ΨΩΜΙ', wordEn: 'Bread', emoji: '🍞' },
      { wordEl: 'ΨΑΛΙΔΙ', wordEn: 'Scissors', emoji: '✂️' },
    ],
  },

  // 24. Ω ω — Ωμέγα
  {
    id: 'alpha-24',
    index: 24,
    upper: 'Ω',
    lower: 'ω',
    nameEl: 'Ωμέγα',
    nameEn: 'Omega',
    phoneticHint: '"oh" as in ocean',
    audioPath: '/audio/el/letters/alpha-24.mp3',
    guideStrokes: [
      [
        { x: 0.18, y: 0.84 },
        { x: 0.36, y: 0.84 },
        ...arcPoints(0.5, 0.48, 0.28, 0.32, 128, 412, 12),
        { x: 0.64, y: 0.84 },
        { x: 0.82, y: 0.84 },
      ],
    ],
    targetWords: [
      { wordEl: 'Ωκεανός', wordEn: 'Ocean', emoji: '🌊' },
      { wordEl: 'Ώρα', wordEn: 'Time', emoji: '⏰' },
      { wordEl: 'Ωδείο', wordEn: 'Music School', emoji: '🎵' },
    ],
    distractorWords: [
      { wordEl: 'Ομπρέλα', wordEn: 'Umbrella', emoji: '⛱️', audioId: 'word_omprela' },
      { wordEl: 'Χελώνα', wordEn: 'Tortoise', emoji: '🐢', audioId: 'word_chelona' },
      { wordEl: 'Καμπάνα', wordEn: 'Bell', emoji: '🔔', audioId: 'word_kambana' },
    ],
    spotInWords: [
      { wordEl: 'ΧΕΛΩΝΑ', wordEn: 'Tortoise', emoji: '🐢' },
      { wordEl: 'ΨΩΜΙ', wordEn: 'Bread', emoji: '🍞' },
      { wordEl: 'ΧΩΡΙΟ', wordEn: 'Village', emoji: '🏘️' },
    ],
  },
];

const LETTER_BY_ID = new Map<string, GreekLetterCurriculum>(
  GREEK_ALPHABET_CURRICULUM.map((letter) => [letter.id, letter]),
);

export function getGreekLetterById(id: string): GreekLetterCurriculum | undefined {
  return LETTER_BY_ID.get(id);
}
