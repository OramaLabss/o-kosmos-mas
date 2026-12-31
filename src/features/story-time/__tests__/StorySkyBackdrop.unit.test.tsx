// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { StorySkyBackdrop } from '../StorySkyBackdrop';

describe('StorySkyBackdrop', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders decorative aria-hidden night sky and Parthenon silhouette SVGs', () => {
    const { container } = render(<StorySkyBackdrop />);

    const root = container.firstElementChild;
    expect(root).not.toBeNull();
    expect(root).toHaveAttribute('aria-hidden', 'true');

    const svgs = container.querySelectorAll('svg');
    expect(svgs).toHaveLength(2);
    expect(container.querySelector('#crescent-moon-aura')).not.toBeNull();
  });
});
