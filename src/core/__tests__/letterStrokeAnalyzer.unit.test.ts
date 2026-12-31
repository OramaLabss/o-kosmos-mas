import { describe, expect, it } from 'vitest';
import { GREEK_ALPHABET_CURRICULUM, type StrokePoint } from '../greekAlphabetCurriculum';
import {
  evaluateFreehandLetter,
  evaluateGuidedTrace,
  flattenAndSampleStrokes,
  resampleStroke,
} from '../letterStrokeAnalyzer';

describe('letterStrokeAnalyzer', () => {
  const alpha = GREEK_ALPHABET_CURRICULUM[0]!;
  const omicron = GREEK_ALPHABET_CURRICULUM[14]!;
  const iota = GREEK_ALPHABET_CURRICULUM[8]!;

  describe('resampleStroke & flattenAndSampleStrokes', () => {
    it('returns empty array for empty input, count <= 0, NaN count, or all-NaN points', () => {
      expect(resampleStroke([], 5)).toEqual([]);
      expect(resampleStroke([{ x: 0.2, y: 0.3 }], 0)).toEqual([]);
      expect(resampleStroke([{ x: 0.2, y: 0.3 }], -3)).toEqual([]);
      expect(resampleStroke([{ x: 0.2, y: 0.3 }], Number.NaN)).toEqual([]);
      expect(
        resampleStroke(
          [
            { x: Number.NaN, y: 0.1 },
            { x: 0.2, y: Number.POSITIVE_INFINITY },
          ],
          5,
        ),
      ).toEqual([]);
    });

    it('handles count === 1, single-point strokes, and zero-length duplicate points', () => {
      expect(
        resampleStroke(
          [
            { x: 0.1, y: 0.2 },
            { x: 0.8, y: 0.9 },
          ],
          1,
        ),
      ).toEqual([{ x: 0.1, y: 0.2 }]);

      expect(resampleStroke([{ x: 0.5, y: 0.5 }], 4)).toEqual([
        { x: 0.5, y: 0.5 },
        { x: 0.5, y: 0.5 },
        { x: 0.5, y: 0.5 },
        { x: 0.5, y: 0.5 },
      ]);

      expect(
        resampleStroke(
          [
            { x: 0.3, y: 0.4 },
            { x: 0.3, y: 0.4 },
          ],
          3,
        ),
      ).toHaveLength(3);
    });

    it('filters NaN points inside a mixed stroke and resamples valid geometry evenly', () => {
      const pts = resampleStroke(
        [
          { x: 0, y: 0 },
          { x: Number.NaN, y: 0.5 },
          { x: 1, y: 0 },
        ],
        5,
      );
      expect(pts).toHaveLength(5);
      expect(pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
      expect(pts[2].x).toBeCloseTo(0.5, 5);
    });

    it('skips empty strokes when flattening multiple strokes', () => {
      const cloud = flattenAndSampleStrokes([[], alpha.guideStrokes[0]!, []], 10);
      expect(cloud).toHaveLength(10);
      expect(flattenAndSampleStrokes([])).toEqual([]);
    });
  });

  describe('evaluateGuidedTrace', () => {
    it('passes with Perfect feedback across all 24 Greek alphabet templates', () => {
      for (const letter of GREEK_ALPHABET_CURRICULUM) {
        const res = evaluateGuidedTrace(letter.guideStrokes, letter.guideStrokes);
        expect(res.passed).toBe(true);
        expect(res.score).toBeGreaterThanOrEqual(95);
        expect(res.feedbackEn).toContain('Perfect');
      }
    });

    it('rejects empty template strokes, empty drawn strokes, and single-point taps', () => {
      expect(evaluateGuidedTrace(alpha.guideStrokes, []).passed).toBe(false);
      expect(evaluateGuidedTrace([], alpha.guideStrokes).passed).toBe(false);
      expect(evaluateGuidedTrace([[{ x: 0.5, y: 0.5 }]], alpha.guideStrokes).passed).toBe(false);
    });

    it('handles NaN drawn strokes without returning NaN score or crashing', () => {
      const nanStroke: StrokePoint[][] = [
        [
          { x: Number.NaN, y: 0.1 },
          { x: 0.5, y: Number.NaN },
        ],
      ];
      const res = evaluateGuidedTrace(nanStroke, alpha.guideStrokes);
      expect(res.passed).toBe(false);
      expect(res.score).toBe(0);
    });

    it('rejects excessive scribbling (> 3.2x template length)', () => {
      const scribble: StrokePoint[] = Array.from({ length: 25 }, (_, i) => ({
        x: i % 2 === 0 ? 0.1 : 0.9,
        y: 0.1 + (i / 24) * 0.8,
      }));
      const res = evaluateGuidedTrace([scribble], alpha.guideStrokes);
      expect(res.passed).toBe(false);
      expect(res.score).toBe(15);
    });

    it('gives Bravo feedback for passing traces below 90 score', () => {
      // Exact vertical segment covering 78% of template (0.0..1.0) -> coverage=0.78, precision=1.0 -> score=88
      const template: StrokePoint[][] = [
        [
          { x: 0.5, y: 0.0 },
          { x: 0.5, y: 1.0 },
        ],
      ];
      const drawn: StrokePoint[][] = [
        [
          { x: 0.5, y: 0.0 },
          { x: 0.5, y: 0.635 },
        ],
      ];
      const res = evaluateGuidedTrace(drawn, template);
      expect(res.passed).toBe(true);
      expect(res.score).toBeLessThan(90);
      expect(res.feedbackEn).toContain('Bravo');
    });

    it('gives Nice start feedback when partial trace is precise but incomplete coverage', () => {
      const partialAlpha = [alpha.guideStrokes[0]!];
      const res = evaluateGuidedTrace(partialAlpha, alpha.guideStrokes);
      expect(res.passed).toBe(false);
      expect(res.precision).toBeGreaterThanOrEqual(0.72);
      expect(res.coverage).toBeLessThan(0.72);
      expect(res.feedbackEn).toContain('Nice start');
    });

    it('rejects wrong shape (Ο drawn over Α) and out-of-bounds strokes', () => {
      expect(evaluateGuidedTrace(omicron.guideStrokes, alpha.guideStrokes).passed).toBe(false);
      const outOfBounds: StrokePoint[][] = [
        [
          { x: 5, y: 5 },
          { x: 5.5, y: 5.5 },
        ],
      ];
      expect(evaluateGuidedTrace(outOfBounds, alpha.guideStrokes).passed).toBe(false);
    });
  });

  describe('evaluateFreehandLetter', () => {
    it('passes with Amazing feedback on all 24 exact templates', () => {
      for (const letter of GREEK_ALPHABET_CURRICULUM) {
        const res = evaluateFreehandLetter(letter.guideStrokes, letter.guideStrokes);
        expect(res.passed).toBe(true);
        expect(res.score).toBeGreaterThanOrEqual(88);
        expect(res.feedbackEn).toContain('Amazing');
      }
    });

    it('rejects empty template, tiny dot, and all-NaN strokes safely', () => {
      expect(evaluateFreehandLetter(alpha.guideStrokes, []).passed).toBe(false);
      expect(
        evaluateFreehandLetter(
          [
            [
              { x: 0.5, y: 0.5 },
              { x: 0.55, y: 0.55 },
            ],
          ],
          alpha.guideStrokes,
        ).passed,
      ).toBe(false);
      expect(
        evaluateFreehandLetter(
          [
            [
              { x: Number.NaN, y: Number.NaN },
              { x: 0.5, y: Number.NaN },
            ],
          ],
          alpha.guideStrokes,
        ).passed,
      ).toBe(false);
    });

    it('rejects messy scribbles (> 3.0x normalized template length)', () => {
      const zigzag: StrokePoint[] = Array.from({ length: 21 }, (_, i) => ({
        x: i % 2 === 0 ? 0.15 : 0.85,
        y: 0.15 + (i / 20) * 0.7,
      }));
      const res = evaluateFreehandLetter([zigzag], alpha.guideStrokes);
      expect(res.passed).toBe(false);
      expect(res.score).toBe(12);
    });

    it('checks aspect compatibility for narrow vertical, flat horizontal, and standard letters', () => {
      const horizontal: StrokePoint[][] = [
        [
          { x: 0.1, y: 0.5 },
          { x: 0.9, y: 0.5 },
        ],
      ];
      const vertical: StrokePoint[][] = [
        [
          { x: 0.5, y: 0.1 },
          { x: 0.5, y: 0.9 },
        ],
      ];
      // Narrow vertical template (Ι) rejects horizontal
      expect(evaluateFreehandLetter(horizontal, iota.guideStrokes).score).toBe(20);
      // Flat horizontal template rejects vertical
      expect(evaluateFreehandLetter(vertical, horizontal).score).toBe(20);
      // Standard letter (Ο) rejects flat horizontal
      expect(evaluateFreehandLetter(horizontal, omicron.guideStrokes).score).toBe(20);
    });

    it('gives Bravo feedback on moderately wobbly freehand letters (66 <= score < 88)', () => {
      // Slightly wider/shorter ellipse (within aspect tolerance) that scores 66..87
      const squashed = omicron.guideStrokes.map((stroke) =>
        stroke.map((pt) => ({
          x: (pt.x - 0.5) * 1.45 + 0.5,
          y: (pt.y - 0.5) * 0.7 + 0.5,
        })),
      );
      const res = evaluateFreehandLetter(squashed, omicron.guideStrokes);
      expect(res.passed).toBe(true);
      expect(res.score).toBeLessThan(88);
      expect(res.feedbackEn).toContain('Bravo');
    });

    it('gives Good start feedback when only one leg of Α is drawn cleanly', () => {
      const oneStroke: StrokePoint[][] = [alpha.guideStrokes[0]!];
      const res = evaluateFreehandLetter(oneStroke, alpha.guideStrokes);
      expect(res.passed).toBe(false);
      expect(res.feedbackEn).toContain('Good start');
    });

    it('rejects wrong shape (Ο drawn for Α) with low score', () => {
      const res = evaluateFreehandLetter(omicron.guideStrokes, alpha.guideStrokes);
      expect(res.passed).toBe(false);
      expect(res.feedbackEn).toContain('shape');
    });
  });
});
