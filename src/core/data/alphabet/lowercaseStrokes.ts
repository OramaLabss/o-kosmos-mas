import { arcPoints, type GreekLetterCurriculum, type StrokePoint } from './types';

/**
 * Normalized 0..1 lowercase stroke templates for all 24 Greek letters (α–ω)
 * plus final sigma (ς), aligned to the canvas midline (y = 0.50) and baseline (y = 0.84).
 */
export const LOWERCASE_LETTER_STROKES: Record<string, StrokePoint[][]> = {
  // α
  'alpha-01': [
    [
      ...arcPoints(0.48, 0.67, 0.2, 0.17, -45, 315, 14),
      { x: 0.72, y: 0.84 },
    ],
  ],
  // β
  'alpha-02': [
    [
      { x: 0.34, y: 0.92 },
      { x: 0.34, y: 0.24 },
      ...arcPoints(0.48, 0.38, 0.16, 0.14, -140, 90, 10),
      ...arcPoints(0.5, 0.68, 0.18, 0.16, -90, 130, 10),
    ],
  ],
  // γ
  'alpha-03': [
    [
      { x: 0.3, y: 0.52 },
      { x: 0.52, y: 0.84 },
      { x: 0.52, y: 0.94 },
    ],
    [
      { x: 0.7, y: 0.52 },
      { x: 0.52, y: 0.84 },
    ],
  ],
  // δ
  'alpha-04': [
    [
      { x: 0.66, y: 0.24 },
      { x: 0.44, y: 0.24 },
      { x: 0.42, y: 0.38 },
      { x: 0.58, y: 0.52 },
      ...arcPoints(0.5, 0.68, 0.18, 0.16, -45, 290, 12),
    ],
  ],
  // ε
  'alpha-05': [
    [
      ...arcPoints(0.52, 0.58, 0.16, 0.1, -30, 210, 8),
      ...arcPoints(0.52, 0.74, 0.18, 0.1, -150, 35, 8),
    ],
  ],
  // ζ
  'alpha-06': [
    [
      { x: 0.38, y: 0.24 },
      { x: 0.66, y: 0.24 },
      { x: 0.36, y: 0.68 },
      { x: 0.58, y: 0.8 },
      { x: 0.54, y: 0.94 },
    ],
  ],
  // η
  'alpha-07': [
    [
      { x: 0.34, y: 0.5 },
      { x: 0.34, y: 0.84 },
    ],
    [
      { x: 0.34, y: 0.58 },
      ...arcPoints(0.5, 0.58, 0.16, 0.08, 180, 0, 6),
      { x: 0.66, y: 0.94 },
    ],
  ],
  // θ
  'alpha-08': [
    [...arcPoints(0.5, 0.54, 0.18, 0.3, -90, 270, 16)],
    [
      { x: 0.32, y: 0.54 },
      { x: 0.68, y: 0.54 },
    ],
  ],
  // ι
  'alpha-09': [
    [
      { x: 0.5, y: 0.5 },
      { x: 0.5, y: 0.82 },
      { x: 0.58, y: 0.84 },
    ],
  ],
  // κ
  'alpha-10': [
    [
      { x: 0.34, y: 0.5 },
      { x: 0.34, y: 0.84 },
    ],
    [
      { x: 0.66, y: 0.5 },
      { x: 0.34, y: 0.68 },
      { x: 0.66, y: 0.84 },
    ],
  ],
  // λ
  'alpha-11': [
    [
      { x: 0.34, y: 0.24 },
      { x: 0.68, y: 0.84 },
    ],
    [
      { x: 0.52, y: 0.56 },
      { x: 0.32, y: 0.84 },
    ],
  ],
  // μ
  'alpha-12': [
    [
      { x: 0.34, y: 0.5 },
      { x: 0.34, y: 0.94 },
    ],
    [
      { x: 0.34, y: 0.74 },
      ...arcPoints(0.5, 0.74, 0.16, 0.1, 180, 0, 8),
      { x: 0.66, y: 0.5 },
      { x: 0.66, y: 0.84 },
    ],
  ],
  // ν
  'alpha-13': [
    [
      { x: 0.32, y: 0.5 },
      { x: 0.5, y: 0.84 },
      { x: 0.68, y: 0.5 },
    ],
  ],
  // ξ
  'alpha-14': [
    [
      { x: 0.38, y: 0.22 },
      { x: 0.64, y: 0.22 },
      { x: 0.4, y: 0.44 },
      { x: 0.62, y: 0.44 },
      { x: 0.38, y: 0.74 },
      { x: 0.62, y: 0.84 },
      { x: 0.56, y: 0.94 },
    ],
  ],
  // ο
  'alpha-15': [[...arcPoints(0.5, 0.67, 0.18, 0.17, -90, 270, 16)]],
  // π
  'alpha-16': [
    [
      { x: 0.28, y: 0.52 },
      { x: 0.72, y: 0.52 },
    ],
    [
      { x: 0.4, y: 0.52 },
      { x: 0.4, y: 0.84 },
    ],
    [
      { x: 0.6, y: 0.52 },
      { x: 0.6, y: 0.84 },
    ],
  ],
  // ρ
  'alpha-17': [
    [
      { x: 0.36, y: 0.94 },
      { x: 0.36, y: 0.67 },
      ...arcPoints(0.52, 0.67, 0.16, 0.17, 180, -180, 14),
    ],
  ],
  // σ (medial/initial sigma)
  'alpha-18': [
    [
      { x: 0.74, y: 0.52 },
      { x: 0.48, y: 0.52 },
      ...arcPoints(0.48, 0.68, 0.18, 0.16, -90, 270, 14),
    ],
  ],
  // τ
  'alpha-19': [
    [
      { x: 0.3, y: 0.52 },
      { x: 0.7, y: 0.52 },
    ],
    [
      { x: 0.5, y: 0.52 },
      { x: 0.5, y: 0.84 },
    ],
  ],
  // υ
  'alpha-20': [
    [
      { x: 0.32, y: 0.52 },
      { x: 0.32, y: 0.72 },
      ...arcPoints(0.5, 0.72, 0.18, 0.12, 180, 0, 8),
      { x: 0.68, y: 0.52 },
    ],
  ],
  // φ
  'alpha-21': [
    [...arcPoints(0.5, 0.66, 0.2, 0.16, -90, 270, 14)],
    [
      { x: 0.5, y: 0.44 },
      { x: 0.5, y: 0.94 },
    ],
  ],
  // χ
  'alpha-22': [
    [
      { x: 0.32, y: 0.5 },
      { x: 0.68, y: 0.92 },
    ],
    [
      { x: 0.68, y: 0.5 },
      { x: 0.32, y: 0.92 },
    ],
  ],
  // ψ
  'alpha-23': [
    [
      { x: 0.28, y: 0.52 },
      ...arcPoints(0.5, 0.64, 0.22, 0.18, 180, 0, 10),
      { x: 0.72, y: 0.52 },
    ],
    [
      { x: 0.5, y: 0.44 },
      { x: 0.5, y: 0.94 },
    ],
  ],
  // ω
  'alpha-24': [
    [
      { x: 0.26, y: 0.54 },
      ...arcPoints(0.38, 0.7, 0.12, 0.14, 180, 0, 8),
      ...arcPoints(0.62, 0.7, 0.12, 0.14, 180, 0, 8),
      { x: 0.74, y: 0.54 },
    ],
  ],
};

