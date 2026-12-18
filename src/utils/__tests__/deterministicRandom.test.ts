import { describe, expect, it } from 'vitest';
import { deterministicShuffle, hashString } from '../deterministicRandom';

describe('deterministicRandom', () => {
  it('produces consistent unsigned 32-bit hashes for identical strings', () => {
    const a = hashString('gcse-theme-1');
    const b = hashString('gcse-theme-1');
    const c = hashString('gcse-theme-2');
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toBeGreaterThanOrEqual(0);
  });

  it('shuffles deterministically without mutating the input array', () => {
    const input = ['α', 'β', 'γ', 'δ', 'ε', 'ζ'];
    const first = deterministicShuffle(input, 42);
    const second = deterministicShuffle(input, 42);
    const differentSeed = deterministicShuffle(input, 999);

    expect(input).toEqual(['α', 'β', 'γ', 'δ', 'ε', 'ζ']);
    expect(first).toEqual(second);
    expect([...first].sort()).toEqual([...input].sort());
    expect(first).not.toEqual(differentSeed);
  });
});
