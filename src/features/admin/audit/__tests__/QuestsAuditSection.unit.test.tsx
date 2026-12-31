// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ContentAuditSnapshot } from '../../../../core/contentAuditCatalog';
import type { GreekAudioId } from '../../../../core/greekAudioCatalog';

vi.mock('lucide-react', () => ({
  CheckCircle2: (props: { className?: string }) => <svg className={props.className} />,
}));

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

import { QuestsAuditSection } from '../QuestsAuditSection';

const snapshot = {
  islandQuestSteps: [
    {
      levelId: 'isl-1',
      stepId: 'step-1',
      audioId: 'q1',
      promptEl: 'Βρες το μήλο',
      promptEn: 'Find the apple',
      hintEl: 'Είναι κόκκινο',
      hintEn: 'It is red',
      options: [
        { emoji: '🍎', el: 'μήλο', en: 'apple', isCorrect: true },
        { emoji: '🍋', el: 'λεμόνι', en: 'lemon', isCorrect: false },
      ],
      flags: [],
    },
    {
      levelId: 'isl-2',
      stepId: 'step-2',
      audioId: 'q2',
      promptEl: 'Βρες τη βάρκα',
      promptEn: 'Find the boat',
      hintEl: 'Στη θάλασσα',
      hintEn: 'In the sea',
      options: [{ emoji: '⛵', el: 'βάρκα', en: 'boat', isCorrect: true }],
      flags: [],
    },
  ],
  villageItems: [
    {
      zoneId: 'agora',
      zoneLabelEn: 'Market',
      zoneLabelEl: 'Αγορά',
      wordId: 'v-oil',
      wordEl: 'λάδι',
      wordEn: 'olive oil',
      emoji: '🫒',
      imageUrl: 'https://cdn.example.com/oil.png',
      hintEl: 'Χρυσό υγρό',
      hintEn: 'Golden liquid',
      flags: [],
    },
    {
      zoneId: 'harbour',
      zoneLabelEn: 'Harbour',
      zoneLabelEl: 'Λιμάνι',
      wordId: 'v-fish',
      wordEl: 'ψάρι',
      wordEn: 'fish',
      emoji: '🐟',
      imageUrl: null,
      hintEl: 'Κολυμπάει',
      hintEn: 'It swims',
      flags: [],
    },
  ],
} as unknown as ContentAuditSnapshot;

describe('QuestsAuditSection', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders quest steps and village items with image and emoji fallbacks', () => {
    render(
      <QuestsAuditSection
        snapshot={snapshot}
        searchQuery=""
        activeAudioId={null}
        onPlayAudio={vi.fn<(id: GreekAudioId) => void>()}
      />,
    );
    expect(screen.getByText('Island Quest Questions (2)')).toBeTruthy();
    expect(screen.getByText('Open-World Village Scavenger Hunt (2)')).toBeTruthy();
    expect(screen.getByAltText('olive oil')).toBeTruthy();
    expect(screen.getByText('🐟')).toBeTruthy();
    expect(screen.getByText('Distractor')).toBeTruthy();
  });

  it('filters quests and village items by searchQuery', () => {
    render(
      <QuestsAuditSection
        snapshot={snapshot}
        searchQuery="boat"
        activeAudioId={null}
        onPlayAudio={vi.fn<(id: GreekAudioId) => void>()}
      />,
    );
    expect(screen.getByText('Island Quest Questions (1)')).toBeTruthy();
    expect(screen.getByText('Open-World Village Scavenger Hunt (0)')).toBeTruthy();
    expect(screen.getByText('Find the boat')).toBeTruthy();
    expect(screen.queryByText('Find the apple')).toBeNull();
  });

  it('matches village items by hint and zone labels', () => {
    render(
      <QuestsAuditSection
        snapshot={snapshot}
        searchQuery="golden"
        activeAudioId={null}
        onPlayAudio={vi.fn<(id: GreekAudioId) => void>()}
      />,
    );
    expect(screen.getByText('Open-World Village Scavenger Hunt (1)')).toBeTruthy();
    expect(screen.getByText(/olive oil/)).toBeTruthy();
  });
});
