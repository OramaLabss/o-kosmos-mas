import type { StrokePoint } from './greekAlphabetCurriculum';

export interface StrokeEvaluationResult {
  passed: boolean;
  score: number;
  coverage: number;
  precision: number;
  feedbackEl: string;
  feedbackEn: string;
}

interface BoundingBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

function dist(a: StrokePoint, b: StrokePoint): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function strokePathLength(points: StrokePoint[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += dist(points[i - 1], points[i]);
  }
  return len;
}

function totalStrokesLength(strokes: StrokePoint[][]): number {
  let total = 0;
  for (const stroke of strokes) {
    total += strokePathLength(stroke);
  }
  return total;
}

function minDistanceToSet(point: StrokePoint, candidates: StrokePoint[]): number {
  let minD = Infinity;
  for (let i = 0; i < candidates.length; i++) {
    const d = dist(point, candidates[i]);
    if (d < minD) minD = d;
  }
  return minD;
}

function computeBoundingBox(points: StrokePoint[]): BoundingBox {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const width = maxX - minX;
  const height = maxY - minY;
  return {
    minX,
    maxX,
    minY,
    maxY,
    width,
    height,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
  };
}

function normalizePoints(points: StrokePoint[], box: BoundingBox, scale: number): StrokePoint[] {
  return points.map((p) => ({
    x: (p.x - box.cx) / scale,
    y: (p.y - box.cy) / scale,
  }));
}

/**
 * Resamples a single stroke into `count` evenly-spaced waypoints along its arc length.
 */
export function resampleStroke(points: StrokePoint[], count: number): StrokePoint[] {
  const validPoints = points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  if (validPoints.length === 0 || !Number.isFinite(count) || count <= 0) return [];
  if (count === 1) return [{ x: validPoints[0].x, y: validPoints[0].y }];
  if (validPoints.length === 1) {
    return Array.from({ length: count }, () => ({ x: validPoints[0].x, y: validPoints[0].y }));
  }

  const cumulative: number[] = [0];
  for (let i = 1; i < validPoints.length; i++) {
    cumulative.push(cumulative[i - 1] + dist(validPoints[i - 1], validPoints[i]));
  }
  const totalLen = cumulative[cumulative.length - 1];
  if (totalLen < 1e-6) {
    return Array.from({ length: count }, () => ({ x: validPoints[0].x, y: validPoints[0].y }));
  }

  const resampled: StrokePoint[] = [];
  let segIdx = 0;

  for (let i = 0; i < count; i++) {
    const targetDist = (i / (count - 1)) * totalLen;
    while (segIdx < cumulative.length - 2 && cumulative[segIdx + 1] < targetDist) {
      segIdx++;
    }
    const segStart = cumulative[segIdx];
    const segEnd = cumulative[segIdx + 1];
    const segLen = segEnd - segStart;
    const t = segLen > 1e-6 ? Math.min(1, Math.max(0, (targetDist - segStart) / segLen)) : 0;
    const p0 = validPoints[segIdx];
    const p1 = validPoints[segIdx + 1];
    resampled.push({
      x: p0.x + (p1.x - p0.x) * t,
      y: p0.y + (p1.y - p0.y) * t,
    });
  }

  return resampled;
}

/**
 * Resamples each non-empty stroke and flattens them into a single point cloud.
 */
export function flattenAndSampleStrokes(
  strokes: StrokePoint[][],
  pointsPerStroke = 24,
): StrokePoint[] {
  const result: StrokePoint[] = [];
  for (const stroke of strokes) {
    if (stroke.length === 0) continue;
    const sampled = resampleStroke(stroke, pointsPerStroke);
    for (const pt of sampled) {
      result.push(pt);
    }
  }
  return result;
}

/**
 * Evaluates a guided trace against the letter template in absolute normalized 0..1 box space.
 */
