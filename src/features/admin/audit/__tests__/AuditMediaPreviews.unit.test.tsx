// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuditFlag, VocabAuditItem } from '../../../core/contentAuditCatalog';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';

vi.mock('lucide-react', () => {
  const Icon = (props: { className?: string }) => <svg className={props.className} />;
  return { AlertTriangle: Icon, Volume2: Icon, XCircle: Icon };
});

import {
  AudioPlayButton,
  FlagBadgeList,
  LetterStrokePreview,
  VocabImagePreview,
} from '../AuditMediaPreviews';

const baseVocab: VocabAuditItem = {
  id: 'w1',
  wordEl: 'γάτα',
  wordEn: 'cat',
  phonetic: 'GA-ta',
  emoji: '🐱',
  imageUrl: 'https://cdn.example.com/cat.png',
  audioId: 'word_cat' as GreekAudioId,
  normalizedTiles: ['Γ', 'Α', 'Τ', 'Α'],
  themeLabels: ['Animals'],
  usedIn: ['Agora'],
  sharedImageWithIds: [],
  flags: [],
};

describe('AuditMediaPreviews', () => {
  afterEach(() => {
    cleanup();
  });

  describe('FlagBadgeList', () => {
    it('returns null for empty flags array', () => {
      const { container } = render(<FlagBadgeList flags={[]} />);
      expect(container.firstChild).toBeNull();
    });

    it('renders error, warning, and info flags', () => {
      const flags: AuditFlag[] = [
        { code: 'missing', severity: 'error', message: 'Missing audio' },
        { code: 'dup', severity: 'warning', message: 'Duplicate image' },
        { code: 'note', severity: 'info', message: 'Informational note' },
      ];
      render(<FlagBadgeList flags={flags} />);
      expect(screen.getByText('Missing audio')).toBeTruthy();
      expect(screen.getByText('Duplicate image')).toBeTruthy();
      expect(screen.getByText('Informational note')).toBeTruthy();
    });
  });

  describe('AudioPlayButton', () => {
    it('returns null when audioId is null or undefined', () => {
      const onPlay = vi.fn<(id: GreekAudioId) => void>();
      const { container } = render(
        <AudioPlayButton audioId={null} activeAudioId={null} onPlay={onPlay} />,
      );
      expect(container.firstChild).toBeNull();
    });

    it('renders play button and calls onPlay with audioId in both idle and active states', () => {
      const onPlay = vi.fn<(id: GreekAudioId) => void>();
      const id = 'word_cat' as GreekAudioId;
      const { rerender } = render(
        <AudioPlayButton audioId={id} activeAudioId={null} onPlay={onPlay} />,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Play' }));
      expect(onPlay).toHaveBeenCalledWith(id);

      rerender(
        <AudioPlayButton audioId={id} activeAudioId={id} onPlay={onPlay} label="Stop" />,
      );
      expect(screen.getByRole('button', { name: 'Stop' })).toBeTruthy();
    });
  });

  describe('VocabImagePreview', () => {
    it('renders emoji fallback when imageUrl is missing', () => {
      render(
        <VocabImagePreview
          item={{ ...baseVocab, imageUrl: null }}
          brokenImages={{}}
          onImageError={vi.fn<(url: string) => void>()}
        />,
      );
      expect(screen.getByText('Emoji Fallback Only')).toBeTruthy();
      expect(screen.getByText('🐱')).toBeTruthy();
    });

    it('renders broken image banner when imageUrl is in brokenImages map', () => {
      render(
        <VocabImagePreview
          item={baseVocab}
          brokenImages={{ 'https://cdn.example.com/cat.png': true }}
          onImageError={vi.fn<(url: string) => void>()}
        />,
      );
      expect(screen.getByText('Broken Image URL')).toBeTruthy();
      expect(screen.getByText('https://cdn.example.com/cat.png')).toBeTruthy();
    });

    it('renders image, fires onImageError, and displays shared count badge', () => {
      const onImageError = vi.fn<(url: string) => void>();
      render(
        <VocabImagePreview
          item={{ ...baseVocab, sharedImageWithIds: ['w2', 'w3'] }}
          brokenImages={{}}
          onImageError={onImageError}
        />,
      );
      const img = screen.getByAltText('cat (γάτα)');
      fireEvent.error(img);
      expect(onImageError).toHaveBeenCalledWith('https://cdn.example.com/cat.png');
      expect(screen.getByText('Shared ×3')).toBeTruthy();
    });
  });

  describe('LetterStrokePreview', () => {
    it('renders SVG stroke guides and skips empty strokes', () => {
      render(
        <LetterStrokePreview
          upper="Α"
          strokes={[
            [],
            [
              { x: 0.2, y: 0.8 },
              { x: 0.5, y: 0.2 },
              { x: 0.8, y: 0.8 },
            ],
          ]}
        />,
      );
      const svg = screen.getByLabelText('Guide strokes for Α');
      expect(svg.querySelectorAll('polyline')).toHaveLength(1);
      expect(screen.getByText('2')).toBeTruthy();
    });
  });
});
