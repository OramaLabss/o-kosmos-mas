import { describe, expect, it } from 'vitest';
import {
  FRIENDS_OF_I_LETTERS,
  GREEK_DIGRAPHS,
  splitWordByDigraph,
} from '../greekDigraphs';

describe('greekDigraphs', () => {
  it('defines vowel and consonant digraphs and the 5 Friends of /i/', () => {
    expect(FRIENDS_OF_I_LETTERS).toEqual(['ι', 'η', 'υ', 'ει', 'οι']);
    expect(GREEK_DIGRAPHS.length).toBe(11);
    expect(GREEK_DIGRAPHS.filter((d) => d.category === 'vowel').length).toBe(6);
    expect(GREEK_DIGRAPHS.filter((d) => d.category === 'consonant').length).toBe(5);
    expect(GREEK_DIGRAPHS.every((d) => d.exampleWords.length > 0)).toBe(true);
  });

  it('splits Greek words highlighting all occurrences of a digraph (ignoring accents)', () => {
    expect(splitWordByDigraph('αλεπού', 'ου')).toEqual([
      { text: 'αλεπ', isMatch: false },
      { text: 'ού', isMatch: true },
    ]);
    expect(splitWordByDigraph('κουκουβάγια', 'ου')).toEqual([
      { text: 'κ', isMatch: false },
      { text: 'ου', isMatch: true },
      { text: 'κ', isMatch: false },
      { text: 'ου', isMatch: true },
      { text: 'βάγια', isMatch: false },
    ]);
    expect(splitWordByDigraph('μπλε', 'μπ')).toEqual([
      { text: 'μπ', isMatch: true },
      { text: 'λε', isMatch: false },
    ]);
    expect(splitWordByDigraph('γάτα', '')).toEqual([{ text: 'γάτα', isMatch: false }]);
  });
});
