import type { GreekLetterCurriculum } from './data/alphabet/types';
import { LETTERS_ALPHA_THETA } from './data/alphabet/lettersAlphaTheta';
import { LETTERS_IOTA_PI } from './data/alphabet/lettersIotaPi';
import { LETTERS_RHO_OMEGA } from './data/alphabet/lettersRhoOmega';
import type { ClassLevelRelease } from './types';

export {
  FRIENDS_OF_I_LETTERS,
  GREEK_DIGRAPHS,
  splitWordByDigraph,
  type DigraphExampleWord,
  type GreekDigraphEntry,
} from './data/alphabet/greekDigraphs';
export {
  FINAL_SIGMA_STROKES,
  getTracingSpecForRep,
  LOWERCASE_LETTER_STROKES,
  type ActiveTracingSpec,
} from './data/alphabet/lowercaseStrokes';
export type {
  AlphabetWordCard,
  GreekLetterCurriculum,
  SpotInWordEntry,
  StrokePoint,
} from './data/alphabet/types';

export const GREEK_ALPHABET_CURRICULUM: GreekLetterCurriculum[] = [
  ...LETTERS_ALPHA_THETA,
  ...LETTERS_IOTA_PI,
  ...LETTERS_RHO_OMEGA,
];

/**
 * Standard Greek primary syllable-building teaching order (Α' Δημοτικού):
 * introduces high-frequency consonants & vowels first (α, π, τ, ο, ε, σ/ς, λ, ν, ι, μ, κ, ρ)
 * so children can blend real words within the first few weeks.
 */
export const GREEK_PHONETIC_TEACHING_ORDER: readonly string[] = [
  'alpha-01', // Α α
  'alpha-16', // Π π
  'alpha-19', // Τ τ
  'alpha-15', // Ο ο
  'alpha-05', // Ε ε
  'alpha-18', // Σ σ ς
  'alpha-11', // Λ λ
  'alpha-13', // Ν ν
  'alpha-09', // Ι ι
  'alpha-12', // Μ μ
  'alpha-10', // Κ κ
  'alpha-17', // Ρ ρ
  'alpha-07', // Η η
  'alpha-04', // Δ δ
  'alpha-03', // Γ γ
  'alpha-02', // Β β
  'alpha-21', // Φ φ
  'alpha-08', // Θ θ
  'alpha-22', // Χ χ
  'alpha-20', // Υ υ
  'alpha-24', // Ω ω
  'alpha-06', // Ζ ζ
  'alpha-14', // Ξ ξ
  'alpha-23', // Ψ ψ
] as const;

const PHONETIC_RANK = new Map<string, number>(
  GREEK_PHONETIC_TEACHING_ORDER.map((id, idx) => [id, idx]),
);

const LETTER_BY_ID = new Map<string, GreekLetterCurriculum>(
  GREEK_ALPHABET_CURRICULUM.map((letter) => [letter.id, letter]),
);

export function getGreekLetterById(id: string): GreekLetterCurriculum | undefined {
  return LETTER_BY_ID.get(id);
}

function getPhoneticRank(id: string): number {
  return PHONETIC_RANK.get(id) ?? 999;
}

function parseReleaseTime(iso: string | null | undefined): number {
  if (!iso) return 0;
  const ms = new Date(iso).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Returns the 24 Greek letters in pedagogical order:
 * - Family / self-paced accounts: standard Greek phonetic/syllable-building order.
 * - School-linked accounts: teacher's release order first (earliest released week first,
 *   followed by upcoming scheduled releases, then unreleased letters in phonetic order).
 */
export function getOrderedAlphabetCurriculum(params: {
  isSchoolLinked: boolean;
  releases?: Record<string, ClassLevelRelease>;
  now?: Date;
}): GreekLetterCurriculum[] {
  const { isSchoolLinked, releases, now = new Date() } = params;
  const base = [...GREEK_ALPHABET_CURRICULUM];

  if (!isSchoolLinked || !releases) {
    return base.sort((a, b) => getPhoneticRank(a.id) - getPhoneticRank(b.id));
  }

  const nowMs = now.getTime();
  const bucketOf = (id: string): number => {
    const rel = releases[id];
    if (!rel || rel.status === 'locked') return 2;
    if (!rel.releaseAt) return 0;
    const ms = new Date(rel.releaseAt).getTime();
    if (Number.isNaN(ms)) return 2;
    return ms <= nowMs ? 0 : 1;
  };

  return base.sort((a, b) => {
    const bucketDiff = bucketOf(a.id) - bucketOf(b.id);
    if (bucketDiff !== 0) return bucketDiff;
    if (bucketOf(a.id) < 2) {
      const timeDiff =
        parseReleaseTime(releases[a.id]?.releaseAt) -
        parseReleaseTime(releases[b.id]?.releaseAt);
      if (timeDiff !== 0) return timeDiff;
    }
    return getPhoneticRank(a.id) - getPhoneticRank(b.id);
  });
}
