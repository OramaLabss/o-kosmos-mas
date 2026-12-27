// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile } from '../../../core/types';

const playTactileSfxMock = vi.fn<(kind: 'tap' | 'pop' | 'lock') => void>();

vi.mock('lucide-react', () => ({
  ArrowLeft: () => <span data-testid="icon-arrow-left" />,
  Settings: () => <span data-testid="icon-settings" />,
  ShoppingBag: () => <span data-testid="icon-shop" />,
  Trophy: () => <span data-testid="icon-trophy" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythAvatar: ({ name, wearable, companion }: { name: string; wearable: string; companion: string }) => (
    <div data-testid="myth-avatar" data-name={name} data-wearable={wearable} data-companion={companion} />
  ),
  MythButton: ({
    children,
    icon,
    ...rest
  }: ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: string;
    size?: string;
    icon?: ReactNode;
  }) => (
    <button type="button" {...rest}>
      {icon}
      {children}
    </button>
  ),
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (kind: 'tap' | 'pop' | 'lock') => playTactileSfxMock(kind),
}));

import { VillageTopBar } from '../VillageTopBar';

function makeChild(): ChildProfile {
  return {
    id: 'c-1',
    displayName: 'Eleni',
    age: 6,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'baby_pegasus',
    starBalance: 24,
    laurelPoints: 8,
    dailyMinutesToday: 4,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
  };
}

describe('VillageTopBar', () => {
  beforeEach(() => {
    playTactileSfxMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('returns null when hudHidden is true', () => {
    const { container } = render(
      <VillageTopBar
        hudHidden={true}
        activeChild={makeChild()}
        unlockedTrophiesCount={2}
        totalTrophiesCount={5}
        unlockedPropsCount={1}
        totalPropsCount={6}
        onNavigateHome={vi.fn<() => void>()}
        onOpenTrophies={vi.fn<() => void>()}
        onOpenStarShop={vi.fn<() => void>()}
        onOpenSettings={vi.fn<() => void>()}
      />,
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders child badge, reward counts, and triggers all top-bar actions with tactile feedback', () => {
    const onNavigateHome = vi.fn<() => void>();
    const onOpenTrophies = vi.fn<() => void>();
    const onOpenStarShop = vi.fn<() => void>();
    const onOpenSettings = vi.fn<() => void>();

    const { rerender } = render(
      <VillageTopBar
        hudHidden={false}
        activeChild={makeChild()}
        unlockedTrophiesCount={2}
        totalTrophiesCount={5}
        unlockedPropsCount={3}
        totalPropsCount={6}
        onNavigateHome={onNavigateHome}
        onOpenTrophies={onOpenTrophies}
        onOpenStarShop={onOpenStarShop}
        onOpenSettings={onOpenSettings}
      />,
    );

    expect(screen.getByTestId('myth-avatar')).toHaveAttribute('data-name', 'Eleni');
    expect(screen.getByLabelText('Eleni, 24 αστέρια')).toHaveTextContent('24 ★');

    fireEvent.click(screen.getByRole('button', { name: /Αρχική • Home/i }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onNavigateHome).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Έπαθλα • Trophies \(2\/5\)/i }));
    expect(onOpenTrophies).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Κατάστημα • Star Shop \(3\/6\)/i }));
    expect(onOpenStarShop).toHaveBeenCalledTimes(1);

    playTactileSfxMock.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Ρυθμίσεις • Village Settings/i }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onOpenSettings).toHaveBeenCalledTimes(1);

    // Guest / undefined activeChild omits child badge cleanly
    rerender(
      <VillageTopBar
        hudHidden={false}
        activeChild={undefined}
        unlockedTrophiesCount={0}
        totalTrophiesCount={5}
        unlockedPropsCount={0}
        totalPropsCount={6}
        onNavigateHome={onNavigateHome}
        onOpenTrophies={onOpenTrophies}
        onOpenStarShop={onOpenStarShop}
        onOpenSettings={onOpenSettings}
      />,
    );
    expect(screen.queryByTestId('myth-avatar')).not.toBeInTheDocument();
  });
});
