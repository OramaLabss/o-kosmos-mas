// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

const playGreekAudioMock = vi.hoisted(() => vi.fn<(id: string) => void>());

vi.mock('../../../../components/ui/MythPrimitives', () => ({
  BilingualLabel: ({ el, en }: { el: string; en: string }) => (
    <span data-testid="bilingual-label">
      <span>{el}</span>
      <span>{en}</span>
    </span>
  ),
  MythBadge: ({ children, tone }: { children: ReactNode; tone?: string }) => (
    <span data-testid="myth-badge" data-tone={tone ?? ''}>
      {children}
    </span>
  ),
}));

vi.mock('../../../../services/mythAudio', () => ({
  playGreekAudio: playGreekAudioMock,
}));

import { ChildActivityGrid } from '../ChildActivityGrid';

describe('ChildActivityGrid', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('navigates and plays Greek audio for all four activity destination tiles', () => {
    const onNavigate = vi.fn<(path: string) => void>();
    render(
      <ChildActivityGrid
        currentLevel={4}
        hasUnplayedUnlockedLevel={false}
        hasVillageGifts={false}
        onNavigate={onNavigate}
      />,
    );

    expect(screen.getByRole('region', { name: 'Game destinations' })).toBeTruthy();
    expect(screen.getByText('Odyssey Map • Lvl 4')).toBeTruthy();
    expect(screen.queryByText('Δώρο! • Gift')).toBeNull();
    expect(screen.queryByText('Νέο!')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Ανοιχτός Κόσμος (Open World, My Village)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Χάρτης Οδύσσειας (Odyssey Map)' }));
    fireEvent.click(
      screen.getByRole('button', { name: "Ώρα Παραμυθιού (Story Time, Aesop's Fables)" }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Μικρά Παιχνίδια (Mini Games, Quick Quests)' }),
    );

    expect(playGreekAudioMock.mock.calls).toEqual([
      ['ui_anoichtos_kosmos'],
      ['ui_chartis_odysseias'],
      ['ui_ora_paramythiou'],
      ['ui_mikra_paichnidia'],
    ]);
    expect(onNavigate.mock.calls).toEqual([
      ['/kid/village'],
      ['/kid/map'],
      ['/kid/stories'],
      ['/kid/games'],
    ]);
  });

  it('shows gift and new badges when hasVillageGifts and hasUnplayedUnlockedLevel are true', () => {
    render(
      <ChildActivityGrid
        currentLevel={2}
        hasUnplayedUnlockedLevel
        hasVillageGifts
        onNavigate={vi.fn<(path: string) => void>()}
      />,
    );

    expect(screen.getByText('Δώρο! • Gift')).toBeTruthy();
    expect(screen.getByText('Νέο!')).toBeTruthy();
    expect(screen.getByText('3D Κόσμος • Explore')).toBeTruthy();
  });
});
