// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VillageZone, VillageZoneId } from '../../../core/villageScavengerHunt';

const { mockZones } = vi.hoisted(() => ({
  mockZones: [
    {
      id: 'home' as VillageZoneId,
      labelEl: 'Σπίτι',
      labelEn: 'Home',
      emoji: '🏠',
      targetPos: [0, 0, 0] as [number, number, number],
    },
    {
      id: 'harbor' as VillageZoneId,
      labelEl: 'Λιμάνι',
      labelEn: 'Harbor',
      emoji: '⛵',
      targetPos: [2, 0, 12] as [number, number, number],
    },
  ] satisfies VillageZone[],
}));

vi.mock('../../../core/villageScavengerHunt', () => ({
  VILLAGE_ZONES: mockZones,
}));

import { VillageQuickJumpAndMobileBar } from '../VillageQuickJumpAndMobileBar';

describe('VillageQuickJumpAndMobileBar', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('returns null when zonesOpen is false', () => {
    const onJumpToZone = vi.fn<(id: VillageZoneId, pos: [number, number, number]) => void>();
    const { container } = render(
      <VillageQuickJumpAndMobileBar
        zonesOpen={false}
        activeZoneId="home"
        onJumpToZone={onJumpToZone}
      />,
    );

    expect(container.firstChild).toBeNull();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('renders zone pills with active aria-pressed state and dispatches target coordinates on click', () => {
    const onJumpToZone = vi.fn<(id: VillageZoneId, pos: [number, number, number]) => void>();
    render(
      <VillageQuickJumpAndMobileBar
        zonesOpen={true}
        activeZoneId="harbor"
        onJumpToZone={onJumpToZone}
      />,
    );

    expect(
      screen.getByRole('navigation', { name: /Γρήγορη Μετάβαση • Quick Village Jump/i }),
    ).toBeInTheDocument();

    const homeBtn = screen.getByRole('button', { name: 'Σπίτι • Home' });
    const harborBtn = screen.getByRole('button', { name: 'Λιμάνι • Harbor' });

    expect(homeBtn).toHaveAttribute('aria-pressed', 'false');
    expect(homeBtn.className).toContain('myth-btn-white');
    expect(harborBtn).toHaveAttribute('aria-pressed', 'true');
    expect(harborBtn.className).toContain('myth-btn-cobalt');

    fireEvent.click(homeBtn);
    expect(onJumpToZone).toHaveBeenCalledWith('home', [0, 0, 0]);

    fireEvent.click(harborBtn);
    expect(onJumpToZone).toHaveBeenCalledWith('harbor', [2, 0, 12]);
  });
});
