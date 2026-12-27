// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { ChildProfile } from '../../../core/types';
import type { VillageStarProp } from '../../../core/villageStarShop';

const playGreekAudioMock = vi.fn<(id: GreekAudioId) => void>();
const playTactileSfxMock = vi.fn<(kind: 'tap' | 'pop' | 'lock') => void>();
const isVillagePropUnlockedMock = vi.fn<
  (child: ChildProfile | undefined, prop: VillageStarProp) => boolean
>();

const { mockProps } = vi.hoisted(() => ({
  mockProps: [
    {
      id: 'prop_sand_bucket',
      nameEl: 'Κουβαδάκι',
      nameEn: 'Sand Bucket',
      descriptionEl: 'Για την παραλία',
      emoji: '🪣',
      starCost: 0,
      audioId: 'sea_thalassa' as GreekAudioId,
      zoneId: 'harbor',
      zoneLabelEl: 'Λιμάνι',
      zoneLabelEn: 'Harbor',
      targetPos: [0.4, 0, 11.4] as [number, number, number],
    },
    {
      id: 'prop_aegean_kite',
      nameEl: 'Χαρταετός',
      nameEn: 'Aegean Kite',
      descriptionEl: 'Πετάει ψηλά',
      emoji: '🪁',
      starCost: 8,
      audioId: 'wind_anemos' as GreekAudioId,
      zoneId: 'harbor',
      zoneLabelEl: 'Λιμάνι',
      zoneLabelEn: 'Harbor',
      targetPos: [4.8, 0, 11.8] as [number, number, number],
    },
    {
      id: 'prop_brass_telescope',
      nameEl: 'Τηλεσκόπιο',
      nameEn: 'Brass Telescope',
      descriptionEl: 'Κοίτα τα αστέρια',
      emoji: '🔭',
      starCost: 20,
      audioId: 'star_asteri' as GreekAudioId,
      zoneId: 'hilltop',
      zoneLabelEl: 'Λόφος',
      zoneLabelEn: 'Hilltop',
      targetPos: [14.5, 0, 1.8] as [number, number, number],
    },
  ] satisfies VillageStarProp[],
}));

vi.mock('lucide-react', () => ({
  Check: () => <span data-testid="icon-check" />,
  Lock: () => <span data-testid="icon-lock" />,
  MapPin: () => <span data-testid="icon-mappin" />,
  Sparkles: () => <span data-testid="icon-sparkles" />,
  Star: () => <span data-testid="icon-star" />,
  Volume2: () => <span data-testid="icon-volume" />,
  X: () => <span data-testid="icon-x" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode; tone?: string; className?: string }) => (
    <span data-testid="myth-badge">{children}</span>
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
  MythModal: ({
    open,
    children,
  }: {
    open: boolean;
    onClose: () => void;
    ariaLabelledBy?: string;
    maxWidthClass?: string;
    children: ReactNode;
  }) => (open ? <div role="dialog">{children}</div> : null),
}));

vi.mock('../../../core/villageStarShop', () => ({
  VILLAGE_STAR_PROPS: mockProps,
  isVillagePropUnlocked: (child: ChildProfile | undefined, prop: VillageStarProp) =>
    isVillagePropUnlockedMock(child, prop),
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: GreekAudioId) => playGreekAudioMock(id),
  playTactileSfx: (kind: 'tap' | 'pop' | 'lock') => playTactileSfxMock(kind),
}));

import { VillageStarShopModal } from '../VillageStarShopModal';

function makeChild(starBalance: number): ChildProfile {
  return {
    id: 'c-1',
    displayName: 'Eleni',
    age: 6,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'baby_pegasus',
    starBalance,
    laurelPoints: 5,
    dailyMinutesToday: 4,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
  };
}

describe('VillageStarShopModal', () => {
  const onClose = vi.fn<() => void>();
  const onVisitStarProp = vi.fn<(prop: VillageStarProp) => void>();
  const onUnlockStarProp = vi.fn<(prop: VillageStarProp) => void>();

  beforeEach(() => {
    playGreekAudioMock.mockReset();
    playTactileSfxMock.mockReset();
    isVillagePropUnlockedMock.mockReset();
    onClose.mockReset();
    onVisitStarProp.mockReset();
    onUnlockStarProp.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('does not render dialog when open is false', () => {
    render(
      <VillageStarShopModal
        open={false}
        onClose={onClose}
        activeChild={makeChild(10)}
        onVisitStarProp={onVisitStarProp}
        onUnlockStarProp={onUnlockStarProp}
      />,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders placed, affordable, and unaffordable props and fires audio, visit, unlock, and close callbacks', () => {
    isVillagePropUnlockedMock.mockImplementation((_, prop) => prop.id === 'prop_sand_bucket');

    render(
      <VillageStarShopModal
        open={true}
        onClose={onClose}
        activeChild={makeChild(10)}
        onVisitStarProp={onVisitStarProp}
        onUnlockStarProp={onUnlockStarProp}
      />,
    );

    expect(screen.getByText('10 ★')).toBeInTheDocument();
    expect(screen.getByText('✓ Στο Χωριό • Placed')).toBeInTheDocument();

    // Audio preview on prop
    fireEvent.click(screen.getByRole('button', { name: /Listen to Χαρταετός/i }));
    expect(playGreekAudioMock).toHaveBeenCalledWith('wind_anemos');

    // Visit placed prop
    fireEvent.click(screen.getByRole('button', { name: /Δες το Κουβαδάκι • Visit Sand Bucket/i }));
    expect(onVisitStarProp).toHaveBeenCalledWith(mockProps[0]);

    // Affordable prop (8 <= 10) renders interactive purchase button
    fireEvent.click(screen.getByRole('button', { name: /Αγορά • Unlock \(8 ★\)/i }));
    expect(onUnlockStarProp).toHaveBeenCalledWith(mockProps[1]);

    // Unaffordable prop (20 > 10) renders locked text, NOT a button
    expect(screen.queryByRole('button', { name: /Αγορά • Unlock \(20 ★\)/i })).not.toBeInTheDocument();
    expect(screen.getByText('Αγορά • Unlock (20 ★)')).toBeInTheDocument();

    // Close modal
    fireEvent.click(screen.getByRole('button', { name: /Κλείσιμο • Close Star Shop/i }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('prevents purchases when activeChild is undefined (even for 0-star items) or starBalance is NaN', () => {
    isVillagePropUnlockedMock.mockReturnValue(false);

    const { rerender } = render(
      <VillageStarShopModal
        open={true}
        onClose={onClose}
        activeChild={undefined}
        onVisitStarProp={onVisitStarProp}
        onUnlockStarProp={onUnlockStarProp}
      />,
    );

    // No star balance badge & even 0-star prop cannot be unlocked without an activeChild
    expect(screen.queryByRole('button', { name: /Αγορά • Unlock/i })).not.toBeInTheDocument();

    // NaN star balance is also rejected cleanly
    rerender(
      <VillageStarShopModal
        open={true}
        onClose={onClose}
        activeChild={makeChild(Number.NaN)}
        onVisitStarProp={onVisitStarProp}
        onUnlockStarProp={onUnlockStarProp}
      />,
    );
    expect(screen.queryByRole('button', { name: /Αγορά • Unlock/i })).not.toBeInTheDocument();
  });
});
