// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../archipelagoLayout', () => ({
  STEPPING_STONES: [
    { x: 100, y: 200, rot: -10, w: 30, h: 18 },
    { x: 150, y: 220, rot: 12, w: 32, h: 19 },
  ],
}));

import { ArchipelagoBackdrop, ArchipelagoSvgMap } from '../ArchipelagoSvgMap';

describe('ArchipelagoSvgMap', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders ArchipelagoBackdrop with sky gradient and decorative SVG ripples', () => {
    const { container } = render(<ArchipelagoBackdrop />);

    expect(container.querySelector('div[aria-hidden="true"]')).toBeInTheDocument();
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('viewBox', '0 0 1440 320');
    expect(svg?.querySelectorAll('path')).toHaveLength(2);
  });

  it('renders ArchipelagoSvgMap with stepping stones from layout and three village illustrations', () => {
    const { container } = render(<ArchipelagoSvgMap />);

    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('viewBox', '0 0 1200 660');
    expect(svg?.querySelector('g[transform="translate(100, 200) rotate(-10)"]')).toBeInTheDocument();
    expect(svg?.querySelector('g[transform="translate(150, 220) rotate(12)"]')).toBeInTheDocument();

    const imgs = container.querySelectorAll('img');
    expect(imgs).toHaveLength(3);
    expect(imgs[0]).toHaveAttribute('src', '/images/mythiko/scene_hills_left.png');
    expect(imgs[1]).toHaveAttribute('src', '/images/mythiko/scene_santorini_corner.png');
    expect(imgs[2]).toHaveAttribute('src', '/images/mythiko/scene_hills_right.png');
  });
});
