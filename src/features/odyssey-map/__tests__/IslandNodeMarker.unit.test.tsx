// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile } from '../../../core/types';
import type { ResolvedLevelItem } from '../archipelagoLayout';

vi.mock('lucide-react', () => ({
  Calendar: () => <svg data-testid="calendar-icon" aria-hidden="true" />,
  Check: () => <svg data-testid="check-icon" aria-hidden="true" />,
  Lock: () => <svg data-testid="lock-icon" aria-hidden="true" />,
  Star: ({ className }: { className?: string }) => (
    <svg data-testid="star-icon" className={className} aria-hidden="true" />
  ),
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythAvatar: ({ name, size }: { name: string; size?: string }) => (
    <div data-testid="myth-avatar" data-size={size}>
      {name}
    </div>
  ),
}));

import { IslandNodeMarker } from '../IslandNodeMarker';

function makeChild(overrides: Partial<ChildProfile> = {}): ChildProfile {
  return {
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
    ...overrides,
  };
}

function makeItem(overrides: Partial<ResolvedLevelItem> = {}): ResolvedLevelItem {
  return {
    level: {
      id: 'level-1',
      levelIndex: 1,
      termNumber: 1,
      islandName: 'Harbor',
      islandNameEl: 'Λιμάνι',
      title: 'Greetings',
      titleEl: 'Χαιρετισμοί',
      skillTopic: 'Hello',
    },
    state: 'current',
    starsEarned: 0,
    lockedReason: null,
    ...overrides,
  };
}

describe('IslandNodeMarker', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders current playable node with avatar, ready badge, and triggers onSelect', () => {
    const onSelect = vi.fn<(item: ResolvedLevelItem) => void>();
    const item = makeItem({ state: 'current' });

    render(
      <IslandNodeMarker
        item={item}
        isSelected
        activeChild={makeChild()}
        isSchoolLinked={false}
        onSelect={onSelect}
      />,
    );

    expect(screen.getByTestId('myth-avatar')).toHaveTextContent('Elena');
    expect(screen.getByText('Έτοιμο • Ready')).toBeInTheDocument();

    const btn = screen.getByRole('button', {
      name: 'Επίπεδο 1: Χαιρετισμοί (Greetings), Ready to Play',
    });
    fireEvent.click(btn);
    expect(onSelect).toHaveBeenCalledWith(item);
  });

  it('renders unlocked school-linked node with unlocked-by-teacher labels', () => {
    render(
      <IslandNodeMarker
        item={makeItem({ state: 'unlocked' })}
        isSelected={false}
        activeChild={makeChild()}
        isSchoolLinked
        onSelect={vi.fn<(item: ResolvedLevelItem) => void>()}
      />,
    );

    expect(screen.queryByTestId('myth-avatar')).not.toBeInTheDocument();
    expect(screen.getByText('Ανοιχτό • Teacher')).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Επίπεδο 1: Χαιρετισμοί (Greetings), Unlocked by Teacher, Ready to Play',
      }),
    ).toBeInTheDocument();
  });

  it('renders completed node with check badge, star icons, and unlocked milestone gift', () => {
    const item = makeItem({
      state: 'completed',
      starsEarned: 2,
      level: {
        ...makeItem().level,
        rewardGiftLabel: 'Olive Tree',
        rewardGiftLabelEl: 'Ελιά',
      },
    });

    render(
      <IslandNodeMarker
        item={item}
        isSelected={false}
        activeChild={makeChild({ unlockedGifts: ['Olive Tree'] })}
        isSchoolLinked={false}
        onSelect={vi.fn<(item: ResolvedLevelItem) => void>()}
      />,
    );

    expect(screen.getByTestId('check-icon')).toBeInTheDocument();
    expect(screen.getAllByTestId('star-icon')).toHaveLength(3);
    expect(screen.getByText('Ελιά')).toBeInTheDocument();
    expect(screen.getByText('Olive Tree')).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Επίπεδο 1: Χαιρετισμοί (Greetings), Completed with 2 stars',
      }),
    ).toBeInTheDocument();
  });

  it('renders locked nodes with lock/calendar icons, term chip, gift fallback label, and locked reasons', () => {
    const teacherLocked = makeItem({
      state: 'teacher_locked',
      lockedReason: { el: 'Κλειδωμένο', en: 'Unlocks in Term 3' },
      level: {
        ...makeItem().level,
        termNumber: 3,
        rewardGiftLabel: 'Golden Lyre',
      },
    });

    const { rerender } = render(
      <IslandNodeMarker
        item={teacherLocked}
        isSelected
        activeChild={makeChild()}
        isSchoolLinked
        onSelect={vi.fn<(item: ResolvedLevelItem) => void>()}
      />,
    );

    expect(screen.getByTestId('lock-icon')).toBeInTheDocument();
    expect(screen.getByTestId('calendar-icon')).toBeInTheDocument();
    expect(screen.getByText('Περ. 3 • Term 3')).toBeInTheDocument();
    expect(screen.getAllByText('Golden Lyre')).toHaveLength(2);
    expect(
      screen.getByRole('button', {
        name: 'Επίπεδο 1: Χαιρετισμοί (Greetings), Unlocks in Term 3',
      }),
    ).toBeInTheDocument();

    rerender(
      <IslandNodeMarker
        item={makeItem({ state: 'sequence_locked', lockedReason: null })}
        isSelected={false}
        activeChild={makeChild()}
        isSchoolLinked={false}
        onSelect={vi.fn<(item: ResolvedLevelItem) => void>()}
      />,
    );

    expect(
      screen.getByRole('button', {
        name: 'Επίπεδο 1: Χαιρετισμοί (Greetings), Locked',
      }),
    ).toBeInTheDocument();
  });

  it('renders unlocked gold-cream gift badge when gift is not yet earned on a playable level', () => {
    render(
      <IslandNodeMarker
        item={makeItem({
          state: 'current',
          level: { ...makeItem().level, rewardGiftLabel: 'Sea Shell', rewardGiftLabelEl: 'Κοχύλι' },
        })}
        isSelected={false}
        activeChild={makeChild({ unlockedGifts: [] })}
        isSchoolLinked={false}
        onSelect={vi.fn<(item: ResolvedLevelItem) => void>()}
      />,
    );

    expect(screen.getByText('Κοχύλι')).toBeInTheDocument();
    expect(screen.getByText('Sea Shell')).toBeInTheDocument();
  });
});
