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
}));

import { StoriesAuditSection } from '../StoriesAuditSection';

const snapshot = {
  stories: [
    {
      id: 'tortoise',
      titleEn: 'Tortoise & Hare',
      titleEl: 'Χελώνα και Λαγός',
      durationLabel: '3 min',
      imageSrc: '/images/tortoise.png',
      moralEl: 'Η υπομονή κερδίζει',
      moralEn: 'Patience wins',
      hotspots: [{ id: 'h1', wordId: 'w1', wordEl: 'χελώνα', wordEn: 'tortoise', xPct: 30, yPct: 40 }],
      flags: [],
      nodes: [
        {
          nodeKey: 'n1',
          chapterNumber: 1,
          chapterTitleEl: 'Αρχή',
          chapterTitleEn: 'Start',
          audioId: 'ch1',
          textEl: 'Μια φορά...',
          textEn: 'Once upon...',
          imageSrc: '/images/ch1.png',
          promptEl: 'Τι κάνεις;',
          promptEn: 'What do you do?',
          choices: [{ id: 'c1', labelEl: 'Τρέχεις', labelEn: 'Run', nextNodeKey: 'n2' }],
        },
        {
          nodeKey: 'n2',
          chapterNumber: 2,
          chapterTitleEl: null,
          chapterTitleEn: null,
          audioId: 'ch2',
          textEl: 'Τέλος.',
          textEn: 'The end.',
          imageSrc: null,
          promptEl: null,
          promptEn: 'Fallback Prompt',
          choices: [{ id: 'c2', labelEl: 'Ξανά', labelEn: 'Again', nextNodeKey: 'n1' }],
        },
        {
          nodeKey: 'n3',
          chapterNumber: 3,
          chapterTitleEl: null,
          chapterTitleEn: null,
          audioId: 'ch3',
          textEl: 'Επίλογος.',
          textEn: 'Epilogue.',
          imageSrc: null,
          promptEl: null,
          promptEn: null,
          choices: [{ id: 'c3', labelEl: 'Αρχή', labelEn: 'Start', nextNodeKey: 'n1' }],
        },
      ],
    },
    {
      id: 'fox',
      titleEn: 'Fox & Grapes',
      titleEl: 'Αλεπού και Σταφύλια',
      durationLabel: '2 min',
      imageSrc: '/images/fox.png',
      moralEl: 'Μην τα παρατάς',
      moralEn: 'Do not give up',
      hotspots: [],
      flags: [],
      nodes: [
        {
          nodeKey: 'f1',
          chapterNumber: 1,
          chapterTitleEl: null,
          chapterTitleEn: null,
          audioId: 'fch1',
          textEl: 'Η αλεπού είδε σταφύλια.',
          textEn: 'The fox saw grapes.',
          imageSrc: null,
          promptEl: null,
          promptEn: null,
          choices: [],
        },
      ],
    },
  ],
} as unknown as ContentAuditSnapshot;

describe('StoriesAuditSection', () => {
  afterEach(() => {
    cleanup();
  });

  it('handles empty stories list cleanly without crashing', () => {
    const emptySnapshot = { stories: [] } as unknown as ContentAuditSnapshot;
    const { container } = render(
      <StoriesAuditSection
        snapshot={emptySnapshot}
        activeAudioId={null}
        onPlayAudio={vi.fn<(id: GreekAudioId) => void>()}
      />,
    );
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });

  it('renders selected story hotspots, chapters, choices, and switches stories', () => {
    render(
      <StoriesAuditSection
        snapshot={snapshot}
        activeAudioId={null}
        onPlayAudio={vi.fn<(id: GreekAudioId) => void>()}
      />,
    );

    expect(screen.getByText(/Tortoise & Hare • 3 min/)).toBeTruthy();
    expect(screen.getByText('χελώνα (30%, 40%)')).toBeTruthy();
    expect(screen.getByText('Αρχή — Start')).toBeTruthy();
    expect(screen.getByText('Branching Choices (Τι κάνεις;)')).toBeTruthy();
    expect(screen.getByText('Branching Choices (Fallback Prompt)')).toBeTruthy();
    expect(screen.getByText('Branching Choices (Decision)')).toBeTruthy();
    expect(screen.getByAltText('n1')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Fox & Grapes (Αλεπού και Σταφύλια)' }));
    expect(screen.getByText('The fox saw grapes.')).toBeTruthy();
    expect(screen.queryByText('Patience wins')).toBeNull();
  });
});
