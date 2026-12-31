// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { AesopFable, StoryChapterNode } from '../../../core/types';

const mockIsCompactViewport = vi.fn<(w: number, h: number) => boolean>();
const mockIsFoldableUnfoldedViewport = vi.fn<(w: number, h: number) => boolean>();

vi.mock('../../../core/deviceViewportMatrix', () => ({
  isCompactViewport: (w: number, h: number) => mockIsCompactViewport(w, h),
  isFoldableUnfoldedViewport: (w: number, h: number) => mockIsFoldableUnfoldedViewport(w, h),
}));

vi.mock('../../../core/greekAudioCatalog', () => ({
  GREEK_AUDIO_CATALOG: {
    word_liontari: { el: 'Λιοντάρι', en: 'Lion', phonetic: 'lee-on-TA-ree' },
    word_elia: { el: 'Ελιά', en: 'Olive tree', phonetic: 'el-YA' },
    word_fos: { el: 'Φως', en: 'Light', phonetic: 'fos' },
    word_empty: { el: '', en: 'Empty', phonetic: '' },
    word_undef: undefined,
  },
}));

import {
  AUTO_ADVANCE_DELAY_MS,
  SLEEP_TIMER_ORDER,
  SLEEP_TIMER_SECONDS,
  WORD_CALLOUT_DURATION_MS,
  findMatchingWordId,
  formatClock,
  getCalloutPositionStyle,
  getInitialNavHidden,
  isCatalogWordId,
  normalizeGreekForMatch,
  resolveFableNode,
} from '../storyTimeHelpers';

function makeNode(nodeKey: string): StoryChapterNode {
  return {
    nodeKey,
    nodeType: 'intro',
    chapterNumber: 1,
    totalChapters: 3,
    textEl: 'Κείμενο',
    textEn: 'Text',
    audioId: 'story_lion_intro',
  };
}

function makeFable(overrides: Partial<AesopFable> = {}): AesopFable {
  return {
    id: 'test-fable',
    title: 'Test',
    titleEl: 'Δοκιμή',
    imageSrc: '/test.webp',
    durationLabel: '5m',
    durationSeconds: 300,
    sceneCaption: 'Scene',
    sceneCaptionEl: 'Σκηνή',
    moral: 'Moral',
    moralEl: 'Δίδαγμα',
    paletteAccent: '#FBBF24',
    promptQuestion: 'Why?',
    promptQuestionEl: 'Γιατί;',
    introAudioId: 'story_lion_intro',
    moralAudioId: 'story_lion_moral',
    featuredWordIds: [],
    choices: [],
    startNodeKey: 'intro',
    nodes: {
      intro: makeNode('intro'),
      chapter2: makeNode('chapter2'),
    },
    ...overrides,
  };
}

