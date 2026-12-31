import type { GreekAudioId } from '../../greekAudioCatalog';

export interface DigraphExampleWord {
  wordEl: string;
  wordEn: string;
  emoji: string;
  audioId?: GreekAudioId;
}

export interface GreekDigraphEntry {
  id: string;
  digraph: string;
  category: 'vowel' | 'consonant';
  soundEl: string;
  soundEn: string;
  isFriendOfI?: boolean;
  exampleWords: DigraphExampleWord[];
}

export const FRIENDS_OF_I_LETTERS = ['ι', 'η', 'υ', 'ει', 'οι'] as const;

/**
 * Core Modern Greek digraphs (Δίψηφα Φωνήεντα & Δίψηφα Σύμφωνα) taught in late Year 1 & Year 2.
 * All example words reference verified pre-recorded MP3 entries in GREEK_AUDIO_CATALOG (zero TTS).
 */
export const GREEK_DIGRAPHS: readonly GreekDigraphEntry[] = [
  // Vowel Digraphs (Δίψηφα Φωνήεντα)
  {
    id: 'digraph-ou',
    digraph: 'ου',
    category: 'vowel',
    soundEl: 'Ακούγεται /ου/ όπως «αλεπού»',
    soundEn: '"oo" as in moon',
    exampleWords: [
      { wordEl: 'αλεπού', wordEn: 'Fox', emoji: '🦊', audioId: 'word_alepou' },
      { wordEl: 'κουκουβάγια', wordEn: 'Owl', emoji: '🦉', audioId: 'word_koukouvagia' },
      { wordEl: 'λουλούδι', wordEn: 'Flower', emoji: '🌸', audioId: 'word_louloudi' },
    ],
  },
  {
    id: 'digraph-ai',
    digraph: 'αι',
    category: 'vowel',
    soundEl: 'Ακούγεται /ε/ όπως «παιδί» και «καλοκαίρι»',
    soundEn: '"eh" as in pet',
    exampleWords: [
      { wordEl: 'παιδί', wordEn: 'Child', emoji: '🧒' },
      { wordEl: 'καλοκαίρι', wordEn: 'Summer', emoji: '☀️' },
    ],
  },
  {
    id: 'digraph-ei',
    digraph: 'ει',
    category: 'vowel',
    soundEl: 'Ακούγεται /ι/ — μέλος της παρέας του ι!',
    soundEn: '"ee" as in see (Friend of /i/)',
    isFriendOfI: true,
    exampleWords: [
      { wordEl: 'γραφείο', wordEn: 'Desk', emoji: '🪑', audioId: 'word_grafeio' },
      { wordEl: 'γεια σου', wordEn: 'Hello', emoji: '👋', audioId: 'word_yia_sou' },
    ],
  },
  {
    id: 'digraph-oi',
    digraph: 'οι',
    category: 'vowel',
    soundEl: 'Ακούγεται /ι/ — μέλος της παρέας του ι!',
    soundEn: '"ee" as in see (Friend of /i/)',
    isFriendOfI: true,
    exampleWords: [
      { wordEl: 'οικογένεια', wordEn: 'Family', emoji: '👨‍👩‍👧' },
      { wordEl: 'φίλοι', wordEn: 'Friends', emoji: '🤝' },
    ],
  },
  {
    id: 'digraph-av',
    digraph: 'αυ',
    category: 'vowel',
    soundEl: 'Ακούγεται /αβ/ ή /αφ/ όπως «μαύρο»',
    soundEn: '"av" or "af" as in black',
    exampleWords: [
      { wordEl: 'μαύρο', wordEn: 'Black', emoji: '⬛', audioId: 'word_mavro' },
    ],
  },
  {
    id: 'digraph-ev',
    digraph: 'ευ',
    category: 'vowel',
    soundEl: 'Ακούγεται /εβ/ ή /εφ/ όπως «ευχαριστώ»',
    soundEn: '"ev" or "ef" as in thank you',
    exampleWords: [
      { wordEl: 'ευχαριστώ', wordEn: 'Thank You', emoji: '💛', audioId: 'word_efcharisto' },
    ],
  },

  // Consonant Digraphs (Δίψηφα Σύμφωνα)
  {
    id: 'digraph-mp',
    digraph: 'μπ',
    category: 'consonant',
    soundEl: 'Ακούγεται /b/ όπως «μπλε» και «μπαμπάς»',
    soundEn: '"b" as in blue',
    exampleWords: [
      { wordEl: 'μπλε', wordEn: 'Blue', emoji: '🔵', audioId: 'word_mple' },
      { wordEl: 'μπαμπάς', wordEn: 'Dad', emoji: '👨', audioId: 'word_bampas' },
      { wordEl: 'ομπρέλα', wordEn: 'Umbrella', emoji: '☂️', audioId: 'word_omprela' },
    ],
  },
  {
    id: 'digraph-nt',
    digraph: 'ντ',
    category: 'consonant',
    soundEl: 'Ακούγεται /d/ όπως «ντουλάπα» και «δέντρο»',
    soundEn: '"d" / "nd" as in tree',
    exampleWords: [
      { wordEl: 'ντουλάπα', wordEn: 'Wardrobe', emoji: '🚪', audioId: 'word_ntoulapa' },
      { wordEl: 'δέντρο', wordEn: 'Tree', emoji: '🌳', audioId: 'word_dentro' },
      { wordEl: 'ποντίκι', wordEn: 'Mouse', emoji: '🐭', audioId: 'word_pontiki' },
    ],
  },
  {
    id: 'digraph-gk',
    digraph: 'γκ',
    category: 'consonant',
    soundEl: 'Ακούγεται /g/ όπως «γκρι» και «μυρμήγκι»',
    soundEn: '"g" as in grey',
    exampleWords: [
      { wordEl: 'γκρι', wordEn: 'Grey', emoji: '🪨', audioId: 'word_gkri' },
      { wordEl: 'μυρμήγκι', wordEn: 'Ant', emoji: '🐜', audioId: 'word_myrmigki' },
    ],
  },
  {
    id: 'digraph-ts',
    digraph: 'τσ',
    category: 'consonant',
    soundEl: 'Ακούγεται /ts/ όπως «κατσίκα»',
    soundEn: '"ts" as in cats',
    exampleWords: [
      { wordEl: 'κατσίκα', wordEn: 'Goat', emoji: '🐐', audioId: 'word_katsika' },
    ],
  },
  {
    id: 'digraph-tz',
    digraph: 'τζ',
    category: 'consonant',
    soundEl: 'Ακούγεται /dz/ όπως «τζίτζικας»',
    soundEn: '"dz" as in adds',
    exampleWords: [
      { wordEl: 'τζίτζικας', wordEn: 'Grasshopper', emoji: '🦗', audioId: 'word_tzitzikas' },
    ],
  },
];

/**
 * Splits a Greek word into segments, marking occurrences of the target digraph
 * (ignoring Greek accents) so UI cards can highlight the two-letter team.
 */
export function splitWordByDigraph(
  wordEl: string,
  digraph: string,
): Array<{ text: string; isMatch: boolean }> {
  const chars = Array.from(wordEl);
  const strip = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const target = strip(digraph);
  const targetLen = target.length;
  if (targetLen === 0) return [{ text: wordEl, isMatch: false }];

  const result: Array<{ text: string; isMatch: boolean }> = [];
  let i = 0;
  let buffer = '';

  while (i < chars.length) {
    const slice = chars.slice(i, i + targetLen).join('');
    if (slice.length === targetLen && strip(slice) === target) {
      if (buffer) {
        result.push({ text: buffer, isMatch: false });
        buffer = '';
      }
      result.push({ text: slice, isMatch: true });
      i += targetLen;
    } else {
      buffer += chars[i];
      i += 1;
    }
  }
  if (buffer) {
    result.push({ text: buffer, isMatch: false });
  }
  return result;
}
