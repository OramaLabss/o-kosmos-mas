import { useCallback, useEffect, useRef } from 'react';
import type { AlphabetWordCard } from '../../core/greekAlphabetCurriculum';
import { playGreekAudio, playTactileSfx, stopGreekAudio } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';

export interface LetterAudioControls {
  stopLetterAudio: () => void;
  stopAllAudio: () => void;
  playLetterAudio: (audioPath: string) => void;
  playWordAudio: (word: AlphabetWordCard, fallbackLetterPath?: string) => void;
}

export function useLetterAudio(): LetterAudioControls {
  // Audio playback ref for `/audio/el/voices/<voice>/letter-sounds/alpha-XX.mp3` (strictly zero speechSynthesis)
  const letterAudioRef = useRef<HTMLAudioElement | null>(null);

  const stopLetterAudio = useCallback(() => {
    if (letterAudioRef.current) {
      letterAudioRef.current.pause();
      letterAudioRef.current.currentTime = 0;
      letterAudioRef.current = null;
    }
  }, []);

  const stopAllAudio = useCallback(() => {
    stopLetterAudio();
    stopGreekAudio();
  }, [stopLetterAudio]);

  const playLetterAudio = useCallback(
    (audioPath: string) => {
      if (usePlatformStore.getState().soundMuted) return;
      if (!audioPath.trim()) return;
      stopGreekAudio();
      stopLetterAudio();
      try {
        const audio = new Audio(audioPath);
        audio.preload = 'auto';
        letterAudioRef.current = audio;
        void audio.play().catch(() => {
          // Autoplay blocked before user gesture; safe no-op
        });
      } catch {
        // Ignore audio construction errors in restricted environments
      }
    },
    [stopLetterAudio],
  );

  const playWordAudio = useCallback(
    (word: AlphabetWordCard, fallbackLetterPath?: string) => {
      if (usePlatformStore.getState().soundMuted) return;
      stopLetterAudio();
      if (word.audioId) {
        playGreekAudio(word.audioId);
      } else if (fallbackLetterPath) {
        playLetterAudio(fallbackLetterPath);
      } else {
        playTactileSfx('pop');
      }
    },
    [playLetterAudio, stopLetterAudio],
  );

  useEffect(() => {
    return () => {
      stopLetterAudio();
      stopGreekAudio();
    };
  }, [stopLetterAudio]);

  return { stopLetterAudio, stopAllAudio, playLetterAudio, playWordAudio };
}
