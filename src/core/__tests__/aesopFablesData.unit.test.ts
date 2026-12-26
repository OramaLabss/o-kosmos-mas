import { describe, expect, it, vi } from 'vitest';

const mockFables = vi.hoisted(() => [
  { id: 'fable-tortoise', title: 'The Tortoise & the Hare' },
  { id: 'fable-lion', title: 'The Lion & the Mouse' },
]);

vi.mock('../data/fables', () => ({
  AESOP_FABLES: mockFables,
}));

import { AESOP_FABLES } from '../aesopFablesData';

describe('aesopFablesData', () => {
  it('re-exports AESOP_FABLES directly from ./data/fables', () => {
    expect(AESOP_FABLES).toBe(mockFables);
    expect(AESOP_FABLES).toHaveLength(2);
    expect(AESOP_FABLES[0].id).toBe('fable-tortoise');
  });
});
