// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { StoryImageHotspot } from '../../../core/types';

vi.mock('lucide-react', () => ({
  Check: () => <span data-testid="icon-check" />,
  Sparkles: () => <span data-testid="icon-sparkles" />,
  Volume2: () => <span data-testid="icon-volume" />,
  X: () => <span data-testid="icon-close" />,
}));

vi.mock('../../../core/greekAudioCatalog', () => ({
  GREEK_AUDIO_CATALOG: {
    word_liontari: { el: 'Λιοντάρι', en: 'Lion', phonetic: 'lee-on-TA-ree' },
    word_pontiki: { el: 'Ποντίκι', en: 'Mouse', phonetic: '' },
    word_elia: { el: 'Ελιά', en: 'Olive tree', phonetic: 'el-YA' },
  },
}));

vi.mock('../storyTimeHelpers', () => ({
  getCalloutPositionStyle: (xPct: number, yPct: number) => ({
    style: { left: `${xPct}%`, top: `${yPct}%` },
    alignClass: '-translate-x-1/2',
  }),
}));

import { StoryHotspotOverlay } from '../StoryHotspotOverlay';

const HOTSPOTS: StoryImageHotspot[] = [
  { id: 'hs-1', wordId: 'word_liontari', xPct: 48, yPct: 62, accentChapters: [1] },
  { id: 'hs-2', wordId: 'word_pontiki', xPct: 70, yPct: 78, accentChapters: [2] },
  { id: 'hs-3', wordId: 'word_elia', xPct: 19, yPct: 32, accentChapters: [1] },
  { id: 'hs-unknown', wordId: 'unknown_id' as GreekAudioId, xPct: 10, yPct: 10 },
];

describe('StoryHotspotOverlay', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders discovered, target-prompt, accented-chapter, and active-callout hotspots while skipping unknown catalog ids', () => {
    const onHotspotClick = vi.fn<(hs: StoryImageHotspot) => void>();
    const onReplayCalloutWord = vi.fn<(id: GreekAudioId) => void>();
    const onDismissCallout = vi.fn<() => void>();

    const { rerender } = render(
      <StoryHotspotOverlay
        activeHotspots={HOTSPOTS}
        discoveredSet={new Set<GreekAudioId>(['word_liontari'])}
        readPromptWordId={'word_pontiki' as GreekAudioId}
        chapterNumber={1}
        visibleCallout={{
          fableId: 'lion-and-mouse',
          wordId: 'word_liontari',
          xPct: 48,
          yPct: 62,
        }}
        onHotspotClick={onHotspotClick}
        onReplayCalloutWord={onReplayCalloutWord}
        onDismissCallout={onDismissCallout}
      />,
    );

    // 3 valid hotspots rendered + 2 callout buttons (Replay + Close)
    const lionBtn = screen.getByRole('button', {
      name: 'Λιοντάρι (Lion) — Tap to hear in Greek',
    });
    const mouseBtn = screen.getByRole('button', {
      name: 'Ποντίκι (Mouse) — Tap to hear in Greek',
    });
    const oliveBtn = screen.getByRole('button', {
      name: 'Ελιά (Olive tree) — Tap to hear in Greek',
    });

    expect(lionBtn.querySelector('[data-testid="icon-check"]')).not.toBeNull();
    expect(mouseBtn.querySelector('[data-testid="icon-sparkles"]')).not.toBeNull();
    expect(oliveBtn.querySelector('[data-testid="icon-volume"]')).not.toBeNull();

    fireEvent.click(oliveBtn);
    expect(onHotspotClick).toHaveBeenCalledWith(HOTSPOTS[2]);

    // Callout card with phonetic
    const callout = screen.getByRole('status');
    expect(callout).toHaveTextContent('Λιοντάρι');
    expect(callout).toHaveTextContent('lee-on-TA-ree');
    expect(callout).toHaveTextContent('• Lion');

    fireEvent.click(screen.getByRole('button', { name: 'Replay Λιοντάρι' }));
    expect(onReplayCalloutWord).toHaveBeenCalledWith('word_liontari');

    fireEvent.click(screen.getByRole('button', { name: 'Close word card' }));
    expect(onDismissCallout).toHaveBeenCalledTimes(1);

    // Callout without phonetic & non-accented chapter
    rerender(
      <StoryHotspotOverlay
        activeHotspots={HOTSPOTS}
        discoveredSet={new Set<GreekAudioId>()}
        chapterNumber={5}
        visibleCallout={{
          fableId: 'lion-and-mouse',
          wordId: 'word_pontiki',
          xPct: 70,
          yPct: 78,
        }}
        onHotspotClick={onHotspotClick}
        onReplayCalloutWord={onReplayCalloutWord}
        onDismissCallout={onDismissCallout}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('• Mouse');

    // No callout when visibleCallout is null
    rerender(
      <StoryHotspotOverlay
        activeHotspots={HOTSPOTS}
        discoveredSet={new Set<GreekAudioId>()}
        chapterNumber={5}
        visibleCallout={null}
        onHotspotClick={onHotspotClick}
        onReplayCalloutWord={onReplayCalloutWord}
        onDismissCallout={onDismissCallout}
      />,
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
