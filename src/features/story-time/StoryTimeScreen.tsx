import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  EyeOff,
  Library,
  Maximize2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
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
import {
  isCompactViewport,
  isFoldableUnfoldedViewport,
} from '../../core/deviceViewportMatrix';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../../core/greekAudioCatalog';
import { AESOP_FABLES } from '../../core/levelRelease';
import {
  getWordStartFraction,
  resolveActiveStoryWord,
  tokenizeStoryText,
  type StoryTextToken,
} from '../../core/storyReadAlong';
import { STORY_WORD_TIMINGS } from '../../core/storyWordTimings';
import type {
  AesopFable,
  StoryChapterNode,
  StoryImageHotspot,
  StoryNodeChoice,
} from '../../core/types';
import { trackChildLearningEvent } from '../../services/analyticsTracker';
import {
  getActiveAudioId,
  getGreekAudioPlaybackPosition,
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

type SleepTimerOption = 'Off' | '10m' | '15m' | '30m';

interface ActiveWordCallout {
  fableId: string;
  wordId: GreekAudioId;
  xPct: number;
  yPct: number;
}

const SLEEP_TIMER_ORDER: SleepTimerOption[] = ['Off', '10m', '15m', '30m'];
const SLEEP_TIMER_SECONDS: Record<SleepTimerOption, number | null> = {
  Off: null,
  '10m': 10 * 60,
  '15m': 15 * 60,
  '30m': 30 * 60,
};

const WORD_CALLOUT_DURATION_MS = 4500;
const AUTO_ADVANCE_DELAY_MS = 1500;

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function resolveFableNode(fable: AesopFable, nodeKey: string): StoryChapterNode {
  const fallbackKey = fable.startNodeKey || 'intro';
  return fable.nodes[nodeKey] ?? fable.nodes[fallbackKey] ?? fable.nodes.intro;
}

function normalizeGreekForMatch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function findMatchingWordId(
  token: string,
  candidateIds: GreekAudioId[],
): GreekAudioId | null {
  const normToken = normalizeGreekForMatch(token);
  if (normToken.length < 3) return null;

  for (const wordId of candidateIds) {
    const entry = GREEK_AUDIO_CATALOG[wordId];
    if (!entry) continue;
    const normWord = normalizeGreekForMatch(entry.el);
    if (!normWord) continue;

    if (normToken === normWord) {
      return wordId;
    }

    const stem = normWord.length > 4 ? normWord.slice(0, -2) : normWord.slice(0, -1);
    if (
      stem.length >= 3 &&
      normToken.startsWith(stem) &&
      normToken.length <= normWord.length + 4
    ) {
      return wordId;
    }
  }

  return null;
}

function renderHighlightedGreekText(params: {
  tokens: readonly StoryTextToken[];
  candidateIds: GreekAudioId[];
  activeWordIndex: number;
  spokenThroughIndex: number;
  inPromptOrOutro: boolean;
  activeWordRef: MutableRefObject<HTMLButtonElement | null>;
  onVocabWordClick: (wordId: GreekAudioId) => void;
  onSeekToWord: (wordIndex: number) => void;
}): ReactNode[] {
  const {
    tokens,
    candidateIds,
    activeWordIndex,
    spokenThroughIndex,
    inPromptOrOutro,
    activeWordRef,
    onVocabWordClick,
    onSeekToWord,
  } = params;

  if (tokens.length === 0) return [];

  const isReadAlongActive =
    activeWordIndex >= 0 || spokenThroughIndex >= 0 || inPromptOrOutro;

  return tokens.map((tok, idx) => {
    if (!tok.isWord) {
      return tok.raw;
    }

    const isActiveWord = tok.wordIndex === activeWordIndex;
    const isUpcomingWord =
      isReadAlongActive &&
      !isActiveWord &&
      (activeWordIndex >= 0
        ? tok.wordIndex > activeWordIndex
        : tok.wordIndex > spokenThroughIndex);

    const matchedWordId =
      candidateIds.length > 0 ? findMatchingWordId(tok.raw, candidateIds) : null;

    if (matchedWordId) {
      const entry = GREEK_AUDIO_CATALOG[matchedWordId];
      return (
        <button
          key={`${idx}-${tok.wordIndex}-${matchedWordId}`}
          ref={isActiveWord ? activeWordRef : undefined}
          type="button"
          onClick={() => onVocabWordClick(matchedWordId)}
          aria-label={`Listen to ${entry?.el ?? tok.raw} (${entry?.en ?? ''})`}
          className={`m-0 inline cursor-pointer rounded-[3px] border-0 p-0 font-inherit underline decoration-2 underline-offset-4 transition-colors duration-75 focus-visible:outline-2 focus-visible:outline-olympus-gold ${
            isActiveWord
              ? 'bg-olympus-gold text-aegean-navy decoration-aegean-navy/70 shadow-[0_0_0_3px_#FBBF24,0_0_14px_rgba(251,191,36,0.75)]'
              : isUpcomingWord
                ? 'bg-transparent text-[#CBD5E1] decoration-olympus-gold/85 hover:text-olympus-gold'
                : 'bg-transparent text-[#FDE68A] decoration-olympus-gold/85 hover:text-olympus-gold'
          }`}
        >
          {tok.raw}
        </button>
      );
    }

    return (
      <button
        key={`${idx}-${tok.wordIndex}`}
        ref={isActiveWord ? activeWordRef : undefined}
        type="button"
        onClick={() => onSeekToWord(tok.wordIndex)}
        aria-label={`Jump narration to "${tok.raw}"`}
        className={`m-0 inline cursor-pointer rounded-[3px] border-0 p-0 font-inherit transition-colors duration-75 focus-visible:outline-2 focus-visible:outline-olympus-gold ${
          isActiveWord
            ? 'bg-olympus-gold text-aegean-navy shadow-[0_0_0_3px_#FBBF24,0_0_14px_rgba(251,191,36,0.75)]'
            : isUpcomingWord
              ? 'bg-transparent text-[#CBD5E1] hover:text-[#F8FAFC]'
              : 'bg-transparent text-[#F8FAFC] hover:text-olympus-gold/90'
        }`}
      >
        {tok.raw}
      </button>
    );
  });
}

function getCalloutPositionStyle(xPct: number, yPct: number): {
  style: React.CSSProperties;
  alignClass: string;
} {
  const placeBelow = yPct < 28;
  const style: React.CSSProperties = placeBelow
    ? { top: `calc(${yPct}% + 24px)` }
    : { bottom: `calc(${100 - yPct}% + 24px)` };

  if (xPct < 25) {
    style.left = `${Math.max(3, xPct - 6)}%`;
    return { style, alignClass: '' };
  }
  if (xPct > 75) {
    style.right = `${Math.max(3, 100 - xPct - 6)}%`;
    return { style, alignClass: '' };
  }
  style.left = `${xPct}%`;
  return { style, alignClass: '-translate-x-1/2' };
}

export function StoryTimeScreen({ guestPreview = false }: { guestPreview?: boolean } = {}) {
  const navigate = useNavigate();
  const soundMuted = usePlatformStore((s) => s.soundMuted);
  const toggleSoundMuted = usePlatformStore((s) => s.toggleSoundMuted);
  const rawFables = usePlatformStore((s) => s.cloudFables);
  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const activeChild = children.find((c) => c.id === activeChildId) ?? children[0];
  const fables = useMemo(() => {
    const source = rawFables.length > 0 ? rawFables : AESOP_FABLES;
    if (!guestPreview) return source;
    const first = source.find((f) => f.id === 'tortoise-and-hare') ?? source[0];
    return first ? [first] : [AESOP_FABLES[0]];
  }, [guestPreview, rawFables]);

  const [selectedFableId, setSelectedFableId] = useState<string>(AESOP_FABLES[0].id);
  const [currentNodeKey, setCurrentNodeKey] = useState<string>(
    AESOP_FABLES[0].startNodeKey || 'intro',
  );
  const [nodeHistory, setNodeHistory] = useState<string[]>([]);
  const [visitedChoices, setVisitedChoices] = useState<string[]>([]);
  const [discoveredWordsByFable, setDiscoveredWordsByFable] = useState<
    Record<string, GreekAudioId[]>
  >({});
  const [activeCallout, setActiveCallout] = useState<ActiveWordCallout | null>(null);
  const [completedStoriesInSession, setCompletedStoriesInSession] = useState<Set<string>>(
    () => new Set(),
  );
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [sleepTimerOption, setSleepTimerOption] = useState<SleepTimerOption>('Off');
  const [sleepRemainingSeconds, setSleepRemainingSeconds] = useState<number | null>(null);
  const [screenDimmed, setScreenDimmed] = useState<boolean>(false);
  const [fableDrawerOpen, setFableDrawerOpen] = useState<boolean>(false);
  const [navHidden, setNavHidden] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      isCompactViewport(window.innerWidth, window.innerHeight) ||
      isFoldableUnfoldedViewport(window.innerWidth, window.innerHeight) ||
      window.innerWidth < 1024 ||
      Boolean(window.matchMedia?.('(horizontal-viewport-segments: 2)')?.matches)
    );
  });
  const [liveAudioTime, setLiveAudioTime] = useState<number>(0);

  const playbackTokenRef = useRef(0);
  const autoAdvanceTimeoutRef = useRef<number | null>(null);
  const calloutTimeoutRef = useRef<number | null>(null);
  const sleepExpiredRef = useRef<boolean>(false);
  const completedStoriesRef = useRef<Set<string>>(new Set());
  const pendingSeekWordIndexRef = useRef<number | null>(null);
  const activeWordRef = useRef<HTMLButtonElement | null>(null);

  const soundMutedRef = useRef(soundMuted);
  soundMutedRef.current = soundMuted;

  const autoPlayRef = useRef(autoPlay);
  autoPlayRef.current = autoPlay;

  const sleepRemainingRef = useRef(sleepRemainingSeconds);
  sleepRemainingRef.current = sleepRemainingSeconds;

  const sleepTimerOptionRef = useRef(sleepTimerOption);
  sleepTimerOptionRef.current = sleepTimerOption;

  const fablesRef = useRef(fables);
  fablesRef.current = fables;

  const activeFable = useMemo(
    () => fables.find((f) => f.id === selectedFableId) ?? fables[0] ?? AESOP_FABLES[0],
    [fables, selectedFableId],
  );

  const activeNode = useMemo(
    () => resolveFableNode(activeFable, currentNodeKey),
    [activeFable, currentNodeKey],
  );

  const activeImageSrc = activeNode.imageSrc || activeFable.imageSrc;
  const activeHotspots = useMemo(
    () =>
      activeNode.hotspots && activeNode.hotspots.length > 0
        ? activeNode.hotspots
        : (activeFable.hotspots ?? []),
    [activeFable.hotspots, activeNode.hotspots],
  );

  // Smooth picture-book scene crossfade + preloading of all chapters for the active fable
  const [prevImageSrc, setPrevImageSrc] = useState<string | null>(null);
  const [fadeInActive, setFadeInActive] = useState<boolean>(true);
  const lastImageRef = useRef<string>(activeImageSrc);

  useEffect(() => {
    if (lastImageRef.current !== activeImageSrc) {
      setPrevImageSrc(lastImageRef.current);
      lastImageRef.current = activeImageSrc;
      setFadeInActive(false);
      const raf = window.requestAnimationFrame(() => {
        setFadeInActive(true);
      });
      const clearTimer = window.setTimeout(() => {
        setPrevImageSrc(null);
      }, 550);
      return () => {
        window.cancelAnimationFrame(raf);
        window.clearTimeout(clearTimer);
      };
    }
    return undefined;
  }, [activeImageSrc]);

  useEffect(() => {
    const urls = new Set<string>([activeFable.imageSrc]);
    for (const node of Object.values(activeFable.nodes ?? {})) {
      if (node.imageSrc) urls.add(node.imageSrc);
    }
    for (const url of urls) {
      const img = new Image();
      img.src = url;
    }
  }, [activeFable]);

  const chapterWords = useMemo(() => {
    const rawIds = activeNode.wordIds ?? activeFable.featuredWordIds;
    return rawIds.filter((id) => id in GREEK_AUDIO_CATALOG);
  }, [activeFable.featuredWordIds, activeNode.wordIds]);

  const highlightCandidateWordIds = useMemo(() => {
    const set = new Set<GreekAudioId>();
    for (const id of activeFable.featuredWordIds) {
      if (id in GREEK_AUDIO_CATALOG) set.add(id);
    }
    for (const hs of activeHotspots) {
      if (hs.wordId in GREEK_AUDIO_CATALOG) set.add(hs.wordId);
    }
    return Array.from(set);
  }, [activeFable.featuredWordIds, activeHotspots]);

  const discoveredSetForActiveFable = useMemo(
    () => new Set<GreekAudioId>(discoveredWordsByFable[activeFable.id] ?? []),
    [activeFable.id, discoveredWordsByFable],
  );

  const uniqueFableHotspotWords = useMemo(() => {
    const set = new Set<GreekAudioId>();
    for (const hs of activeFable.hotspots ?? []) set.add(hs.wordId);
    for (const node of Object.values(activeFable.nodes ?? {})) {
      for (const hs of node.hotspots ?? []) set.add(hs.wordId);
    }
    return Array.from(set);
  }, [activeFable]);

  const discoveredHotspotCount = useMemo(
    () => uniqueFableHotspotWords.filter((wid) => discoveredSetForActiveFable.has(wid)).length,
    [uniqueFableHotspotWords, discoveredSetForActiveFable],
  );

  const clearAutoAdvanceTimer = useCallback(() => {
    if (autoAdvanceTimeoutRef.current !== null) {
      window.clearTimeout(autoAdvanceTimeoutRef.current);
      autoAdvanceTimeoutRef.current = null;
    }
  }, []);

  const dismissWordCallout = useCallback(() => {
    if (calloutTimeoutRef.current !== null) {
      window.clearTimeout(calloutTimeoutRef.current);
      calloutTimeoutRef.current = null;
    }
    setActiveCallout(null);
  }, []);

  const markWordDiscovered = useCallback((fableId: string, wordId: GreekAudioId) => {
    setDiscoveredWordsByFable((prev) => {
      const existing = prev[fableId] ?? [];
      if (existing.includes(wordId)) return prev;
      return { ...prev, [fableId]: [...existing, wordId] };
    });
  }, []);

  const openWordCallout = useCallback(
    (
      fable: AesopFable,
      wordId: GreekAudioId,
      coords?: { xPct: number; yPct: number },
    ) => {
      if (calloutTimeoutRef.current !== null) {
        window.clearTimeout(calloutTimeoutRef.current);
        calloutTimeoutRef.current = null;
      }
      const hotspot =
        activeHotspots.find((h) => h.wordId === wordId) ??
        (fable.hotspots ?? []).find((h) => h.wordId === wordId);
      const xPct = coords?.xPct ?? hotspot?.xPct ?? 50;
      const yPct = coords?.yPct ?? hotspot?.yPct ?? 52;

      setActiveCallout({
        fableId: fable.id,
        wordId,
        xPct,
        yPct,
      });

      calloutTimeoutRef.current = window.setTimeout(() => {
        calloutTimeoutRef.current = null;
        setActiveCallout(null);
      }, WORD_CALLOUT_DURATION_MS);
    },
    [activeHotspots],
  );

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

  const markStoryCompletedIfFirstTime = useCallback(
    (fable: AesopFable, lastChoiceId?: string | null) => {
      if (!guestPreview) {
        const { activeChildId, authUser, awardStoryCompletion } = usePlatformStore.getState();

        void recordCloudStorySession({
          childId: activeChildId,
          userId: authUser?.userId ?? null,
          storyId: fable.id,
          lastNodeKey: 'moral',
          lastChoice: lastChoiceId ?? null,
          completed: true,
          sleepTimerMinutes: getSleepTimerMinutes(),
        });

        if (completedStoriesRef.current.has(fable.id)) {
          return;
        }

        completedStoriesRef.current.add(fable.id);
        setCompletedStoriesInSession(new Set(completedStoriesRef.current));
        awardStoryCompletion(activeChildId, fable.id, 3);
        showToast({
          message: 'Μπράβο! +3 ★',
          subMessage: 'Ολοκλήρωσες τον μύθο! • Fable completed!',
          tone: 'gold',
        });
        return;
      }

      if (completedStoriesRef.current.has(fable.id)) {
        return;
      }

      completedStoriesRef.current.add(fable.id);
      setCompletedStoriesInSession(new Set(completedStoriesRef.current));
      showToast({
        message: 'Μπράβο! • Story Complete',
        subMessage: 'Sign up free to unlock all 4 fables, mini-games & 3D Village!',
        tone: 'gold',
      });
    },
    [getSleepTimerMinutes, guestPreview],
  );

  const startNodeAudioRef = useRef<
    (
      fable: AesopFable,
      node: StoryChapterNode,
      lastChoiceId?: string | null,
      seekWordIndex?: number,
    ) => void
  >(() => {});

  const startNodeAudio = useCallback(
    (
      fable: AesopFable,
      node: StoryChapterNode,
      lastChoiceId?: string | null,
      seekWordIndex?: number,
    ) => {
      clearAutoAdvanceTimer();
      const token = ++playbackTokenRef.current;
      sleepExpiredRef.current = false;
      pendingSeekWordIndexRef.current = seekWordIndex ?? null;

      setCurrentTime(0);
      setLiveAudioTime(0);
      setDuration(0);

      if (soundMutedRef.current) {
        pendingSeekWordIndexRef.current = null;
        stopGreekAudio();
        setIsPlaying(false);
        return;
      }

      setIsPlaying(true);

      const isMoral = node.nodeType === 'moral' || node.nodeKey === 'moral';
      const nodeTextEl = isMoral ? fable.moralEl : node.textEl;
      const nodeTokens = tokenizeStoryText(nodeTextEl);
      const nodeTimings = STORY_WORD_TIMINGS[node.audioId];

      playGreekAudio(node.audioId, {
        volume: getSleepFadeVolume(),
        onTimeUpdate: (time, dur) => {
          if (playbackTokenRef.current !== token) return;

          if (dur > 0 && pendingSeekWordIndexRef.current !== null) {
            const targetIdx = pendingSeekWordIndexRef.current;
            pendingSeekWordIndexRef.current = null;
            const frac = getWordStartFraction({
              tokens: nodeTokens,
              wordIndex: targetIdx,
              duration: dur,
              timings: nodeTimings,
            });
            if (frac !== null) {
              const seekSec = frac * dur;
              seekGreekAudio(frac);
              setCurrentTime(seekSec);
              setLiveAudioTime(seekSec);
              setDuration(dur);
              return;
            }
          }

          setCurrentTime(time);
          setDuration(dur);
        },
        onEnded: () => {
          if (playbackTokenRef.current !== token || sleepExpiredRef.current) return;

          if (!autoPlayRef.current) {
            setIsPlaying(false);
            return;
          }

          if (node.choices && node.choices.length > 0) {
            const calmChoice = node.choices[0];
            autoAdvanceTimeoutRef.current = window.setTimeout(() => {
              autoAdvanceTimeoutRef.current = null;
              if (
                playbackTokenRef.current !== token ||
                !autoPlayRef.current ||
                sleepExpiredRef.current ||
                soundMutedRef.current
              ) {
                return;
              }
              dismissWordCallout();
              const nextNode = resolveFableNode(fable, calmChoice.nextNodeKey);
              setNodeHistory((prev) => [...prev, node.nodeKey]);
              setCurrentNodeKey(nextNode.nodeKey);
              setVisitedChoices((prev) => [...prev, calmChoice.id]);

              if (nextNode.nodeType === 'moral' || nextNode.nodeKey === 'moral') {
                markStoryCompletedIfFirstTime(fable, calmChoice.id);
              } else if (!guestPreview) {
                const { activeChildId, authUser } = usePlatformStore.getState();
                void recordCloudStorySession({
                  childId: activeChildId,
                  userId: authUser?.userId ?? null,
                  storyId: fable.id,
                  lastNodeKey: nextNode.nodeKey,
                  lastChoice: calmChoice.id,
                  completed: false,
                  sleepTimerMinutes: getSleepTimerMinutes(),
                });
              }

              startNodeAudioRef.current(fable, nextNode, calmChoice.id);
            }, AUTO_ADVANCE_DELAY_MS);
            return;
          }

          if (node.nextNodeKey) {
            const nextKey = node.nextNodeKey;
            autoAdvanceTimeoutRef.current = window.setTimeout(() => {
              autoAdvanceTimeoutRef.current = null;
              if (
                playbackTokenRef.current !== token ||
                !autoPlayRef.current ||
                sleepExpiredRef.current ||
                soundMutedRef.current
              ) {
                return;
              }
              dismissWordCallout();
              const nextNode = resolveFableNode(fable, nextKey);
              setNodeHistory((prev) => [...prev, node.nodeKey]);
              setCurrentNodeKey(nextNode.nodeKey);
              if (nextNode.nodeType === 'moral' || nextNode.nodeKey === 'moral') {
                markStoryCompletedIfFirstTime(fable, lastChoiceId);
              } else if (!guestPreview) {
                const { activeChildId, authUser } = usePlatformStore.getState();
                void recordCloudStorySession({
                  childId: activeChildId,
                  userId: authUser?.userId ?? null,
                  storyId: fable.id,
                  lastNodeKey: nextNode.nodeKey,
                  lastChoice: lastChoiceId ?? null,
                  completed: false,
                  sleepTimerMinutes: getSleepTimerMinutes(),
                });
              }
              startNodeAudioRef.current(fable, nextNode, lastChoiceId);
            }, AUTO_ADVANCE_DELAY_MS);
            return;
          }

          if (node.nodeType === 'moral' || node.nodeKey === 'moral') {
            if (guestPreview) {
              setIsPlaying(false);
              return;
            }
            autoAdvanceTimeoutRef.current = window.setTimeout(() => {
              autoAdvanceTimeoutRef.current = null;
              if (
                playbackTokenRef.current !== token ||
                !autoPlayRef.current ||
                sleepExpiredRef.current ||
                soundMutedRef.current
              ) {
                return;
              }
              dismissWordCallout();
              const allFables = fablesRef.current.length > 0 ? fablesRef.current : AESOP_FABLES;
              const currentIdx = allFables.findIndex((f) => f.id === fable.id);
              const nextFable = allFables[(currentIdx + 1) % allFables.length];
              const startKey = nextFable.startNodeKey || 'intro';
              const introNode = resolveFableNode(nextFable, startKey);

              setSelectedFableId(nextFable.id);
              setCurrentNodeKey(introNode.nodeKey);
              setNodeHistory([]);
              setVisitedChoices([]);
              startNodeAudioRef.current(nextFable, introNode, null);
            }, AUTO_ADVANCE_DELAY_MS);
            return;
          }

          setIsPlaying(false);
        },
      });
    },
    [
      clearAutoAdvanceTimer,
      dismissWordCallout,
      getSleepFadeVolume,
      getSleepTimerMinutes,
      guestPreview,
      markStoryCompletedIfFirstTime,
    ],
  );

  startNodeAudioRef.current = startNodeAudio;

  useEffect(() => {
    return () => {
      clearAutoAdvanceTimer();
      if (calloutTimeoutRef.current !== null) {
        window.clearTimeout(calloutTimeoutRef.current);
      }
      playbackTokenRef.current += 1;
      stopGreekAudio();
    };
  }, [clearAutoAdvanceTimer]);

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
          clearAutoAdvanceTimer();
          sleepExpiredRef.current = true;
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
  }, [clearAutoAdvanceTimer, sleepRemainingSeconds]);

  useEffect(() => {
    setLiveAudioTime(0);
  }, [activeFable.id, activeNode.nodeKey]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    let rafId = 0;

    const tick = () => {
      const pos = getGreekAudioPlaybackPosition();
      if (pos && pos.id === activeNode.audioId) {
        setLiveAudioTime(pos.currentTime);
        if (pos.duration > 0) {
          setDuration((prev) =>
            Math.abs(prev - pos.duration) > 0.05 ? pos.duration : prev,
          );
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, activeNode.audioId]);

  const handleBackHome = useCallback(() => {
    clearAutoAdvanceTimer();
    dismissWordCallout();
    playbackTokenRef.current += 1;
    stopGreekAudio();
    navigate(guestPreview ? '/welcome' : '/kid/home');
  }, [clearAutoAdvanceTimer, dismissWordCallout, guestPreview, navigate]);

  const handleGoToWelcome = useCallback(() => {
    clearAutoAdvanceTimer();
    dismissWordCallout();
    playbackTokenRef.current += 1;
    stopGreekAudio();
    navigate('/welcome');
  }, [clearAutoAdvanceTimer, dismissWordCallout, navigate]);

  const handleSelectFable = (fable: AesopFable, autoStart = false) => {
    clearAutoAdvanceTimer();
    dismissWordCallout();
    sleepExpiredRef.current = false;
    pendingSeekWordIndexRef.current = null;
    playbackTokenRef.current += 1;
    stopGreekAudio();

    const startKey = fable.startNodeKey || 'intro';
    const introNode = resolveFableNode(fable, startKey);

    setSelectedFableId(fable.id);
    setCurrentNodeKey(introNode.nodeKey);
    setNodeHistory([]);
    setVisitedChoices([]);
    setCurrentTime(0);
    setLiveAudioTime(0);
    setDuration(0);
    setIsPlaying(false);
    setFableDrawerOpen(false);

    if (autoStart) {
      startNodeAudio(fable, introNode, null);
    }
  };

  const handleChooseBranch = (choice: StoryNodeChoice) => {
    dismissWordCallout();
    const nextNode = resolveFableNode(activeFable, choice.nextNodeKey);
    const updatedChoices = [...visitedChoices, choice.id];

    setNodeHistory((prev) => [...prev, activeNode.nodeKey]);
    setCurrentNodeKey(nextNode.nodeKey);
    setVisitedChoices(updatedChoices);

    if (nextNode.nodeType === 'moral' || nextNode.nodeKey === 'moral') {
      markStoryCompletedIfFirstTime(activeFable, choice.id);
    } else if (!guestPreview) {
      const { activeChildId, authUser } = usePlatformStore.getState();
      void recordCloudStorySession({
        childId: activeChildId,
        userId: authUser?.userId ?? null,
        storyId: activeFable.id,
        lastNodeKey: nextNode.nodeKey,
        lastChoice: choice.id,
        completed: false,
        sleepTimerMinutes: getSleepTimerMinutes(),
      });
    }

    startNodeAudio(activeFable, nextNode, choice.id);
  };

  const handleNextChapter = () => {
    dismissWordCallout();
    const targetKey = activeNode.nextNodeKey || 'moral';
    const nextNode = resolveFableNode(activeFable, targetKey);
    const lastChoice = visitedChoices[visitedChoices.length - 1] ?? null;

    setNodeHistory((prev) => [...prev, activeNode.nodeKey]);
    setCurrentNodeKey(nextNode.nodeKey);

    if (nextNode.nodeType === 'moral' || nextNode.nodeKey === 'moral') {
      markStoryCompletedIfFirstTime(activeFable, lastChoice);
    } else if (!guestPreview) {
      const { activeChildId, authUser } = usePlatformStore.getState();
      void recordCloudStorySession({
        childId: activeChildId,
        userId: authUser?.userId ?? null,
        storyId: activeFable.id,
        lastNodeKey: nextNode.nodeKey,
        lastChoice,
        completed: false,
        sleepTimerMinutes: getSleepTimerMinutes(),
      });
    }

    startNodeAudio(activeFable, nextNode, lastChoice);
  };

  const handlePreviousChapter = () => {
    if (nodeHistory.length === 0) return;
    dismissWordCallout();
    const prevKey = nodeHistory[nodeHistory.length - 1];
    const prevNode = resolveFableNode(activeFable, prevKey);
    const lastChoice = visitedChoices[visitedChoices.length - 1] ?? null;

    setNodeHistory((prev) => prev.slice(0, -1));
    setCurrentNodeKey(prevNode.nodeKey);
    startNodeAudio(activeFable, prevNode, lastChoice);
  };

  const handleReplayIntro = () => {
    dismissWordCallout();
    const startKey = activeFable.startNodeKey || 'intro';
    const introNode = resolveFableNode(activeFable, startKey);
    setCurrentNodeKey(introNode.nodeKey);
    setNodeHistory([]);
    setVisitedChoices([]);
    startNodeAudio(activeFable, introNode, null);
  };

  const handleNextFable = () => {
    const list = fables.length > 0 ? fables : AESOP_FABLES;
    const currentIdx = list.findIndex((f) => f.id === activeFable.id);
    const nextFable = list[(currentIdx + 1) % list.length];
    handleSelectFable(nextFable, true);
  };

  const handleHotspotClick = (hotspot: StoryImageHotspot) => {
    clearAutoAdvanceTimer();
    playbackTokenRef.current += 1;
    setIsPlaying(false);
    playGreekAudio(hotspot.wordId);
    markWordDiscovered(activeFable.id, hotspot.wordId);
    openWordCallout(activeFable, hotspot.wordId, {
      xPct: hotspot.xPct,
      yPct: hotspot.yPct,
    });
    if (!guestPreview && activeChild) {
      trackChildLearningEvent({
        childId: activeChild.id,
        classroomId: activeChild.classroomId,
        eventType: 'story_hotspot',
        targetId: hotspot.wordId,
        metadata: { storyId: activeFable.id, nodeKey: activeNode.nodeKey },
      });
    }
  };

  const handleWordChipActivated = (wordId: GreekAudioId) => {
    clearAutoAdvanceTimer();
    playbackTokenRef.current += 1;
    setIsPlaying(false);
    markWordDiscovered(activeFable.id, wordId);
    const matchingHotspot = (activeFable.hotspots ?? []).find((h) => h.wordId === wordId);
    if (matchingHotspot) {
      openWordCallout(activeFable, wordId, {
        xPct: matchingHotspot.xPct,
        yPct: matchingHotspot.yPct,
      });
    }
  };

  const handleStoryWordClick = (wordId: GreekAudioId) => {
    clearAutoAdvanceTimer();
    playbackTokenRef.current += 1;
    setIsPlaying(false);
    playGreekAudio(wordId);
    markWordDiscovered(activeFable.id, wordId);
    openWordCallout(activeFable, wordId);
  };

  const handleReadingPromptClick = (wordId: GreekAudioId) => {
    clearAutoAdvanceTimer();
    playbackTokenRef.current += 1;
    setIsPlaying(false);
    playGreekAudio(wordId);
    openWordCallout(activeFable, wordId);
  };

  const handleReplayCalloutWord = (wordId: GreekAudioId) => {
    clearAutoAdvanceTimer();
    playbackTokenRef.current += 1;
    setIsPlaying(false);
    playGreekAudio(wordId);
    openWordCallout(
      activeFable,
      wordId,
      activeCallout ? { xPct: activeCallout.xPct, yPct: activeCallout.yPct } : undefined,
    );
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      clearAutoAdvanceTimer();
      pauseGreekAudio();
      setIsPlaying(false);
      return;
    }

    if (soundMuted) return;
    sleepExpiredRef.current = false;

    const canResume =
      getActiveAudioId() === activeNode.audioId &&
      (duration <= 0 || currentTime < Math.max(0, duration - 0.15)) &&
      resumeGreekAudio();

    if (canResume) {
      setGreekAudioVolume(getSleepFadeVolume());
      setIsPlaying(true);
      return;
    }

    const lastChoice = visitedChoices[visitedChoices.length - 1] ?? null;
    startNodeAudio(activeFable, activeNode, lastChoice);
  };

  const handleToggleAutoPlay = () => {
    const next = !autoPlay;
    clearAutoAdvanceTimer();
    setAutoPlay(next);
    autoPlayRef.current = next;

    if (next) {
      sleepExpiredRef.current = false;
      showToast({
        message: 'Αυτόματο Παραμύθι: ON',
        subMessage: 'Bedtime Auto-Play active',
        tone: 'gold',
        durationMs: 1800,
      });

      if (!isPlaying && !soundMuted) {
        const canResume =
          getActiveAudioId() === activeNode.audioId &&
          (duration <= 0 || currentTime < Math.max(0, duration - 0.15)) &&
          resumeGreekAudio();

        if (canResume) {
          setGreekAudioVolume(getSleepFadeVolume());
          setIsPlaying(true);
        } else {
          const lastChoice = visitedChoices[visitedChoices.length - 1] ?? null;
          startNodeAudio(activeFable, activeNode, lastChoice);
        }
      }
    } else {
      showToast({
        message: 'Αυτόματο Παραμύθι: OFF',
        subMessage: 'Auto-Play paused',
        tone: 'cobalt',
        durationMs: 1600,
      });
    }
  };

  const handleSeek = (nextSeconds: number) => {
    if (duration <= 0 || getActiveAudioId() !== activeNode.audioId) return;
    const clamped = Math.max(0, Math.min(duration, nextSeconds));
    setCurrentTime(clamped);
    setLiveAudioTime(clamped);
    seekGreekAudio(clamped / duration);
  };

  const handleCycleSleepTimer = () => {
    const idx = SLEEP_TIMER_ORDER.indexOf(sleepTimerOption);
    const nextOption = SLEEP_TIMER_ORDER[(idx + 1) % SLEEP_TIMER_ORDER.length];
    sleepExpiredRef.current = false;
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
    clearAutoAdvanceTimer();
    if (!soundMuted) {
      playbackTokenRef.current += 1;
      stopGreekAudio();
      setIsPlaying(false);
    }
    toggleSoundMuted();
  };

  const totalChapters = activeNode.totalChapters || 7;
  const chapterNumber = Math.max(1, Math.min(totalChapters, activeNode.chapterNumber || 1));
  const isMoralNode = activeNode.nodeType === 'moral' || chapterNumber === totalChapters;
  const hasChoices = Boolean(activeNode.choices && activeNode.choices.length > 0);
  const chapterBadgeText = isMoralNode
    ? `Δίδαγμα ${chapterNumber}/${totalChapters}`
    : `Κεφ. ${chapterNumber}/${totalChapters}`;
  const isPenultimateChapter =
    activeNode.nextNodeKey === 'moral' || chapterNumber === totalChapters - 1;

  const activeBodyTextEl = isMoralNode ? activeFable.moralEl : activeNode.textEl;
  const storyTokens = useMemo(
    () => tokenizeStoryText(activeBodyTextEl),
    [activeBodyTextEl],
  );
  const isNarrationActive =
    isPlaying || (liveAudioTime > 0.01 && getActiveAudioId() === activeNode.audioId);
  const wordResolution = useMemo(
    () =>
      resolveActiveStoryWord({
        tokens: storyTokens,
        currentTime: liveAudioTime,
        duration,
        timings: STORY_WORD_TIMINGS[activeNode.audioId],
        isActive: isNarrationActive,
      }),
    [storyTokens, liveAudioTime, duration, activeNode.audioId, isNarrationActive],
  );
  const { activeWordIndex, spokenThroughIndex, inPromptOrOutro } = wordResolution;

  useEffect(() => {
    if (activeWordIndex >= 0 && activeWordRef.current) {
      activeWordRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [activeWordIndex]);

  const handleSeekToWord = useCallback(
    (wordIndex: number) => {
      if (soundMutedRef.current) return;
      clearAutoAdvanceTimer();
      sleepExpiredRef.current = false;

      if (getActiveAudioId() === activeNode.audioId && duration > 0) {
        const frac = getWordStartFraction({
          tokens: storyTokens,
          wordIndex,
          duration,
          timings: STORY_WORD_TIMINGS[activeNode.audioId],
        });
        if (frac !== null) {
          const targetSeconds = frac * duration;
          setCurrentTime(targetSeconds);
          setLiveAudioTime(targetSeconds);
          seekGreekAudio(frac);
          if (!isPlaying && resumeGreekAudio()) {
            setGreekAudioVolume(getSleepFadeVolume());
            setIsPlaying(true);
          }
          return;
        }
      }

      const lastChoice = visitedChoices[visitedChoices.length - 1] ?? null;
      startNodeAudio(activeFable, activeNode, lastChoice, wordIndex);
    },
    [
      activeFable,
      activeNode,
      clearAutoAdvanceTimer,
      duration,
      getSleepFadeVolume,
      isPlaying,
      startNodeAudio,
      storyTokens,
      visitedChoices,
    ],
  );

  const displayTime = isPlaying ? liveAudioTime : currentTime;
  const progressPercent =
    duration > 0 ? Math.min(100, (displayTime / duration) * 100) : 0;

  const readPromptWordId = activeNode.readPromptWordId;
  const readPromptEntry = readPromptWordId ? GREEK_AUDIO_CATALOG[readPromptWordId] : undefined;
  const isReadPromptDiscovered = readPromptWordId
    ? discoveredSetForActiveFable.has(readPromptWordId)
    : false;

  const visibleCallout =
    activeCallout && activeCallout.fableId === activeFable.id ? activeCallout : null;
  const calloutEntry = visibleCallout ? GREEK_AUDIO_CATALOG[visibleCallout.wordId] : null;
  const calloutPos = visibleCallout
    ? getCalloutPositionStyle(visibleCallout.xPct, visibleCallout.yPct)
    : null;

  return (
    <div
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden pt-[env(safe-area-inset-top)] text-[#F8FAFC]"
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

      {/* Immersive Floating Corner Pills (navHidden === true) */}
      {navHidden ? (
        <div className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+8px)] z-40 flex items-center justify-between px-3 sm:px-4">
          <button
            type="button"
            onClick={handleBackHome}
            aria-label={guestPreview ? 'Επιστροφή • Back' : 'Αρχική • Home'}
            className="myth-tactile pointer-events-auto flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#3B60A8] bg-[#0D1B3E]/80 px-2.5 text-[11.5px] font-black text-[#F8FAFC] shadow-lg backdrop-blur-md hover:border-olympus-gold"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            {guestPreview ? <span className="hidden sm:inline">Επιστροφή • Back</span> : null}
          </button>

          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-[#3B60A8]/80 bg-[#0D1B3E]/70 p-1 shadow-lg backdrop-blur-md">
            {guestPreview ? (
              <button
                type="button"
                onClick={handleGoToWelcome}
                className="myth-tactile inline-flex h-8 items-center gap-1 rounded-full border border-olympus-gold-border bg-olympus-gold px-2 text-[11px] font-black text-aegean-navy shadow-sm sm:h-9 sm:px-3 sm:text-[12px]"
              >
                <span className="sm:hidden">Εγγραφή</span>
                <span className="hidden sm:inline">Εγγραφή • Sign Up</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Pause Greek narration' : 'Play Greek narration'}
              className={`myth-tactile relative flex h-9 w-9 items-center justify-center rounded-full bg-olympus-gold text-aegean-navy shadow-sm ${
                isPlaying ? 'ring-2 ring-olympus-gold/70 ring-offset-2 ring-offset-[#0D1B3E]' : ''
              }`}
            >
              {isPlaying && duration > 0 ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 36 36"
                  className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                >
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    stroke="rgba(11,37,69,0.22)"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    stroke="#0B2545"
                    strokeWidth="2.5"
                    strokeDasharray={100.53}
                    strokeDashoffset={100.53 * (1 - progressPercent / 100)}
                    strokeLinecap="round"
                  />
                </svg>
              ) : null}
              {isPlaying ? (
                <Pause className="relative z-10 h-4 w-4 fill-current" />
              ) : (
                <Play className="relative z-10 ml-0.5 h-4 w-4 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setNavHidden(false)}
              aria-label="Show navigation and story controls"
              className="myth-tactile inline-flex h-9 items-center gap-1.5 rounded-full border border-[#3B60A8] bg-[#0D1B3E]/80 px-2.5 text-[11.5px] font-black text-[#F8FAFC] backdrop-blur-md hover:border-olympus-gold"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-olympus-gold" />
              <span className="hidden sm:inline">Μενού</span>
            </button>
          </div>
        </div>
      ) : (
        /* Pinned Ultra-Slim Single-Row Top Header (h-11 on mobile) */
        <header className="relative z-30 flex h-11 shrink-0 items-center border-b-2 border-[#2A4684] bg-[#0D1B3E]/92 px-2.5 backdrop-blur-xs sm:h-12 sm:px-3 md:px-5">
          <div className="mx-auto flex w-full max-w-[1344px] items-center justify-between gap-1 sm:gap-2">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <MythButton
                variant="night"
                size="sm"
                icon={<ArrowLeft className="h-4 w-4" />}
                aria-label={guestPreview ? 'Επιστροφή • Back' : 'Αρχική • Home'}
                onClick={handleBackHome}
                className="!min-h-[36px] !px-2 sm:!min-h-[42px] sm:!px-3.5"
              >
                {guestPreview ? (
                  <span className="text-[12.5px] font-black sm:text-[14px]">
                    Επιστροφή<span className="hidden sm:inline"> • Back</span>
                  </span>
                ) : (
                  <span className="hidden text-[13.5px] font-black sm:inline sm:text-[14.5px]">
                    Αρχική
                  </span>
                )}
              </MythButton>

              <div className="hidden min-w-0 sm:block">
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

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              {guestPreview ? (
                <MythButton
                  variant="gold"
                  size="sm"
                  onClick={handleGoToWelcome}
                  className="!min-h-[36px] !px-2.5 sm:!min-h-[40px] sm:!px-3.5"
                >
                  <span className="text-[11.5px] font-black sm:text-[13px]">
                    Εγγραφή • Sign Up Free
                  </span>
                </MythButton>
              ) : (
                /* Mobile & Tablet Fable Switcher Trigger (< xl) */
                <MythButton
                  variant="gold"
                  size="sm"
                  icon={<Library className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                  onClick={() => setFableDrawerOpen(true)}
                  className="!min-h-[36px] !px-2 sm:!min-h-[40px] sm:!px-3 xl:hidden"
                >
                  <span className="text-[11.5px] font-black sm:hidden">Μύθοι</span>
                  <span className="hidden text-[13px] font-black sm:inline">
                    Μύθοι ({fables.length})
                  </span>
                </MythButton>
              )}

              {/* Bedtime Auto-Play Toggle */}
              <MythButton
                variant={autoPlay ? 'gold' : 'night'}
                size="sm"
                icon={
                  <Sparkles
                    className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                      autoPlay ? 'text-aegean-navy' : 'text-olympus-gold'
                    }`}
                  />
                }
                onClick={handleToggleAutoPlay}
                aria-pressed={autoPlay}
                aria-label={`Bedtime Auto-Play: ${autoPlay ? 'ON' : 'OFF'}`}
                className="!min-h-[36px] !px-2 sm:!min-h-[42px] sm:!px-3"
              >
                <span
                  className={`text-[11.5px] font-black sm:text-[13px] ${
                    autoPlay ? 'text-aegean-navy' : 'text-[#F8FAFC]'
                  }`}
                >
                  Αυτόματο
                  <span className="hidden md:inline"> • Auto</span>
                </span>
              </MythButton>

              <MythButton
                variant="night"
                size="sm"
                icon={<Clock className="h-3.5 w-3.5 text-olympus-gold sm:h-4 sm:w-4" />}
                onClick={handleCycleSleepTimer}
                aria-label={`Sleep Timer: ${sleepTimerOption}`}
                className="!min-h-[36px] !px-2 tabular-nums sm:!min-h-[42px] sm:!px-3"
              >
                <span className="text-[11.5px] font-black sm:text-[13px]">
                  {sleepRemainingSeconds !== null
                    ? formatClock(sleepRemainingSeconds)
                    : sleepTimerOption}
                </span>
              </MythButton>

              <MythButton
                variant="night"
                size="sm"
                icon={<Maximize2 className="h-3.5 w-3.5 text-olympus-gold sm:h-4 sm:w-4" />}
                onClick={() => setNavHidden(true)}
                aria-label="Εστίαση • Hide Nav"
                className="!min-h-[36px] !px-2 sm:!min-h-[42px] sm:!px-3"
              >
                <span className="hidden text-[12px] font-black sm:inline sm:text-[13px]">
                  Εστίαση
                  <span className="hidden lg:inline"> • Hide Nav</span>
                </span>
              </MythButton>
            </div>
          </div>
        </header>
      )}

      {/* Zero-Scroll Fitted Main Stage (100% fits remaining 100dvh viewport height!) */}
      <main
        className={`relative z-10 min-h-0 flex-1 overflow-hidden ${
          navHidden
            ? 'px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] sm:px-2.5 sm:pt-2 sm:pb-[max(0.5rem,env(safe-area-inset-bottom))]'
            : 'px-2 py-1.5 sm:px-3 sm:py-2 md:px-5 md:py-2.5'
        }`}
      >
        <div className="mx-auto flex h-full w-full max-w-[1344px] flex-col gap-3 xl:grid xl:grid-cols-12 xl:gap-4">
          {/* Fold-Aware Book-Spread Story Stage Card */}
          <section
            aria-label="Story Stage"
            className="myth-book-spread min-h-0 flex-1 overflow-hidden rounded-[22px] border-[2.5px] border-olympus-gold bg-[#14254E] sm:rounded-[26px] sm:border-[3px] min-[700px]:max-lg:p-2 [@media(orientation:landscape)_and_(max-height:540px)]:p-2 [@media(horizontal-viewport-segments:2)]:p-2 xl:col-span-8"
          >
            {/* Left / Top Book Pane: Hero Artwork + Glowing Hotspots + Progress Hairline */}
            <div className="myth-book-media bg-[#081229]">
              {prevImageSrc ? (
                <img
                  src={prevImageSrc}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  draggable={false}
                />
              ) : null}
              <img
                key={activeImageSrc}
                src={activeImageSrc}
                alt={`${activeFable.titleEl} (${activeFable.title})`}
                decoding="async"
                {...({ fetchpriority: 'high' } as Record<string, string>)}
                className={`relative h-full w-full object-cover transition-opacity duration-500 ease-out ${
                  fadeInActive ? 'opacity-100' : 'opacity-0'
                }`}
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

              {/* Overlay Badges: Fable Title & 7-Chapter Progress Stepper (bottom corners in Focus Mode to avoid floating pills) */}
              <div
                className={`pointer-events-none absolute inset-x-0 z-10 flex items-center justify-between gap-2 ${
                  navHidden ? 'bottom-2 px-2 sm:px-3' : 'top-0 p-2 sm:p-3'
                }`}
              >
                <div className="inline-flex min-w-0 items-center gap-1.5 rounded-full border-2 border-olympus-gold-border bg-[#0D1B3E]/90 px-2.5 py-1 backdrop-blur-xs sm:gap-2 sm:px-3">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-olympus-gold" />
                  <span className="truncate text-[11.5px] font-black text-[#F8FAFC] sm:text-[13.5px]">
                    {activeFable.titleEl}
                  </span>
                  <span className="hidden truncate text-[11.5px] font-bold text-moonlight-muted sm:inline">
                    • {activeFable.title}
                  </span>
                </div>

                {/* Compact 7-Chapter Progress Pill / Stepper */}
                <div
                  aria-label={`Chapter ${chapterNumber} of ${totalChapters}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#3B60A8] bg-[#0D1B3E]/92 px-2 py-1 backdrop-blur-xs sm:gap-2 sm:px-2.5"
                >
                  <span className="text-[10.5px] font-black tracking-tight text-olympus-gold sm:text-[11.5px]">
                    {chapterBadgeText}
                  </span>
                  <span className="flex items-center gap-1" aria-hidden="true">
                    {Array.from({ length: totalChapters }, (_, i) => i + 1).map((step) => {
                      const reached = step <= chapterNumber;
                      const current = step === chapterNumber;
                      return (
                        <span
                          key={step}
                          className={`h-1.5 w-1.5 rounded-full transition-all sm:h-2 sm:w-2 ${
                            reached
                              ? `bg-olympus-gold ${
                                  current
                                    ? 'scale-125 shadow-[0_0_8px_rgba(251,191,36,0.95)]'
                                    : 'opacity-85 shadow-[0_0_4px_rgba(251,191,36,0.55)]'
                                }`
                              : 'border border-[#3B60A8] bg-[#0A1533]'
                          }`}
                        />
                      );
                    })}
                  </span>
                </div>
              </div>

              {/* Glowing Clickable Picture Hotspots (aligned to the current chapter's scene) */}
              {activeHotspots.map((hotspot) => {
                const entry = GREEK_AUDIO_CATALOG[hotspot.wordId];
                if (!entry) return null;

                const isDiscovered = discoveredSetForActiveFable.has(hotspot.wordId);
                const isTargetPrompt =
                  Boolean(readPromptWordId) &&
                  hotspot.wordId === readPromptWordId &&
                  !isDiscovered;
                const isActiveCallout = visibleCallout?.wordId === hotspot.wordId;
                const isAccentedChapter = hotspot.accentChapters?.includes(chapterNumber);

                return (
                  <button
                    key={hotspot.id}
                    type="button"
                    onClick={() => handleHotspotClick(hotspot)}
                    style={{ left: `${hotspot.xPct}%`, top: `${hotspot.yPct}%` }}
                    aria-label={`${entry.el} (${entry.en}) — Tap to hear in Greek`}
                    className={`group absolute z-20 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:outline-4 focus-visible:outline-olympus-gold sm:h-11 sm:w-11`}
                  >
                    {/* Pulsing Golden-White Aura */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 rounded-full ${
                        isTargetPrompt
                          ? 'bg-olympus-gold/55 motion-safe:animate-ping'
                          : isAccentedChapter && !isDiscovered
                            ? 'bg-olympus-gold/35 motion-safe:animate-ping'
                            : 'bg-[#FFFBEB]/30 motion-safe:animate-pulse'
                      }`}
                    />

                    {/* Extra Bright Golden Star Halo when matching Chapter's readPromptWordId */}
                    {isTargetPrompt ? (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-[#FEF08A] bg-olympus-gold/30 shadow-[0_0_20px_rgba(251,191,36,0.95)]"
                      />
                    ) : null}

                    {/* Core Interactive Orb */}
                    <span
                      className={`relative flex h-7 w-7 items-center justify-center rounded-full border-2 transition-transform group-hover:scale-110 group-active:scale-95 sm:h-8 sm:w-8 ${
                        isDiscovered
                          ? 'border-olive-green bg-olympus-gold text-aegean-navy shadow-[0_0_14px_rgba(251,191,36,0.7)]'
                          : isTargetPrompt
                            ? 'border-[#FEF08A] bg-olympus-gold text-aegean-navy ring-2 ring-olympus-gold/90 shadow-[0_0_18px_rgba(251,191,36,0.95)]'
                            : 'border-[#FFFBEB]/90 bg-[#0D1B3E]/80 text-[#FDE68A] ring-2 ring-olympus-gold/80 shadow-[0_0_12px_rgba(251,191,36,0.65)]'
                      } ${isActiveCallout ? 'scale-110 ring-4 ring-[#FEF08A]' : ''}`}
                    >
                      {isDiscovered ? (
                        <Check className="h-3.5 w-3.5 stroke-[3] sm:h-4 sm:w-4" />
                      ) : isTargetPrompt ? (
                        <Sparkles className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      )}
                    </span>
                  </button>
                );
              })}

              {/* Anchored Floating Bilingual Word Callout Bubble */}
              {visibleCallout && calloutEntry && calloutPos ? (
                <div
                  role="status"
                  aria-live="polite"
                  style={calloutPos.style}
                  className={`myth-toast-enter absolute z-30 w-max max-w-[230px] rounded-2xl border-2 border-olympus-gold bg-[#FFFBEB] px-3 py-2 text-aegean-navy shadow-[0_10px_24px_rgba(4,9,22,0.55)] sm:max-w-[260px] sm:px-3.5 sm:py-2.5 ${calloutPos.alignClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[16px] font-black leading-tight text-aegean-navy sm:text-[18px]">
                        {calloutEntry.el}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] font-bold text-aegean-navy-muted sm:text-[12px]">
                        {calloutEntry.phonetic ? (
                          <span className="italic text-aegean-cobalt">
                            {calloutEntry.phonetic}
                          </span>
                        ) : null}
                        <span>• {calloutEntry.en}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleReplayCalloutWord(visibleCallout.wordId)}
                      aria-label={`Replay ${calloutEntry.el}`}
                      className="myth-tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-olympus-gold-border bg-olympus-gold text-aegean-navy shadow-xs"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-olympus-gold/40 pt-1 text-[10px] font-black text-olympus-gold-dark sm:text-[10.5px]">
                    <span>Διάβασέ το δυνατά! • Say it aloud!</span>
                    <button
                      type="button"
                      onClick={dismissWordCallout}
                      aria-label="Close word card"
                      className="rounded-full p-0.5 text-aegean-navy-muted hover:text-aegean-navy"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Sleek 3px Golden Audio Progress Hairline when Bottom Bar is Hidden */}
              {navHidden ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[3px] bg-[#081229]/80"
                >
                  <div
                    className="h-full bg-olympus-gold shadow-[0_0_8px_rgba(251,191,36,0.85)] transition-[width] duration-75 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              ) : null}
            </div>

            {/* Right / Bottom Book Pane: Chapter Story + Read-Along Text + Choices + Word Strip */}
            <div
              className={`myth-book-content ${
                navHidden
                  ? '[@media(min-width:700px)_and_(max-width:1023px)]:pt-11 [@media(orientation:landscape)_and_(max-height:540px)]:pt-11'
                  : ''
              }`}
            >
              <div className="flex min-h-0 flex-1 flex-col justify-between overflow-hidden px-2.5 py-1.5 sm:px-5 sm:py-2.5">
                {hasChoices && activeNode.choices ? (
                  <div className="flex min-h-0 flex-1 flex-col justify-between gap-1.5 sm:gap-2">
                    <div className="flex min-h-0 flex-1 flex-col text-center">
                      {activeNode.chapterTitleEl ? (
                        <div
                          className={`shrink-0 truncate text-[11px] font-black tracking-wide text-olympus-gold sm:text-[12px] ${
                            navHidden
                              ? 'min-[700px]:max-lg:pr-24 [@media(horizontal-viewport-segments:2)]:pr-24'
                              : ''
                          }`}
                        >
                          {chapterBadgeText} • {activeNode.chapterTitleEl}
                        </div>
                      ) : null}
                      <div className="mt-1 min-h-0 flex-1 overflow-y-auto px-1 pb-1.5 lg:max-h-[175px]">
                        <p className="text-[14px] font-bold leading-snug text-[#F8FAFC] sm:text-[16.5px]">
                          {renderHighlightedGreekText({
                            tokens: storyTokens,
                            candidateIds: highlightCandidateWordIds,
                            activeWordIndex,
                            spokenThroughIndex,
                            inPromptOrOutro,
                            activeWordRef,
                            onVocabWordClick: handleStoryWordClick,
                            onSeekToWord: handleSeekToWord,
                          })}
                        </p>
                        <p className="mt-1 text-[11.5px] font-bold leading-snug text-moonlight-muted sm:text-[12.5px]">
                          {activeNode.textEn}
                        </p>
                      </div>
                    </div>

                    {activeNode.promptEl || activeNode.promptEn ? (
                      <div
                        className={`flex shrink-0 items-center justify-between gap-2 rounded-xl border border-[#2A4684] bg-[#0D1B3E] px-2.5 py-1 transition-all sm:px-3 sm:py-1.5 ${
                          inPromptOrOutro
                            ? 'ring-2 ring-olympus-gold shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                            : ''
                        }`}
                      >
                        {nodeHistory.length > 0 ? (
                          <button
                            type="button"
                            onClick={handlePreviousChapter}
                            aria-label="Πίσω • Back"
                            className="myth-tactile inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[#3B60A8] bg-[#162E63] px-2 text-[11px] font-black text-[#F8FAFC]"
                          >
                            <ArrowLeft className="h-3 w-3" />
                            <span className="hidden sm:inline">Πίσω</span>
                          </button>
                        ) : (
                          <span className="hidden w-7 sm:inline-block" aria-hidden="true" />
                        )}
                        <p className="min-w-0 flex-1 text-center text-[12.5px] font-black text-olympus-gold sm:text-[14px]">
                          {activeNode.promptEl}
                          {activeNode.promptEn ? (
                            <span className="hidden font-bold text-moonlight-muted sm:inline">
                              {' '}
                              — {activeNode.promptEn}
                            </span>
                          ) : null}
                        </p>
                        <span className="hidden w-7 sm:inline-block" aria-hidden="true" />
                      </div>
                    ) : null}

                    {/* Side-by-Side 2 Branching Choice Buttons */}
                    <div className="grid shrink-0 grid-cols-2 gap-2 sm:gap-3">
                      {activeNode.choices.map((choice) => {
                        const isGold = choice.tone === 'gold';
                        return (
                          <MythButton
                            key={choice.id}
                            variant={isGold ? 'gold' : 'cobalt'}
                            size="portal"
                            onClick={() => handleChooseBranch(choice)}
                            className="!min-h-[42px] w-full !px-2.5 !py-1.5 sm:!min-h-[48px] sm:!px-4 sm:!py-2"
                          >
                            <span className="flex flex-col items-center text-center leading-tight">
                              <span
                                className={`text-[12.5px] font-black sm:text-[15px] ${
                                  isGold ? 'text-aegean-navy' : 'text-cycladic-white'
                                }`}
                              >
                                {choice.labelEl}
                              </span>
                              <span
                                className={`mt-0.5 text-[10px] font-extrabold sm:text-[11.5px] ${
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
                ) : isMoralNode ? (
                  <div className="flex min-h-0 flex-1 flex-col justify-between gap-1.5 sm:gap-2">
                    <div className="flex min-h-0 flex-1 flex-col justify-center rounded-2xl border-2 border-olympus-gold bg-[#1D356B] px-3 py-2 text-center shadow-[0_0_24px_rgba(251,191,36,0.18)] sm:px-5 sm:py-2.5">
                      <div
                        className={`flex shrink-0 flex-wrap items-center justify-center gap-2 ${
                          navHidden
                            ? 'min-[700px]:max-lg:pr-24 [@media(horizontal-viewport-segments:2)]:pr-24'
                            : ''
                        }`}
                      >
                        <span className="text-[10.5px] font-black uppercase tracking-wider text-olympus-gold sm:text-[11.5px]">
                          Ηθικό Δίδαγμα • Aesop&apos;s Moral
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-olympus-gold-border bg-olympus-gold px-2 py-0.5 text-[10.5px] font-black text-aegean-navy">
                          ★ Διάβασες {discoveredHotspotCount}/{uniqueFableHotspotWords.length}{' '}
                          λέξεις!
                        </span>
                      </div>
                      <p className="mt-1 min-h-0 flex-1 overflow-y-auto px-1 text-[14.5px] font-black leading-snug text-[#F8FAFC] sm:text-[17.5px] lg:max-h-[110px]">
                        «
                        {renderHighlightedGreekText({
                          tokens: storyTokens,
                          candidateIds: highlightCandidateWordIds,
                          activeWordIndex,
                          spokenThroughIndex,
                          inPromptOrOutro,
                          activeWordRef,
                          onVocabWordClick: handleStoryWordClick,
                          onSeekToWord: handleSeekToWord,
                        })}
                        »
                      </p>
                      <p className="mt-0.5 shrink-0 line-clamp-1 text-[11.5px] font-bold text-moonlight-muted sm:text-[13px]">
                        “{activeFable.moral}”
                      </p>
                      {guestPreview ? (
                        <p className="mt-1 shrink-0 text-[11px] font-extrabold text-olympus-gold sm:text-[12px]">
                          Create a free account to unlock all 4 fables, Greek mini-games &amp; the 3D
                          Aegean Village!
                        </p>
                      ) : activeChild ? (
                        <p className="mt-1.5 shrink-0 text-[12px] font-extrabold text-olympus-gold sm:text-[13px]">
                          Καληνύχτα, {activeChild.displayName}! • Sweet dreams, {activeChild.displayName}!
                        </p>
                      ) : null}
                    </div>

                    <div className="grid shrink-0 grid-cols-2 gap-2 sm:gap-3">
                      <MythButton
                        variant="night"
                        size="portal"
                        icon={<RotateCcw className="h-4 w-4 text-olympus-gold" />}
                        onClick={handleReplayIntro}
                        className="!min-h-[42px] w-full !px-2.5 !py-1.5 sm:!min-h-[48px] sm:!px-4"
                      >
                        <span className="flex flex-col items-center text-center leading-tight">
                          <span className="text-[12.5px] font-black text-[#F8FAFC] sm:text-[14.5px]">
                            Ξανά από την αρχή
                          </span>
                          <span className="text-[10px] font-bold text-moonlight-muted sm:text-[11.5px]">
                            Replay
                          </span>
                        </span>
                      </MythButton>

                      {guestPreview ? (
                        <MythButton
                          variant="gold"
                          size="portal"
                          onClick={handleGoToWelcome}
                          className="!min-h-[42px] w-full !px-2.5 !py-1.5 sm:!min-h-[48px] sm:!px-4"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <span className="flex flex-col items-center text-center leading-tight">
                              <span className="text-[12.5px] font-black text-aegean-navy sm:text-[14.5px]">
                                Εγγραφή
                              </span>
                              <span className="text-[10px] font-extrabold text-aegean-navy/90 sm:text-[11.5px]">
                                Sign Up Free
                              </span>
                            </span>
                            <ArrowRight className="h-4 w-4 shrink-0 text-aegean-navy" />
                          </span>
                        </MythButton>
                      ) : (
                        <MythButton
                          variant="gold"
                          size="portal"
                          onClick={handleNextFable}
                          className="!min-h-[42px] w-full !px-2.5 !py-1.5 sm:!min-h-[48px] sm:!px-4"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <span className="flex flex-col items-center text-center leading-tight">
                              <span className="text-[12.5px] font-black text-aegean-navy sm:text-[14.5px]">
                                Επόμενος Μύθος
                              </span>
                              <span className="text-[10px] font-extrabold text-aegean-navy/90 sm:text-[11.5px]">
                                Next Fable
                              </span>
                            </span>
                            <ArrowRight className="h-4 w-4 shrink-0 text-aegean-navy" />
                          </span>
                        </MythButton>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Linear Chapters (Chapters 1, 3, 5, 6) */
                  <div className="flex min-h-0 flex-1 flex-col justify-between gap-1.5 sm:gap-2">
                    <div className="flex min-h-0 flex-1 flex-col rounded-2xl border-2 border-[#3B60A8] bg-[#0D1B3E] px-3 py-2 text-center sm:px-4 sm:py-2.5">
                      {activeNode.chapterTitleEl ? (
                        <div
                          className={`shrink-0 truncate text-[11px] font-black tracking-wide text-olympus-gold sm:text-[12px] ${
                            navHidden
                              ? 'min-[700px]:max-lg:pr-24 [@media(horizontal-viewport-segments:2)]:pr-24'
                              : ''
                          }`}
                        >
                          {chapterBadgeText} • {activeNode.chapterTitleEl}
                        </div>
                      ) : null}
                      <div className="mt-1 min-h-0 flex-1 overflow-y-auto px-0.5 pb-1.5 lg:max-h-[175px]">
                        <p className="text-[14px] font-bold leading-snug text-[#F8FAFC] sm:text-[16.5px]">
                          {renderHighlightedGreekText({
                            tokens: storyTokens,
                            candidateIds: highlightCandidateWordIds,
                            activeWordIndex,
                            spokenThroughIndex,
                            inPromptOrOutro,
                            activeWordRef,
                            onVocabWordClick: handleStoryWordClick,
                            onSeekToWord: handleSeekToWord,
                          })}
                        </p>
                        <p className="mt-1 text-[11.5px] font-bold leading-snug text-moonlight-muted sm:text-[12.5px]">
                          {activeNode.textEn}
                        </p>
                      </div>
                    </div>

                    {/* Gentle Child Reading Expectation Pill (Chapters 1, 3, 6) */}
                    {readPromptWordId && readPromptEntry ? (
                      <button
                        type="button"
                        onClick={() => handleReadingPromptClick(readPromptWordId)}
                        className={`myth-tactile flex shrink-0 w-full items-center justify-center gap-1.5 rounded-full border px-3 py-1 text-center text-[11px] font-black transition-colors sm:text-[12.5px] ${
                          isReadPromptDiscovered
                            ? 'border-olympus-gold bg-[#123D32] text-[#FDE68A]'
                            : 'border-olympus-gold/75 bg-[#1B3670] text-[#FDE68A] hover:border-olympus-gold'
                        }`}
                      >
                        <Volume2 className="h-3.5 w-3.5 shrink-0 text-olympus-gold" />
                        <span className="truncate">
                          {isReadPromptDiscovered
                            ? `✨ Μπράβο! Διάβασες: «${readPromptEntry.el}» (${readPromptEntry.en})`
                            : `🔍 Βρες & διάβασε στην εικόνα: «${readPromptEntry.el}» • Tap & read aloud!`}
                        </span>
                      </button>
                    ) : null}

                    <div
                      className={`grid shrink-0 gap-2 sm:gap-3 ${
                        chapterNumber > 1 && nodeHistory.length > 0
                          ? 'grid-cols-2'
                          : 'grid-cols-1'
                      }`}
                    >
                      {chapterNumber > 1 && nodeHistory.length > 0 ? (
                        <MythButton
                          variant="night"
                          size="portal"
                          icon={<ArrowLeft className="h-4 w-4 text-olympus-gold" />}
                          onClick={handlePreviousChapter}
                          className="!min-h-[42px] w-full !px-2.5 !py-1.5 sm:!min-h-[48px] sm:!px-4"
                        >
                          <span className="flex flex-col items-center text-center leading-tight">
                            <span className="text-[12.5px] font-black text-[#F8FAFC] sm:text-[14.5px]">
                              Πίσω
                            </span>
                            <span className="text-[10px] font-bold text-moonlight-muted sm:text-[11.5px]">
                              Back
                            </span>
                          </span>
                        </MythButton>
                      ) : null}

                      <MythButton
                        variant="gold"
                        size="portal"
                        onClick={handleNextChapter}
                        className="!min-h-[42px] w-full !px-2.5 !py-1.5 sm:!min-h-[48px] sm:!px-4"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <span className="flex flex-col items-center text-center leading-tight">
                            <span className="text-[12.5px] font-black text-aegean-navy sm:text-[14.5px]">
                              {isPenultimateChapter ? 'Ηθικό Δίδαγμα' : 'Συνέχεια'}
                            </span>
                            <span className="text-[10px] font-extrabold text-aegean-navy/90 sm:text-[11.5px]">
                              {isPenultimateChapter ? "Aesop's Moral" : 'Next Page'}
                            </span>
                          </span>
                          <ArrowRight className="h-4 w-4 shrink-0 text-aegean-navy" />
                        </span>
                      </MythButton>
                    </div>
                  </div>
                )}
              </div>

              {/* Compact Single-Row Tappable Chapter Words Strip (Horizontal Scroll on Tiny Screens, Zero Vertical Growth) */}
              <div
                className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-t-2 border-[#2A4684] bg-[#0F1E42] px-2.5 py-1 sm:gap-2 sm:px-4 sm:py-1.5"
                onClickCapture={() => {
                  clearAutoAdvanceTimer();
                  if (isPlaying) {
                    playbackTokenRef.current += 1;
                    setIsPlaying(false);
                  }
                }}
              >
                <span className="hidden shrink-0 text-[11.5px] font-black uppercase tracking-wide text-olympus-gold sm:inline">
                  Λέξεις:
                </span>
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  {chapterWords.map((wordId) => {
                    const discovered = discoveredSetForActiveFable.has(wordId);
                    return (
                      <span
                        key={wordId}
                        onClick={() => handleWordChipActivated(wordId)}
                        className="inline-flex shrink-0"
                      >
                        <GreekWordChip
                          audioId={wordId}
                          dark
                          className={`!px-2 !py-0.5 !text-[11.5px] sm:!px-2.5 sm:!py-1 sm:!text-[12.5px] ${
                            discovered ? '!border-olympus-gold/80' : ''
                          }`}
                        />
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Desktop Right Shelf (xl+ only, exact 4-row auto-fit — ZERO scrollbars!) */}
          <aside
            aria-label="More Aesop's Fables"
            className="hidden h-full min-h-0 flex-col rounded-[26px] border-2 border-[#2A4684] bg-[#14254E] p-3.5 xl:col-span-4 xl:flex"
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
                {guestPreview ? 'Free Preview (1/4)' : `${fables.length} Ιστορίες`}
              </span>
            </div>

            <div className="grid min-h-0 flex-1 grid-rows-4 gap-2.5">
              {fables.map((fable) => {
                const isSelected = fable.id === activeFable.id;
                const isCompleted = completedStoriesInSession.has(fable.id);
                const fableDiscovered = new Set(discoveredWordsByFable[fable.id] ?? []);
                const fableDiscoveredCount = (fable.hotspots ?? []).filter((h) =>
                  fableDiscovered.has(h.wordId),
                ).length;
                const fableTotalHotspots = (fable.hotspots ?? []).length;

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
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      draggable={false}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#081229]/95 via-[#081229]/55 to-[#081229]/15"
                    />
                    <div className="absolute left-2 top-2 flex items-center gap-1.5">
                      {isCompleted ? (
                        <span
                          aria-label="Completed in this session"
                          className="inline-flex items-center gap-1 rounded-full border border-olympus-gold-border bg-olympus-gold px-2 py-0.5 text-[10.5px] font-black text-aegean-navy shadow-xs"
                        >
                          <Check className="h-3 w-3 stroke-[3]" />
                          <span>★</span>
                        </span>
                      ) : null}
                      {fableTotalHotspots > 0 && fableDiscoveredCount > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#3B60A8] bg-[#0D1B3E]/90 px-2 py-0.5 text-[10.5px] font-black text-[#FDE68A] tabular-nums">
                          <Sparkles className="h-2.5 w-2.5 text-olympus-gold" />
                          {fableDiscoveredCount}/{fableTotalHotspots}
                        </span>
                      ) : null}
                    </div>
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

              {guestPreview ? (
                <div className="row-span-3 flex flex-col justify-between rounded-[18px] border-2 border-olympus-gold-border/70 bg-[#0D1B3E] p-4 text-center">
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-olympus-gold-border bg-olympus-gold px-3 py-0.5 text-[11px] font-black text-aegean-navy">
                      <Sparkles className="h-3 w-3" />
                      <span>Full Library • Πλήρης Πρόσβαση</span>
                    </span>
                    <h3 className="text-[16px] font-black text-[#F8FAFC]">
                      Ξεκλείδωσε Όλους τους Μύθους
                    </h3>
                    <p className="text-[12.5px] font-bold leading-relaxed text-moonlight-muted">
                      Create a free Parent or Teacher account to unlock all 4 interactive Aesop&apos;s
                      Fables, Greek mini-games, the Odyssey Map, and the 3D Aegean Village!
                    </p>
                  </div>
                  <MythButton
                    variant="gold"
                    size="portal"
                    onClick={handleGoToWelcome}
                    icon={<ArrowRight className="h-4 w-4 text-aegean-navy" />}
                    className="w-full"
                  >
                    Εγγραφή • Sign Up Free
                  </MythButton>
                </div>
              ) : null}
            </div>
          </aside>
        </div>
      </main>

      {/* Pinned Single-Row Bottom Audio Player Bar (Ultra-Slim on Mobile & Foldable) */}
      {!navHidden ? (
        <footer className="relative z-30 shrink-0 border-t-2 border-[#2A4684] bg-[#0D1B3E]/95 px-2 pb-[calc(4px+env(safe-area-inset-bottom))] pt-1 backdrop-blur-xs sm:px-3 sm:pt-1.5 md:px-5 md:pb-[calc(8px+env(safe-area-inset-bottom))]">
          <div className="mx-auto flex w-full max-w-[1344px] items-center gap-2 rounded-[16px] border-2 border-[#2A4684] bg-[#14254E] px-2.5 py-1 sm:gap-3.5 sm:rounded-[18px] sm:px-4 sm:py-1.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Pause Greek narration' : 'Play Greek narration'}
              className="myth-tactile myth-btn-gold flex h-9 w-9 shrink-0 items-center justify-center rounded-full sm:h-11 sm:w-11"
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
                  Αφήγηση • {chapterBadgeText}
                </span>
                <span className="shrink-0 tabular-nums">
                  {formatClock(displayTime)} / {formatClock(duration)}
                </span>
              </div>

              <div className="relative mt-1 flex items-center sm:mt-1.5">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#081229]">
                  <div
                    className="h-full rounded-full bg-olympus-gold transition-[width] duration-75 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={duration > 0 ? duration : 1}
                  step={0.1}
                  value={Math.min(displayTime, duration > 0 ? duration : 1)}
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
              {soundMuted ? (
                <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" />
              ) : (
                <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />
              )}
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
      ) : null}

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
            const isCompleted = completedStoriesInSession.has(fable.id);
            const fableDiscovered = new Set(discoveredWordsByFable[fable.id] ?? []);
            const fableDiscoveredCount = (fable.hotspots ?? []).filter((h) =>
              fableDiscovered.has(h.wordId),
            ).length;
            const fableTotalHotspots = (fable.hotspots ?? []).length;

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
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                  draggable={false}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#081229]/95 via-[#081229]/55 to-[#081229]/15"
                />
                <div className="absolute left-2.5 top-2 flex items-center gap-1.5">
                  {isCompleted ? (
                    <span
                      aria-label="Completed in this session"
                      className="inline-flex items-center gap-1 rounded-full border border-olympus-gold-border bg-olympus-gold px-2 py-0.5 text-[10.5px] font-black text-aegean-navy shadow-xs"
                    >
                      <Check className="h-3 w-3 stroke-[3]" />
                      <span>★</span>
                    </span>
                  ) : null}
                  {fableTotalHotspots > 0 && fableDiscoveredCount > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#3B60A8] bg-[#0D1B3E]/90 px-2 py-0.5 text-[10.5px] font-black text-[#FDE68A] tabular-nums">
                      <Sparkles className="h-2.5 w-2.5 text-olympus-gold" />
                      {fableDiscoveredCount}/{fableTotalHotspots}
                    </span>
                  ) : null}
                </div>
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