describe('storyTimeHelpers', () => {
  const originalInnerWidth = window.innerWidth;
  const originalInnerHeight = window.innerHeight;
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    mockIsCompactViewport.mockReset().mockReturnValue(false);
    mockIsFoldableUnfoldedViewport.mockReset().mockReturnValue(false);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn<(q: string) => { matches: boolean }>(() => ({ matches: false })),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      value: originalInnerHeight,
    });
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: originalMatchMedia });
  });

  it('exposes expected sleep timer and timing constants', () => {
    expect(SLEEP_TIMER_ORDER).toEqual(['Off', '10m', '15m', '30m']);
    expect(SLEEP_TIMER_SECONDS).toEqual({ Off: null, '10m': 600, '15m': 900, '30m': 1800 });
    expect(WORD_CALLOUT_DURATION_MS).toBe(4500);
    expect(AUTO_ADVANCE_DELAY_MS).toBe(1500);
  });

  describe('formatClock', () => {
    it('formats positive and fractional seconds as M:SS', () => {
      expect(formatClock(0)).toBe('0:00');
      expect(formatClock(7.9)).toBe('0:07');
      expect(formatClock(60)).toBe('1:00');
      expect(formatClock(605)).toBe('10:05');
    });

    it('clamps negative, NaN, and Infinity values safely to 0:00', () => {
      expect(formatClock(-45)).toBe('0:00');
      expect(formatClock(Number.NaN)).toBe('0:00');
      expect(formatClock(Number.POSITIVE_INFINITY)).toBe('0:00');
      expect(formatClock(Number.NEGATIVE_INFINITY)).toBe('0:00');
    });
  });

  describe('resolveFableNode', () => {
    it('returns requested node when present', () => {
      const fable = makeFable();
      expect(resolveFableNode(fable, 'chapter2').nodeKey).toBe('chapter2');
    });

    it('falls back to startNodeKey, then intro, then first available node', () => {
      const customStartFable = makeFable({
        startNodeKey: 'chapter2',
      });
      expect(resolveFableNode(customStartFable, 'missing').nodeKey).toBe('chapter2');

      const emptyStartFable = makeFable({ startNodeKey: '' });
      expect(resolveFableNode(emptyStartFable, 'missing').nodeKey).toBe('intro');

      const brokenStartFable = makeFable({ startNodeKey: 'ghost' });
      expect(resolveFableNode(brokenStartFable, 'missing').nodeKey).toBe('intro');

      const cloudCustomOnlyFable = makeFable({
        startNodeKey: 'ghost',
        nodes: { custom_ch1: makeNode('custom_ch1') },
      });
      expect(resolveFableNode(cloudCustomOnlyFable, 'missing').nodeKey).toBe('custom_ch1');
    });
  });

  describe('isCatalogWordId', () => {
    it('accepts own catalog keys and rejects unknown or Object.prototype keys', () => {
      expect(isCatalogWordId('word_liontari')).toBe(true);
      expect(isCatalogWordId('unknown_word')).toBe(false);
      expect(isCatalogWordId('toString')).toBe(false);
      expect(isCatalogWordId('constructor')).toBe(false);
      expect(isCatalogWordId(null as unknown as string)).toBe(false);
    });
  });

  describe('normalizeGreekForMatch', () => {
    it('strips Greek diacritics/tonos/dialytika, lowercases, and guards non-strings', () => {
      expect(normalizeGreekForMatch('Λιοντάρι')).toBe('λιονταρι');
      expect(normalizeGreekForMatch('Μαΐου')).toBe('μαιου');
      expect(normalizeGreekForMatch('')).toBe('');
      expect(normalizeGreekForMatch(undefined as unknown as string)).toBe('');
    });
  });

  describe('findMatchingWordId', () => {
    const candidates = [
      'toString',
      'word_undef',
      'word_empty',
      'word_liontari',
      'word_elia',
      'word_fos',
    ] as unknown as GreekAudioId[];

    it('returns null for short tokens (< 3 normalized characters)', () => {
      expect(findMatchingWordId('το', candidates)).toBeNull();
      expect(findMatchingWordId('', candidates)).toBeNull();
    });

    it('matches exact normalized words and inflected stems for >4 and <=4 letter words', () => {
      expect(findMatchingWordId('λιοντάρι', candidates)).toBe('word_liontari');
      // Long word (>4 chars): stem 'λιοντα' matches 'λιονταριού'
      expect(findMatchingWordId('λιονταριού', candidates)).toBe('word_liontari');
      // Rejects overly long suffix (> normWord.length + 4)
      expect(findMatchingWordId('λιονταροπερπατηματα', candidates)).toBeNull();
      // 4-char word ('ελια'): stem 'ελι' (length 3) matches 'ελιάς'
      expect(findMatchingWordId('ελιάς', candidates)).toBe('word_elia');
      // 3-char word ('φως'): exact match works, but 2-char stem 'φω' does not stem-match 'φωτός'
      expect(findMatchingWordId('Φως', candidates)).toBe('word_fos');
      expect(findMatchingWordId('φωτός', candidates)).toBeNull();
    });
  });

  describe('getCalloutPositionStyle', () => {
    it('positions below when yPct < 28 and above when yPct >= 28 across left, center, and right zones', () => {
      const topLeft = getCalloutPositionStyle(5, 20);
      expect(topLeft).toEqual({
        style: { top: 'calc(20% + 24px)', left: '3%' },
        alignClass: '',
      });

      const bottomLeft = getCalloutPositionStyle(20, 60);
      expect(bottomLeft).toEqual({
        style: { bottom: 'calc(40% + 24px)', left: '14%' },
        alignClass: '',
      });

      const center = getCalloutPositionStyle(50, 50);
      expect(center).toEqual({
        style: { bottom: 'calc(50% + 24px)', left: '50%' },
        alignClass: '-translate-x-1/2',
      });

      const rightNearEdge = getCalloutPositionStyle(98, 10);
      expect(rightNearEdge).toEqual({
        style: { top: 'calc(10% + 24px)', right: '3%' },
        alignClass: '',
      });

      const rightInward = getCalloutPositionStyle(80, 40);
      expect(rightInward).toEqual({
        style: { bottom: 'calc(60% + 24px)', right: '14%' },
        alignClass: '',
      });
    });

    it('clamps non-finite and out-of-range coordinates defensively', () => {
      const nanResult = getCalloutPositionStyle(Number.NaN, Number.POSITIVE_INFINITY);
      expect(nanResult).toEqual({
        style: { bottom: 'calc(48% + 24px)', left: '50%' },
        alignClass: '-translate-x-1/2',
      });

      const outOfBounds = getCalloutPositionStyle(-50, 200);
      expect(outOfBounds).toEqual({
        style: { bottom: 'calc(0% + 24px)', left: '3%' },
        alignClass: '',
      });
    });
  });

  describe('getInitialNavHidden', () => {
    it('returns false on large desktop viewports and true for compact, foldable, <1024px, or dual-segment screens', () => {
      expect(getInitialNavHidden()).toBe(false);

      // Missing matchMedia on wide viewport
      Object.defineProperty(window, 'matchMedia', { configurable: true, value: undefined });
      expect(getInitialNavHidden()).toBe(false);

      // Dual-segment foldable media query
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: vi.fn<(q: string) => { matches: boolean }>(() => ({ matches: true })),
      });
      expect(getInitialNavHidden()).toBe(true);

      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: vi.fn<(q: string) => { matches: boolean }>(() => ({ matches: false })),
      });

      // Narrow width (< 1024)
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 900 });
      expect(getInitialNavHidden()).toBe(true);

      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });
      mockIsFoldableUnfoldedViewport.mockReturnValueOnce(true);
      expect(getInitialNavHidden()).toBe(true);

      mockIsCompactViewport.mockReturnValueOnce(true);
      expect(getInitialNavHidden()).toBe(true);
    });

    it('returns false when window is undefined (SSR guard)', () => {
      vi.stubGlobal('window', undefined);
      expect(getInitialNavHidden()).toBe(false);
    });
  });
});
