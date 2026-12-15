import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  EyeOff,
  Library,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BilingualLabel,
  GreekWordChip,
  MythButton,
  MythModal,
} from '../../components/ui/MythPrimitives';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import { AESOP_FABLES } from '../../core/levelRelease';
import type { AesopFable, FableChoice } from '../../core/types';
import {
  getActiveAudioId,
  pauseGreekAudio,
  playGreekAudio,
  resumeGreekAudio,
  seekGreekAudio,
  setGreekAudioVolume,
  stopGreekAudio,
} from '../../services/mythAudio';
import { recordCloudStorySession } from '../../services/platformSupabase';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

type StoryPhase = 'intro' | 'choice_outcome' | 'moral';
type SleepTimerOption = 'Off' | '10m' | '15m' | '30m';

const SLEEP_TIMER_ORDER: SleepTimerOption[] = ['Off', '10m', '15m', '30m'];
const SLEEP_TIMER_SECONDS: Record<SleepTimerOption, number | null> = {
  Off: null,
  '10m': 10 * 60,
  '15m': 15 * 60,
  '30m': 30 * 60,
};

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function StoryTimeScreen() {
  const navigate = useNavigate();
  const soundMuted = usePlatformStore((s) => s.soundMuted);
  const toggleSoundMuted = usePlatformStore((s) => s.toggleSoundMuted);
  const fables = usePlatformStore((s) => s.cloudFables);

  const [selectedFableId, setSelectedFableId] = useState<string>(AESOP_FABLES[0].id);
  const [storyPhase, setStoryPhase] = useState<StoryPhase>('intro');
  const [chosenChoice, setChosenChoice] = useState<FableChoice | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [sleepTimerOption, setSleepTimerOption] = useState<SleepTimerOption>('Off');
  const [sleepRemainingSeconds, setSleepRemainingSeconds] = useState<number | null>(null);
  const [screenDimmed, setScreenDimmed] = useState<boolean>(false);
  const [fableDrawerOpen, setFableDrawerOpen] = useState<boolean>(false);

  const playbackTokenRef = useRef(0);
  const soundMutedRef = useRef(soundMuted);
  soundMutedRef.current = soundMuted;

  const sleepRemainingRef = useRef(sleepRemainingSeconds);
  sleepRemainingRef.current = sleepRemainingSeconds;

  const activeFable = useMemo(
    () => fables.find((f) => f.id === selectedFableId) ?? fables[0] ?? AESOP_FABLES[0],
    [fables, selectedFableId],
  );

  const getCurrentAudioId = useCallback(
    (phase: StoryPhase, choice: FableChoice | null, fable: AesopFable): GreekAudioId => {
      if (phase === 'choice_outcome' && choice) {
        return choice.audioId;
      }
      if (phase === 'moral') {
        return fable.moralAudioId;
      }
      return fable.introAudioId;
    },
    [],
  );

  const currentAudioId = getCurrentAudioId(storyPhase, chosenChoice, activeFable);

  const getSleepFadeVolume = useCallback(() => {
    const rem = sleepRemainingRef.current;
    if (rem !== null && rem <= 10) {
      return Math.max(0.08, rem / 10);
    }
    return 1;
  }, []);

  const startPhaseAudio = useCallback(
    (phase: StoryPhase, choice: FableChoice | null, fable: AesopFable) => {
      const token = ++playbackTokenRef.current;
      const audioId = getCurrentAudioId(phase, choice, fable);

      setCurrentTime(0);
      setDuration(0);

      if (soundMutedRef.current) {
        stopGreekAudio();
        setIsPlaying(false);
        return;
      }

      setIsPlaying(true);

      playGreekAudio(audioId, {
        volume: getSleepFadeVolume(),
        onTimeUpdate: (time, dur) => {
          if (playbackTokenRef.current !== token) return;
          setCurrentTime(time);
          setDuration(dur);
        },
        onEnded: () => {
          if (playbackTokenRef.current !== token) return;

          if (phase === 'choice_outcome') {
            setStoryPhase('moral');
            startPhaseAudio('moral', choice, fable);
            return;
          }

          setIsPlaying(false);
        },
      });
    },
    [getCurrentAudioId, getSleepFadeVolume],
  );

  useEffect(() => {
    return () => {
      playbackTokenRef.current += 1;
      stopGreekAudio();
    };
  }, []);

  useEffect(() => {
    if (sleepRemainingSeconds === null) {
      setGreekAudioVolume(1);
      return;
    }

    if (sleepRemainingSeconds <= 10) {
      setGreekAudioVolume(Math.max(0.08, sleepRemainingSeconds / 10));
    }

    const id = window.setInterval(() => {
      setSleepRemainingSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          playbackTokenRef.current += 1;
          pauseGreekAudio();
          setGreekAudioVolume(1);
          setIsPlaying(false);
          setSleepTimerOption('Off');
          return null;
        }
        const next = prev - 1;
        if (next <= 10) {
          setGreekAudioVolume(Math.max(0.08, next / 10));
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [sleepRemainingSeconds]);

  const handleSelectFable = (fable: AesopFable) => {
    playbackTokenRef.current += 1;
    stopGreekAudio();
    setSelectedFableId(fable.id);
    setChosenChoice(null);
    setStoryPhase('intro');
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    setFableDrawerOpen(false);
  };

  const handleChooseBranch = (choice: FableChoice) => {
    setChosenChoice(choice);
    setStoryPhase('choice_outcome');
    startPhaseAudio('choice_outcome', choice, activeFable);
    const { activeChildId, authUser } = usePlatformStore.getState();
    void recordCloudStorySession({
      childId: activeChildId,
      userId: authUser?.userId ?? null,
      storyId: activeFable.id,
      lastChoice: choice.id,
      completed: false,
      sleepTimerMinutes:
        sleepTimerOption === 'Off' ? null : Number.parseInt(sleepTimerOption, 10) || null,
    });
  };

  const handleReplayIntro = () => {
    setChosenChoice(null);
    setStoryPhase('intro');
    startPhaseAudio('intro', null, activeFable);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      pauseGreekAudio();
      setIsPlaying(false);
      return;
    }

    if (soundMuted) return;

    const canResume =
      getActiveAudioId() === currentAudioId &&
      (duration <= 0 || currentTime < Math.max(0, duration - 0.15)) &&
      resumeGreekAudio();

    if (canResume) {
      setGreekAudioVolume(getSleepFadeVolume());
      setIsPlaying(true);
      return;
    }

    startPhaseAudio(storyPhase, chosenChoice, activeFable);
  };

  const handleSeek = (nextSeconds: number) => {
    if (duration <= 0 || getActiveAudioId() !== currentAudioId) return;
    const clamped = Math.max(0, Math.min(duration, nextSeconds));
    setCurrentTime(clamped);
    seekGreekAudio(clamped / duration);
  };

  const handleCycleSleepTimer = () => {
    const idx = SLEEP_TIMER_ORDER.indexOf(sleepTimerOption);
    const nextOption = SLEEP_TIMER_ORDER[(idx + 1) % SLEEP_TIMER_ORDER.length];
    setSleepTimerOption(nextOption);
    setSleepRemainingSeconds(SLEEP_TIMER_SECONDS[nextOption]);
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
  };

  const handleToggleMute = () => {
    if (!soundMuted) {
      playbackTokenRef.current += 1;
      stopGreekAudio();
      setIsPlaying(false);
    }
    toggleSoundMuted();
  };

  const progressPercent =
    duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;

  const phaseLabel =
    storyPhase === 'intro'
      ? { el: 'Αρχή', en: 'Intro' }
      : storyPhase === 'choice_outcome'
        ? { el: 'Επιλογή', en: 'Choice' }
        : { el: 'Δίδαγμα', en: 'Moral' };

  return (
    <div
      className="relative flex h-dvh w-full flex-col overflow-hidden pt-[env(safe-area-inset-top)] text-[#F8FAFC]"
      style={{
        background:
          'radial-gradient(ellipse at 50% 8%, #1B3670 0%, #0D1B3E 58%, #071026 100%)',
      }}
    >
      {/* Odyssey Midnight Sky Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <radialGradient id="crescent-moon-aura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.4" />
              <stop offset="55%" stopColor="#FBBF24" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#1B3670" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g fill="#F8FAFC" opacity="0.6">
            <circle cx="68" cy="128" r="1.4" />
            <circle cx="145" cy="64" r="1.8" />
            <circle cx="310" cy="86" r="1.6" />
            <circle cx="520" cy="58" r="1.9" />
            <circle cx="775" cy="72" r="1.6" />
            <circle cx="1015" cy="68" r="1.7" />
            <circle cx="1220" cy="74" r="1.6" />
            <circle cx="1378" cy="158" r="1.5" />
          </g>
          <g fill="#FDE68A">
            <path
              d="M0,-10 Q1.8,-1.8 10,0 Q1.8,1.8 0,10 Q-1.8,1.8 -10,0 Q-1.8,-1.8 0,-10 Z"
              transform="translate(115, 92) scale(1)"
              opacity="0.9"
            />
            <path
              d="M0,-10 Q1.8,-1.8 10,0 Q1.8,1.8 0,10 Q-1.8,1.8 -10,0 Q-1.8,-1.8 0,-10 Z"
              transform="translate(468, 96) scale(0.9)"
              opacity="0.85"
            />
            <path
              d="M0,-10 Q1.8,-1.8 10,0 Q1.8,1.8 0,10 Q-1.8,1.8 -10,0 Q-1.8,-1.8 0,-10 Z"
              transform="translate(952, 114) scale(1)"
              opacity="0.9"
            />
          </g>
          <circle cx="1312" cy="112" r="92" fill="url(#crescent-moon-aura)" />
          <path
            d="M1324,78 A32,32 0 1,0 1344,136 A26,26 0 1,1 1324,78 Z"
            fill="#FDE68A"
            opacity="0.8"
          />
        </svg>

        <svg
          viewBox="0 0 1440 240"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 left-0 z-0 h-36 w-full opacity-40 md:h-48"
        >
          <path d="M0,165 Q240,115 480,155 T960,145 T1440,120 L1440,240 L0,240 Z" fill="#0A1533" />
          <path d="M0,200 Q320,160 680,195 T1440,180 L1440,240 L0,240 Z" fill="#060D20" />
          <g transform="translate(1110, 62)">
            <polygon points="105,0 0,34 210,34" fill="#172B59" />
            <rect x="8" y="34" width="194" height="10" fill="#112046" />
            <rect x="20" y="44" width="13" height="62" fill="#172B59" />
            <rect x="49" y="44" width="13" height="62" fill="#172B59" />
            <rect x="78" y="44" width="13" height="62" fill="#172B59" />
            <rect x="119" y="44" width="13" height="62" fill="#172B59" />
            <rect x="148" y="44" width="13" height="62" fill="#172B59" />
            <rect x="177" y="44" width="13" height="62" fill="#172B59" />
            <rect x="0" y="106" width="210" height="14" fill="#0D1A3A" />
          </g>
        </svg>
      </div>

      {/* Pinned Compact Single-Row Top Header */}
      <header className="relative z-30 shrink-0 border-b-2 border-[#2A4684] bg-[#0D1B3E]/92 px-3 py-2 backdrop-blur-xs md:px-5">
        <div className="mx-auto flex max-w-[1344px] items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <MythButton
              variant="night"
              size="sm"
              icon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => {
                playbackTokenRef.current += 1;
                stopGreekAudio();
                navigate('/kid/home');
              }}
              className="!min-h-[40px] !px-3 sm:!min-h-[44px] sm:!px-4"
            >
              <span className="text-[13.5px] font-black sm:text-[14.5px]">Αρχική</span>
            </MythButton>

            <div className="min-w-0">
              <BilingualLabel
                el="Ώρα Παραμυθιού"
                en="Story Time • Aesop's Fables"
                primary="el"
                dark
                primaryClassName="truncate text-[16px] sm:text-[19px] tracking-tight"
                secondaryClassName="truncate text-[11px]"
              />
            </div>

            <span className="hidden items-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-2.5 py-0.5 text-[11px] font-black tracking-wide text-aegean-navy xl:inline-flex">
              ΜΥΘΟΙ ΑΙΣΩΠΟΥ • AESOP&apos;S FABLES
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Mobile & Tablet Fable Switcher Trigger (< lg) */}
            <MythButton
              variant="gold"
              size="sm"
              icon={<Library className="h-4 w-4" />}
              onClick={() => setFableDrawerOpen(true)}
              className="!min-h-[40px] !px-3 lg:hidden"
            >
              <span className="text-[13px] font-black">Μύθοι (4)</span>
            </MythButton>

            <MythButton
              variant="night"
              size="sm"
              icon={<Clock className="h-4 w-4 text-olympus-gold" />}
              onClick={handleCycleSleepTimer}
              aria-label={`Sleep Timer: ${sleepTimerOption}`}
              className="!min-h-[40px] !px-3 tabular-nums sm:!min-h-[44px] sm:!px-3.5"
            >
              <span className="text-[13px] font-black">
                {sleepRemainingSeconds !== null
                  ? formatClock(sleepRemainingSeconds)
                  : sleepTimerOption}
              </span>
            </MythButton>
          </div>
        </div>
      </header>

      {/* Zero-Scroll Fitted Main Stage (100% fits remaining viewport height!) */}
      <main className="relative z-10 min-h-0 flex-1 overflow-hidden px-3 py-2.5 md:px-5 md:py-3">
        <div className="mx-auto flex h-full w-full max-w-[1344px] flex-col gap-3 lg:grid lg:grid-cols-12 lg:gap-4">
          {/* Left / Full Mobile: Single Unified Golden Story Stage Card */}
          <section
            aria-label="Story Stage"
            className="flex h-full min-h-0 flex-col overflow-hidden rounded-[22px] border-[2.5px] border-olympus-gold bg-[#14254E] sm:rounded-[26px] sm:border-[3px] lg:col-span-8"
          >
            {/* Flexing Hero Artwork — automatically scales cleanly to available height */}
            <div className="relative min-h-[120px] flex-1 overflow-hidden bg-[#081229]">
              <img
                src={activeFable.imageSrc}
                alt={`${activeFable.titleEl} (${activeFable.title})`}
                className="h-full w-full object-cover"
                draggable={false}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
                style={{
                  background:
                    'linear-gradient(to top, rgba(20,37,78,0.96) 0%, rgba(20,37,78,0.45) 60%, rgba(20,37,78,0) 100%)',
                }}
              />
              <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5 sm:p-3.5">
                <div className="inline-flex min-w-0 items-center gap-2 rounded-full border-2 border-olympus-gold-border bg-[#0D1B3E]/90 px-3 py-1 backdrop-blur-xs">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-olympus-gold" />
                  <span className="truncate text-[12.5px] font-black text-[#F8FAFC] sm:text-[13.5px]">
                    {activeFable.titleEl}
                  </span>
                  <span className="hidden truncate text-[11.5px] font-bold text-moonlight-muted sm:inline">
                    • {activeFable.title}
                  </span>
                </div>
                <span className="shrink-0 rounded-full border border-[#3B60A8] bg-[#0D1B3E]/90 px-2.5 py-1 text-[11px] font-extrabold text-moonlight-muted backdrop-blur-xs">
                  {phaseLabel.el} • {phaseLabel.en}
                </span>
              </div>
            </div>

            {/* Compact Caption + Interactive Choice Area (Never overflows vertically!) */}
            <div className="shrink-0 px-3 py-2.5 sm:px-5 sm:py-3.5">
              {storyPhase === 'intro' ? (
                <div className="space-y-2 sm:space-y-2.5">
                  <div className="text-center">
                    <p className="line-clamp-2 text-[16px] font-black leading-snug text-[#F8FAFC] sm:text-[20px]">
                      {activeFable.sceneCaptionEl}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[12.5px] font-bold text-moonlight-muted sm:text-[14px]">
                      {activeFable.sceneCaption}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#2A4684] bg-[#0D1B3E] px-3 py-1.5 text-center sm:py-2">
                    <p className="text-[13.5px] font-black text-olympus-gold sm:text-[15.5px]">
                      {activeFable.promptQuestionEl}{' '}
                      <span className="hidden font-bold text-moonlight-muted sm:inline">
                        — {activeFable.promptQuestion}
                      </span>
                    </p>
                  </div>

                  {/* Always Side-by-Side 2 Choice Buttons to save vertical space on mobile */}
                  <div className="grid grid-cols-2 gap-2 sm:gap-3">
                    {activeFable.choices.map((choice, idx) => {
                      const isGold = idx === 0;
                      return (
                        <MythButton
                          key={choice.id}
                          variant={isGold ? 'gold' : 'cobalt'}
                          size="portal"
                          onClick={() => handleChooseBranch(choice)}
                          className="!min-h-[50px] w-full !px-2.5 !py-2 sm:!min-h-[56px] sm:!px-4"
                        >
                          <span className="flex flex-col items-center text-center leading-tight">
                            <span
                              className={`text-[13.5px] font-black sm:text-[16px] ${
                                isGold ? 'text-aegean-navy' : 'text-cycladic-white'
                              }`}
                            >
                              {choice.labelEl}
                            </span>
                            <span
                              className={`mt-0.5 text-[11px] font-extrabold sm:text-[12px] ${
                                isGold ? 'text-aegean-navy/90' : 'text-moonlight-muted'
                              }`}
                            >
                              {choice.label}
                            </span>
                          </span>
                        </MythButton>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2 sm:space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    {chosenChoice ? (
                      <span className="inline-flex min-w-0 items-center gap-1.5 truncate rounded-full border border-olympus-gold-border bg-olympus-gold px-2.5 py-0.5 text-[11.5px] font-black text-aegean-navy">
                        <BookOpen className="h-3 w-3 shrink-0" />
                        <span className="truncate">{chosenChoice.labelEl}</span>
                      </span>
                    ) : null}

                    <MythButton
                      variant="night"
                      size="sm"
                      icon={<RotateCcw className="h-3.5 w-3.5" />}
                      onClick={handleReplayIntro}
                      className="!min-h-[34px] !px-2.5 !text-[12px]"
                    >
                      <span>Επανάληψη • Replay</span>
                    </MythButton>
                  </div>

                  {/* Side-by-side compact Outcome + Moral on sm+, sleek stacked on phone */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {chosenChoice ? (
                      <div
                        className={`rounded-xl border-2 px-3 py-2 ${
                          storyPhase === 'choice_outcome'
                            ? 'border-olympus-gold bg-[#0D1B3E]'
                            : 'border-[#2A4684] bg-[#0D1B3E]/70'
                        }`}
                      >
                        <p className="line-clamp-2 text-[13.5px] font-black leading-snug text-[#F8FAFC] sm:text-[15px]">
                          {chosenChoice.outcomeTextEl}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11.5px] font-bold text-moonlight-muted">
                          {chosenChoice.outcomeText}
                        </p>
                      </div>
                    ) : null}

                    <div
                      className={`rounded-xl border-2 px-3 py-2 ${
                        storyPhase === 'moral'
                          ? 'border-olympus-gold bg-[#1D356B]'
                          : 'border-[#2A4684] bg-[#0D1B3E]'
                      }`}
                    >
                      <div className="text-[10.5px] font-black uppercase tracking-wider text-olympus-gold">
                        Ηθικό Δίδαγμα • Aesop&apos;s Moral
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[13.5px] font-black leading-snug text-[#F8FAFC] sm:text-[15px]">
                        «{activeFable.moralEl}»
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[11.5px] font-bold text-moonlight-muted">
                        “{activeFable.moral}”
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Compact Single-Row Tappable Story Words Strip (Horizontal Scroll on Tiny Screens, Zero Vertical Growth) */}
            <div
              className="flex shrink-0 items-center gap-2 overflow-x-auto border-t-2 border-[#2A4684] bg-[#0F1E42] px-3 py-2 sm:px-4"
              onClickCapture={() => {
                if (isPlaying) {
                  playbackTokenRef.current += 1;
                  setIsPlaying(false);
                }
              }}
            >
              <span className="shrink-0 text-[11.5px] font-black uppercase tracking-wide text-olympus-gold">
                Λέξεις:
              </span>
              <div className="flex shrink-0 items-center gap-2">
                {activeFable.featuredWordIds.map((wordId) => (
                  <GreekWordChip
                    key={wordId}
                    audioId={wordId}
                    dark
                    className="!px-2.5 !py-1 !text-[12.5px]"
                  />
                ))}
              </div>
            </div>
          </section>

          {/* Desktop Right Shelf (lg+ only, exact 4-row auto-fit — ZERO scrollbars!) */}
          <aside
            aria-label="More Aesop's Fables"
            className="hidden h-full min-h-0 flex-col rounded-[26px] border-2 border-[#2A4684] bg-[#14254E] p-3.5 lg:col-span-4 lg:flex"
          >
            <div className="mb-2.5 flex shrink-0 items-center justify-between gap-2">
              <BilingualLabel
                el="Περισσότεροι Μύθοι"
                en="More Aesop's Fables"
                primary="el"
                dark
                primaryClassName="text-[17px]"
                secondaryClassName="text-[11.5px]"
              />
              <span className="rounded-full border border-[#3B60A8] bg-[#0D1B3E] px-2.5 py-0.5 text-[11px] font-extrabold text-moonlight-muted">
                4 Ιστορίες
              </span>
            </div>

            <div className="grid min-h-0 flex-1 grid-rows-4 gap-2.5">
              {fables.map((fable) => {
                const isSelected = fable.id === activeFable.id;
                return (
                  <button
                    key={fable.id}
                    type="button"
                    onClick={() => handleSelectFable(fable)}
                    className={`myth-tactile group relative h-full min-h-0 overflow-hidden rounded-[16px] border-2 text-left shadow-[0_4px_0_#081229] active:translate-y-[2px] active:shadow-[0_2px_0_#081229] ${
                      isSelected
                        ? 'border-olympus-gold bg-[#1D356B]'
                        : 'border-[#2A4684] bg-[#0D1B3E] hover:border-[#3B60A8]'
                    }`}
                  >
                    <img
                      src={fable.imageSrc}
                      alt={`${fable.titleEl} (${fable.title})`}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      draggable={false}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#081229]/95 via-[#081229]/55 to-[#081229]/15"
                    />
                    <span className="absolute right-2 top-2 rounded-full border border-[#3B60A8] bg-[#0D1B3E]/90 px-2 py-0.5 text-[11px] font-extrabold text-[#F8FAFC] tabular-nums">
                      {fable.durationLabel}
                    </span>
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-2.5">
                      <div className="min-w-0">
                        <div className="truncate text-[14.5px] font-black text-[#F8FAFC]">
                          {fable.titleEl}
                        </div>
                        <div className="truncate text-[11.5px] font-bold text-moonlight-muted">
                          {fable.title}
                        </div>
                      </div>
                      {isSelected ? (
                        <span className="shrink-0 rounded-full bg-olympus-gold px-2 py-0.5 text-[10.5px] font-black text-aegean-navy">
                          Επιλεγμένο
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </main>

      {/* Pinned Single-Row Bottom Audio Player Bar (Compact on Mobile & Desktop) */}
      <footer className="relative z-30 shrink-0 border-t-2 border-[#2A4684] bg-[#0D1B3E]/95 px-3 pb-[calc(8px+env(safe-area-inset-bottom))] pt-2 backdrop-blur-xs md:px-5 md:pb-[calc(10px+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex w-full max-w-[1344px] items-center gap-2.5 rounded-[18px] border-2 border-[#2A4684] bg-[#14254E] px-3 py-2 sm:gap-4 sm:px-4">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pause Greek narration' : 'Play Greek narration'}
            className="myth-tactile myth-btn-gold flex h-11 w-11 shrink-0 items-center justify-center rounded-full sm:h-12 sm:w-12"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-[11.5px] font-extrabold text-moonlight-muted sm:text-[12.5px]">
              <span className="truncate text-[#F8FAFC]">
                Αφήγηση • {phaseLabel.el}
              </span>
              <span className="shrink-0 tabular-nums">
                {formatClock(currentTime)} / {formatClock(duration)}
              </span>
            </div>

            <div className="relative mt-1.5 flex items-center">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#081229]">
                <div
                  className="h-full rounded-full bg-olympus-gold transition-[width] duration-150 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration > 0 ? duration : 1}
                step={0.1}
                value={Math.min(currentTime, duration > 0 ? duration : 1)}
                onChange={(e) => handleSeek(Number(e.target.value))}
                disabled={duration <= 0}
                aria-label="Story playback progress"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={soundMuted ? 'Unmute Greek narration' : 'Mute Greek narration'}
            className="myth-tactile myth-btn-night flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11"
          >
            {soundMuted ? <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" /> : <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />}
          </button>

          <MythButton
            variant="cobalt"
            size="sm"
            icon={<EyeOff className="h-4 w-4" />}
            onClick={() => setScreenDimmed(true)}
            aria-label="Screen Dim"
            className="!min-h-[40px] shrink-0 !px-3 sm:!min-h-[44px] sm:!px-4"
          >
            <span className="hidden text-[13.5px] font-black sm:inline">Χαμηλό Φως • Dim</span>
            <span className="text-[12.5px] font-black sm:hidden">Dim</span>
          </MythButton>
        </div>
      </footer>

      {/* Mobile & Tablet Fable Switcher Modal (Consistent Backdrop Blur) */}
      <MythModal
        open={fableDrawerOpen}
        onClose={() => setFableDrawerOpen(false)}
        ariaLabelledBy="fable-picker-title"
        maxWidthClass="max-w-lg"
        panelClassName="!border-[#2A4684] !bg-[#14254E] !text-[#F8FAFC]"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <BilingualLabel
            el="Περισσότεροι Μύθοι"
            en="Choose an Aesop's Fable"
            primary="el"
            dark
            primaryClassName="text-[20px]"
            secondaryClassName="text-[12.5px]"
          />
          <button
            type="button"
            onClick={() => setFableDrawerOpen(false)}
            aria-label="Close fable picker"
            className="myth-tactile myth-btn-night flex h-10 w-10 items-center justify-center rounded-full"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {fables.map((fable) => {
            const isSelected = fable.id === activeFable.id;
            return (
              <button
                key={fable.id}
                type="button"
                onClick={() => handleSelectFable(fable)}
                className={`myth-tactile relative h-28 overflow-hidden rounded-[18px] border-2 text-left shadow-[0_5px_0_#081229] ${
                  isSelected ? 'border-olympus-gold' : 'border-[#2A4684]'
                }`}
              >
                <img
                  src={fable.imageSrc}
                  alt={fable.titleEl}
                  className="h-full w-full object-cover"
                  draggable={false}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#081229]/95 via-[#081229]/55 to-[#081229]/15"
                />
                <span className="absolute right-2.5 top-2 rounded-full bg-[#0D1B3E]/90 px-2 py-0.5 text-[11px] font-extrabold text-[#F8FAFC] tabular-nums">
                  {fable.durationLabel}
                </span>
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-[14.5px] font-black text-[#F8FAFC]">
                      {fable.titleEl}
                    </div>
                    <div className="truncate text-[11.5px] font-bold text-moonlight-muted">
                      {fable.title}
                    </div>
                  </div>
                  {isSelected ? (
                    <span className="shrink-0 rounded-full bg-olympus-gold px-2 py-0.5 text-[10.5px] font-black text-aegean-navy">
                      Επιλεγμένο
                    </span>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      </MythModal>

      {/* Screen Dim Curtain Overlay */}
      {screenDimmed ? (
        <button
          type="button"
          onClick={() => setScreenDimmed(false)}
          aria-label="Tap anywhere to brighten screen"
          className="myth-modal-backdrop fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-[#040916]/[0.92] px-6 text-center backdrop-blur-xs"
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#2A4684] bg-[#0D1B3E] text-olympus-gold">
            <Moon className="h-10 w-10" />
          </div>
          <div className="space-y-2">
            <p className="text-xl font-black text-[#F8FAFC]">
              {activeFable.titleEl}{' '}
              <span className="text-olympus-gold">
                {isPlaying ? '• Παίζει ήρεμα' : '• Σε παύση'}
              </span>
            </p>
            <p className="text-sm font-bold text-moonlight-muted">
              {activeFable.title} {isPlaying ? '• Playing Calmly' : '• Paused'}
            </p>
            <div className="pt-2">
              <span className="inline-flex flex-col items-center rounded-2xl border border-[#2A4684] bg-[#14254E] px-6 py-3">
                <span className="text-sm font-black text-[#F8FAFC]">
                  Άγγιξε οπουδήποτε για φως
                </span>
                <span className="text-xs font-bold text-moonlight-muted">
                  Tap anywhere to brighten screen
                </span>
              </span>
            </div>
          </div>
        </button>
      ) : null}
    </div>
  );
}
