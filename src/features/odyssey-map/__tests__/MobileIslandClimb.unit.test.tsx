// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IslandQuestDef } from '../../../core/islandQuests';
import type { ChildProfile, CurriculumLevel } from '../../../core/types';
import type { ResolvedLevelItem } from '../archipelagoLayout';

vi.mock('../../../components/ui/MythPrimitives', () => ({
  BilingualLabel: ({ el, en }: { el: string; en: string }) => (
    <span>
      {el} | {en}
    </span>
  ),
  MythButton: ({
    children,
    disabled,
    onClick,
  }: {
    children: ReactNode;
    disabled?: boolean;
    onClick?: () => void;
  }) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock('../IslandNodeMarker', () => ({
  IslandNodeMarker: ({
    item,
    isSelected,
    onSelect,
  }: {
    item: ResolvedLevelItem;
    isSelected: boolean;
    onSelect: (i: ResolvedLevelItem) => void;
  }) => (
    <button
      type="button"
      data-testid={`node-${item.level.id}`}
      data-selected={String(isSelected)}
      onClick={() => onSelect(item)}
    >
      {item.level.title}
    </button>
  ),
}));

import { MobileIslandActionBar, MobileIslandClimb } from '../MobileIslandClimb';

const MOCK_CHILD: ChildProfile = {
  id: 'child-1',
  displayName: 'Elena',
  age: 6,
  classroomId: null,
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  starBalance: 0,
  laurelPoints: 0,
  dailyMinutesToday: 0,
  completedLevelIds: [],
  levelStars: {},
  unlockedGifts: [],
};

const mkItem = (id: string, levelIndex: number, termNumber: 1 | 2 | 3, state: ResolvedLevelItem['state']): ResolvedLevelItem => ({
  level: {
    id,
    levelIndex,
    termNumber,
    islandName: `Island ${levelIndex}`,
    islandNameEl: `Νησί ${levelIndex}`,
    title: `Title ${levelIndex}`,
    titleEl: `Τίτλος ${levelIndex}`,
    skillTopic: 'Topic',
  },
  state,
  starsEarned: 0,
  lockedReason: null,
});

const MOCK_QUEST: IslandQuestDef = {
  levelId: 'level-1',
  themeKey: 'greetings',
  emoji: '👋',
  wordIds: [],
  recommendedMiniGame: 'listen_match',
  steps: [],
};

describe('MobileIslandClimb', () => {
  afterEach(() => {
    cleanup();
  });

  it('groups levels by terms 1, 2, 3 and forwards node selections', () => {
    const onSelectNode = vi.fn<(item: ResolvedLevelItem) => void>();
    const items = [
      mkItem('l1', 1, 1, 'current'),
      mkItem('l2', 2, 1, 'sequence_locked'),
      mkItem('l3', 3, 2, 'teacher_locked'),
      mkItem('l4', 4, 3, 'teacher_locked'),
    ];

    render(
      <MobileIslandClimb
        resolvedLevels={items}
        selectedLevelId="l1"
        activeChild={MOCK_CHILD}
        isSchoolLinked={false}
        onSelectNode={onSelectNode}
      />,
    );

    expect(screen.getByText(/Περίοδος 1 • Λιμάνι Αιγαίου/)).toBeInTheDocument();
    expect(screen.getByText(/Περίοδος 2 • Νησιά Αιγαίου/)).toBeInTheDocument();
    expect(screen.getByText(/Περίοδος 3 • Όλυμπος/)).toBeInTheDocument();

    expect(screen.getByTestId('node-l1')).toHaveAttribute('data-selected', 'true');
    expect(screen.getByTestId('node-l2')).toHaveAttribute('data-selected', 'false');

    fireEvent.click(screen.getByTestId('node-l3'));
    expect(onSelectNode).toHaveBeenCalledWith(items[2]);
  });
});

describe('MobileIslandActionBar', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders ready family-mode item and triggers onOpenChallenge', () => {
    const onOpenChallenge = vi.fn<(level: CurriculumLevel) => void>();
    const item = mkItem('l1', 1, 1, 'current');

    render(
      <MobileIslandActionBar
        selectedItem={item}
        selectedQuest={MOCK_QUEST}
        isSchoolLinked={false}
        isSelectedLocked={false}
        onOpenChallenge={onOpenChallenge}
      />,
    );

    expect(screen.getByText('👋 Επ. 1')).toBeInTheDocument();
    expect(screen.getByText('Έτοιμο • Ready')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Πάμε! • PLAY' }));
    expect(onOpenChallenge).toHaveBeenCalledWith(item.level);
  });

  it('renders locked, completed, and school-linked unlocked states', () => {
    const { rerender } = render(
      <MobileIslandActionBar
        selectedItem={mkItem('l2', 2, 2, 'teacher_locked')}
        selectedQuest={null}
        isSchoolLinked
        isSelectedLocked
        onOpenChallenge={vi.fn<(level: CurriculumLevel) => void>()}
      />,
    );

    expect(screen.getByText('Επ. 2')).toBeInTheDocument();
    expect(screen.getByText('Κλειδωμένο')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Locked' })).toBeDisabled();

    rerender(
      <MobileIslandActionBar
        selectedItem={mkItem('l2', 2, 2, 'completed')}
        selectedQuest={null}
        isSchoolLinked={false}
        isSelectedLocked={false}
        onOpenChallenge={vi.fn<(level: CurriculumLevel) => void>()}
      />,
    );
    expect(screen.getByText('Ξανά • Replay')).toBeInTheDocument();

    rerender(
      <MobileIslandActionBar
        selectedItem={mkItem('l2', 2, 2, 'unlocked')}
        selectedQuest={null}
        isSchoolLinked
        isSelectedLocked={false}
        onOpenChallenge={vi.fn<(level: CurriculumLevel) => void>()}
      />,
    );
    expect(screen.getByText('Ανοιχτό')).toBeInTheDocument();
  });
});
