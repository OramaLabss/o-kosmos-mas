// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { AesopFable, StoryImageHotspot } from '../../../core/types';

vi.mock('lucide-react', () => ({
  Sparkles: () => <span data-testid="icon-sparkles" />,
}));

vi.mock('../StoryHotspotOverlay', () => ({
  StoryHotspotOverlay: ({ chapterNumber }: { chapterNumber: number }) => (
    <div data-testid="hotspot-overlay" data-chapter={String(chapterNumber)} />
  ),
}));

import { StoryStageMedia } from '../StoryStageMedia';

const FABLE: AesopFable = {
  id: 'lion-and-mouse',
  title: 'The Lion & the Mouse',
  titleEl: 'Το Λιοντάρι και το Ποντίκι',
  imageSrc: '/lion-main.webp',
  durationLabel: '10m',
  durationSeconds: 600,
  sceneCaption: 'Scene',
  sceneCaptionEl: 'Σκηνή',
  moral: 'Moral',
  moralEl: 'Δίδαγμα',
  paletteAccent: '#60A5FA',
  promptQuestion: 'Q?',
  promptQuestionEl: 'Ε;',
  introAudioId: 'story_lion_intro',
  moralAudioId: 'story_lion_moral',
  featuredWordIds: [],
  choices: [],
  startNodeKey: 'intro',
  nodes: {
    intro: {
      nodeKey: 'intro',
      nodeType: 'intro',
      chapterNumber: 1,
      totalChapters: 3,
      textEl: 'Α',
      textEn: 'A',
      audioId: 'story_lion_intro',
    },
    ch2: {
      nodeKey: 'ch2',
      nodeType: 'choice_outcome',
      chapterNumber: 2,
      totalChapters: 3,
      textEl: 'Β',
      textEn: 'B',
      imageSrc: '/lion-adventure.webp',
      audioId: 'story_lion_journey',
    },
  },
};

describe('StoryStageMedia', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('preloads fable images, crossfades when activeImageSrc changes, and toggles navHidden progress bar', () => {
    let rafCb: FrameRequestCallback | null = null;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCb = cb;
      return 77;
    });
    const cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const baseProps = {
      activeFable: FABLE,
      activeHotspots: [] as StoryImageHotspot[],
      discoveredSet: new Set<GreekAudioId>(),
      chapterNumber: 2,
      totalChapters: 3,
      chapterBadgeText: 'Κεφ. 2/3',
      progressPercent: 45,
      visibleCallout: null,
      onHotspotClick: vi.fn<(h: StoryImageHotspot) => void>(),
      onReplayCalloutWord: vi.fn<(id: GreekAudioId) => void>(),
      onDismissCallout: vi.fn<() => void>(),
    };

    const { container, rerender, unmount } = render(
      <StoryStageMedia {...baseProps} activeImageSrc="/lion-main.webp" navHidden={false} />,
    );

    expect(screen.getByAltText('Το Λιοντάρι και το Ποντίκι (The Lion & the Mouse)')).toHaveAttribute(
      'src',
      '/lion-main.webp',
    );
    expect(screen.getByLabelText('Chapter 2 of 3')).toHaveTextContent('Κεφ. 2/3');
    expect(screen.getByTestId('hotspot-overlay')).toHaveAttribute('data-chapter', '2');
    expect(container.querySelectorAll('img')).toHaveLength(1);

    // Switch image + enable navHidden -> renders previous image underneath and bottom progress bar
    rerender(
      <StoryStageMedia {...baseProps} activeImageSrc="/lion-adventure.webp" navHidden />,
    );

    expect(container.querySelectorAll('img')).toHaveLength(2);
    const activeImg = screen.getByAltText('Το Λιοντάρι και το Ποντίκι (The Lion & the Mouse)');
    expect(activeImg.className).toContain('opacity-0');

    // RAF triggers fade-in
    act(() => {
      rafCb?.(16);
    });
    expect(activeImg.className).toContain('opacity-100');

    // 550ms timeout clears prevImageSrc
    act(() => {
      vi.advanceTimersByTime(550);
    });
    expect(container.querySelectorAll('img')).toHaveLength(1);

    // Rapid switch + unmount cleans up pending RAF & timer; also handles fable with undefined nodes
    rerender(
      <StoryStageMedia
        {...baseProps}
        activeFable={{ ...FABLE, nodes: undefined as unknown as AesopFable['nodes'] }}
        activeImageSrc="/lion-goodnight.webp"
        navHidden={false}
      />,
    );
    unmount();
    expect(cancelRafSpy).toHaveBeenCalledWith(77);
  });
});
