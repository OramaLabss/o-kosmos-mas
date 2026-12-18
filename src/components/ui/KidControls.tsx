import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Anchor,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  Compass,
  Feather,
  Landmark,
  Mic,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
  Trees,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import { playGreekAudio } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { useRoomStore } from '../../store/useRoomStore';
import type { HatType, ThemeId } from '../../types/room';
import { GreekWordChip } from './MythPrimitives';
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

const GREEK_THEMES: {
  id: ThemeId;
  labelEl: string;
  labelEn: string;
  audioId: GreekAudioId;
  btnClass: string;
  icon: ReactNode;
}[] = [
  {
    id: 'cozy',
    labelEl: 'Κυκλάδες',
    labelEn: 'Cycladic Villa',
    audioId: 'word_spiti',
    btnClass: 'myth-btn-cobalt',
    icon: <Landmark className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} aria-hidden="true" />,
  },
  {
    id: 'space',
    labelEl: 'Αιγαίο',
    labelEn: 'Starry Aegean',
    audioId: 'word_feggari',
    btnClass: 'myth-btn-night',
    icon: <Moon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} aria-hidden="true" />,
  },
  {
    id: 'dino',
    labelEl: 'Ελαιώνας',
    labelEn: 'Olive Grove',
    audioId: 'word_elia',
    btnClass: 'myth-btn-olive',
    icon: <Trees className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} aria-hidden="true" />,
  },
  {
    id: 'disco',
    labelEl: 'Όλυμπος',
    labelEn: 'Olympus Gold',
    audioId: 'word_ilios',
    btnClass: 'myth-btn-gold',
    icon: <Sun className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} aria-hidden="true" />,
  },
];

const GREEK_WEARABLES: {
  id: HatType;
  labelEl: string;
  labelEn: string;
  audioId: GreekAudioId;
  activeClass: string;
  icon: ReactNode;
}[] = [
  {
    id: 'wizard_hat',
    labelEl: 'Στεφάνι',
    labelEn: 'Laurel Wreath',
    audioId: 'word_stefani',
    activeClass: 'myth-btn-olive',
    icon: <Award className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />,
  },
  {
    id: 'space_helmet',
    labelEl: 'Ερμής',
    labelEn: 'Winged Hermes Cap',
    audioId: 'word_pigasos',
    activeClass: 'myth-btn-gold',
    icon: <Feather className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />,
  },
  {
    id: 'pirate_hat',
    labelEl: 'Ήλιος',
    labelEn: 'Helios Sun Crown',
    audioId: 'word_ilios',
    activeClass: 'myth-btn-gold',
    icon: <Sun className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />,
  },
  {
    id: 'dino_hood',
    labelEl: 'Ναύτης',
    labelEn: 'Aegean Sailor Cap',
    audioId: 'word_karavi',
    activeClass: 'myth-btn-cobalt',
    icon: <Anchor className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />,
  },
];

const ROOM_WORD_IDS: GreekAudioId[] = [
  'word_kanapes',
  'word_chali',
  'word_elia',
  'word_parathyro',
  'word_kouzina',
  'word_amforeas',
];

export interface KidControlsProps {
  playCornerCelebrationCount: number;
  hudHidden?: boolean;
}