/** Final sigma (ς) stroke template — used on rep 3 for Sigma (alpha-18). */
export const FINAL_SIGMA_STROKES: StrokePoint[][] = [
  [
    ...arcPoints(0.52, 0.66, 0.18, 0.16, -35, 110, 12),
    { x: 0.64, y: 0.86 },
    { x: 0.56, y: 0.94 },
  ],
];

export interface ActiveTracingSpec {
  glyph: string;
  labelEl: string;
  labelEn: string;
  strokes: StrokePoint[][];
}

/**
 * Standard Greek Year 1 workbook rhythm (3 reps per tracing stage):
 * - Rep 0: Capital warm-up (Σ / Α)
 * - Rep 1: Lowercase primary (σ / α)
 * - Rep 2: Lowercase mastery (or final sigma ς for Sigma!)
 */
export function getTracingSpecForRep(
  letter: GreekLetterCurriculum,
  repIndex: number,
): ActiveTracingSpec {
  if (repIndex <= 0) {
    return {
      glyph: letter.upper,
      labelEl: `Κεφαλαίο ${letter.upper}`,
      labelEn: `Capital ${letter.upper}`,
      strokes: letter.guideStrokes,
    };
  }
  if (repIndex >= 2 && letter.finalLower) {
    return {
      glyph: letter.finalLower,
      labelEl: `Τελικό ${letter.finalLower}`,
      labelEn: `Final ${letter.finalLower}`,
      strokes: FINAL_SIGMA_STROKES,
    };
  }
  return {
    glyph: letter.lower,
    labelEl: `Μικρό ${letter.lower}`,
    labelEn: `Lowercase ${letter.lower}`,
    strokes: LOWERCASE_LETTER_STROKES[letter.id] ?? letter.guideStrokes,
  };
}
