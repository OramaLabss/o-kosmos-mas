// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ProfileSwitchBackdrop } from '../ProfileSwitchBackdrop';

describe('ProfileSwitchBackdrop', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders decorative Aegean sky SVG clouds, twinkling stars, and Santorini corner image', () => {
    const { container } = render(<ProfileSwitchBackdrop />);

    const skyContainer = container.querySelector('div[aria-hidden="true"]');
    expect(skyContainer).toBeInTheDocument();

    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute('viewBox', '0 0 1440 420');
    expect(svg?.querySelectorAll('path')).toHaveLength(8);

    const img = container.querySelector('img');
    expect(img).toHaveAttribute('src', '/images/mythiko/scene_santorini_corner.png');
    expect(img).toHaveAttribute('alt', '');
    expect(img).toHaveAttribute('aria-hidden', 'true');
  });
});
