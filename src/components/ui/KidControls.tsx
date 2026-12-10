import { useEffect, useRef, useState } from 'react';
import { useRoomStore } from '../../store/useRoomStore';
import type { HatType, ThemeId } from '../../types/room';
import { ParentAuthModal } from './ParentAuthModal';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike extends Event {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  const win = window as Window & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

const THEME_STICKERS: {
  id: ThemeId;
  emoji: string;
  label: string;
  bgClass: string;
}[] = [
  {
    id: 'cozy',
    emoji: '🧸',
    label: 'Cozy Theme',
    bgClass: 'bg-amber-300 border-amber-700 hover:bg-amber-200',
  },
  {
    id: 'space',
    emoji: '🚀',
    label: 'Space Theme',
    bgClass: 'bg-indigo-500 border-indigo-900 hover:bg-indigo-400',
  },
  {
    id: 'dino',
    emoji: '🦕',
    label: 'Dino Theme',
    bgClass: 'bg-emerald-400 border-emerald-800 hover:bg-emerald-300',
  },
  {
    id: 'disco',
    emoji: '🪩',
    label: 'Disco Party Theme',
    bgClass: 'bg-fuchsia-400 border-fuchsia-900 hover:bg-fuchsia-300',
  },
];

const HAT_BUTTONS: { id: HatType; emoji: string; label: string; bg: string }[] = [
  { id: 'space_helmet', emoji: '👩‍🚀', label: 'Space Helmet', bg: 'bg-sky-300 border-sky-700' },
  { id: 'wizard_hat', emoji: '🧙', label: 'Wizard Hat', bg: 'bg-violet-300 border-violet-800' },
  { id: 'pirate_hat', emoji: '🏴‍☠️', label: 'Pirate Hat', bg: 'bg-slate-300 border-slate-800' },
  { id: 'dino_hood', emoji: '🦖', label: 'Dino Hood', bg: 'bg-green-300 border-green-800' },
];

export interface KidControlsProps {
  playCornerCelebrationCount: number;
}

export function KidControls({ playCornerCelebrationCount }: KidControlsProps) {
  const activeTheme = useRoomStore((s) => s.currentState.theme);
  const currentHat = useRoomStore((s) => s.currentState.character.hat);
  const previousState = useRoomStore((s) => s.previousState);
  const isOnPlayCorner = useRoomStore((s) => s.isOnPlayCorner);
  const isCustomizingRoom = useRoomStore((s) => s.isCustomizingRoom);
  const lastSpokenAction = useRoomStore((s) => s.lastSpokenAction);
  const authUserId = useRoomStore((s) => s.authUserId);
  const syncStatus = useRoomStore((s) => s.syncStatus);
  const soundMuted = useRoomStore((s) => s.soundMuted);

  const applyTheme = useRoomStore((s) => s.applyTheme);
  const equipHat = useRoomStore((s) => s.equipHat);
  const submitVoiceCommand = useRoomStore((s) => s.submitVoiceCommand);
  const toggleSoundMuted = useRoomStore((s) => s.toggleSoundMuted);
  const resetCameraView = useRoomStore((s) => s.resetCameraView);
  const undo = useRoomStore((s) => s.undo);

  const [isListening, setIsListening] = useState(false);
  const [statusBubble, setStatusBubble] = useState<string | null>(null);
  const [showRugCelebration, setShowRugCelebration] = useState(false);
  const [parentModalOpen, setParentModalOpen] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const pressStartRef = useRef<number>(0);

  useEffect(() => {
    if (playCornerCelebrationCount === 0) return;
    setShowRugCelebration(true);
    const timer = window.setTimeout(() => setShowRugCelebration(false), 3200);
    return () => window.clearTimeout(timer);
  }, [playCornerCelebrationCount]);

  useEffect(() => {
    if (!lastSpokenAction) return;
    setStatusBubble(lastSpokenAction);
    const timer = window.setTimeout(() => setStatusBubble(null), 2800);
    return () => window.clearTimeout(timer);
  }, [lastSpokenAction]);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped state
      }
    }
  };

  const startListening = () => {
    if (isCustomizingRoom) return;

    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor) {
      setStatusBubble('🎤🚫');
      window.setTimeout(() => setStatusBubble(null), 2000);
      return;
    }

    if (isListening) {
      stopListening();
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript ?? '';
        setStatusBubble('🪄✨');
        void submitVoiceCommand(transcript).then((matched) => {
          if (!matched) {
            setStatusBubble('🎤❓');
            window.setTimeout(() => setStatusBubble(null), 2000);
          }
        });
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      setStatusBubble('🎤✨');
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleMicPointerDown = () => {
    pressStartRef.current = Date.now();
    if (!isListening) {
      startListening();
    } else {
      stopListening();
    }
  };

  const handleMicPointerUp = () => {
    const heldMs = Date.now() - pressStartRef.current;
    if (heldMs > 350 && isListening) {
      stopListening();
    }
  };

  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
        {/* Top Row: Dress-Up Hat Bubbles + Play Corner Badge & Parent Cloud Sync Icon */}
        <div className="flex items-start justify-between gap-3">
          <div
            aria-label="Hat Rack"
            className="pointer-events-auto flex gap-2.5 rounded-3xl border-4 border-amber-900/20 bg-white/85 p-2 shadow-lg backdrop-blur-sm"
          >
            {HAT_BUTTONS.map((hat) => {
              const equipped = currentHat === hat.id;
              return (
                <button
                  key={hat.id}
                  type="button"
                  aria-label={hat.label}
                  title={hat.label}
                  onClick={() => equipHat(equipped ? null : hat.id)}
                  className={`flex min-h-14 min-w-14 items-center justify-center rounded-2xl border-4 text-3xl transition-transform active:translate-y-1 ${hat.bg} ${
                    equipped
                      ? 'scale-110 ring-4 ring-yellow-300 shadow-md'
                      : 'opacity-85 hover:scale-105 hover:opacity-100'
                  }`}
                >
                  <span aria-hidden="true">{hat.emoji}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            {/* Play Corner Star Badge when standing on the [2.5, 0.02, 2.5] rug */}
            {(isOnPlayCorner || showRugCelebration) && (
              <div
                role="status"
                aria-label="Play Corner Active"
                className="animate-bounce rounded-3xl border-4 border-amber-600 bg-yellow-300 px-5 py-2.5 text-3xl shadow-xl"
              >
                🌟🎨🎤🌟
              </div>
            )}

            {/* Icon-only Reset Camera Angle Button (min-h-14) */}
            <button
              type="button"
              aria-label="Reset Camera Angle"
              title="Reset Camera Angle"
              onClick={resetCameraView}
              className="pointer-events-auto flex min-h-14 min-w-14 items-center justify-center rounded-2xl border-4 border-indigo-800/30 bg-white/85 text-2xl shadow-lg backdrop-blur-sm transition-transform hover:scale-105 active:translate-y-0.5"
            >
              <span aria-hidden="true">🧭</span>
            </button>

            {/* Icon-only Sound Toggle Button (min-h-14) */}
            <button
              type="button"
              aria-label={soundMuted ? 'Unmute Sounds' : 'Mute Sounds'}
              title={soundMuted ? 'Unmute Sounds' : 'Mute Sounds'}
              onClick={toggleSoundMuted}
              className={`pointer-events-auto flex min-h-14 min-w-14 items-center justify-center rounded-2xl border-4 text-2xl shadow-lg backdrop-blur-sm transition-transform hover:scale-105 active:translate-y-0.5 ${
                soundMuted
                  ? 'border-slate-400 bg-slate-200/85 opacity-75'
                  : 'border-amber-700/30 bg-white/85'
              }`}
            >
              <span aria-hidden="true">{soundMuted ? '🔇' : '🔊'}</span>
            </button>

            {/* Icon-only Parent Cloud Sync Button (min-h-14) */}
            <button
              type="button"
              aria-label="Parent Cloud Sync"
              title="Parent Cloud Sync"
              onClick={() => setParentModalOpen(true)}
              className={`pointer-events-auto flex min-h-14 min-w-14 items-center justify-center rounded-2xl border-4 text-2xl shadow-lg backdrop-blur-sm transition-transform hover:scale-105 active:translate-y-0.5 ${
                authUserId
                  ? 'border-emerald-700 bg-emerald-200'
                  : 'border-sky-800/30 bg-white/85'
              }`}
            >
              <span aria-hidden="true">
                {syncStatus === 'syncing' ? '🔄' : authUserId ? '☁️✅' : '☁️'}
              </span>
            </button>
          </div>
        </div>

        {/* Bottom Bar: Push-to-Talk Mic, 4 Quick-Theme Stickers, Big Undo Button */}
        <div className="flex flex-col items-center gap-3">
          {(statusBubble || isCustomizingRoom) && (
            <div
              role="status"
              className="rounded-full border-4 border-slate-800 bg-white px-5 py-2 text-xl font-extrabold text-slate-800 shadow-lg"
            >
              {isCustomizingRoom ? '🪄✨' : statusBubble}
            </div>
          )}

          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 rounded-[2.25rem] border-4 border-amber-950/20 bg-white/90 px-4 py-3 shadow-2xl backdrop-blur-md sm:gap-4 sm:px-6">
            {/* Push-to-Talk Microphone Button */}
            <button
              type="button"
              aria-label="Push to Talk Microphone"
              title="Hold or tap to speak"
              disabled={isCustomizingRoom}
              onPointerDown={handleMicPointerDown}
              onPointerUp={handleMicPointerUp}
              className={`relative flex h-20 w-20 min-h-14 items-center justify-center rounded-full border-4 transition-all active:translate-y-1 ${
                isCustomizingRoom
                  ? 'animate-pulse border-violet-900 bg-violet-500 text-white ring-8 ring-violet-300/70'
                  : isListening
                    ? 'scale-110 border-rose-900 bg-rose-500 text-white ring-8 ring-rose-300/70'
                    : isOnPlayCorner
                      ? 'border-rose-800 bg-rose-500 text-white ring-4 ring-yellow-300 shadow-[0_6px_0_#9f1239]'
                      : 'border-rose-800 bg-rose-500 text-white hover:bg-rose-400 shadow-[0_6px_0_#9f1239]'
              }`}
            >
              {(isListening || isCustomizingRoom) && (
                <span className="absolute inset-0 animate-ping rounded-full bg-rose-400 opacity-50" />
              )}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="relative h-10 w-10"
                aria-hidden="true"
              >
                <rect x="9" y="2" width="6" height="11" rx="3" fill="currentColor" />
                <path d="M5 10a7 7 0 0 0 14 0" />
                <line x1="12" y1="17" x2="12" y2="21" />
                <line x1="8" y1="21" x2="16" y2="21" />
              </svg>
            </button>

            {/* Divider dot */}
            <div className="hidden h-10 w-1.5 rounded-full bg-amber-900/15 sm:block" />

            {/* 4 Quick-Theme Sticker Buttons */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              {THEME_STICKERS.map((sticker) => {
                const isSelected = activeTheme === sticker.id;
                return (
                  <button
                    key={sticker.id}
                    type="button"
                    aria-label={sticker.label}
                    title={sticker.label}
                    onClick={() => applyTheme(sticker.id)}
                    className={`flex h-16 w-16 min-h-14 items-center justify-center rounded-2xl border-4 text-4xl shadow-[0_5px_0_rgba(0,0,0,0.22)] transition-transform active:translate-y-1 active:shadow-[0_2px_0_rgba(0,0,0,0.22)] sm:h-18 sm:w-18 ${
                      sticker.bgClass
                    } ${isSelected ? 'scale-110 ring-4 ring-yellow-300' : 'hover:scale-105'}`}
                  >
                    <span aria-hidden="true">{sticker.emoji}</span>
                  </button>
                );
              })}
            </div>

            {/* Divider dot */}
            <div className="hidden h-10 w-1.5 rounded-full bg-amber-900/15 sm:block" />

            {/* Big Undo Button */}
            <button
              type="button"
              aria-label="Undo"
              title="Undo"
              disabled={!previousState}
              onClick={undo}
              className={`flex h-18 w-18 min-h-14 items-center justify-center rounded-2xl border-4 transition-all ${
                previousState
                  ? 'border-amber-800 bg-yellow-400 text-amber-950 shadow-[0_6px_0_#92400e] hover:bg-yellow-300 active:translate-y-1 active:shadow-[0_2px_0_#92400e]'
                  : 'cursor-not-allowed border-slate-400 bg-slate-200 text-slate-400 opacity-50'
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-9 w-9"
                aria-hidden="true"
              >
                <path d="M9 14 4 9l5-5" />
                <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <ParentAuthModal isOpen={parentModalOpen} onClose={() => setParentModalOpen(false)} />
    </>
  );
}
