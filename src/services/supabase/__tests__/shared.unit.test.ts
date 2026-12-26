import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../core/greekAudioCatalog', () => ({
  GREEK_AUDIO_CATALOG: {
    word_thalassa: {
      id: 'word_thalassa',
      src: '/audio/el/voices/eleni/word_thalassa.mp3',
      textEl: 'θάλασσα',
      textEn: 'sea',
      phonetic: 'THA-la-sa',
    },
  },
}));

import { formatRelativeTime, isUuid, resolveAudioIdFromUrl } from '../shared';

describe('supabase/shared helpers (isolated unit tests)', () => {
  it('validates canonical UUIDs', () => {
    expect(isUuid('123e4567-e89b-12d3-a456-426614174000')).toBe(true);
    expect(isUuid('not-a-uuid')).toBe(false);
    expect(isUuid(null)).toBe(false);
    expect(isUuid(undefined)).toBe(false);
  });

  it('resolves known audio URLs and falls back safely for unknown ones', () => {
    expect(
      resolveAudioIdFromUrl('/audio/el/voices/eleni/word_thalassa.mp3', 'word_ilios'),
    ).toBe('word_thalassa');
    // A path stored before voices were introduced still finds its clip
    expect(resolveAudioIdFromUrl('/audio/el/word_thalassa.mp3', 'word_ilios')).toBe(
      'word_thalassa',
    );
    expect(resolveAudioIdFromUrl('/audio/el/unknown.mp3', 'word_ilios')).toBe('word_ilios');
    expect(resolveAudioIdFromUrl(null, 'word_ilios')).toBe('word_ilios');
  });

  it('formats relative timestamps safely', () => {
    expect(formatRelativeTime(null)).toBe('Recently');
    expect(formatRelativeTime('invalid')).toBe('Recently');
    expect(formatRelativeTime('2026-05-10T10:00:00Z')).toContain('10');
  });
});
