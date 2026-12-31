// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioEntry, GreekAudioId } from '../../../core/greekAudioCatalog';
import type {
  VillageDiscoveryItem,
  VillageZone,
  VillageZoneId,
} from '../../../core/villageScavengerHunt';

const playGreekAudioMock = vi.fn<(id: GreekAudioId) => void>();
const playTactileSfxMock = vi.fn<(kind: 'tap' | 'pop' | 'lock') => void>();

vi.mock('lucide-react', () => ({
  ChevronDown: () => <span data-testid="icon-chevron" />,
  Compass: () => <span data-testid="icon-compass" />,
  Lightbulb: () => <span data-testid="icon-lightbulb" />,
  RotateCcw: () => <span data-testid="icon-rotate" />,
  Sparkles: () => <span data-testid="icon-sparkles" />,
  Volume2: () => <span data-testid="icon-volume" />,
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
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: GreekAudioId) => playGreekAudioMock(id),
  playTactileSfx: (kind: 'tap' | 'pop' | 'lock') => playTactileSfxMock(kind),
}));

import { ScavengerHuntPanel } from '../ScavengerHuntPanel';

const target: VillageDiscoveryItem = {
  wordId: 'cat_gata' as GreekAudioId,
  emoji: '🐱',
  zoneId: 'courtyard' as VillageZoneId,
  hintEl: 'Δίπλα στη βρύση',
  hintEn: 'Near the fountain',
};

const targetEntry: GreekAudioEntry = {
  id: 'cat_gata' as GreekAudioId,
  el: 'Η Γάτα',
  en: 'Cat',
  phonetic: 'ee GAH-tah',
  file: '/audio/cat.mp3',
  category: 'animals',
};

const targetZone: VillageZone = {
  id: 'courtyard' as VillageZoneId,
  labelEl: 'Αυλή',
  labelEn: 'Courtyard',
  emoji: '🏡',
  targetPos: [0, 0, 0],
};