export function KidControls({ playCornerCelebrationCount, hudHidden = false }: KidControlsProps) {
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
  const [manualStatusBubble, setManualStatusBubble] = useState<string | null>(null);
  const [dismissedSpokenAction, setDismissedSpokenAction] = useState<string | null>(null);
  const [dismissedCelebrationCount, setDismissedCelebrationCount] = useState(0);
  const [parentModalOpen, setParentModalOpen] = useState(false);
  const [wordsOpen, setWordsOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const pressStartRef = useRef<number>(0);

  const setStatusBubble = (msg: string | null) => {
    setManualStatusBubble(msg);
  };

  const showRugCelebration =
    playCornerCelebrationCount > 0 && dismissedCelebrationCount !== playCornerCelebrationCount;
  const statusBubble =
    manualStatusBubble ??
    (lastSpokenAction && dismissedSpokenAction !== lastSpokenAction ? lastSpokenAction : null);

  useEffect(() => {
    if (playCornerCelebrationCount === 0) return;
    const timer = window.setTimeout(
      () => setDismissedCelebrationCount(playCornerCelebrationCount),
      3200,
    );
    return () => window.clearTimeout(timer);
  }, [playCornerCelebrationCount]);

  useEffect(() => {
    if (!lastSpokenAction) return;
    const timer = window.setTimeout(() => setDismissedSpokenAction(lastSpokenAction), 2800);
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
      setStatusBubble('Χρειάζεται μικρόφωνο • Mic unavailable');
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
        setStatusBubble('✨ Μαγικό Χωριό...');
        void submitVoiceCommand(transcript).then((matched) => {
          if (!matched) {
            setStatusBubble('Δοκίμασε ξανά • Try again');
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
      setStatusBubble('Ακούω... • Listening');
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

  const handleToggleSound = () => {
    const nextMuted = !soundMuted;
    toggleSoundMuted();
    const platformStore = usePlatformStore.getState();
    if (platformStore.soundMuted !== nextMuted) {
      platformStore.toggleSoundMuted();
    }
  };

  if (hudHidden) {
    return null;
  }

  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:px-6 sm:pt-[calc(env(safe-area-inset-top)+1.25rem)] sm:pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        {/* Top Area: Right utility buttons + Left Wearable Rack neatly positioned below Top-Left Home bar */}
        <div className="flex flex-col gap-2.5">
          {/* Top-Right Utility Row */}
          <div className="flex items-center justify-end gap-2 sm:gap-2.5">
            {(isOnPlayCorner || showRugCelebration) && (
              <div
                role="status"
                aria-label="Play Corner Active"
                className="myth-panel-static animate-bounce rounded-full border-olympus-gold-border bg-olympus-gold px-3.5 py-1.5 text-sm font-black text-aegean-navy shadow-md sm:px-4 sm:py-2 sm:text-base"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                  Μπράβο! • Play Rug
                </span>
              </div>
            )}

            <button
              type="button"
              aria-label="Επαναφορά κάμερας • Reset Camera Angle"
              title="Reset Camera Angle"
              onClick={resetCameraView}
              className="myth-tactile myth-btn-white pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl sm:h-12 sm:w-12"
            >
              <Compass className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.4} aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label={soundMuted ? 'Ήχος ανενεργός • Unmute Sounds' : 'Ήχος ενεργός • Mute Sounds'}
              title={soundMuted ? 'Unmute Sounds' : 'Mute Sounds'}
              onClick={handleToggleSound}
              className={`myth-tactile pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl sm:h-12 sm:w-12 ${
                soundMuted ? 'myth-btn-navy opacity-85' : 'myth-btn-white'
              }`}
            >
              {soundMuted ? (
                <VolumeX className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.4} aria-hidden="true" />
              ) : (
                <Volume2 className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.4} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              aria-label="Συγχρονισμός γονέων • Parent Cloud Sync"
              title="Parent Cloud Sync"
              onClick={() => setParentModalOpen(true)}
              className={`myth-tactile pointer-events-auto relative flex h-11 w-11 items-center justify-center rounded-2xl sm:h-12 sm:w-12 ${
                authUserId ? 'myth-btn-olive' : 'myth-btn-white'
              }`}
            >
              {syncStatus === 'syncing' ? (
                <RefreshCw className="h-5 w-5 animate-spin sm:h-6 sm:w-6" strokeWidth={2.4} aria-hidden="true" />
              ) : (
                <Cloud className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.4} aria-hidden="true" />
              )}
              {authUserId && syncStatus !== 'syncing' ? (
                <Check
                  className="absolute right-1 bottom-1 h-3.5 w-3.5 rounded-full bg-olympus-gold p-0.5 text-aegean-navy"
                  strokeWidth={3}
                  aria-hidden="true"
                />
              ) : null}
            </button>
          </div>

          {/* Greek Mythology Wearables Rack — sits cleanly below Top-Left Home & Trophies bar */}
          <div className="flex justify-start pt-1 mt-11 sm:mt-12 lg:mt-1 sm:pt-1.5">
            <div
              role="group"
              aria-label="Ενδυμασίες • Greek Wearables"
              className="myth-panel-static pointer-events-auto flex flex-wrap items-center gap-2 rounded-[22px] bg-cycladic-white/95 p-2 shadow-lg backdrop-blur-xs"
            >
              {GREEK_WEARABLES.map((wearable) => {
                const equipped = currentHat === wearable.id;
                return (
                  <button
                    key={wearable.id}
                    type="button"
                    aria-label={`${wearable.labelEl} • ${wearable.labelEn}`}
                    aria-pressed={equipped}
                    title={wearable.labelEn}
                    onClick={() => {
                      playGreekAudio(wearable.audioId);
                      equipHat(equipped ? null : wearable.id);
                    }}
                    className={`myth-tactile flex min-h-[46px] items-center gap-1.5 rounded-[14px] px-3 py-2 text-[13.5px] font-black sm:min-h-[50px] sm:px-3.5 sm:text-[14.5px] ${
                      equipped
                        ? `${wearable.activeClass} ring-2 ring-olympus-gold-border`
                        : 'myth-btn-white'
                    }`}
                  >
                    {wearable.icon}
                    <span>{wearable.labelEl}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Expandable Bottom-Right "Λέξεις Δωματίου" (Room Words) Strip */}
        <div className="pointer-events-none fixed right-3 bottom-[6.75rem] z-20 flex max-w-[calc(100vw-1.5rem)] flex-col items-end gap-2 sm:right-6 sm:bottom-[7.5rem] sm:max-w-md">
          {wordsOpen && (
            <div
              role="region"
              aria-label="Λέξεις Δωματίου • Room Words"
              className="myth-panel-static pointer-events-auto flex flex-wrap justify-end gap-2 rounded-[22px] bg-cycladic-white/95 p-2.5 shadow-xl backdrop-blur-xs"
            >
              {ROOM_WORD_IDS.map((wordId) => (
                <GreekWordChip key={wordId} audioId={wordId} className="px-3 py-1.5" />
              ))}
            </div>
          )}

          <button
            type="button"
            aria-expanded={wordsOpen}
            aria-label="Λέξεις Δωματίου • Room Words"
            title="Room Words (Tap to hear Greek)"
            onClick={() => setWordsOpen((prev) => !prev)}
            className="myth-tactile myth-btn-gold pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-[14px] font-black shadow-lg"
          >
            <BookOpen className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
            <span>Λέξεις Δωματίου</span>
            <span className="hidden text-[12px] font-bold opacity-85 sm:inline">• Room Words</span>
            {wordsOpen ? (
              <ChevronDown className="h-4 w-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
            ) : (
              <ChevronUp className="h-4 w-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Bottom Dock: Push-to-Talk Mic, 4 Greek Themes, Undo */}
        <div className="flex flex-col items-center gap-2.5">
          {(statusBubble || isCustomizingRoom) && (
            <div
              role="status"
              className="myth-panel-static rounded-full border-aegean-cobalt bg-cycladic-white px-5 py-2 text-base font-black text-aegean-navy shadow-lg sm:text-lg"
            >
              {isCustomizingRoom ? '✨ Προσαρμογή χωριού...' : statusBubble}
            </div>
          )}

          <div className="myth-panel-static pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-[26px] bg-cycladic-white/95 px-3 py-2.5 shadow-xl backdrop-blur-md sm:gap-3 sm:px-5 sm:py-3">
            {/* Push-to-Talk Microphone Button */}
            <button
              type="button"
              aria-label="Κράτα πατημένο • Voice (Push to Talk)"
              title="Hold or tap to speak in Greek or English"
              disabled={isCustomizingRoom}
              onPointerDown={handleMicPointerDown}
              onPointerUp={handleMicPointerUp}
              className={`myth-tactile relative flex min-h-[54px] items-center gap-2 rounded-[18px] px-4 py-2.5 text-[13.5px] font-black sm:min-h-[58px] sm:px-5 sm:text-[15px] ${
                isCustomizingRoom
                  ? 'myth-btn-night animate-pulse ring-4 ring-olympus-gold'
                  : isListening
                    ? 'myth-btn-danger scale-105 ring-4 ring-olympus-gold'
                    : isOnPlayCorner
                      ? 'myth-btn-danger ring-4 ring-olympus-gold'
                      : 'myth-btn-danger'
              }`}
            >
              {(isListening || isCustomizingRoom) && (
                <span className="absolute inset-0 animate-ping rounded-[18px] bg-danger opacity-35" />
              )}
              <Mic className="relative h-5 w-5 shrink-0 sm:h-6 sm:w-6" strokeWidth={2.6} aria-hidden="true" />
              <span className="relative flex flex-col items-start leading-tight">
                <span>Κράτα πατημένο</span>
                <span className="text-[11px] font-bold opacity-90">Voice</span>
              </span>
            </button>

            <div className="hidden h-9 w-0.5 rounded-full bg-aegean-border sm:block" />

            {/* 4 Greek Mythology / Cycladic Theme Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
              {GREEK_THEMES.map((themeItem) => {
                const isSelected = activeTheme === themeItem.id;
                return (
                  <button
                    key={themeItem.id}
                    type="button"
                    aria-label={`${themeItem.labelEl} • ${themeItem.labelEn}`}
                    aria-pressed={isSelected}
                    title={themeItem.labelEn}
                    onClick={() => {
                      playGreekAudio(themeItem.audioId);
                      applyTheme(themeItem.id);
                    }}
                    className={`myth-tactile flex min-h-[54px] items-center gap-2 rounded-[18px] px-3.5 py-2.5 text-[14px] font-black sm:min-h-[58px] sm:px-4 sm:text-[15px] ${
                      themeItem.btnClass
                    } ${isSelected ? 'ring-4 ring-olympus-gold ring-offset-2' : 'opacity-95'}`}
                  >
                    {themeItem.icon}
                    <span>{themeItem.labelEl}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden h-9 w-0.5 rounded-full bg-aegean-border sm:block" />

            {/* Undo Button */}
            <button
              type="button"
              aria-label="Αναίρεση • Undo"
              title="Undo"
              disabled={!previousState}
              onClick={undo}
              className={`flex min-h-[54px] min-w-[54px] items-center justify-center rounded-[18px] px-3 sm:min-h-[58px] sm:min-w-[58px] ${
                previousState
                  ? 'myth-tactile myth-btn-white'
                  : 'myth-locked-flat cursor-not-allowed opacity-60'
              }`}
            >
              <Undo2 className="h-6 w-6" strokeWidth={2.6} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <ParentAuthModal isOpen={parentModalOpen} onClose={() => setParentModalOpen(false)} />
    </>
  );
}
