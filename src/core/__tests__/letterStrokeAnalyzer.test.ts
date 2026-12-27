import { describe, expect, it } from 'vitest';
import {
  GREEK_ALPHABET_CURRICULUM,
  getGreekLetterById,
  type StrokePoint,
} from '../greekAlphabetCurriculum';
import { GREEK_AUDIO_CATALOG } from '../greekAudioCatalog';
import {
  evaluateFreehandLetter,
  evaluateGuidedTrace,
  flattenAndSampleStrokes,
  resampleStroke,
} from '../letterStrokeAnalyzer';

/** Removes Greek tonos/dialytika accents and uppercases for reliable letter comparisons. */
function normalizeGreekUpper(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
}

/** Deterministic kid-like wobble on a set of template strokes. */
function wobbleStrokes(strokes: StrokePoint[][], amplitude = 0.03): StrokePoint[][] {
  return strokes.map((stroke, sIdx) => {
    const dense = resampleStroke(stroke, 18);
    return dense.map((pt, pIdx) => ({
      x: pt.x + Math.sin(pIdx * 1.3 + sIdx * 2.1) * amplitude,
      y: pt.y + Math.cos(pIdx * 1.7 + sIdx * 1.4) * amplitude,
    }));
  });
}

/** Shifts and scales strokes around (0.5, 0.5) to simulate freehand placement. */
function transformStrokes(
  strokes: StrokePoint[][],
  scale: number,
  dx: number,
  dy: number,
): StrokePoint[][] {
  return strokes.map((stroke) =>
    stroke.map((pt) => ({
      x: (pt.x - 0.5) * scale + 0.5 + dx,
      y: (pt.y - 0.5) * scale + 0.5 + dy,
    })),
  );
}

describe('GREEK_ALPHABET_CURRICULUM', () => {
  it('contains all 24 Greek letters with valid ids, audio paths, strokes, and words', () => {
    expect(GREEK_ALPHABET_CURRICULUM).toHaveLength(24);

    const expectedUppers = [
      'Α', 'Β', 'Γ', 'Δ', 'Ε', 'Ζ', 'Η', 'Θ', 'Ι', 'Κ', 'Λ', 'Μ',
      'Ν', 'Ξ', 'Ο', 'Π', 'Ρ', 'Σ', 'Τ', 'Υ', 'Φ', 'Χ', 'Ψ', 'Ω',
    ];

    GREEK_ALPHABET_CURRICULUM.forEach((letter, idx) => {
      const num = idx + 1;
      const expectedId = `alpha-${String(num).padStart(2, '0')}`;

      expect(letter.id).toBe(expectedId);
      expect(letter.index).toBe(num);
      expect(letter.upper).toBe(expectedUppers[idx]);
      expect(letter.audioPath).toBe(`/audio/el/voices/eleni/letter-sounds/${expectedId}.mp3`);
      expect(getGreekLetterById(expectedId)).toBe(letter);

      // Valid guideStrokes
      expect(letter.guideStrokes.length).toBeGreaterThanOrEqual(1);
      for (const stroke of letter.guideStrokes) {
        expect(stroke.length).toBeGreaterThanOrEqual(2);
        for (const pt of stroke) {
          expect(pt.x).toBeGreaterThanOrEqual(0);
          expect(pt.x).toBeLessThanOrEqual(1);
          expect(pt.y).toBeGreaterThanOrEqual(0);
          expect(pt.y).toBeLessThanOrEqual(1);
        }
      }

      // Target words (>= 3, all start with target letter)
      expect(letter.targetWords.length).toBeGreaterThanOrEqual(3);
      for (const w of letter.targetWords) {
        const firstLetter = normalizeGreekUpper(w.wordEl)[0];
        expect(firstLetter).toBe(letter.upper);
      }
      for (const w of letter.targetWords.filter((item) => item.audioId)) {
        expect(GREEK_AUDIO_CATALOG[w.audioId!]).toBeDefined();
      }

      // Distractor words (>= 3, none start with target letter)
      expect(letter.distractorWords.length).toBeGreaterThanOrEqual(3);
      for (const w of letter.distractorWords) {
        const firstLetter = normalizeGreekUpper(w.wordEl)[0];
        expect(firstLetter).not.toBe(letter.upper);
      }
      for (const w of letter.distractorWords.filter((item) => item.audioId)) {
        expect(GREEK_AUDIO_CATALOG[w.audioId!]).toBeDefined();
      }

      // Spot-in-words (>= 3, each uppercase word contains the target letter)
      expect(letter.spotInWords.length).toBeGreaterThanOrEqual(3);
      for (const spot of letter.spotInWords) {
        expect(spot.wordEl).toBe(spot.wordEl.toUpperCase());
        expect(spot.wordEl.includes(letter.upper)).toBe(true);
      }
    });
  });

  it('uses smooth multi-waypoint curves (>= 8 points) for curved letters Β, Θ, Ο, Ρ, Φ, Ω', () => {
    const curvedIds = ['alpha-02', 'alpha-08', 'alpha-15', 'alpha-17', 'alpha-21', 'alpha-24'];
    for (const id of curvedIds) {
      const letter = getGreekLetterById(id)!;
      const maxPoints = Math.max(...letter.guideStrokes.map((s) => s.length));
      expect(maxPoints).toBeGreaterThanOrEqual(8);
    }
  });
});

