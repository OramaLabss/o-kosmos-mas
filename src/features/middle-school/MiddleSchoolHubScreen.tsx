import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Lightbulb,
  Lock,
  MessageCircle,
  Play,
  Puzzle,
  RotateCcw,
  Sparkles,
  Star,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MythBadge, MythButton } from '../../components/ui/MythPrimitives';
import {
  MIDDLE_SCHOOL_LEVELS,
  getDueNextAssignments,
  isReleaseCurrentlyActive,
  type DueAssignment,
} from '../../core/levelRelease';
import {
  getArticleItemsForLevel,
  getDialogueItemsForLevel,
  getMiddleSchoolGameKind,
  getSentenceItemsForLevel,
  type GreekArticle,
  type MiddleSchoolGameKind,
  type MsArticleItem,
  type MsDialogueItem,
  type MsSentenceItem,
} from '../../core/middleSchoolCurriculum';
import type { CurriculumLevel, LevelAvailability } from '../../core/types';
import { trackChildLearningEvent } from '../../services/analyticsTracker';
import { playTactileSfx } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';

const GREEK_MONTHS_SHORT = [
  'Ιαν',
  'Φεβ',
  'Μαρ',
  'Απρ',
  'Μαΐ',
  'Ιουν',
  'Ιουλ',
  'Αυγ',
  'Σεπ',
  'Οκτ',
  'Νοε',
  'Δεκ',
];