export function evaluateGuidedTrace(
  drawnStrokes: StrokePoint[][],
  templateStrokes: StrokePoint[][],
): StrokeEvaluationResult {
  const templateLen = totalStrokesLength(templateStrokes);
  const drawnLen = totalStrokesLength(drawnStrokes);

  if (templateLen < 1e-4) {
    return {
      passed: false,
      score: 0,
      coverage: 0,
      precision: 0,
      feedbackEl: 'Δοκίμασε ξανά!',
      feedbackEn: 'Try again!',
    };
  }

  // 1. Reject accidental single taps or tiny dots
  if (drawnLen < 0.18) {
    return {
      passed: false,
      score: 0,
      coverage: 0,
      precision: 0,
      feedbackEl: 'Σχεδίασε λίγο περισσότερο πάνω στο γράμμα!',
      feedbackEn: 'Draw a little more along the letter!',
    };
  }

  // 2. Reject excessive scribbling
  if (drawnLen > templateLen * 3.2) {
    return {
      passed: false,
      score: 15,
      coverage: 0,
      precision: 0,
      feedbackEl: 'Προσπάθησε να ακολουθήσεις τη γραμμή!',
      feedbackEn: 'Try to follow the guide line!',
    };
  }

  const templatePts = flattenAndSampleStrokes(templateStrokes, 28);
  const drawnPts = flattenAndSampleStrokes(drawnStrokes, 28);

  if (templatePts.length === 0 || drawnPts.length === 0) {
    return {
      passed: false,
      score: 0,
      coverage: 0,
      precision: 0,
      feedbackEl: 'Σχεδίασε πάνω στο γράμμα!',
      feedbackEn: 'Trace over the letter!',
    };
  }

  // 3. Template Coverage (tolerance radius ~0.145)
  const coverageRadius = 0.145;
  let coveredCount = 0;
  for (const tp of templatePts) {
    if (minDistanceToSet(tp, drawnPts) <= coverageRadius) {
      coveredCount++;
    }
  }
  const coverage = coveredCount / templatePts.length;

  // 4. Path Precision (tolerance radius ~0.165)
  const precisionRadius = 0.165;
  let preciseCount = 0;
  for (const dp of drawnPts) {
    if (minDistanceToSet(dp, templatePts) <= precisionRadius) {
      preciseCount++;
    }
  }
  const precision = preciseCount / drawnPts.length;

  const passed = coverage >= 0.72 && precision >= 0.72;
  const score = Math.round(Math.max(0, Math.min(100, (coverage * 0.55 + precision * 0.45) * 100)));

  let feedbackEl: string;
  let feedbackEn: string;

  if (passed && score >= 90) {
    feedbackEl = 'Τέλειο! Έγραψες το γράμμα φανταστικά!';
    feedbackEn = 'Perfect! You traced the letter wonderfully!';
  } else if (passed) {
    feedbackEl = 'Μπράβο! Πολύ καλή προσπάθεια!';
    feedbackEn = 'Bravo! Great job tracing the letter!';
  } else if (coverage < 0.72 && precision >= 0.72) {
    feedbackEl = 'Πολύ καλά! Ολοκλήρωσε όλο το γράμμα!';
    feedbackEn = 'Nice start! Try tracing the whole letter!';
  } else {
    feedbackEl = 'Προσπάθησε να ακολουθήσεις τη γραμμή!';
    feedbackEn = 'Try to follow the guide line!';
  }

  return {
    passed,
    score,
    coverage: Number(coverage.toFixed(3)),
    precision: Number(precision.toFixed(3)),
    feedbackEl,
    feedbackEn,
  };
}

/**
 * Position- and scale-invariant freehand shape recognition using canonical aspect-preserving
 * bounding-box normalization and bidirectional Chamfer distance.
 */
