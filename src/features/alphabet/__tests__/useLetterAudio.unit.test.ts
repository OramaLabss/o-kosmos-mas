// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockPlayGreekAudio = vi.hoisted(() => vi.fn<(id: string) => void>());
const mockPlayTactileSfx = vi.hoisted(() => vi.fn<(name: string) => void>());
const mockStopGreekAudio = vi.hoisted(() => vi.fn<() => void>());
const mockGetState = vi.hoisted(() => vi.fn<() => { soundMuted: boolean }>(() => ({ soundMuted: false })));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: mockPlayGreekAudio,
  playTactileSfx: mockPlayTactileSfx,
  stopGreekAudio: mockStopGreekAudio,
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: {
    getState: mockGetState,
  },
}));

import { useLetterAudio } from '../useLetterAudio';

interface FakeAudioInstance {
  src: string;
  preload: string;
  currentTime: number;
  play: ReturnType<typeof vi.fn<() => Promise<void>>>;
  pause: ReturnType<typeof vi.fn<() => void>>;
}

describe('useLetterAudio', () => {
  let createdAudios: FakeAudioInstance[];
  let audioBehavior: 'resolve' | 'reject' | 'throw';

  beforeEach(() => {
    vi.clearAllMocks();
    createdAudios = [];
    audioBehavior = 'resolve';
    mockGetState.mockReturnValue({ soundMuted: false });

    vi.stubGlobal(
      'Audio',
      class FakeAudio implements FakeAudioInstance {
        src: string;
        preload = '';
        currentTime = 2;
        play: ReturnType<typeof vi.fn<() => Promise<void>>>;
        pause: ReturnType<typeof vi.fn<() => void>>;
        constructor(src = '') {
          if (audioBehavior === 'throw') {
            throw new Error('Audio unavailable');
          }
          this.src = src;
          this.play = vi.fn<() => Promise<void>>(() =>
            audioBehavior === 'reject'
              ? Promise.reject(new Error('Autoplay blocked'))
              : Promise.resolve(),
          );
          this.pause = vi.fn<() => void>();
          createdAudios.push(this);
        }
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('plays a letter audio file, sets preload, and stops prior audio instances', () => {
    const { result } = renderHook(() => useLetterAudio());

    act(() => {
      result.current.playLetterAudio('/audio/el/letters/alpha-01.mp3');
    });

    expect(mockStopGreekAudio).toHaveBeenCalledTimes(1);
    expect(createdAudios).toHaveLength(1);
    expect(createdAudios[0].src).toBe('/audio/el/letters/alpha-01.mp3');
    expect(createdAudios[0].preload).toBe('auto');
    expect(createdAudios[0].play).toHaveBeenCalledTimes(1);

    // Playing another letter stops the first one
    act(() => {
      result.current.playLetterAudio('/audio/el/letters/alpha-02.mp3');
    });

    expect(createdAudios[0].pause).toHaveBeenCalledTimes(1);
    expect(createdAudios[0].currentTime).toBe(0);
    expect(createdAudios).toHaveLength(2);
  });

  it('does not construct Audio when sound is muted or path is blank/whitespace', () => {
    const { result } = renderHook(() => useLetterAudio());

    mockGetState.mockReturnValue({ soundMuted: true });
    act(() => {
      result.current.playLetterAudio('/audio/el/letters/alpha-01.mp3');
    });
    expect(createdAudios).toHaveLength(0);

    mockGetState.mockReturnValue({ soundMuted: false });
    act(() => {
      result.current.playLetterAudio('');
      result.current.playLetterAudio('   ');
    });
    expect(createdAudios).toHaveLength(0);
  });

  it('swallows rejected play promises (autoplay block) and constructor errors', async () => {
    const { result } = renderHook(() => useLetterAudio());

    audioBehavior = 'reject';
    act(() => {
      result.current.playLetterAudio('/audio/el/letters/alpha-01.mp3');
    });
    await Promise.resolve();
    expect(createdAudios).toHaveLength(1);

    audioBehavior = 'throw';
    expect(() => {
      act(() => {
        result.current.playLetterAudio('/audio/el/letters/alpha-02.mp3');
      });
    }).not.toThrow();
  });

  it('plays word audio by audioId, falls back to letter path, or pops SFX when neither exists', () => {
    const { result } = renderHook(() => useLetterAudio());

    act(() => {
      result.current.playWordAudio(
        { wordEl: 'Αλεπού', wordEn: 'Fox', emoji: '🦊', audioId: 'word_alepou' },
        '/audio/el/letters/alpha-01.mp3',
      );
    });
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_alepou');

    act(() => {
      result.current.playWordAudio(
        { wordEl: 'Αλεπού', wordEn: 'Fox', emoji: '🦊' },
        '/audio/el/letters/alpha-01.mp3',
      );
    });
    expect(createdAudios).toHaveLength(1);
    expect(createdAudios[0].src).toBe('/audio/el/letters/alpha-01.mp3');

    act(() => {
      result.current.playWordAudio({ wordEl: 'Αλεπού', wordEn: 'Fox', emoji: '🦊' });
    });
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('pop');
  });

  it('ignores playWordAudio when sound is muted', () => {
    mockGetState.mockReturnValue({ soundMuted: true });
    const { result } = renderHook(() => useLetterAudio());

    act(() => {
      result.current.playWordAudio(
        { wordEl: 'Αλεπού', wordEn: 'Fox', emoji: '🦊', audioId: 'word_alepou' },
        '/audio/el/letters/alpha-01.mp3',
      );
    });

    expect(mockPlayGreekAudio).not.toHaveBeenCalled();
    expect(mockPlayTactileSfx).not.toHaveBeenCalled();
    expect(createdAudios).toHaveLength(0);
  });

  it('stops both letter and Greek audio on stopAllAudio and on unmount', () => {
    const { result, unmount } = renderHook(() => useLetterAudio());

    act(() => {
      result.current.playLetterAudio('/audio/el/letters/alpha-01.mp3');
    });
    mockStopGreekAudio.mockClear();

    act(() => {
      result.current.stopAllAudio();
    });
    expect(createdAudios[0].pause).toHaveBeenCalledTimes(1);
    expect(mockStopGreekAudio).toHaveBeenCalledTimes(1);

    // Calling stopLetterAudio when nothing is playing is a safe no-op
    act(() => {
      result.current.stopLetterAudio();
    });

    act(() => {
      result.current.playLetterAudio('/audio/el/letters/alpha-02.mp3');
    });
    mockStopGreekAudio.mockClear();
    unmount();

    expect(createdAudios[1].pause).toHaveBeenCalledTimes(1);
    expect(mockStopGreekAudio).toHaveBeenCalledTimes(1);
  });
});
