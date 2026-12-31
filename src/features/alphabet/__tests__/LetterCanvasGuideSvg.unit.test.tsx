// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LetterCanvasGuideSvg } from '../LetterCanvasGuideSvg';

describe('LetterCanvasGuideSvg', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders baseline guides without numbered strokes in freehand mode', () => {
    const { container } = render(
      <LetterCanvasGuideSvg
        mode="freehand"
        guideStrokes={[
          [
            { x: 0.2, y: 0.2 },
            { x: 0.8, y: 0.8 },
          ],
        ]}
      />,
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg?.querySelectorAll('line')).toHaveLength(3);
    expect(svg?.querySelectorAll('path')).toHaveLength(0);
    expect(svg?.querySelectorAll('circle')).toHaveLength(0);
    expect(svg?.querySelectorAll('text')).toHaveLength(0);
  });

  it('renders halo paths, dashed paths, directional arrows, and numbered start dots in guided mode', () => {
    const { container } = render(
      <LetterCanvasGuideSvg
        mode="guided"
        guideStrokes={[
          [
            { x: 0.5, y: 0.16 },
            { x: 0.35, y: 0.5 },
            { x: 0.2, y: 0.84 },
          ],
          [
            { x: 0.3, y: 0.6 },
            { x: 0.7, y: 0.6 },
          ],
        ]}
      />,
    );

    const svg = container.querySelector('svg');
    expect(svg?.querySelectorAll('circle')).toHaveLength(2);
    const labels = Array.from(svg?.querySelectorAll('text') ?? []).map((n) => n.textContent);
    expect(labels).toEqual(['1', '2']);
    // Each stroke has halo path + dashed guide path + arrow chevron path = 3 paths per stroke
    expect(svg?.querySelectorAll('path')).toHaveLength(6);
  });

  it('handles empty, single-point, and very short strokes without rendering arrows', () => {
    const { container } = render(
      <LetterCanvasGuideSvg
        mode="guided"
        guideStrokes={[
          [],
          [{ x: 0.5, y: 0.5 }],
          [
            { x: 0.5, y: 0.5 },
            { x: 0.51, y: 0.51 },
          ],
          [
            { x: 0.2, y: 0.2 },
            { x: 0.2, y: 0.2 },
            { x: 0.8, y: 0.2 },
          ],
        ]}
      />,
    );

    const svg = container.querySelector('svg');
    // 3 non-empty strokes have start circles; empty stroke does not
    expect(svg?.querySelectorAll('circle')).toHaveLength(3);
    // Only the 4th stroke has length >= 0.05, so 1 arrow + 4*2 = 9 paths
    expect(svg?.querySelectorAll('path')).toHaveLength(9);
  });

  it('handles duplicate-point segments along a long stroke (segLen <= 1e-5)', () => {
    const { container } = render(
      <LetterCanvasGuideSvg
        mode="guided"
        guideStrokes={[
          [
            { x: 0.1, y: 0.5 },
            { x: 0.5, y: 0.5 },
            { x: 0.5, y: 0.5 },
            { x: 0.9, y: 0.5 },
          ],
        ]}
      />,
    );

    const svg = container.querySelector('svg');
    expect(svg?.querySelectorAll('circle')).toHaveLength(1);
    expect(svg?.querySelectorAll('path')).toHaveLength(3);
  });
});