export function evaluateFreehandLetter(
  drawnStrokes: StrokePoint[][],
  templateStrokes: StrokePoint[][],
): StrokeEvaluationResult {
  const templateLen = totalStrokesLength(templateStrokes);
  const drawnLen = totalStrokesLength(drawnStrokes);

  if (templateLen < 1e-4) {
    return {
      passed: false,
      score: 0,
      coverage: 0,
      precision: 0,
      feedbackEl: 'Δοκίμασε ξανά!',
      feedbackEn: 'Try again!',
    };
  }

  // 1. Reject tiny dots / accidental taps
  if (drawnLen < 0.22) {
    return {
      passed: false,
      score: 0,
      coverage: 0,
      precision: 0,
      feedbackEl: 'Σχεδίασε το γράμμα λίγο πιο μεγάλο!',
      feedbackEn: 'Try drawing the letter a bit bigger!',
    };
  }

  const templatePts = flattenAndSampleStrokes(templateStrokes, 28);
  const drawnPts = flattenAndSampleStrokes(drawnStrokes, 28);

  if (templatePts.length === 0 || drawnPts.length === 0) {
    return {
      passed: false,
      score: 0,
      coverage: 0,
      precision: 0,
      feedbackEl: 'Γράψε το γράμμα στο κουτί!',
      feedbackEn: 'Draw the letter inside the box!',
    };
  }

  const templateBox = computeBoundingBox(templatePts);
  const drawnBox = computeBoundingBox(drawnPts);

  const templateScale = Math.max(templateBox.width, templateBox.height, 1e-4);
  const drawnScale = Math.max(drawnBox.width, drawnBox.height, 1e-4);

  // 2. Reject messy scribbles (drawn length > 3.0x template length after scaling)
  const normTemplateLen = templateLen / templateScale;
  const normDrawnLen = drawnLen / drawnScale;
  if (normDrawnLen > normTemplateLen * 3.0) {
    return {
      passed: false,
      score: 12,
      coverage: 0,
      precision: 0,
      feedbackEl: 'Προσπάθησε να γράψεις το γράμμα καθαρά!',
      feedbackEn: 'Try drawing the letter neatly without extra scribbles!',
    };
  }

  // 3. Aspect-ratio compatibility check (with special handling for narrow vertical letters like Ι)
  const templateIsNarrowVertical = templateBox.width < templateBox.height * 0.25;
  const templateIsFlatHorizontal = templateBox.height < templateBox.width * 0.25;

  let aspectCompatible = true;
  if (templateIsNarrowVertical) {
    // Narrow vertical letter (e.g. Ι): drawn shape must remain predominantly vertical
    aspectCompatible = drawnBox.width <= drawnBox.height * 0.55;
  } else if (templateIsFlatHorizontal) {
    aspectCompatible = drawnBox.height <= drawnBox.width * 0.55;
  } else {
    const tRatio = templateBox.width / Math.max(templateBox.height, 0.05);
    const dRatio = drawnBox.width / Math.max(drawnBox.height, 0.05);
    aspectCompatible = dRatio >= tRatio * 0.42 && dRatio <= tRatio * 2.4;
  }

  if (!aspectCompatible) {
    return {
      passed: false,
      score: 20,
      coverage: 0,
      precision: 0,
      feedbackEl: 'Κοίταξε ξανά το σχήμα του γράμματος και δοκίμασε!',
      feedbackEn: 'Look closely at the shape of the letter and try again!',
    };
  }

  // 4. Canonical aspect-preserving normalization into [-0.5, 0.5]
  const normTemplate = normalizePoints(templatePts, templateBox, templateScale);
  const normDrawn = normalizePoints(drawnPts, drawnBox, drawnScale);

  // 5. Bidirectional Chamfer distance + normalized coverage & precision
  const normTolerance = 0.185;

  let coveredCount = 0;
  let sumTtoD = 0;
  for (const tp of normTemplate) {
    const d = minDistanceToSet(tp, normDrawn);
    sumTtoD += d;
    if (d <= normTolerance) coveredCount++;
  }
  const coverage = coveredCount / normTemplate.length;
  const meanTtoD = sumTtoD / normTemplate.length;

  let preciseCount = 0;
  let sumDtoT = 0;
  for (const dp of normDrawn) {
    const d = minDistanceToSet(dp, normTemplate);
    sumDtoT += d;
    if (d <= normTolerance) preciseCount++;
  }
  const precision = preciseCount / normDrawn.length;
  const meanDtoT = sumDtoT / normDrawn.length;

  const chamferDist = (meanTtoD + meanDtoT) / 2;
  const chamferScore = Math.max(0, Math.min(1, 1 - chamferDist / 0.28));

  const score = Math.round(
    Math.max(0, Math.min(100, (coverage * 0.35 + precision * 0.35 + chamferScore * 0.3) * 100)),
  );
  const passed = coverage >= 0.68 && precision >= 0.68 && score >= 66;

  let feedbackEl: string;
  let feedbackEn: string;

  if (passed && score >= 88) {
    feedbackEl = 'Καταπληκτικά! Έγραψες το γράμμα μόνος σου!';
    feedbackEn = 'Amazing! You wrote the letter all by yourself!';
  } else if (passed) {
    feedbackEl = 'Μπράβο! Το γράμμα σου φαίνεται υπέροχο!';
    feedbackEn = 'Bravo! Your letter looks wonderful!';
  } else if (coverage < 0.68 && precision >= 0.68) {
    feedbackEl = 'Καλή αρχή! Πρόσθεσε τις υπόλοιπες γραμμές του γράμματος!';
    feedbackEn = 'Good start! Finish the rest of the letter!';
  } else {
    feedbackEl = 'Κοίταξε ξανά το σχήμα του γράμματος και δοκίμασε!';
    feedbackEn = 'Look closely at the shape of the letter and try again!';
  }

  return {
    passed,
    score,
    coverage: Number(coverage.toFixed(3)),
    precision: Number(precision.toFixed(3)),
    feedbackEl,
    feedbackEn,
  };
}
