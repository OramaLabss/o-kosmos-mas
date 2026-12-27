// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { ChildProfile } from '../../../core/types';
import type { VillageTrophyDef } from '../../../core/villageTrophies';

const playGreekAudioMock = vi.fn<(id: GreekAudioId) => void>();
const playTactileSfxMock = vi.fn<(kind: 'tap' | 'pop' | 'lock') => void>();
const isTrophyUnlockedForChildMock = vi.fn<
  (child: ChildProfile | undefined, trophy: VillageTrophyDef) => boolean
>();

const { mockTrophies } = vi.hoisted(() => ({
  mockTrophies: [
    {
      id: 'trophy_free_ribbon',
      giftNameEl: 'Κορδέλα',
      giftNameEn: 'Welcome Ribbon',
      sourceLabelEl: 'Χωριό',
      sourceLabelEn: 'Village',
      imageSrc: '/img/ribbon.png',
      audioId: 'ui_bravo' as GreekAudioId,
      starCost: 0,
    },
    {
      id: 'trophy_olive_owl',
      giftNameEl: 'Κουκουβάγια',
      giftNameEn: 'Golden Owl',
      sourceLabelEl: 'Αλφάβητο',
      sourceLabelEn: 'Alphabet',
      imageSrc: '/img/owl.png',
      audioId: 'owl_koukouvagia' as GreekAudioId,
      starCost: 10,
    },
    {
      id: 'trophy_pegasus',
      giftNameEl: 'Πήγασος',
      giftNameEn: 'Winged Pegasus',
      sourceLabelEl: 'Όλυμπος',
      sourceLabelEn: 'Olympus',
      imageSrc: '/img/pegasus.png',
      audioId: 'horse_alogo' as GreekAudioId,
      starCost: 25,
    },
  ] as unknown as VillageTrophyDef[],
}));

vi.mock('lucide-react', () => ({
  Check: () => <span data-testid="icon-check" />,
  Lock: () => <span data-testid="icon-lock" />,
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

vi.mock('../../../core/villageTrophies', () => ({
  VILLAGE_TROPHIES: mockTrophies,
  isTrophyUnlockedForChild: (child: ChildProfile | undefined, trophy: VillageTrophyDef) =>
    isTrophyUnlockedForChildMock(child, trophy),
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: GreekAudioId) => playGreekAudioMock(id),
  playTactileSfx: (kind: 'tap' | 'pop' | 'lock') => playTactileSfxMock(kind),
}));

import { VillageTrophiesModal } from '../VillageTrophiesModal';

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

describe('VillageTrophiesModal', () => {
  const onClose = vi.fn<() => void>();
  const onUnlockTrophy = vi.fn<(trophy: VillageTrophyDef) => void>();

  beforeEach(() => {
    playGreekAudioMock.mockReset();
    playTactileSfxMock.mockReset();
    isTrophyUnlockedForChildMock.mockReset();
    onClose.mockReset();
    onUnlockTrophy.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('does not render dialog when open is false', () => {
    render(
      <VillageTrophiesModal
        open={false}
        onClose={onClose}
        activeChild={makeChild(12)}
        onUnlockTrophy={onUnlockTrophy}
      />,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders unlocked, affordable, and locked trophies, plays audio previews, unlocks, and closes', () => {
    isTrophyUnlockedForChildMock.mockImplementation((_, t) => t.id === mockTrophies[0]!.id);

    render(
      <VillageTrophiesModal
        open={true}
        onClose={onClose}
        activeChild={makeChild(12)}
        onUnlockTrophy={onUnlockTrophy}
      />,
    );

    expect(screen.getByText('12 ★')).toBeInTheDocument();
    expect(screen.getByText('✓ Στη 3D Βιτρίνα • On 3D Shelf')).toBeInTheDocument();
    expect(screen.getByAltText('Golden Owl')).toHaveAttribute('src', '/img/owl.png');

    // Audio preview
    fireEvent.click(screen.getByRole('button', { name: /Listen to Κουκουβάγια/i }));
    expect(playGreekAudioMock).toHaveBeenCalledWith('owl_koukouvagia');

    // Affordable trophy (10 <= 12) unlocks on click
    fireEvent.click(screen.getByRole('button', { name: /Ξεκλείδωσε • 10 ★/i }));
    expect(onUnlockTrophy).toHaveBeenCalledWith(mockTrophies[1]);

    // Unaffordable trophy (25 > 12) shows locked requirement
    expect(screen.getByText('Χρειάζονται 25 ★ • Play Games/Map')).toBeInTheDocument();

    // Close modal
    fireEvent.click(screen.getByRole('button', { name: /Κλείσιμο • Close Village Trophies/i }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('disables unlocking when activeChild is undefined (even for 0-star trophies) or starBalance is NaN', () => {
    isTrophyUnlockedForChildMock.mockReturnValue(false);

    const { rerender } = render(
      <VillageTrophiesModal
        open={true}
        onClose={onClose}
        activeChild={undefined}
        onUnlockTrophy={onUnlockTrophy}
      />,
    );

    expect(screen.queryByRole('button', { name: /Ξεκλείδωσε/i })).not.toBeInTheDocument();

    rerender(
      <VillageTrophiesModal
        open={true}
        onClose={onClose}
        activeChild={makeChild(Number.NaN)}
        onUnlockTrophy={onUnlockTrophy}
      />,
    );
    expect(screen.queryByRole('button', { name: /Ξεκλείδωσε/i })).not.toBeInTheDocument();
  });
});
