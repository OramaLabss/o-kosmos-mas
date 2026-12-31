import { useCallback, useEffect, useRef, useState } from 'react';
import { pauseGreekAudio, setGreekAudioVolume } from '../../services/mythAudio';
import { showToast } from '../../store/useToastStore';
import {
  SLEEP_TIMER_ORDER,
  SLEEP_TIMER_SECONDS,
  type SleepTimerOption,
} from './storyTimeHelpers';

interface UseSleepTimerOptions {
  onExpire: () => void;
}

export function useSleepTimer({ onExpire }: UseSleepTimerOptions) {
  const [sleepTimerOption, setSleepTimerOption] = useState<SleepTimerOption>('Off');
  const [sleepRemainingSeconds, setSleepRemainingSeconds] = useState<number | null>(null);

  const sleepExpiredRef = useRef<boolean>(false);
  const sleepRemainingRef = useRef<number | null>(sleepRemainingSeconds);
  const sleepTimerOptionRef = useRef<SleepTimerOption>(sleepTimerOption);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    sleepRemainingRef.current = sleepRemainingSeconds;
  }, [sleepRemainingSeconds]);

  useEffect(() => {
    sleepTimerOptionRef.current = sleepTimerOption;
  }, [sleepTimerOption]);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const isTimerActive = sleepRemainingSeconds !== null;

  useEffect(() => {
    if (!isTimerActive) {
      setGreekAudioVolume(1);
      return;
    }

    const initial = sleepRemainingRef.current;
    if (initial !== null && initial <= 10) {
      setGreekAudioVolume(Math.max(0.08, initial / 10));
    } else {
      setGreekAudioVolume(1);
    }

    const id = window.setInterval(() => {
      const current = sleepRemainingRef.current;
      if (current === null) return;
      if (current <= 1) {
        sleepExpiredRef.current = true;
        sleepRemainingRef.current = null;
        sleepTimerOptionRef.current = 'Off';
        pauseGreekAudio();
        setGreekAudioVolume(1);
        onExpireRef.current();
        setSleepTimerOption('Off');
        setSleepRemainingSeconds(null);
        return;
      }
      const next = current - 1;
      sleepRemainingRef.current = next;
      if (next <= 10) {
        setGreekAudioVolume(Math.max(0.08, next / 10));
      }
      setSleepRemainingSeconds(next);
    }, 1000);

    return () => window.clearInterval(id);
  }, [isTimerActive, sleepTimerOption]);

  const getSleepFadeVolume = useCallback(() => {
    const rem = sleepRemainingRef.current;
    if (rem !== null && rem <= 10) {
      return Math.max(0.08, rem / 10);
    }
    return 1;
  }, []);

  const getSleepTimerMinutes = useCallback(() => {
    const opt = sleepTimerOptionRef.current;
    return opt === 'Off' ? null : Number.parseInt(opt, 10) || null;
  }, []);

  const resetSleepExpired = useCallback(() => {
    sleepExpiredRef.current = false;
  }, []);

  const handleCycleSleepTimer = useCallback(() => {
    const idx = SLEEP_TIMER_ORDER.indexOf(sleepTimerOptionRef.current);
    const nextOption = SLEEP_TIMER_ORDER[(idx + 1) % SLEEP_TIMER_ORDER.length];
    const nextSeconds = SLEEP_TIMER_SECONDS[nextOption];
    sleepExpiredRef.current = false;
    sleepTimerOptionRef.current = nextOption;
    sleepRemainingRef.current = nextSeconds;
    setSleepTimerOption(nextOption);
    setSleepRemainingSeconds(nextSeconds);
    if (nextOption === 'Off') {
      setGreekAudioVolume(1);
    }
    showToast({
      message: `Sleep Timer: ${nextOption}`,
      subMessage:
        nextOption === 'Off'
          ? 'Χρονόμετρο ύπνου απενεργοποιήθηκε'
          : 'Χρονόμετρο ύπνου',
      tone: 'cobalt',
      durationMs: 2000,
    });
  }, []);

  return {
    sleepTimerOption,
    sleepRemainingSeconds,
    sleepExpiredRef,
    getSleepFadeVolume,
    getSleepTimerMinutes,
    resetSleepExpired,
    handleCycleSleepTimer,
  };
}
