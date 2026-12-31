import type { GreekAudioId } from '../../greekAudioCatalog';

export interface StrokePoint {
  x: number;
  y: number;
}

export interface AlphabetWordCard {
  wordEl: string;
  wordEn: string;
  emoji: string;
  audioId?: GreekAudioId;
}

export interface SpotInWordEntry {
  wordEl: string;
  wordEn: string;
  emoji: string;
}

export interface GreekLetterCurriculum {
  id: string;
  index: number;
  upper: string;
  lower: string;
  /** Final lowercase form where applicable (e.g. 'ς' for Sigma). */
  finalLower?: string;
  nameEl: string;
  nameEn: string;
  phoneticHint: string;
  /** Optional pedagogical callout shown on the letter's phonics card (e.g. Sigma's 3 outfits). */
  teachingNoteEl?: string;
  teachingNoteEn?: string;
  audioPath: string;
  guideStrokes: StrokePoint[][];
  targetWords: AlphabetWordCard[];
  distractorWords: AlphabetWordCard[];
  spotInWords: SpotInWordEntry[];
}

/**
 * Generates evenly-spaced points along an elliptical arc in normalized 0..1 space.
 * Angles are in degrees where 0° is 3 o'clock (right), 90° is 6 o'clock (down),
 * 180° is 9 o'clock (left), and 270° / -90° is 12 o'clock (top).
 */
export function arcPoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startDeg: number,
  endDeg: number,
  steps: number,
): StrokePoint[] {
  const pts: StrokePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const rad = ((startDeg + (endDeg - startDeg) * t) * Math.PI) / 180;
    pts.push({
      x: Number((cx + Math.cos(rad) * rx).toFixed(3)),
      y: Number((cy + Math.sin(rad) * ry).toFixed(3)),
    });
  }
  return pts;
}
