import { arcPoints, type GreekLetterCurriculum } from './types';
import { voiceAudioPath } from '../audio/voices';

export const LETTERS_IOTA_PI: GreekLetterCurriculum[] = [
  // 9. Ι ι — Ιώτα
  {
    id: 'alpha-09',
    index: 9,
    upper: 'Ι',
    lower: 'ι',
    nameEl: 'Ιώτα',
    nameEn: 'Iota',
    phoneticHint: '"ee" as in ski',
    audioPath: voiceAudioPath('letter-sounds/alpha-09.mp3'),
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
      { wordEl: 'σπιτι', wordEn: 'House', emoji: '🏠' },
      { wordEl: 'ψαρι', wordEn: 'Fish', emoji: '🐟' },
      { wordEl: 'πουλι', wordEn: 'Bird', emoji: '🐦' },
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
    audioPath: voiceAudioPath('letter-sounds/alpha-10.mp3'),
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
      { wordEl: 'καραβι', wordEn: 'Ship', emoji: '⛵' },
      { wordEl: 'σκυλος', wordEn: 'Dog', emoji: '🐶' },
      { wordEl: 'καστρο', wordEn: 'Sandcastle', emoji: '🏰' },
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
    audioPath: voiceAudioPath('letter-sounds/alpha-11.mp3'),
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
      { wordEl: 'λιονταρι', wordEn: 'Lion', emoji: '🦁' },
      { wordEl: 'γαλα', wordEn: 'Milk', emoji: '🥛' },
      { wordEl: 'μηλο', wordEn: 'Apple', emoji: '🍎' },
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
    audioPath: voiceAudioPath('letter-sounds/alpha-12.mp3'),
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
      { wordEl: 'μαμα', wordEn: 'Mum', emoji: '👩' },
      { wordEl: 'αμμος', wordEn: 'Sand', emoji: '🏝️' },
      { wordEl: 'ψωμι', wordEn: 'Bread', emoji: '🍞' },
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
    audioPath: voiceAudioPath('letter-sounds/alpha-13.mp3'),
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
      { wordEl: 'νερο', wordEn: 'Water', emoji: '💧' },
      { wordEl: 'βουνο', wordEn: 'Mountain', emoji: '⛰️' },
      { wordEl: 'χιονι', wordEn: 'Snow', emoji: '❄️' },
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
    audioPath: voiceAudioPath('letter-sounds/alpha-14.mp3'),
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
      { wordEl: 'εξι', wordEn: 'Six', emoji: '6️⃣' },
      { wordEl: 'ξυλο', wordEn: 'Wood', emoji: '🪵' },
      { wordEl: 'ταξιδι', wordEn: 'Journey', emoji: '⛵' },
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
    audioPath: voiceAudioPath('letter-sounds/alpha-15.mp3'),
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
      { wordEl: 'ομπρελα', wordEn: 'Umbrella', emoji: '⛱️' },
      { wordEl: 'αλογο', wordEn: 'Horse', emoji: '🐴' },
      { wordEl: 'μηλο', wordEn: 'Apple', emoji: '🍎' },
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
    audioPath: voiceAudioPath('letter-sounds/alpha-16.mp3'),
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
      { wordEl: 'πουλι', wordEn: 'Bird', emoji: '🐦' },
      { wordEl: 'σπιτι', wordEn: 'House', emoji: '🏠' },
      { wordEl: 'κηπος', wordEn: 'Garden', emoji: '🌻' },
    ],
  },
];
