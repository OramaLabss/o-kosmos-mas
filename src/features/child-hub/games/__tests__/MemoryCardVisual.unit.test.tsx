// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../../core/greekAudioCatalog';
import type { VocabularyWord } from '../../../../core/types';

vi.mock('../../../../core/islandQuests', () => ({
  WORD_EMOJI_MAP: {
    word_milo: '🍎',
    word_asteri: '⭐',
  },
}));

import {
  COLOR_SPLATTER_CONFIG,
  GeometricShapeSvg,
  MemoryCardVisual,
  PaintSplatterSvg,
} from '../MemoryCardVisual';

function makeWord(overrides: Partial<VocabularyWord> & { id: GreekAudioId }): VocabularyWord {
  return {
    wordEl: 'Λέξη',
    wordEn: 'Word',
    phonetic: 'LEK-see',
    category: 'word',
    audioUrlEl: '/audio/word.mp3',
    imageUrl: null,
    ...overrides,
  };
}

describe('MemoryCardVisual', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders paint splatter SVGs for color words including custom white background', () => {
    const { rerender } = render(
      <MemoryCardVisual word={makeWord({ id: 'word_mple', wordEn: 'Blue' })} size="card" />,
    );
    expect(screen.getByRole('img', { name: 'Blue paint splatter' })).toBeTruthy();

    rerender(
      <MemoryCardVisual word={makeWord({ id: 'word_aspro', wordEn: 'White' })} size="clue" />,
    );
    const whiteSvg = screen.getByRole('img', { name: 'White paint splatter' });
    expect(whiteSvg.parentElement?.className).toContain('bg-gradient-to-br');
    expect(whiteSvg.parentElement?.className).toContain('h-16 w-16');
  });

  it('renders GeometricShapeSvg for every supported shape word id', () => {
    const shapeIds: GreekAudioId[] = [
      'word_kyklos',
      'word_trigono',
      'word_tetragono',
      'word_asteri',
      'word_kardia',
      'word_orthogonio',
      'word_oval',
      'word_romvos',
      'word_pentagono',
      'word_exagono',
      'word_imikyklio',
      'word_trapezio',
    ];

    for (const id of shapeIds) {
      const { unmount } = render(
        <MemoryCardVisual
          word={makeWord({ id, wordEn: `Shape-${id}` })}
          themeKey="shapes"
          size="card"
        />,
      );
      expect(screen.getByRole('img', { name: `Shape-${id} shape` })).toBeTruthy();
      unmount();
    }
  });

  it('renders word_asteri as shape only in shapes/colors_shapes themes, and falls back to image/emoji otherwise', () => {
    const { rerender } = render(
      <MemoryCardVisual
        word={makeWord({ id: 'word_asteri', wordEn: 'Star', imageUrl: '/img/star.png' })}
        themeKey="colors_shapes"
      />,
    );
    expect(screen.getByRole('img', { name: 'Star shape' })).toBeTruthy();

    rerender(
      <MemoryCardVisual
        word={makeWord({ id: 'word_asteri', wordEn: 'Star', imageUrl: '/img/star.png' })}
        themeKey="all"
        size="clue"
      />,
    );
    const img = screen.getByRole('img', { name: 'Star' }) as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('/img/star.png');
    expect(img.className).toContain('h-16 w-16');

    rerender(
      <MemoryCardVisual
        word={makeWord({ id: 'word_asteri', wordEn: 'Star', imageUrl: null })}
        size="card"
      />,
    );
    expect(screen.getByText('⭐')).toBeTruthy();
  });

  it('renders imageUrl when present for card size and falls back to mapped emoji or temple default', () => {
    const { rerender } = render(
      <MemoryCardVisual
        word={makeWord({ id: 'word_delfini', wordEn: 'Dolphin', imageUrl: '/img/dolphin.png' })}
        size="card"
      />,
    );
    expect(screen.getByRole('img', { name: 'Dolphin' }).getAttribute('src')).toBe('/img/dolphin.png');

    rerender(
      <MemoryCardVisual word={makeWord({ id: 'word_milo', wordEn: 'Apple' })} size="clue" />,
    );
    expect(screen.getByText('🍎').className).toContain('text-[30px]');

    rerender(
      <MemoryCardVisual word={makeWord({ id: 'word_gala', wordEn: 'Milk' })} size="card" />,
    );
    expect(screen.getByText('🏛️')).toBeTruthy();
  });

  it('exports PaintSplatterSvg and GeometricShapeSvg directly with default className', () => {
    const { rerender } = render(
      <PaintSplatterSvg config={COLOR_SPLATTER_CONFIG.word_kokkino!} label="Red" />,
    );
    expect(screen.getByRole('img', { name: 'Red paint splatter' })).toBeTruthy();

    rerender(<GeometricShapeSvg wordId="word_kyklos" label="Circle" />);
    expect(screen.getByRole('img', { name: 'Circle shape' })).toBeTruthy();
  });
});