describe('ScavengerHuntPanel', () => {
  const onExpand = vi.fn<() => void>();
  const onMinimize = vi.fn<() => void>();
  const onStartNewHunt = vi.fn<() => void>();
  const onToggleHint = vi.fn<() => void>();

  beforeEach(() => {
    playGreekAudioMock.mockReset();
    playTactileSfxMock.mockReset();
    onExpand.mockReset();
    onMinimize.mockReset();
    onStartNewHunt.mockReset();
    onToggleHint.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders collapsed pill across active target, completed state, and null-target fallback, expanding on click', () => {
    const { rerender } = render(
      <ScavengerHuntPanel
        huntExpanded={false}
        huntComplete={false}
        huntIndex={1}
        totalHuntItems={4}
        currentTarget={target}
        currentTargetEntry={targetEntry}
        currentTargetZone={targetZone}
        hintVisible={false}
        childDisplayName="Ελένη"
        onExpand={onExpand}
        onMinimize={onMinimize}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
      />,
    );

    const openBtn = screen.getByRole('button', {
      name: /Άνοιγμα Κυνηγιού Θησαυρού • Open Greek Scavenger Hunt/i,
    });
    expect(openBtn).toHaveTextContent('🐱 Η Γάτα • 2/4');
    fireEvent.click(openBtn);
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onExpand).toHaveBeenCalledTimes(1);

    // Completed collapsed pill
    rerender(
      <ScavengerHuntPanel
        huntExpanded={false}
        huntComplete={true}
        huntIndex={3}
        totalHuntItems={4}
        currentTarget={null}
        currentTargetEntry={null}
        currentTargetZone={null}
        hintVisible={false}
        childDisplayName="Ελένη"
        onExpand={onExpand}
        onMinimize={onMinimize}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
      />,
    );
    expect(openBtn).toHaveTextContent('Μπράβο! +3 ★');

    // Null target fallback
    rerender(
      <ScavengerHuntPanel
        huntExpanded={false}
        huntComplete={false}
        huntIndex={0}
        totalHuntItems={0}
        currentTarget={null}
        currentTargetEntry={null}
        currentTargetZone={null}
        hintVisible={false}
        childDisplayName={undefined}
        onExpand={onExpand}
        onMinimize={onMinimize}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
      />,
    );
    expect(openBtn).toHaveTextContent('Αποστολή • Hunt');
  });

  it('renders expanded active quest, plays target audio, toggles bilingual hint, minimizes, and handles null target safely', () => {
    const { rerender } = render(
      <ScavengerHuntPanel
        huntExpanded={true}
        huntComplete={false}
        huntIndex={0}
        totalHuntItems={4}
        currentTarget={target}
        currentTargetEntry={targetEntry}
        currentTargetZone={targetZone}
        hintVisible={false}
        childDisplayName="Ελένη"
        onExpand={onExpand}
        onMinimize={onMinimize}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
      />,
    );

    expect(screen.getByText('Βρες: Η Γάτα • Find: Cat 🐱')).toBeInTheDocument();
    expect(screen.queryByText(/Δίπλα στη βρύση/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Άκουσε στα Ελληνικά: Η Γάτα/i }));
    expect(playGreekAudioMock).toHaveBeenCalledWith('cat_gata');

    const hintBtn = screen.getByRole('button', { name: /Βοήθεια • Hint/i });
    expect(hintBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(hintBtn);
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onToggleHint).toHaveBeenCalledTimes(1);

    rerender(
      <ScavengerHuntPanel
        huntExpanded={true}
        huntComplete={false}
        huntIndex={0}
        totalHuntItems={4}
        currentTarget={target}
        currentTargetEntry={targetEntry}
        currentTargetZone={targetZone}
        hintVisible={true}
        childDisplayName="Ελένη"
        onExpand={onExpand}
        onMinimize={onMinimize}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
      />,
    );
    expect(screen.getByText(/🏡 Αυλή • Courtyard/)).toBeInTheDocument();
    expect(screen.getByText('Δίπλα στη βρύση • Near the fountain')).toBeInTheDocument();

    playTactileSfxMock.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Ελαχιστοποίηση αποστολής • Minimize Hunt/i }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onMinimize).toHaveBeenCalledTimes(1);

    // Null target while expanded & incomplete renders empty shell gracefully
    rerender(
      <ScavengerHuntPanel
        huntExpanded={true}
        huntComplete={false}
        huntIndex={0}
        totalHuntItems={0}
        currentTarget={null}
        currentTargetEntry={null}
        currentTargetZone={null}
        hintVisible={false}
        childDisplayName={undefined}
        onExpand={onExpand}
        onMinimize={onMinimize}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
      />,
    );
    expect(screen.queryByText(/Βρες:/)).not.toBeInTheDocument();
  });

  it('renders expanded completion card with dynamic item count and falls back cleanly on undefined or blank childDisplayName', () => {
    const { rerender } = render(
      <ScavengerHuntPanel
        huntExpanded={true}
        huntComplete={true}
        huntIndex={2}
        totalHuntItems={3}
        currentTarget={null}
        currentTargetEntry={null}
        currentTargetZone={null}
        hintVisible={false}
        childDisplayName="Νίκος"
        onExpand={onExpand}
        onMinimize={onMinimize}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
      />,
    );

    expect(screen.getByTestId('myth-badge')).toHaveTextContent('3/3 • Ολοκληρώθηκε!');
    expect(screen.getByRole('status')).toHaveTextContent('Μπράβο, Νίκος! +3 ★');

    fireEvent.click(screen.getByRole('button', { name: /Ελαχιστοποίηση αποστολής • Minimize Hunt/i }));
    expect(onMinimize).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Νέα Αποστολή • New Hunt/i }));
    expect(onStartNewHunt).toHaveBeenCalledTimes(1);

    // Whitespace-only or undefined displayName falls back to 'Εξερευνητή'
    rerender(
      <ScavengerHuntPanel
        huntExpanded={true}
        huntComplete={true}
        huntIndex={3}
        totalHuntItems={4}
        currentTarget={null}
        currentTargetEntry={null}
        currentTargetZone={null}
        hintVisible={false}
        childDisplayName="   "
        onExpand={onExpand}
        onMinimize={onMinimize}
        onStartNewHunt={onStartNewHunt}
        onToggleHint={onToggleHint}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Μπράβο, Εξερευνητή! +3 ★');
  });
});
