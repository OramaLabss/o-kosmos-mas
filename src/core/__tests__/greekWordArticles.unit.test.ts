import { describe, expect, it } from 'vitest';
import {
  formatGreekWordWithArticle,
  getArticleBadgeClasses,
  getGreekWordArticle,
  WORD_ARTICLE_MAP,
} from '../greekWordArticles';

describe('greekWordArticles', () => {
  it('maps nouns to their Greek definite articles and returns null for non-nouns or unknown ids', () => {
    expect(getGreekWordArticle('word_ilios')).toBe('ο');
    expect(getGreekWordArticle('word_gata')).toBe('η');
    expect(getGreekWordArticle('word_spiti')).toBe('το');
    expect(getGreekWordArticle('word_stafylia')).toBe('τα');
    expect(getGreekWordArticle('word_ena')).toBeNull();
    expect(getGreekWordArticle('word_mple')).toBeNull();
    expect(getGreekWordArticle('word_unknown')).toBeNull();
    expect(Object.keys(WORD_ARTICLE_MAP).length).toBeGreaterThan(50);
  });

  it('formats nouns with lowercased initial letter after the article and leaves non-nouns unchanged', () => {
    expect(formatGreekWordWithArticle('word_ilios', 'Ήλιος')).toBe('ο ήλιος');
    expect(formatGreekWordWithArticle('word_gata', 'Γάτα')).toBe('η γάτα');
    expect(formatGreekWordWithArticle('word_spiti', 'Σπίτι')).toBe('το σπίτι');
    expect(formatGreekWordWithArticle('word_ena', 'Ένα')).toBe('Ένα');
    expect(formatGreekWordWithArticle('word_gata', '   ')).toBe('');
  });

  it('returns distinct classroom gender badge classes for masculine, feminine, and neuter articles', () => {
    expect(getArticleBadgeClasses('ο')).toContain('text-aegean-cobalt');
    expect(getArticleBadgeClasses('οι')).toContain('text-aegean-cobalt');
    expect(getArticleBadgeClasses('η')).toContain('text-terracotta');
    expect(getArticleBadgeClasses('το')).toContain('text-olive-green');
    expect(getArticleBadgeClasses('τα')).toContain('text-olive-green');
  });
});
