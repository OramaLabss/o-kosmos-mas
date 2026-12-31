// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
  FlagBadgeList: () => <span data-testid="flags" />,
  VocabImagePreview: (props: { item: { id: string } }) => (
    <span data-testid={`img-${props.item.id}`} />
  ),
}));

import { VocabAuditSection, type VocabFilter } from '../VocabAuditSection';

const snapshot = {
  summary: {
    totalVocab: 3,
    vocabWithImages: 2,
    vocabMissingImages: 1,
    vocabSharedImages: 1,
  },
  vocab: [
    {
      id: 'w1',
      wordEl: 'γάτα',
      wordEn: 'cat',
      phonetic: 'gata',
      emoji: '🐱',
      imageUrl: 'https://cdn.example.com/cat.png',
      audioId: 'cat',
      normalizedTiles: ['Γ', 'Α', 'Τ', 'Α'],
      themeLabels: ['Animals'],
      usedIn: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'],
      sharedImageWithIds: ['w2'],
      flags: [{ code: 'drift', severity: 'warning', message: 'Shared image' }],
    },
    {
      id: 'w2',
      wordEl: 'σκύλος',
      wordEn: 'dog',
      phonetic: 'skylos',
      emoji: '🐶',
      imageUrl: 'https://cdn.example.com/cat.png',
      audioId: 'dog',
      normalizedTiles: ['Σ', 'Κ'],
      themeLabels: ['Animals'],
      usedIn: ['Agora'],
      sharedImageWithIds: [],
      flags: [],
    },
    {
      id: 'w3',
      wordEl: 'νερό',
      wordEn: 'water',
      phonetic: 'nero',
      emoji: '💧',
      imageUrl: null,
      audioId: 'water',
      normalizedTiles: ['Ν', 'Ε', 'Ρ', 'Ο'],
      themeLabels: ['Food'],
      usedIn: ['Taverna'],
      sharedImageWithIds: [],
      flags: [{ code: 'missing', severity: 'error', message: 'Missing img' }],
    },
  ],
} as unknown as ContentAuditSnapshot;

describe('VocabAuditSection', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders vocab cards, truncates usedIn list past 4, and triggers filter buttons', () => {
    const onFilterChange = vi.fn<(f: VocabFilter) => void>();
    render(
      <VocabAuditSection
        snapshot={snapshot}
        searchQuery=""
        vocabFilter="all"
        onVocabFilterChange={onFilterChange}
        brokenImages={{}}
        onImageError={vi.fn<(url: string) => void>()}
        activeAudioId={null}
        onPlayAudio={vi.fn<(id: GreekAudioId) => void>()}
      />,
    );

    expect(screen.getByText('γάτα')).toBeTruthy();
    expect(screen.getByText('+2 more')).toBeTruthy();
    expect(screen.getAllByText('https://cdn.example.com/cat.png')).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: /Shared Image/ }));
    expect(onFilterChange).toHaveBeenCalledWith('shared_image');
  });

  it.each([
    ['has_image', 'w1', 'w3'],
    ['shared_image', 'w1', 'w2'],
    ['missing_image', 'w3', 'w1'],
    ['flagged', 'w1', 'w2'],
  ] as const)('filters by vocabFilter=%s', (filter, presentId, absentId) => {
    render(
      <VocabAuditSection
        snapshot={snapshot}
        searchQuery=""
        vocabFilter={filter}
        onVocabFilterChange={vi.fn<(f: VocabFilter) => void>()}
        brokenImages={{}}
        onImageError={vi.fn<(url: string) => void>()}
        activeAudioId={null}
        onPlayAudio={vi.fn<(id: GreekAudioId) => void>()}
      />,
    );
    expect(screen.getByTestId(`img-${presentId}`)).toBeTruthy();
    expect(screen.queryByTestId(`img-${absentId}`)).toBeNull();
  });

  it('filters by searchQuery across fields and shows empty state on no match', () => {
    const { rerender } = render(
      <VocabAuditSection
        snapshot={snapshot}
        searchQuery="taverna"
        vocabFilter="all"
        onVocabFilterChange={vi.fn<(f: VocabFilter) => void>()}
        brokenImages={{}}
        onImageError={vi.fn<(url: string) => void>()}
        activeAudioId={null}
        onPlayAudio={vi.fn<(id: GreekAudioId) => void>()}
      />,
    );
    expect(screen.getByText('νερό')).toBeTruthy();
    expect(screen.queryByText('γάτα')).toBeNull();

    rerender(
      <VocabAuditSection
        snapshot={snapshot}
        searchQuery="zzzz-not-found"
        vocabFilter="all"
        onVocabFilterChange={vi.fn<(f: VocabFilter) => void>()}
        brokenImages={{}}
        onImageError={vi.fn<(url: string) => void>()}
        activeAudioId={null}
        onPlayAudio={vi.fn<(id: GreekAudioId) => void>()}
      />,
    );
    expect(screen.getByText('No vocabulary entries match the current filter.')).toBeTruthy();
  });
});
