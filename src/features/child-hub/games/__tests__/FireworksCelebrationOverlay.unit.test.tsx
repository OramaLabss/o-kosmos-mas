// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FireworksCelebrationOverlay } from '../FireworksCelebrationOverlay';

describe('FireworksCelebrationOverlay', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders nothing when inactive', () => {
    const { container } = render(<FireworksCelebrationOverlay active={false} />);
    expect(container.firstChild).toBeNull();
    expect(screen.queryByTestId('fireworks-celebration-overlay')).toBeNull();
  });

  it('renders pointer-events-none firework bursts when active', () => {
    render(<FireworksCelebrationOverlay active burstKey={3} />);
    const overlay = screen.getByTestId('fireworks-celebration-overlay');
    expect(overlay.getAttribute('aria-hidden')).toBe('true');
    expect(overlay.className).toContain('pointer-events-none');
    expect(overlay.querySelectorAll('.myth-firework-ring')).toHaveLength(5);
    expect(overlay.querySelectorAll('.myth-firework-spark')).toHaveLength(60);
  });
});
