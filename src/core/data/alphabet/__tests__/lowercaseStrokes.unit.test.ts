import { describe, expect, it } from 'vitest';
import {
  FINAL_SIGMA_STROKES,
  getTracingSpecForRep,
  LOWERCASE_LETTER_STROKES,
} from '../lowercaseStrokes';
import type { GreekLetterCurriculum } from '../types';

const alpha: GreekLetterCurriculum = {
  id: 'alpha-01',
  index: 1,
  upper: 'Α',
  lower: 'α',
  nameEl: 'Άλφα',
  nameEn: 'Alpha',
  phoneticHint: '"ah"',
  audioPath: '/audio/alpha-01.mp3',
  guideStrokes: [[{ x: 0.5, y: 0.16 }, { x: 0.2, y: 0.84 }]],
  targetWords: [],
  distractorWords: [],
  spotInWords: [],
};

const sigma: GreekLetterCurriculum = {
  ...alpha,
  id: 'alpha-18',
  index: 18,
  upper: 'Σ',
  lower: 'σ',
  finalLower: 'ς',
  nameEl: 'Σίγμα',
  nameEn: 'Sigma',
};

describe('lowercaseStrokes', () => {
  it('defines normalized 0..1 stroke templates for all 24 Greek lowercase letters and final sigma', () => {
    for (let i = 1; i <= 24; i += 1) {
      const id = `alpha-${String(i).padStart(2, '0')}`;
      const strokes = LOWERCASE_LETTER_STROKES[id];
      expect(strokes, `missing lowercase strokes for ${id}`).toBeDefined();
      expect(strokes.length).toBeGreaterThan(0);
      for (const stroke of strokes) {
        expect(stroke.length).toBeGreaterThanOrEqual(2);
        for (const pt of stroke) {
          expect(pt.x).toBeGreaterThanOrEqual(0);
          expect(pt.x).toBeLessThanOrEqual(1);
          expect(pt.y).toBeGreaterThanOrEqual(0);
          expect(pt.y).toBeLessThanOrEqual(1);
        }
      }
    }
    expect(FINAL_SIGMA_STROKES.length).toBeGreaterThan(0);
  });

  it('returns capital on rep 0, lowercase on rep 1, and lowercase (or final ς for Sigma) on rep 2', () => {
    expect(getTracingSpecForRep(alpha, 0).glyph).toBe('Α');
    expect(getTracingSpecForRep(alpha, 1).glyph).toBe('α');
    expect(getTracingSpecForRep(alpha, 1).strokes).toBe(LOWERCASE_LETTER_STROKES['alpha-01']);
    expect(getTracingSpecForRep(alpha, 2).glyph).toBe('α');

    expect(getTracingSpecForRep(sigma, 0).glyph).toBe('Σ');
    expect(getTracingSpecForRep(sigma, 1).glyph).toBe('σ');
    expect(getTracingSpecForRep(sigma, 2).glyph).toBe('ς');
    expect(getTracingSpecForRep(sigma, 2).strokes).toBe(FINAL_SIGMA_STROKES);

    // Fallback to upper strokes for unknown letter id
    const custom = { ...alpha, id: 'custom-99' };
    expect(getTracingSpecForRep(custom, 1).strokes).toBe(custom.guideStrokes);
  });
});
