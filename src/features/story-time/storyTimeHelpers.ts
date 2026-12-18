import type { CSSProperties } from 'react';
import {
  isCompactViewport,
  isFoldableUnfoldedViewport,
} from '../../core/deviceViewportMatrix';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../../core/greekAudioCatalog';
import type { AesopFable, StoryChapterNode } from '../../core/types';

export type SleepTimerOption = 'Off' | '10m' | '15m' | '30m';

export interface ActiveWordCallout {
  fableId: string;
  wordId: GreekAudioId;
  xPct: number;
  yPct: number;
}

export const SLEEP_TIMER_ORDER: SleepTimerOption[] = ['Off', '10m', '15m', '30m'];

export const SLEEP_TIMER_SECONDS: Record<SleepTimerOption, number | null> = {
  Off: null,
  '10m': 10 * 60,
  '15m': 15 * 60,
  '30m': 30 * 60,
};

export const WORD_CALLOUT_DURATION_MS = 4500;
export const AUTO_ADVANCE_DELAY_MS = 1500;

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function resolveFableNode(fable: AesopFable, nodeKey: string): StoryChapterNode {
  const fallbackKey = fable.startNodeKey || 'intro';
  return fable.nodes[nodeKey] ?? fable.nodes[fallbackKey] ?? fable.nodes.intro;
}

export function isCatalogWordId(wordId: string): wordId is GreekAudioId {
  return wordId in GREEK_AUDIO_CATALOG;
}

export function normalizeGreekForMatch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function findMatchingWordId(
  token: string,
  candidateIds: GreekAudioId[],
): GreekAudioId | null {
  const normToken = normalizeGreekForMatch(token);
  if (normToken.length < 3) return null;

  for (const wordId of candidateIds) {
    const entry = GREEK_AUDIO_CATALOG[wordId];
    if (!entry) continue;
    const normWord = normalizeGreekForMatch(entry.el);
    if (!normWord) continue;

    if (normToken === normWord) {
      return wordId;
    }

    const stem = normWord.length > 4 ? normWord.slice(0, -2) : normWord.slice(0, -1);
    if (
      stem.length >= 3 &&
      normToken.startsWith(stem) &&
      normToken.length <= normWord.length + 4
    ) {
      return wordId;
    }
  }

  return null;
}

export function getCalloutPositionStyle(xPct: number, yPct: number): {
  style: CSSProperties;
  alignClass: string;
} {
  const placeBelow = yPct < 28;
  const style: CSSProperties = placeBelow
    ? { top: `calc(${yPct}% + 24px)` }
    : { bottom: `calc(${100 - yPct}% + 24px)` };

  if (xPct < 25) {
    style.left = `${Math.max(3, xPct - 6)}%`;
    return { style, alignClass: '' };
  }
  if (xPct > 75) {
    style.right = `${Math.max(3, 100 - xPct - 6)}%`;
    return { style, alignClass: '' };
  }
  style.left = `${xPct}%`;
  return { style, alignClass: '-translate-x-1/2' };
}

export function getInitialNavHidden(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    isCompactViewport(window.innerWidth, window.innerHeight) ||
    isFoldableUnfoldedViewport(window.innerWidth, window.innerHeight) ||
    window.innerWidth < 1024 ||
    Boolean(window.matchMedia?.('(horizontal-viewport-segments: 2)')?.matches)
  );
}
