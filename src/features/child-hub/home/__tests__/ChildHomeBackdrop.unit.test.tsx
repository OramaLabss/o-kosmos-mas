// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ChildHomeBackdrop } from '../ChildHomeBackdrop';

describe('ChildHomeBackdrop', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders decorative aria-hidden clouds, meadow gradient, and Cycladic hill illustrations', () => {
    const { container } = render(<ChildHomeBackdrop />);

    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg?.getAttribute('viewBox')).toBe('0 0 1440 360');
    expect(svg?.querySelectorAll('path')).toHaveLength(4);

    const images = Array.from(container.querySelectorAll('img'));
    expect(images).toHaveLength(2);
    expect(images[0].getAttribute('src')).toBe('/images/mythiko/scene_hills_left.png');
    expect(images[0].getAttribute('alt')).toBe('');
    expect(images[0].getAttribute('aria-hidden')).toBe('true');
    expect(images[1].getAttribute('src')).toBe('/images/mythiko/scene_hills_right.png');
    expect(images[1].getAttribute('alt')).toBe('');
    expect(images[1].getAttribute('aria-hidden')).toBe('true');

    const ariaHiddenContainers = container.querySelectorAll('[aria-hidden="true"]');
    expect(ariaHiddenContainers).toHaveLength(4);
  });
});
