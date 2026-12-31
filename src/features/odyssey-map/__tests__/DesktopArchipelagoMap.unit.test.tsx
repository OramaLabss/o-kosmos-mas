// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IslandQuestDef } from '../../../core/islandQuests';
import type { ChildProfile, CurriculumLevel } from '../../../core/types';
import type { ResolvedLevelItem } from '../archipelagoLayout';

const mockGetCalloutLeftPct = vi.fn<(term: 1 | 2 | 3 | undefined) => number>();

vi.mock('lucide-react', () => ({
  Lock: () => <svg data-testid="lock-icon" aria-hidden="true" />,
  Play: () => <svg data-testid="play-icon" aria-hidden="true" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  BilingualLabel: ({ el, en }: { el: string; en: string }) => (
    <span>
      {el} | {en}
    </span>
  ),
  MythAvatar: ({ name }: { name: string }) => <div data-testid="myth-avatar">{name}</div>,
  MythButton: ({
    children,
    disabled,
    icon,
    onClick,
  }: {
    children: ReactNode;
    disabled?: boolean;
    icon?: ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {icon}
      {children}
    </button>
  ),
}));

vi.mock('../archipelagoLayout', () => ({
  ARCHIPELAGO_NODE_LAYOUT: {
    'level-1': { leftPct: 9, topPx: 168 },
  },
  getCalloutLeftPct: (term: 1 | 2 | 3 | undefined) => mockGetCalloutLeftPct(term),
}));

vi.mock('../ArchipelagoSvgMap', () => ({
  ArchipelagoSvgMap: () => <div data-testid="archipelago-svg-map" />,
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

import { DesktopArchipelagoMap } from '../DesktopArchipelagoMap';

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

const mkItem = (id: string, state: ResolvedLevelItem['state']): ResolvedLevelItem => ({
  level: {
    id,
    levelIndex: id === 'level-1' ? 1 : 2,
    termNumber: 1,
    islandName: 'Harbor',
    islandNameEl: 'Λιμάνι',
    title: id === 'level-1' ? 'Greetings' : 'Numbers',
    titleEl: id === 'level-1' ? 'Χαιρετισμοί' : 'Αριθμοί',
    skillTopic: 'Basics',
  },
  state,
  starsEarned: 3,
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

describe('DesktopArchipelagoMap', () => {
  beforeEach(() => {
    mockGetCalloutLeftPct.mockReset();
    mockGetCalloutLeftPct.mockReturnValue(48);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders term headers, svg map, ready callout card, positioned nodes, and triggers callbacks', () => {
    const onSelectNode = vi.fn<(item: ResolvedLevelItem) => void>();
    const onOpenChallenge = vi.fn<(level: CurriculumLevel) => void>();
    const item1 = mkItem('level-1', 'current');
    const itemUnmapped = mkItem('level-unmapped', 'unlocked');

    render(
      <DesktopArchipelagoMap
        resolvedLevels={[item1, itemUnmapped]}
        selectedItem={item1}
        selectedQuest={MOCK_QUEST}
        activeChild={MOCK_CHILD}
        isSchoolLinked={false}
        isSelectedLocked={false}
        hasLockedTerm3={false}
        onSelectNode={onSelectNode}
        onOpenChallenge={onOpenChallenge}
      />,
    );

    expect(screen.getByRole('region', { name: 'Aegean Islands Path' })).toBeInTheDocument();
    expect(screen.getByTestId('archipelago-svg-map')).toBeInTheDocument();
    expect(screen.queryByText(/Unlocks in Term 3/)).not.toBeInTheDocument();
    expect(screen.getByText('👋 Επ. 1 • Lvl 1')).toBeInTheDocument();
    expect(screen.getByText('Έτοιμο • Ready')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /PLAY • Πάμε!/i }));
    expect(onOpenChallenge).toHaveBeenCalledWith(item1.level);

    fireEvent.click(screen.getByTestId('node-level-1'));
    expect(onSelectNode).toHaveBeenCalledWith(item1);
    expect(screen.getByTestId('node-level-1')).toHaveAttribute('data-selected', 'true');
    expect(screen.getByTestId('node-level-unmapped')).toHaveAttribute('data-selected', 'false');
  });

  it('renders locked Term 3 pill, locked callout state, completed state, school-linked state, and handles undefined selectedItem', () => {
    const { rerender } = render(
      <DesktopArchipelagoMap
        resolvedLevels={[]}
        selectedItem={mkItem('level-1', 'teacher_locked')}
        selectedQuest={null}
        activeChild={MOCK_CHILD}
        isSchoolLinked
        isSelectedLocked
        hasLockedTerm3
        onSelectNode={vi.fn<(item: ResolvedLevelItem) => void>()}
        onOpenChallenge={vi.fn<(level: CurriculumLevel) => void>()}
      />,
    );

    expect(screen.getByText(/Unlocks in Term 3 • Teacher Controlled/)).toBeInTheDocument();
    expect(screen.getByText('Κλειδωμένο • Locked')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Κλειδωμένο/i })).toBeDisabled();

    rerender(
      <DesktopArchipelagoMap
        resolvedLevels={[]}
        selectedItem={mkItem('level-1', 'completed')}
        selectedQuest={null}
        activeChild={MOCK_CHILD}
        isSchoolLinked
        isSelectedLocked={false}
        hasLockedTerm3={false}
        onSelectNode={vi.fn<(item: ResolvedLevelItem) => void>()}
        onOpenChallenge={vi.fn<(level: CurriculumLevel) => void>()}
      />,
    );
    expect(screen.getByText('Ολοκληρώθηκε • Done')).toBeInTheDocument();

    rerender(
      <DesktopArchipelagoMap
        resolvedLevels={[]}
        selectedItem={mkItem('level-1', 'unlocked')}
        selectedQuest={null}
        activeChild={MOCK_CHILD}
        isSchoolLinked
        isSelectedLocked={false}
        hasLockedTerm3={false}
        onSelectNode={vi.fn<(item: ResolvedLevelItem) => void>()}
        onOpenChallenge={vi.fn<(level: CurriculumLevel) => void>()}
      />,
    );
    expect(screen.getByText('Unlocked by Teacher')).toBeInTheDocument();

    rerender(
      <DesktopArchipelagoMap
        resolvedLevels={[]}
        selectedItem={undefined}
        selectedQuest={null}
        activeChild={MOCK_CHILD}
        isSchoolLinked={false}
        isSelectedLocked={false}
        hasLockedTerm3={false}
        onSelectNode={vi.fn<(item: ResolvedLevelItem) => void>()}
        onOpenChallenge={vi.fn<(level: CurriculumLevel) => void>()}
      />,
    );
    expect(screen.queryByRole('button', { name: /PLAY/i })).not.toBeInTheDocument();
  });
});
