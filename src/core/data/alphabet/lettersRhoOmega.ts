import { arcPoints, type GreekLetterCurriculum } from './types';
import { voiceAudioPath } from '../audio/voices';

export const LETTERS_RHO_OMEGA: GreekLetterCurriculum[] = [
  // 17. Ρ ρ — Ρω
  {
    id: 'alpha-17',
    index: 17,
    upper: 'Ρ',
    lower: 'ρ',
    nameEl: 'Ρω',
    nameEn: 'Rho',
    phoneticHint: 'rolled "r" as in rain',
    audioPath: voiceAudioPath('letter-sounds/alpha-17.mp3'),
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
      { wordEl: 'νερο', wordEn: 'Water', emoji: '💧' },
      { wordEl: 'ψαρι', wordEn: 'Fish', emoji: '🐟' },
      { wordEl: 'αστερι', wordEn: 'Star', emoji: '⭐' },
    ],
  },

  // 18. Σ σ/ς — Σίγμα
  {
    id: 'alpha-18',
    index: 18,
    upper: 'Σ',
    lower: 'σ',
    finalLower: 'ς',
    nameEl: 'Σίγμα',
    nameEn: 'Sigma',
    phoneticHint: '"s" as in sun',
    teachingNoteEl:
      'Το σίγμα με τα τρία ρουχαλάκια: Σ κεφαλαίο, σ στην αρχή ή στη μέση, και τελικό ς πάντα στο τέλος της λέξης!',
    teachingNoteEn:
      'Sigma has 3 outfits: capital Σ, medial σ (start/middle), and final ς (always at the end of a word)!',
    audioPath: voiceAudioPath('letter-sounds/alpha-18.mp3'),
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
      { wordEl: 'σπιτι', wordEn: 'House', emoji: '🏠' },
      { wordEl: 'ηλιος', wordEn: 'Sun', emoji: '☀️' },
      { wordEl: 'αστερι', wordEn: 'Star', emoji: '⭐' },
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
    audioPath: voiceAudioPath('letter-sounds/alpha-19.mp3'),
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
      { wordEl: 'τυρι', wordEn: 'Cheese', emoji: '🧀' },
      { wordEl: 'γατα', wordEn: 'Cat', emoji: '🐱' },
      { wordEl: 'πετρα', wordEn: 'Stone', emoji: '🪨' },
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
    audioPath: voiceAudioPath('letter-sounds/alpha-20.mp3'),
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
      { wordEl: 'τυρι', wordEn: 'Cheese', emoji: '🧀' },
      { wordEl: 'σκυλος', wordEn: 'Dog', emoji: '🐶' },
      { wordEl: 'λυκος', wordEn: 'Wolf', emoji: '🐺' },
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
    audioPath: voiceAudioPath('letter-sounds/alpha-21.mp3'),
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
      { wordEl: 'φεγγαρι', wordEn: 'Moon', emoji: '🌙' },
      { wordEl: 'δελφινι', wordEn: 'Dolphin', emoji: '🐬' },
      { wordEl: 'συννεφο', wordEn: 'Cloud', emoji: '☁️' },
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
    audioPath: voiceAudioPath('letter-sounds/alpha-22.mp3'),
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
      { wordEl: 'χελωνα', wordEn: 'Tortoise', emoji: '🐢' },
      { wordEl: 'χιονι', wordEn: 'Snow', emoji: '❄️' },
      { wordEl: 'βροχη', wordEn: 'Rain', emoji: '🌧️' },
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
    audioPath: voiceAudioPath('letter-sounds/alpha-23.mp3'),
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
      { wordEl: 'ψαρι', wordEn: 'Fish', emoji: '🐟' },
      { wordEl: 'ψωμι', wordEn: 'Bread', emoji: '🍞' },
      { wordEl: 'ψαλιδι', wordEn: 'Scissors', emoji: '✂️' },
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
    audioPath: voiceAudioPath('letter-sounds/alpha-24.mp3'),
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
      { wordEl: 'χελωνα', wordEn: 'Tortoise', emoji: '🐢' },
      { wordEl: 'ψωμι', wordEn: 'Bread', emoji: '🍞' },
      { wordEl: 'χωριο', wordEn: 'Village', emoji: '🏘️' },
    ],
  },
];