const EN_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatShortDateEl(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getDate()} ${GREEK_MONTHS_SHORT[d.getMonth()]}`;
}

function formatShortDateEn(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${EN_MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = (seed * 1664525 + 1013904223) >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function calculateStars(correctFirstTry: number, total: number): number {
  if (total <= 0) return 3;
  const ratio = correctFirstTry / total;
  if (ratio >= 0.85) return 3;
  if (ratio >= 0.6) return 2;
  return 1;
}

interface GameGroupMeta {
  kind: MiddleSchoolGameKind;
  titleEl: string;
  titleEn: string;
  subtitleEn: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  emoji: string;
}

const GAME_GROUPS: GameGroupMeta[] = [
  {
    kind: 'articles',
    titleEl: 'Άρθρα ο / η / το',
    titleEn: 'Articles & Gender',
    subtitleEn: 'Match masculine, feminine & neuter Greek nouns',
    accentBg: 'bg-sky-50',
    accentBorder: 'border-sky-300',
    accentText: 'text-sky-800',
    emoji: '🏷️',
  },
  {
    kind: 'sentences',
    titleEl: 'Φτιάξε την Πρόταση',
    titleEn: 'Sentence Builder',
    subtitleEn: 'Order Greek word tiles into natural Year 3–6 sentences',
    accentBg: 'bg-amber-50',
    accentBorder: 'border-amber-300',
    accentText: 'text-amber-900',
    emoji: '🧩',
  },
  {
    kind: 'dialogue',
    titleEl: 'Μικροί Διάλογοι',
    titleEn: 'Mini Dialogues',
    subtitleEn: 'Pick the natural Greek reply around town & at school',
    accentBg: 'bg-emerald-50',
    accentBorder: 'border-emerald-300',
    accentText: 'text-emerald-900',
    emoji: '💬',
  },
];

const ARTICLE_OPTIONS: {
  article: GreekArticle;
  labelEn: string;
  endingsHint: string;
  colorClass: string;
}[] = [
  {
    article: 'ο',
    labelEn: 'Masculine',
    endingsHint: '-ος / -ας / -ης',
    colorClass: 'border-sky-400 bg-sky-50 text-sky-900 hover:bg-sky-100',
  },
  {
    article: 'η',
    labelEn: 'Feminine',
    endingsHint: '-α / -η',
    colorClass: 'border-rose-400 bg-rose-50 text-rose-900 hover:bg-rose-100',
  },
  {
    article: 'το',
    labelEn: 'Neuter',
    endingsHint: '-ο / -ι / -μα',
    colorClass: 'border-emerald-400 bg-emerald-50 text-emerald-900 hover:bg-emerald-100',
  },
];

interface ShuffledTile {
  tileId: string;
  token: string;
}

export function MiddleSchoolHubScreen() {
  const { levelId } = useParams<{ levelId?: string }>();
  const navigate = useNavigate();

  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const classroom = usePlatformStore((s) => s.classroom);
  const soundMuted = usePlatformStore((s) => s.soundMuted);
  const toggleSoundMuted = usePlatformStore((s) => s.toggleSoundMuted);
  const completeLevel = usePlatformStore((s) => s.completeLevel);

  const activeChild = useMemo(
    () => children.find((c) => c.id === activeChildId) ?? children[0] ?? null,
    [children, activeChildId],
  );

  const completedLevelIds = useMemo(
    () => new Set(activeChild?.completedLevelIds ?? []),
    [activeChild?.completedLevelIds],
  );

  const isSchoolLinked = Boolean(activeChild?.classroomId && classroom);

  const dueAssignments = useMemo<DueAssignment[]>(() => {
    if (!isSchoolLinked || !classroom) return [];
    return getDueNextAssignments({
      releases: classroom.releases,
      completedLevelIds,
      category: 'middle_school',
    });
  }, [isSchoolLinked, classroom, completedLevelIds]);

  const dueMap = useMemo(() => {
    const map = new Map<string, DueAssignment>();
    for (const item of dueAssignments) {
      map.set(item.level.id, item);
    }
    return map;
  }, [dueAssignments]);

  const pinnedDueModules = useMemo(() => {
    if (!isSchoolLinked) return [];
    const uncompletedLatest = dueAssignments.filter((a) => !a.isCompleted && a.isLatestRelease);
    if (uncompletedLatest.length > 0) return uncompletedLatest;
    const uncompletedAny = dueAssignments.filter((a) => !a.isCompleted);
    if (uncompletedAny.length > 0) return uncompletedAny.slice(0, 2);
    return dueAssignments.filter((a) => a.isLatestRelease).slice(0, 2);
  }, [isSchoolLinked, dueAssignments]);

  const getModuleAvailability = useCallback(
    (level: CurriculumLevel, idx: number): LevelAvailability => {
      if (isSchoolLinked && classroom) {
        const release = classroom.releases[level.id];
        if (!isReleaseCurrentlyActive(release)) {
          return 'teacher_locked';
        }
        if (completedLevelIds.has(level.id)) {
          return 'completed';
        }
        return idx === 0 || completedLevelIds.has(MIDDLE_SCHOOL_LEVELS[idx - 1].id)
          ? 'current'
          : 'unlocked';
      }

      if (completedLevelIds.has(level.id)) {
        return 'completed';
      }
      if (idx === 0 || completedLevelIds.has(MIDDLE_SCHOOL_LEVELS[idx - 1].id)) {
        return 'current';
      }
      return 'sequence_locked';
    },
    [isSchoolLinked, classroom, completedLevelIds],
  );

  const activeLevel = useMemo(
    () => (levelId ? MIDDLE_SCHOOL_LEVELS.find((l) => l.id === levelId) ?? null : null),
    [levelId],
  );

  const activeGameKind = useMemo(
    () => (activeLevel ? getMiddleSchoolGameKind(activeLevel.id) : null),
    [activeLevel],
  );

  const articleItems = useMemo<MsArticleItem[]>(
    () => (activeLevel && activeGameKind === 'articles' ? getArticleItemsForLevel(activeLevel.id) : []),
    [activeLevel, activeGameKind],
  );

  const sentenceItems = useMemo<MsSentenceItem[]>(
    () => (activeLevel && activeGameKind === 'sentences' ? getSentenceItemsForLevel(activeLevel.id) : []),
    [activeLevel, activeGameKind],
  );

  const dialogueItems = useMemo<MsDialogueItem[]>(
    () => (activeLevel && activeGameKind === 'dialogue' ? getDialogueItemsForLevel(activeLevel.id) : []),
    [activeLevel, activeGameKind],
  );

  // Shared game progress state
  const [questionIdx, setQuestionIdx] = useState(0);
  const [correctFirstTry, setCorrectFirstTry] = useState(0);
  const [hadWrongOnCurrent, setHadWrongOnCurrent] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [earnedStars, setEarnedStars] = useState(3);
  const completionRecordedRef = useRef(false);

  // Articles game state
  const [selectedArticle, setSelectedArticle] = useState<GreekArticle | null>(null);
  const [articleStatus, setArticleStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showArticleHint, setShowArticleHint] = useState(true);

  // Sentence builder state
  const [placedTileIds, setPlacedTileIds] = useState<string[]>([]);
  const [sentenceStatus, setSentenceStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  // Dialogue game state
  const [selectedDialogueIdx, setSelectedDialogueIdx] = useState<number | null>(null);
  const [dialogueStatus, setDialogueStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const resetModuleState = useCallback(() => {
    setQuestionIdx(0);
    setCorrectFirstTry(0);
    setHadWrongOnCurrent(false);
    setIsComplete(false);
    setEarnedStars(3);
    setSelectedArticle(null);
    setArticleStatus('idle');
    setShowArticleHint(true);
    setPlacedTileIds([]);
    setSentenceStatus('idle');
    setSelectedDialogueIdx(null);
    setDialogueStatus('idle');
    completionRecordedRef.current = false;
  }, []);

  useEffect(() => {
    resetModuleState();
  }, [activeLevel?.id, resetModuleState]);

  const totalQuestions =
    activeGameKind === 'articles'
      ? articleItems.length
      : activeGameKind === 'sentences'
        ? sentenceItems.length
        : activeGameKind === 'dialogue'
          ? dialogueItems.length
          : 0;

  const currentArticleItem = articleItems[questionIdx] ?? null;
  const currentSentenceItem = sentenceItems[questionIdx] ?? null;
  const currentDialogueItem = dialogueItems[questionIdx] ?? null;

  const shuffledSentenceTiles = useMemo<ShuffledTile[]>(() => {
    if (!currentSentenceItem) return [];
    const base: ShuffledTile[] = currentSentenceItem.tokensEl.map((token, idx) => ({
      tileId: `${currentSentenceItem.id}-t-${idx}`,
      token,
    }));
    const shuffled = deterministicShuffle(base, hashSeed(currentSentenceItem.id));
    // Ensure shuffled order differs from exact solution order when length > 1
    if (
      shuffled.length > 1 &&
      shuffled.every((t, idx) => t.token === currentSentenceItem.tokensEl[idx])
    ) {
      const swapped = [...shuffled];
      const first = swapped[0];
      swapped[0] = swapped[swapped.length - 1];
      swapped[swapped.length - 1] = first;
      return swapped;
    }
    return shuffled;
  }, [currentSentenceItem]);

  const finishModule = useCallback(
    (finalCorrectFirstTry: number) => {
      if (!activeLevel || !activeGameKind) return;
      const stars = calculateStars(finalCorrectFirstTry, totalQuestions);
      setEarnedStars(stars);

      if (!completionRecordedRef.current) {
        completionRecordedRef.current = true;
        if (activeChild) {
          completeLevel(activeChild.id, activeLevel.id, stars);
        }
        trackChildLearningEvent({
          childId: activeChild?.id,
          classroomId: activeChild?.classroomId,
          eventType: 'mini_game_round',
          targetId: activeLevel.id,
          metadata: {
            category: 'middle_school',
            gameKind: activeGameKind,
            stars,
            correctFirstTry: finalCorrectFirstTry,
            totalQuestions,
          },
        });
      }

      playTactileSfx('sparkle');
      setIsComplete(true);
    },
    [activeLevel, activeGameKind, totalQuestions, activeChild, completeLevel],
  );

  const advanceQuestion = useCallback(
    (updatedCorrectCount: number) => {
      if (questionIdx + 1 >= totalQuestions) {
        finishModule(updatedCorrectCount);
      } else {
        setQuestionIdx((i) => i + 1);
        setHadWrongOnCurrent(false);
        setSelectedArticle(null);
        setArticleStatus('idle');
        setPlacedTileIds([]);
        setSentenceStatus('idle');
        setSelectedDialogueIdx(null);
        setDialogueStatus('idle');
      }
    },
    [questionIdx, totalQuestions, finishModule],
  );

  // Handlers: Articles & Gender
  const handlePickArticle = (article: GreekArticle) => {
    if (!currentArticleItem || articleStatus === 'correct') return;
    setSelectedArticle(article);
    if (article === currentArticleItem.article) {
      playTactileSfx('sparkle');
      setArticleStatus('correct');
      if (!hadWrongOnCurrent) {
        setCorrectFirstTry((c) => c + 1);
      }
    } else {
      playTactileSfx('pop');
      setArticleStatus('wrong');
      setHadWrongOnCurrent(true);
    }
  };

  // Handlers: Sentence Builder
  const handleAddTile = (tileId: string) => {
    if (sentenceStatus === 'correct' || placedTileIds.includes(tileId)) return;
    playTactileSfx('pop');
    setPlacedTileIds((prev) => [...prev, tileId]);
    if (sentenceStatus === 'wrong') setSentenceStatus('idle');
  };

  const handleRemoveTile = (tileId: string) => {
    if (sentenceStatus === 'correct') return;
    playTactileSfx('pop');
    setPlacedTileIds((prev) => prev.filter((id) => id !== tileId));
    if (sentenceStatus === 'wrong') setSentenceStatus('idle');
  };

  const handleUndoTile = () => {
    if (sentenceStatus === 'correct' || placedTileIds.length === 0) return;
    playTactileSfx('pop');
    setPlacedTileIds((prev) => prev.slice(0, -1));
    if (sentenceStatus === 'wrong') setSentenceStatus('idle');
  };

  const handleClearTiles = () => {
    if (sentenceStatus === 'correct' || placedTileIds.length === 0) return;
    playTactileSfx('pop');
    setPlacedTileIds([]);
    setSentenceStatus('idle');
  };

  const handleCheckSentence = () => {
    if (!currentSentenceItem || sentenceStatus === 'correct') return;
    const tileMap = new Map(shuffledSentenceTiles.map((t) => [t.tileId, t.token]));
    const builtTokens = placedTileIds.map((id) => tileMap.get(id) ?? '');
    const isExact =
      builtTokens.length === currentSentenceItem.tokensEl.length &&
      builtTokens.every((tok, idx) => tok === currentSentenceItem.tokensEl[idx]);

    if (isExact) {
      playTactileSfx('sparkle');
      setSentenceStatus('correct');
      if (!hadWrongOnCurrent) {
        setCorrectFirstTry((c) => c + 1);
      }
    } else {
      playTactileSfx('pop');
      setSentenceStatus('wrong');
      setHadWrongOnCurrent(true);
    }
  };

  // Handlers: Mini Dialogues
  const handlePickDialogueOption = (optionIdx: number) => {
    if (!currentDialogueItem || dialogueStatus === 'correct') return;
    const chosen = currentDialogueItem.options[optionIdx];
    if (!chosen) return;
    setSelectedDialogueIdx(optionIdx);
    if (chosen.correct) {
      playTactileSfx('sparkle');
      setDialogueStatus('correct');
      if (!hadWrongOnCurrent) {
        setCorrectFirstTry((c) => c + 1);
      }
    } else {
      playTactileSfx('pop');
      setDialogueStatus('wrong');
      setHadWrongOnCurrent(true);
    }
  };

  const nextDueLevelAfterCurrent = useMemo<CurriculumLevel | null>(() => {
    if (!activeLevel) return null;
    if (isSchoolLinked) {
      const nextDue = dueAssignments.find(
        (a) => a.level.id !== activeLevel.id && !a.isCompleted,
      );
      return nextDue ? nextDue.level : null;
    }
    const currIdx = MIDDLE_SCHOOL_LEVELS.findIndex((l) => l.id === activeLevel.id);
    if (currIdx >= 0 && currIdx + 1 < MIDDLE_SCHOOL_LEVELS.length) {
      return MIDDLE_SCHOOL_LEVELS[currIdx + 1];
    }
    return null;
  }, [activeLevel, isSchoolLinked, dueAssignments]);

  const completedCount = useMemo(
    () => MIDDLE_SCHOOL_LEVELS.filter((l) => completedLevelIds.has(l.id)).length,
    [completedLevelIds],
  );

  // If user navigates directly to a locked level in school mode, guard it gracefully
  const activeLevelLocked = useMemo(() => {
    if (!activeLevel) return false;
    const idx = MIDDLE_SCHOOL_LEVELS.findIndex((l) => l.id === activeLevel.id);
    if (idx < 0) return false;
    const state = getModuleAvailability(activeLevel, idx);
    return state === 'teacher_locked' || state === 'sequence_locked';
  }, [activeLevel, getModuleAvailability]);

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-gradient-to-b from-[#E6F4FE] via-[#F4F9FF] to-[#FFFDF6]">
      {/* Compact single-row top header */}
      <header className="z-20 flex h-[56px] shrink-0 items-center justify-between gap-2 border-b-2 border-aegean-border/80 bg-cycladic-white/95 px-3 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              if (activeLevel) {
                navigate('/kid/middle-school');
              } else {
                navigate('/kid');
              }
            }}
            aria-label={activeLevel ? 'Back to Middle School Hub' : 'Back to Village'}
            className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          {activeLevel ? (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[13.5px] font-black text-aegean-navy sm:text-[15px]">
                {activeLevel.titleEl}
              </div>
              <div className="truncate text-[11px] font-extrabold text-aegean-cobalt">
                {activeLevel.title}
              </div>
            </div>
          ) : (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[14px] font-black text-aegean-navy sm:text-[15px]">
                Δ-ΣΤ Δημοτικού
              </div>
              <div className="truncate text-[11px] font-extrabold text-aegean-cobalt">
                Middle School (Y3–6)
              </div>
            </div>
          )}
        </div>

        {/* Section Switcher pill (Lower School / Middle School / GCSE) */}
        <nav
          aria-label="School section switcher"
          className="hidden items-center rounded-full border-2 border-aegean-border bg-aegean-surface p-0.5 md:flex"
        >
          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              navigate('/kid');
            }}
            className="rounded-full px-3 py-1 text-[11.5px] font-extrabold text-aegean-navy-muted transition hover:text-aegean-navy"
          >
            Lower (R–Y2)
          </button>
          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              navigate('/kid/middle-school');
            }}
            className="rounded-full bg-aegean-cobalt px-3 py-1 text-[11.5px] font-black text-cycladic-white shadow-sm"
          >
            Middle (Y3–6)
          </button>
          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              navigate('/kid/gcse');
            }}
            className="rounded-full px-3 py-1 text-[11.5px] font-extrabold text-aegean-navy-muted transition hover:text-aegean-navy"
          >
            GCSE (Y7–11)
          </button>
        </nav>

        {/* Right: Star Balance + Sound Toggle */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1 rounded-full border-2 border-olympus-gold-border bg-olympus-cream px-2.5 py-1 text-[13px] font-black text-aegean-navy">
            <Star className="h-4 w-4 fill-olympus-gold text-olympus-gold-border" />
            <span>{activeChild?.starBalance ?? 0}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              toggleSoundMuted();
            }}
            aria-label={soundMuted ? 'Unmute sounds' : 'Mute sounds'}
            className="myth-tactile myth-btn-white flex h-10 w-10 items-center justify-center rounded-xl"
          >
            {soundMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Mobile compact section switcher strip */}
      <div className="flex shrink-0 items-center justify-center gap-1.5 border-b border-aegean-border/60 bg-cycladic-white/80 px-3 py-1.5 md:hidden">
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            navigate('/kid');
          }}
          className="rounded-full border border-aegean-border bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-aegean-navy-muted"
        >
          Lower (R–Y2)
        </button>
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            navigate('/kid/middle-school');
          }}
          className="rounded-full bg-aegean-cobalt px-2.5 py-0.5 text-[11px] font-black text-white shadow-sm"
        >
          Middle (Y3–6)
        </button>
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            navigate('/kid/gcse');
          }}
          className="rounded-full border border-aegean-border bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-aegean-navy-muted"
        >
          GCSE (Y7–11)
        </button>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-5">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 pb-6">
          {!activeLevel ? (
            /* ===================== HUB VIEW ===================== */
            <>
              {/* Hero Summary Banner */}
              <section className="myth-panel-static rounded-[24px] bg-gradient-to-r from-[#0F4C81] via-[#1765A5] to-[#237BC2] p-4 text-white sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-sky-100">
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>KS2 • Years 3–6 Greek</span>
                    </div>
                    <h1 className="mt-2 text-[20px] font-black leading-tight sm:text-[24px]">
                      Γεια σου, {activeChild?.displayName || 'Μικρέ Ήρωα'}!
                    </h1>
                    <p className="mt-0.5 text-[13px] font-semibold text-sky-100">
                      Master Greek articles (ο, η, το), build real sentences &amp; practise everyday
                      dialogues.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl bg-white/15 px-3.5 py-2 backdrop-blur-sm">
                    <Sparkles className="h-5 w-5 text-amber-300" />
                    <div className="leading-tight">
                      <div className="text-[16px] font-black">
                        {completedCount}/{MIDDLE_SCHOOL_LEVELS.length}
                      </div>
                      <div className="text-[11px] font-bold text-sky-100">Modules Done</div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Teacher-Released Due Next Banner (School-Linked Mode) */}
              {isSchoolLinked && (
                <section className="myth-panel-static rounded-[22px] border-2 border-olympus-gold-border/80 bg-olympus-cream/90 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-aegean-cobalt" />
                      <div>
                        <h2 className="text-[15px] font-black text-aegean-navy">
                          Εργασία Εβδομάδας • Due Next
                        </h2>
                        <p className="text-[11.5px] font-bold text-aegean-navy-muted">
                          {classroom?.className} • {classroom?.teacherDisplayName}
                        </p>
                      </div>
                    </div>
                    <MythBadge tone="gold">School Mode</MythBadge>
                  </div>

                  {pinnedDueModules.length > 0 ? (
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                      {pinnedDueModules.map((assignment) => {
                        const dueEl = formatShortDateEl(assignment.dueAt);
                        const dueEn = formatShortDateEn(assignment.dueAt);
                        return (
                          <button
                            key={assignment.level.id}
                            type="button"
                            onClick={() => {
                              playTactileSfx('pop');
                              navigate(`/kid/middle-school/${assignment.level.id}`);
                            }}
                            className="myth-tactile myth-card-clickable flex items-center justify-between gap-3 rounded-2xl bg-white p-3 text-left"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {assignment.isCompleted ? (
                                  <MythBadge tone="olive">Ολοκληρώθηκε • Done</MythBadge>
                                ) : assignment.isOverdue ? (
                                  <MythBadge tone="gold">Εκπρόθεσμο • Overdue</MythBadge>
                                ) : (
                                  <MythBadge tone="cobalt">Νέο • Due Next</MythBadge>
                                )}
                                {dueEl && dueEn && (
                                  <span className="text-[11px] font-extrabold text-aegean-navy-muted">
                                    Έως {dueEl} ({dueEn})
                                  </span>
                                )}
                              </div>
                              <div className="mt-1.5 truncate text-[14px] font-black text-aegean-navy">
                                {assignment.level.titleEl}
                              </div>
                              <div className="truncate text-[11.5px] font-bold text-aegean-navy-muted">
                                {assignment.level.title}
                              </div>
                            </div>
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-aegean-cobalt text-white">
                              <Play className="h-4 w-4 fill-current" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-2.5 rounded-xl bg-white/80 px-3 py-2 text-[12.5px] font-bold text-aegean-navy-muted">
                      Ο δάσκαλος δεν έχει ξεκλειδώσει ακόμα ενότητες Δ-ΣΤ Δημοτικού. • Your teacher
                      hasn&apos;t released any Middle School modules yet.
                    </p>
                  )}
                </section>
              )}

              {/* 3 Year 3–6 Game Groups (6 Modules Total) */}
              {GAME_GROUPS.map((group) => {
                const groupLevels = MIDDLE_SCHOOL_LEVELS.filter(
                  (lvl) => getMiddleSchoolGameKind(lvl.id) === group.kind,
                );
                return (
                  <section key={group.kind} className="flex flex-col gap-2.5">
                    <div className="flex items-center gap-2 px-1">
                      <span className="text-xl" aria-hidden="true">
                        {group.emoji}
                      </span>
                      <div className="min-w-0 leading-tight">
                        <h2 className="text-[16px] font-black text-aegean-navy">
                          {group.titleEl}{' '}
                          <span className="font-extrabold text-aegean-cobalt">
                            • {group.titleEn}
                          </span>
                        </h2>
                        <p className="text-[12px] font-semibold text-aegean-navy-muted">
                          {group.subtitleEn}
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {groupLevels.map((lvl) => {
                        const globalIdx = MIDDLE_SCHOOL_LEVELS.findIndex((m) => m.id === lvl.id);
                        const availability = getModuleAvailability(lvl, globalIdx);
                        const release = isSchoolLinked ? classroom?.releases[lvl.id] : undefined;
                        const dueInfo = dueMap.get(lvl.id);
                        const isLocked =
                          availability === 'teacher_locked' || availability === 'sequence_locked';
                        const stars = activeChild?.levelStars?.[lvl.id] ?? 0;

                        const releaseDateEl = formatShortDateEl(release?.releaseAt);
                        const releaseDateEn = formatShortDateEn(release?.releaseAt);
                        const dueDateEl = formatShortDateEl(dueInfo?.dueAt);
                        const dueDateEn = formatShortDateEn(dueInfo?.dueAt);

                        return (
                          <button
                            key={lvl.id}
                            type="button"
                            disabled={isLocked}
                            onClick={() => {
                              if (isLocked) {
                                playTactileSfx('lock');
                                return;
                              }
                              playTactileSfx('pop');
                              navigate(`/kid/middle-school/${lvl.id}`);
                            }}
                            className={`flex flex-col justify-between gap-3 rounded-[20px] border-2 p-4 text-left transition ${
                              isLocked
                                ? 'myth-locked-flat cursor-not-allowed border-slate-200 bg-slate-100/90 opacity-85'
                                : `myth-tactile myth-card-clickable ${group.accentBorder} bg-white`
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                                      isLocked
                                        ? 'bg-slate-200 text-slate-600'
                                        : `${group.accentBg} ${group.accentText}`
                                    }`}
                                  >
                                    Term {lvl.termNumber}
                                  </span>
                                  {availability === 'completed' && (
                                    <MythBadge tone="olive">
                                      <Check className="mr-0.5 inline h-3 w-3" /> Replayable
                                    </MythBadge>
                                  )}
                                  {availability === 'current' && !isLocked && (
                                    <MythBadge tone="cobalt">Play Now</MythBadge>
                                  )}
                                  {availability === 'teacher_locked' && (
                                    <MythBadge tone="locked">
                                      <Lock className="mr-0.5 inline h-3 w-3" /> Teacher Lock
                                    </MythBadge>
                                  )}
                                  {availability === 'sequence_locked' && (
                                    <MythBadge tone="locked">
                                      <Lock className="mr-0.5 inline h-3 w-3" /> Complete Previous
                                    </MythBadge>
                                  )}
                                </div>

                                <h3 className="mt-2 text-[15px] font-black text-aegean-navy">
                                  {lvl.titleEl}
                                </h3>
                                <p className="text-[12.5px] font-bold text-aegean-navy-muted">
                                  {lvl.title}
                                </p>
                              </div>

                              <div className="flex shrink-0 flex-col items-end gap-1">
                                {isLocked ? (
                                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-200 text-slate-500">
                                    <Lock className="h-4 w-4" />
                                  </span>
                                ) : (
                                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-aegean-cobalt text-white">
                                    <Play className="h-4 w-4 fill-current" />
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11.5px] font-extrabold">
                              {availability === 'teacher_locked' &&
                              release?.status === 'scheduled' &&
                              releaseDateEl &&
                              releaseDateEn ? (
                                <span className="inline-flex items-center gap-1 text-slate-600">
                                  <Calendar className="h-3.5 w-3.5" />
                                  Ανοίγει {releaseDateEl} • Unlocks {releaseDateEn}
                                </span>
                              ) : availability === 'teacher_locked' ? (
                                <span className="text-slate-500">
                                  Waiting for teacher release
                                </span>
                              ) : dueDateEl && dueDateEn ? (
                                <span
                                  className={
                                    dueInfo?.isOverdue
                                      ? 'text-amber-700'
                                      : 'text-aegean-cobalt'
                                  }
                                >
                                  Έως {dueDateEl} • Due {dueDateEn}
                                </span>
                              ) : (
                                <span className="text-aegean-navy-muted">{lvl.skillTopic}</span>
                              )}

                              {!isLocked && (
                                <div className="flex items-center gap-0.5" aria-label={`${stars} stars`}>
                                  {[1, 2, 3].map((n) => (
                                    <Star
                                      key={n}
                                      className={`h-4 w-4 ${
                                        n <= stars
                                          ? 'fill-olympus-gold text-olympus-gold-border'
                                          : 'text-slate-200'
                                      }`}
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </>
          ) : activeLevelLocked ? (
            /* ===================== LOCKED GUARD ===================== */
            <section className="myth-panel-static mx-auto mt-6 flex max-w-md flex-col items-center gap-3 rounded-[24px] bg-white p-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <Lock className="h-7 w-7" />
              </div>
              <h2 className="text-[18px] font-black text-aegean-navy">
                Αυτή η ενότητα είναι κλειδωμένη
              </h2>
              <p className="text-[13.5px] font-semibold text-aegean-navy-muted">
                This module is locked until released by your teacher or unlocked in sequence.
              </p>
              <MythButton
                variant="cobalt"
                size="portal"
                onClick={() => navigate('/kid/middle-school')}
              >
                Back to Middle School Hub
              </MythButton>
            </section>
          ) : isComplete ? (
            /* ===================== COMPLETION CELEBRATION ===================== */
            <section className="myth-panel-static mx-auto mt-3 flex w-full max-w-lg flex-col items-center gap-4 rounded-[28px] border-2 border-olympus-gold-border bg-white p-6 text-center">
              <div className="flex items-center gap-2">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`h-11 w-11 transition-transform ${
                      n <= earnedStars
                        ? 'scale-110 fill-olympus-gold text-olympus-gold-border drop-shadow-sm'
                        : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>

              <div>
                <h2 className="text-[24px] font-black text-aegean-navy">
                  Μπράβο, {activeChild?.displayName || 'Ήρωα'}! 🎉
                </h2>
                <p className="mt-1 text-[14px] font-bold text-aegean-cobalt">
                  {activeLevel.titleEl} • {activeLevel.title}
                </p>
              </div>

              <div className="grid w-full grid-cols-2 gap-3 rounded-2xl bg-aegean-surface p-3.5">
                <div>
                  <div className="text-[20px] font-black text-aegean-navy">
                    {correctFirstTry}/{totalQuestions}
                  </div>
                  <div className="text-[11.5px] font-bold text-aegean-navy-muted">
                    First-Try Accuracy
                  </div>
                </div>
                <div>
                  <div className="text-[20px] font-black text-amber-600">+{earnedStars} ★</div>
                  <div className="text-[11.5px] font-bold text-aegean-navy-muted">
                    Stars Awarded
                  </div>
                </div>
              </div>

              <div className="flex w-full flex-col gap-2.5 sm:flex-row">
                {nextDueLevelAfterCurrent && (
                  <MythButton
                    variant="gold"
                    size="kid"
                    className="w-full flex-1"
                    icon={<ArrowRight className="h-5 w-5" />}
                    onClick={() => navigate(`/kid/middle-school/${nextDueLevelAfterCurrent.id}`)}
                  >
                    Next Due Activity
                  </MythButton>
                )}
                <MythButton
                  variant="cobalt"
                  size="portal"
                  className="w-full flex-1"
                  icon={<RotateCcw className="h-4 w-4" />}
                  onClick={resetModuleState}
                >
                  Replay
                </MythButton>
              </div>

              <button
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  navigate('/kid/middle-school');
                }}
                className="text-[13px] font-extrabold text-aegean-cobalt underline-offset-4 hover:underline"
              >
                Επιστροφή στην Ενότητα • Back to Middle School Hub
              </button>
            </section>
          ) : (
            /* ===================== ACTIVE GAME VIEW ===================== */
            <section className="mx-auto flex w-full max-w-2xl flex-col gap-4">
              {/* Progress Bar Row */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-aegean-border/70 bg-white px-4 py-2.5">
                <div className="flex items-center gap-2 text-[13px] font-black text-aegean-navy">
                  {activeGameKind === 'articles' && <BookOpen className="h-4 w-4 text-sky-600" />}
                  {activeGameKind === 'sentences' && <Puzzle className="h-4 w-4 text-amber-600" />}
                  {activeGameKind === 'dialogue' && (
                    <MessageCircle className="h-4 w-4 text-emerald-600" />
                  )}
                  <span>
                    {questionIdx + 1}/{totalQuestions}
                  </span>
                </div>

                <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-aegean-cobalt to-sky-400 transition-all duration-300"
                    style={{
                      width: `${Math.round(((questionIdx + 1) / Math.max(1, totalQuestions)) * 100)}%`,
                    }}
                  />
                </div>

                <span className="text-[12px] font-extrabold text-emerald-700">
                  ★ {correctFirstTry}
                </span>
              </div>

              {/* ---------- GAME 1: ARTICLES & GENDER ---------- */}
              {activeGameKind === 'articles' && currentArticleItem && (
                <div className="myth-panel-static flex flex-col gap-4 rounded-[26px] bg-white p-5 sm:p-6">
                  <div className="flex flex-col items-center text-center">
                    <span className="text-5xl sm:text-6xl" aria-hidden="true">
                      {currentArticleItem.emoji}
                    </span>

                    <div className="mt-3 flex items-baseline justify-center gap-2.5">
                      <span
                        className={`inline-flex min-w-[54px] items-center justify-center rounded-2xl border-2 border-dashed px-3 py-1 text-[28px] font-black sm:text-[32px] ${
                          articleStatus === 'correct'
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                            : 'border-aegean-cobalt/50 bg-sky-50 text-aegean-cobalt'
                        }`}
                      >
                        {articleStatus === 'correct' ? currentArticleItem.article : '___'}
                      </span>
                      <span className="text-[32px] font-black tracking-tight text-aegean-navy sm:text-[38px]">
                        {currentArticleItem.nounEl}
                      </span>
                    </div>

                    <p className="mt-1.5 text-[15px] font-extrabold text-aegean-navy-muted">
                      {currentArticleItem.wordEn}
                    </p>
                  </div>

                  {/* Ending-Rule Hint */}
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5">
                    <button
                      type="button"
                      onClick={() => setShowArticleHint((v) => !v)}
                      className="flex w-full items-center justify-between text-left text-[12px] font-black text-amber-900"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Lightbulb className="h-4 w-4 text-amber-600" />
                        <span>Κανόνας Κατάληξης • Ending Rule Hint</span>
                      </span>
                      <span className="text-[11px] font-bold text-amber-700">
                        {showArticleHint ? 'Hide' : 'Show'}
                      </span>
                    </button>
                    {showArticleHint && (
                      <div className="mt-1.5 text-[12.5px] font-bold leading-snug text-amber-950">
                        <div>{currentArticleItem.ruleHintEl}</div>
                        <div className="text-amber-800">{currentArticleItem.ruleHintEn}</div>
                      </div>
                    )}
                  </div>

                  {/* 3 Big Tactile Article Buttons */}
                  <div className="grid grid-cols-3 gap-3">
                    {ARTICLE_OPTIONS.map((opt) => {
                      const isSelected = selectedArticle === opt.article;
                      const isCorrectChoice =
                        articleStatus === 'correct' && opt.article === currentArticleItem.article;
                      const isWrongChoice = articleStatus === 'wrong' && isSelected;

                      return (
                        <button
                          key={opt.article}
                          type="button"
                          onClick={() => handlePickArticle(opt.article)}
                          className={`myth-tactile flex flex-col items-center justify-center rounded-[20px] border-2 px-2 py-4 transition ${
                            isCorrectChoice
                              ? 'border-emerald-500 bg-emerald-100 text-emerald-900'
                              : isWrongChoice
                                ? 'border-rose-400 bg-rose-100 text-rose-900'
                                : opt.colorClass
                          }`}
                        >
                          <span className="text-[32px] font-black leading-none">{opt.article}</span>
                          <span className="mt-1.5 text-[11.5px] font-extrabold">{opt.labelEn}</span>
                          <span className="text-[10.5px] font-bold opacity-80">
                            {opt.endingsHint}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Instant Bilingual Feedback */}
                  {articleStatus === 'wrong' && (
                    <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-[13px] font-extrabold text-amber-900">
                      Δοκίμασε ξανά! Κοίτα την κατάληξη της λέξης «{currentArticleItem.nounEl}». •
                      Try again! Look at the ending of {currentArticleItem.nounEl}.
                    </div>
                  )}

                  {articleStatus === 'correct' && (
                    <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4 text-center">
                      <div className="text-[15px] font-black text-emerald-900">
                        Σωστά! «{currentArticleItem.article} {currentArticleItem.nounEl}» ={' '}
                        {currentArticleItem.wordEn} ✓
                      </div>
                      <MythButton
                        variant="olive"
                        size="kid"
                        className="w-full sm:w-auto"
                        icon={<ArrowRight className="h-5 w-5" />}
                        onClick={() => advanceQuestion(correctFirstTry)}
                      >
                        {questionIdx + 1 >= totalQuestions
                          ? 'Ολοκλήρωση • Finish'
                          : 'Επόμενο • Next'}
                      </MythButton>
                    </div>
                  )}
                </div>
              )}

              {/* ---------- GAME 2: SENTENCE BUILDER ---------- */}
              {activeGameKind === 'sentences' && currentSentenceItem && (
                <div className="myth-panel-static flex flex-col gap-4 rounded-[26px] bg-white p-5 sm:p-6">
                  <div className="flex items-center gap-3 rounded-2xl bg-sky-50/90 p-3.5">
                    <span className="text-4xl" aria-hidden="true">
                      {currentSentenceItem.emoji}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-black uppercase tracking-wider text-aegean-cobalt">
                        Build this sentence in Greek
                      </div>
                      <div className="text-[18px] font-black text-aegean-navy sm:text-[20px]">
                        {currentSentenceItem.english}
                      </div>
                    </div>
                  </div>

                  {/* Grammar Tip */}
                  <div className="flex items-start gap-2 rounded-xl bg-amber-50/80 px-3 py-2 text-[12px] font-bold text-amber-900">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>{currentSentenceItem.grammarTipEn}</span>
                  </div>

                  {/* Answer Drop Area */}
                  <div
                    className={`min-h-[76px] rounded-2xl border-2 border-dashed p-3 transition ${
                      sentenceStatus === 'correct'
                        ? 'border-emerald-400 bg-emerald-50/70'
                        : sentenceStatus === 'wrong'
                          ? 'border-rose-300 bg-rose-50/60'
                          : 'border-aegean-border bg-aegean-surface/60'
                    }`}
                  >
                    {placedTileIds.length === 0 ? (
                      <div className="flex h-[50px] items-center justify-center text-[13px] font-bold text-aegean-navy-muted">
                        Πάτησε τις λέξεις με τη σωστή σειρά • Tap word tiles below in order
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {placedTileIds.map((tileId) => {
                          const tile = shuffledSentenceTiles.find((t) => t.tileId === tileId);
                          if (!tile) return null;
                          return (
                            <button
                              key={tile.tileId}
                              type="button"
                              onClick={() => handleRemoveTile(tile.tileId)}
                              className="myth-tactile rounded-xl border-2 border-aegean-cobalt bg-aegean-cobalt px-3.5 py-2 text-[16px] font-black text-white"
                            >
                              {tile.token}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Shuffled Word Tiles */}
                  <div className="flex flex-wrap justify-center gap-2.5">
                    {shuffledSentenceTiles.map((tile) => {
                      const isUsed = placedTileIds.includes(tile.tileId);
                      return (
                        <button
                          key={tile.tileId}
                          type="button"
                          disabled={isUsed || sentenceStatus === 'correct'}
                          onClick={() => handleAddTile(tile.tileId)}
                          className={`rounded-xl border-2 px-4 py-2.5 text-[16px] font-black transition ${
                            isUsed
                              ? 'border-slate-200 bg-slate-100 text-slate-300'
                              : 'myth-tactile myth-btn-white border-aegean-border text-aegean-navy hover:border-aegean-cobalt'
                          }`}
                        >
                          {tile.token}
                        </button>
                      );
                    })}
                  </div>

                  {/* Action Controls: Undo, Clear, Check */}
                  {sentenceStatus !== 'correct' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <MythButton
                          variant="white"
                          size="sm"
                          disabled={placedTileIds.length === 0}
                          icon={<Undo2 className="h-4 w-4" />}
                          onClick={handleUndoTile}
                        >
                          Undo
                        </MythButton>
                        <MythButton
                          variant="white"
                          size="sm"
                          disabled={placedTileIds.length === 0}
                          icon={<RotateCcw className="h-4 w-4" />}
                          onClick={handleClearTiles}
                        >
                          Clear
                        </MythButton>
                      </div>

                      <MythButton
                        variant="cobalt"
                        size="portal"
                        disabled={placedTileIds.length !== currentSentenceItem.tokensEl.length}
                        icon={<Check className="h-4 w-4" />}
                        onClick={handleCheckSentence}
                      >
                        Έλεγχος • Check
                      </MythButton>
                    </div>
                  )}

                  {sentenceStatus === 'wrong' && (
                    <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-[13px] font-extrabold text-amber-900">
                      Σχεδόν! Έλεγξε τη σειρά των λέξεων και δοκίμασε ξανά. • Almost! Check the
                      word order and try again.
                    </div>
                  )}

                  {sentenceStatus === 'correct' && (
                    <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4 text-center">
                      <div className="text-[16px] font-black text-emerald-900">
                        Τέλεια! «{currentSentenceItem.tokensEl.join(' ')}» ✓
                      </div>
                      <MythButton
                        variant="olive"
                        size="kid"
                        className="w-full sm:w-auto"
                        icon={<ArrowRight className="h-5 w-5" />}
                        onClick={() => advanceQuestion(correctFirstTry)}
                      >
                        {questionIdx + 1 >= totalQuestions
                          ? 'Ολοκλήρωση • Finish'
                          : 'Επόμενη Πρόταση • Next'}
                      </MythButton>
                    </div>
                  )}
                </div>
              )}

              {/* ---------- GAME 3: MINI DIALOGUES ---------- */}
              {activeGameKind === 'dialogue' && currentDialogueItem && (
                <div className="myth-panel-static flex flex-col gap-4 rounded-[26px] bg-white p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <MythBadge tone="cobalt">
                      {currentDialogueItem.scenarioEl} • {currentDialogueItem.scenarioEn}
                    </MythBadge>
                  </div>

                  {/* Illustrated Speaker Bubble */}
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-sky-200 bg-sky-50 text-2xl">
                      🦉
                    </div>
                    <div className="relative flex-1 rounded-2xl rounded-tl-sm border-2 border-sky-200 bg-sky-50/90 p-4">
                      <div className="text-[18px] font-black leading-snug text-aegean-navy sm:text-[20px]">
                        «{currentDialogueItem.speakerPromptEl}»
                      </div>
                      <div className="mt-1 text-[13px] font-bold text-aegean-navy-muted">
                        {currentDialogueItem.speakerPromptEn}
                      </div>
                    </div>
                  </div>

                  <div className="text-[12px] font-black uppercase tracking-wider text-aegean-cobalt">
                    Διάλεξε τη σωστή απάντηση • Choose the natural Greek reply:
                  </div>

                  {/* 3 Reply Choices */}
                  <div className="flex flex-col gap-2.5">
                    {currentDialogueItem.options.map((opt, idx) => {
                      const isPicked = selectedDialogueIdx === idx;
                      const isCorrectPicked = dialogueStatus === 'correct' && opt.correct;
                      const isWrongPicked = dialogueStatus === 'wrong' && isPicked && !opt.correct;

                      return (
                        <button
                          key={opt.textEl}
                          type="button"
                          onClick={() => handlePickDialogueOption(idx)}
                          className={`myth-tactile flex items-center justify-between gap-3 rounded-2xl border-2 p-3.5 text-left transition ${
                            isCorrectPicked
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                              : isWrongPicked
                                ? 'border-rose-400 bg-rose-50 text-rose-950'
                                : 'border-aegean-border bg-white text-aegean-navy hover:border-aegean-cobalt hover:bg-sky-50/40'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[15.5px] font-black leading-snug">
                              {opt.textEl}
                            </div>
                            <div className="mt-0.5 text-[12px] font-bold opacity-75">
                              {opt.textEn}
                            </div>
                          </div>
                          {isCorrectPicked && (
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                              <Check className="h-4 w-4" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {dialogueStatus === 'wrong' && (
                    <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-[13px] font-extrabold text-amber-900">
                      Όχι ακριβώς! Διάβασε ξανά την ερώτηση και διάλεξε άλλη απάντηση. • Not quite!
                      Re-read the question and try another reply.
                    </div>
                  )}

                  {dialogueStatus === 'correct' && (
                    <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4 text-center">
                      <div className="text-[14.5px] font-black text-emerald-900">
                        Μπράβο! • Great reply! ✓
                      </div>
                      <p className="text-[12.5px] font-bold text-emerald-800">
                        {currentDialogueItem.explanationEn}
                      </p>
                      <MythButton
                        variant="olive"
                        size="kid"
                        className="w-full sm:w-auto"
                        icon={<ArrowRight className="h-5 w-5" />}
                        onClick={() => advanceQuestion(correctFirstTry)}
                      >
                        {questionIdx + 1 >= totalQuestions
                          ? 'Ολοκλήρωση • Finish'
                          : 'Επόμενος Διάλογος • Next'}
                      </MythButton>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
