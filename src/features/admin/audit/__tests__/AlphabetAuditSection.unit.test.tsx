// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ContentAuditSnapshot } from '../../../../core/contentAuditCatalog';
import type { GreekAudioId } from '../../../../core/greekAudioCatalog';

vi.mock('../../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../AuditMediaPreviews', () => ({
  AudioPlayButton: (props: { audioId?: string | null }) => (
    <span data-testid="audio-btn">{props.audioId ?? ''}</span>
  ),
  FlagBadgeList: (props: { flags: readonly unknown[] }) => (
    <span data-testid="flags">{props.flags.length}</span>
  ),
  LetterStrokePreview: (props: { upper: string }) => (
    <span data-testid="stroke-preview">{props.upper}</span>
  ),
}));

import { AlphabetAuditSection } from '../AlphabetAuditSection';

const snapshot = {
  alphabet: [
    {
      id: 'alpha',
      index: 1,
      upper: 'Α',
      lower: 'α',
      nameEl: 'Άλφα',
      nameEn: 'Alpha',
      phoneticHint: 'ah',
      guideStrokes: [[{ x: 0, y: 0 }]],
      audioPath: '/audio/alpha.mp3',
      targetWords: [{ emoji: '⭐', wordEl: 'αστέρι', wordEn: 'star', audioId: 'star' }],
      distractorWords: [{ emoji: '🐱', wordEl: 'γάτα', wordEn: 'cat' }],
      spotInWords: [{ emoji: '🏠', wordEl: 'σπίτι', wordEn: 'house' }],
      flags: [],
    },
    {
      id: 'beta',
      index: 2,
      upper: 'Β',
      lower: 'β',
      nameEl: 'Βήτα',
      nameEn: 'Beta',
      phoneticHint: 'v',
      guideStrokes: [
        [{ x: 0, y: 0 }],
        [{ x: 1, y: 1 }],
      ],
      audioPath: '/audio/beta.mp3',
      targetWords: [{ emoji: '⛵', wordEl: 'βάρκα', wordEn: 'boat', audioId: 'boat' }],
      distractorWords: [],
      spotInWords: [],
      flags: [{ code: 'f1', severity: 'warning', message: 'check' }],
    },
  ],
} as unknown as ContentAuditSnapshot;

describe('AlphabetAuditSection', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders all letters with singular and plural guide stroke labels', () => {
    render(
      <AlphabetAuditSection
        snapshot={snapshot}
        searchQuery=""
        activeAudioId={null}
        onPlayAudio={vi.fn<(id: GreekAudioId) => void>()}
      />,
    );
    expect(screen.getByText(/1 guide stroke$/)).toBeTruthy();
    expect(screen.getByText(/2 guide strokes$/)).toBeTruthy();
    expect(screen.getByText('/audio/alpha.mp3')).toBeTruthy();
  });

  it('filters letters by name, symbol, and target word', () => {
    const { rerender } = render(
      <AlphabetAuditSection
        snapshot={snapshot}
        searchQuery="star"
        activeAudioId={null}
        onPlayAudio={vi.fn<(id: GreekAudioId) => void>()}
      />,
    );
    expect(screen.getByText('Α α')).toBeTruthy();
    expect(screen.queryByText('Β β')).toBeNull();

    rerender(
      <AlphabetAuditSection
        snapshot={snapshot}
        searchQuery="βήτα"
        activeAudioId={null}
        onPlayAudio={vi.fn<(id: GreekAudioId) => void>()}
      />,
    );
    expect(screen.getByText('Β β')).toBeTruthy();
    expect(screen.queryByText('Α α')).toBeNull();
  });
});
