const TONOS_MAP: Record<string, string> = {
  α: 'ά',
  ε: 'έ',
  η: 'ή',
  ι: 'ί',
  ο: 'ό',
  υ: 'ύ',
  ω: 'ώ',
};

const COMBINING_ACUTE = '\u0301';

/**
 * Returns true if the single lowercase Greek character is a vowel (α, ε, η, ι, ο, υ, ω).
 */
export function isGreekVowel(letter: string): boolean {
  return letter in TONOS_MAP;
}

/**
 * Applies a Greek tonos (acute accent) to a lowercase Greek vowel.
 * Non-vowels or already-accented characters are returned unchanged.
 */
export function applyGreekTonos(letter: string): string {
  return TONOS_MAP[letter] ?? letter;
}

/**
 * Finds the 0-based index (in normalized Greek letters) of the vowel that carries
 * the tonos (stress accent) in `wordEl`.
 * Returns `null` for monosyllabic or unaccented words (e.g. "μπλε", "ροζ", "γκρι").
 */
export function getTonosTargetIndex(wordEl: string): number | null {
  let normalizedIdx = 0;
  for (const ch of Array.from(wordEl)) {
    const nfd = ch.normalize('NFD');
    const hasTonos = nfd.includes(COMBINING_ACUTE);
    const base = nfd
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^α-ως]/g, '');
    if (!base) continue;
    if (hasTonos) {
      return normalizedIdx;
    }
    normalizedIdx += base.length;
  }
  return null;
}