describe('resampleStroke & flattenAndSampleStrokes', () => {
  it('resamples a straight line into evenly-spaced waypoints', () => {
    const pts = resampleStroke(
      [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
      ],
      5,
    );
    expect(pts).toHaveLength(5);
    expect(pts[0]).toEqual({ x: 0, y: 0 });
    expect(pts[2].x).toBeCloseTo(0.5, 5);
    expect(pts[4]).toEqual({ x: 1, y: 0 });
  });

  it('flattens multiple strokes cleanly', () => {
    const alpha = getGreekLetterById('alpha-01')!;
    const cloud = flattenAndSampleStrokes(alpha.guideStrokes, 10);
    expect(cloud).toHaveLength(alpha.guideStrokes.length * 10);
  });
});

describe('evaluateGuidedTrace', () => {
  const alpha = getGreekLetterById('alpha-01')!;
  const omicron = getGreekLetterById('alpha-15')!;
  const mu = getGreekLetterById('alpha-12')!;
  const sigma = getGreekLetterById('alpha-18')!;

  it('passes on clean traces of Α, Ο, Μ, Σ', () => {
    for (const letter of [alpha, omicron, mu, sigma]) {
      const res = evaluateGuidedTrace(letter.guideStrokes, letter.guideStrokes);
      expect(res.passed).toBe(true);
      expect(res.score).toBeGreaterThanOrEqual(95);
      expect(res.coverage).toBeGreaterThanOrEqual(0.95);
      expect(res.precision).toBeGreaterThanOrEqual(0.95);
    }
  });

  it('passes on slightly wobbly kid-like traces of Α, Ο, Μ, Σ', () => {
    for (const letter of [alpha, omicron, mu, sigma]) {
      const wobbly = wobbleStrokes(letter.guideStrokes, 0.035);
      const res = evaluateGuidedTrace(wobbly, letter.guideStrokes);
      expect(res.passed).toBe(true);
      expect(res.score).toBeGreaterThanOrEqual(75);
    }
  });

  it('rejects a tiny accidental tap or dot', () => {
    const tinyTap: StrokePoint[][] = [
      [
        { x: 0.5, y: 0.16 },
        { x: 0.52, y: 0.18 },
      ],
    ];
    const res = evaluateGuidedTrace(tinyTap, alpha.guideStrokes);
    expect(res.passed).toBe(false);
    expect(res.score).toBe(0);
  });

  it('rejects the wrong letter (Ο drawn on Α)', () => {
    const res = evaluateGuidedTrace(omicron.guideStrokes, alpha.guideStrokes);
    expect(res.passed).toBe(false);
  });

  it('rejects a massive scribble filling the box', () => {
    const scribble: StrokePoint[] = [];
    for (let i = 0; i <= 24; i++) {
      scribble.push({
        x: i % 2 === 0 ? 0.1 : 0.9,
        y: 0.1 + (i / 24) * 0.8,
      });
    }
    const res = evaluateGuidedTrace([scribble], alpha.guideStrokes);
    expect(res.passed).toBe(false);
    expect(res.feedbackEl).toBe('Προσπάθησε να ακολουθήσεις τη γραμμή!');
  });
});

describe('evaluateFreehandLetter', () => {
  const alpha = getGreekLetterById('alpha-01')!;
  const omicron = getGreekLetterById('alpha-15')!;
  const mu = getGreekLetterById('alpha-12')!;
  const iota = getGreekLetterById('alpha-09')!;

  it('passes on shifted and scaled freehand drawings of Α, Ο, Μ, Ι', () => {
    const cases = [
      { letter: alpha, scale: 0.72, dx: -0.14, dy: 0.08 },
      { letter: omicron, scale: 0.65, dx: 0.15, dy: -0.1 },
      { letter: mu, scale: 0.75, dx: -0.1, dy: -0.07 },
      { letter: iota, scale: 0.68, dx: 0.18, dy: 0.05 },
    ];

    for (const { letter, scale, dx, dy } of cases) {
      const shifted = transformStrokes(wobbleStrokes(letter.guideStrokes, 0.022), scale, dx, dy);
      const res = evaluateFreehandLetter(shifted, letter.guideStrokes);
      expect(res.passed).toBe(true);
      expect(res.score).toBeGreaterThanOrEqual(72);
    }
  });

  it('rejects Ο drawn for Α', () => {
    const res = evaluateFreehandLetter(omicron.guideStrokes, alpha.guideStrokes);
    expect(res.passed).toBe(false);
  });

  it('rejects a horizontal line drawn for Ο or Ι', () => {
    const horizontalLine: StrokePoint[][] = [
      [
        { x: 0.2, y: 0.5 },
        { x: 0.8, y: 0.5 },
      ],
    ];
    expect(evaluateFreehandLetter(horizontalLine, omicron.guideStrokes).passed).toBe(false);
    expect(evaluateFreehandLetter(horizontalLine, iota.guideStrokes).passed).toBe(false);
  });

  it('rejects a random zig-zag scribble', () => {
    const zigzag: StrokePoint[] = [];
    for (let i = 0; i <= 20; i++) {
      zigzag.push({
        x: i % 2 === 0 ? 0.15 : 0.85,
        y: 0.15 + (i / 20) * 0.7,
      });
    }
    expect(evaluateFreehandLetter([zigzag], alpha.guideStrokes).passed).toBe(false);
    expect(evaluateFreehandLetter([zigzag], omicron.guideStrokes).passed).toBe(false);
  });

  it('rejects tiny dots or accidental taps', () => {
    const tinyDot: StrokePoint[][] = [
      [
        { x: 0.5, y: 0.5 },
        { x: 0.53, y: 0.52 },
      ],
    ];
    expect(evaluateFreehandLetter(tinyDot, alpha.guideStrokes).passed).toBe(false);
  });
});
