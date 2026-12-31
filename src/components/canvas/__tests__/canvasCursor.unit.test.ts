// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setPointerCursor } from '../canvasCursor';

describe('setPointerCursor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.style.cursor = '';
  });

  it('sets document body cursor to pointer when active is true', () => {
    setPointerCursor(true);
    expect(document.body.style.cursor).toBe('pointer');
  });

  it('sets document body cursor to auto when active is false', () => {
    document.body.style.cursor = 'pointer';
    setPointerCursor(false);
    expect(document.body.style.cursor).toBe('auto');
  });

  it('handles toggling cursor state repeatedly', () => {
    setPointerCursor(true);
    expect(document.body.style.cursor).toBe('pointer');
    setPointerCursor(false);
    expect(document.body.style.cursor).toBe('auto');
    setPointerCursor(true);
    expect(document.body.style.cursor).toBe('pointer');
  });

  it('no-ops safely when document is undefined (SSR/Node environment)', () => {
    vi.stubGlobal('document', undefined);
    expect(() => setPointerCursor(true)).not.toThrow();
    expect(() => setPointerCursor(false)).not.toThrow();
  });
});
