import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Anchor, Award, Feather, Landmark, Moon, Sun, Trees } from 'lucide-react';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import { useRoomStore } from '../../store/useRoomStore';
import type { HatType, ThemeId } from '../../types/room';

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

export const GREEK_THEMES: {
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

export const GREEK_WEARABLES: {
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

export const ROOM_WORD_IDS: GreekAudioId[] = [
  'word_kanapes',
  'word_chali',
  'word_elia',
  'word_parathyro',
  'word_kouzina',
  'word_amforeas',
];

export function useVoiceRoomControl() {
  const isCustomizingRoom = useRoomStore((s) => s.isCustomizingRoom);
  const lastSpokenAction = useRoomStore((s) => s.lastSpokenAction);
  const submitVoiceCommand = useRoomStore((s) => s.submitVoiceCommand);

  const [isListening, setIsListening] = useState(false);
  const [manualStatusBubble, setManualStatusBubble] = useState<string | null>(null);
  const [dismissedSpokenAction, setDismissedSpokenAction] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const pressStartRef = useRef<number>(0);

  const statusBubble =
    manualStatusBubble ??
    (lastSpokenAction && dismissedSpokenAction !== lastSpokenAction ? lastSpokenAction : null);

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
      setManualStatusBubble('Χρειάζεται μικρόφωνο • Mic unavailable');
      window.setTimeout(() => setManualStatusBubble(null), 2000);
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
        setManualStatusBubble('✨ Μαγικό Χωριό...');
        void submitVoiceCommand(transcript).then((matched) => {
          if (!matched) {
            setManualStatusBubble('Δοκίμασε ξανά • Try again');
            window.setTimeout(() => setManualStatusBubble(null), 2000);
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
      setManualStatusBubble('Ακούω... • Listening');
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

  return {
    isListening,
    statusBubble,
    handleMicPointerDown,
    handleMicPointerUp,
  };
}
