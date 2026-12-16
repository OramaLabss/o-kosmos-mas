import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Lock,
  Mic,
  Play,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MythBadge, MythButton } from '../../components/ui/MythPrimitives';
import {
  GREEK_ALPHABET_CURRICULUM,
  getGreekLetterById,
  type AlphabetWordCard,
  type GreekLetterCurriculum,
} from '../../core/greekAlphabetCurriculum';
import {
  getDueNextAssignments,
  isReleaseCurrentlyActive,
  type DueAssignment,
} from '../../core/levelRelease';
import { trackChildLearningEvent } from '../../services/analyticsTracker';
import { playGreekAudio, playTactileSfx, stopGreekAudio } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { LetterDrawingCanvas } from './LetterDrawingCanvas';

type HomeworkStage = 1 | 2 | 3 | 4 | 5 | 'complete';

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

function stripGreekAccents(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Deterministic Fisher-Yates shuffle seeded by an integer so cards appear in a natural
 * mixed order without ever jumping between renders.
 */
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

function buildLowercaseChoices(letter: GreekLetterCurriculum): string[] {
  const pool = GREEK_ALPHABET_CURRICULUM.filter((l) => l.id !== letter.id);
  const idx1 = (letter.index * 5 + 3) % pool.length;
  let idx2 = (letter.index * 11 + 7) % pool.length;
  if (idx2 === idx1) idx2 = (idx2 + 1) % pool.length;
  return deterministicShuffle([letter.lower, pool[idx1].lower, pool[idx2].lower], letter.index * 17 + 9);
}

interface HuntWordItem extends AlphabetWordCard {
  isTarget: boolean;
}

export function AlphabetHomeworkScreen() {
  const { letterId } = useParams<{ letterId?: string }>();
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
      category: 'alphabet',
    });
  }, [isSchoolLinked, classroom, completedLevelIds]);

  const dueMap = useMemo(() => {
    const map = new Map<string, DueAssignment>();
    for (const item of dueAssignments) {
      map.set(item.level.id, item);
    }
    return map;
  }, [dueAssignments]);

  const activeLetter = useMemo(
    () => (letterId ? getGreekLetterById(letterId) ?? null : null),
    [letterId],
  );

  // Audio playback ref for `/audio/el/letters/alpha-XX.mp3` (strictly zero speechSynthesis)
  const letterAudioRef = useRef<HTMLAudioElement | null>(null);

  const stopLetterAudio = useCallback(() => {
    if (letterAudioRef.current) {
      letterAudioRef.current.pause();
      letterAudioRef.current.currentTime = 0;
      letterAudioRef.current = null;
    }
  }, []);

  const playLetterAudio = useCallback(
    (audioPath: string) => {
      if (usePlatformStore.getState().soundMuted) return;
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

  // === 5-Stage Letter Homework State ===
  const [stage, setStage] = useState<HomeworkStage>(1);
  const [tilePulse, setTilePulse] = useState(false);

  // Stages 2 & 3: Tracing / Freehand reps (0..3)
  const [guidedReps, setGuidedReps] = useState(0);
  const [freehandReps, setFreehandReps] = useState(0);

  // Stage 4: Sound & Picture Hunt + Say It Aloud
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [activeSpeakWord, setActiveSpeakWord] = useState<AlphabetWordCard | null>(null);
  const [wiggleWord, setWiggleWord] = useState<string | null>(null);
  const [huntHint, setHuntHint] = useState<{ el: string; en: string } | null>(null);

  // Stage 5: Letter Detective (3 words + lowercase match)
  const [spotWordIdx, setSpotWordIdx] = useState(0);
  const [tappedSpotIndices, setTappedSpotIndices] = useState<number[]>([]);
  const [wrongSpotIndex, setWrongSpotIndex] = useState<number | null>(null);
  const [spotHint, setSpotHint] = useState<string | null>(null);
  const [inLowercaseStep, setInLowercaseStep] = useState(false);
  const [wrongLowercase, setWrongLowercase] = useState<string | null>(null);

  const completionRecordedRef = useRef(false);
  const stageTimerRef = useRef<number | null>(null);

  // Reset stage state whenever activeLetter changes
  useEffect(() => {
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
      stageTimerRef.current = null;
    }
    setStage(1);
    setTilePulse(false);
    setGuidedReps(0);
    setFreehandReps(0);
    setFoundWords([]);
    setActiveSpeakWord(null);
    setWiggleWord(null);
    setHuntHint(null);
    setSpotWordIdx(0);
    setTappedSpotIndices([]);
    setWrongSpotIndex(null);
    setSpotHint(null);
    setInLowercaseStep(false);
    setWrongLowercase(null);
    completionRecordedRef.current = false;

    if (activeLetter) {
      playLetterAudio(activeLetter.audioPath);
    }
  }, [activeLetter, playLetterAudio]);

  useEffect(() => {
    return () => {
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
      }
    };
  }, []);

  const huntCards = useMemo<HuntWordItem[]>(() => {
    if (!activeLetter) return [];
    const combined: HuntWordItem[] = [
      ...activeLetter.targetWords.map((w) => ({ ...w, isTarget: true })),
      ...activeLetter.distractorWords.map((w) => ({ ...w, isTarget: false })),
    ];
    return deterministicShuffle(combined, activeLetter.index * 31 + 13);
  }, [activeLetter]);

  const lowercaseChoices = useMemo(
    () => (activeLetter ? buildLowercaseChoices(activeLetter) : []),
    [activeLetter],
  );

  // Compute next uncompleted due/sequential letter (for Completion card & Hub pinned card)
  const pinnedDueLetters = useMemo(() => {
    if (isSchoolLinked) {
      const uncompletedLatest = dueAssignments.filter((a) => !a.isCompleted && a.isLatestRelease);
      if (uncompletedLatest.length > 0) return uncompletedLatest;
      const uncompletedAny = dueAssignments.filter((a) => !a.isCompleted);
      if (uncompletedAny.length > 0) return uncompletedAny.slice(0, 2);
      return dueAssignments.filter((a) => a.isLatestRelease).slice(0, 2);
    }
    return [];
  }, [isSchoolLinked, dueAssignments]);

  const nextFamilyLetter = useMemo(() => {
    const firstUncompleted = GREEK_ALPHABET_CURRICULUM.find((l) => !completedLevelIds.has(l.id));
    return firstUncompleted ?? GREEK_ALPHABET_CURRICULUM[0];
  }, [completedLevelIds]);

  const nextDueLetterAfterCurrent = useMemo<GreekLetterCurriculum | null>(() => {
    if (!activeLetter) return null;
    if (isSchoolLinked) {
      const nextDue = dueAssignments.find(
        (a) => a.level.id !== activeLetter.id && !a.isCompleted,
      );
      return nextDue ? getGreekLetterById(nextDue.level.id) ?? null : null;
    }
    const nextSeq = GREEK_ALPHABET_CURRICULUM.find(
      (l) => l.index > activeLetter.index && !completedLevelIds.has(l.id),
    );
    return nextSeq ?? null;
  }, [activeLetter, isSchoolLinked, dueAssignments, completedLevelIds]);

  const finishLetterHomework = useCallback(
    (letter: GreekLetterCurriculum) => {
      if (!completionRecordedRef.current) {
        completionRecordedRef.current = true;
        if (activeChild) {
          completeLevel(activeChild.id, letter.id, 3);
        }
        trackChildLearningEvent({
          childId: activeChild?.id,
          classroomId: activeChild?.classroomId,
          eventType: 'island_step',
          targetId: letter.id,
          metadata: { stage: 'alphabet_complete' },
        });
      }
      playTactileSfx('sparkle');
      playLetterAudio(letter.audioPath);
      setStage('complete');
    },
    [activeChild, completeLevel, playLetterAudio],
  );

  // Stage 4 handlers
  const handleTapHuntCard = (card: HuntWordItem) => {
    if (!activeLetter || activeSpeakWord) return;
    if (foundWords.includes(card.wordEl)) {
      playWordAudio(card, activeLetter.audioPath);
      return;
    }

    if (card.isTarget) {
      playTactileSfx('sparkle');
      setHuntHint(null);
      setActiveSpeakWord(card);
      playWordAudio(card, activeLetter.audioPath);
    } else {
      playTactileSfx('pop');
      setWiggleWord(card.wordEl);
      setHuntHint({
        el: `Δεν αρχίζει από ${activeLetter.upper}!`,
        en: `${card.wordEn} doesn't start with ${activeLetter.upper}!`,
      });
      window.setTimeout(() => {
        setWiggleWord((curr) => (curr === card.wordEl ? null : curr));
      }, 450);
    }
  };

  const handleConfirmSpokenWord = () => {
    if (!activeLetter || !activeSpeakWord) return;
    playTactileSfx('sparkle');
    const nextFound = foundWords.includes(activeSpeakWord.wordEl)
      ? foundWords
      : [...foundWords, activeSpeakWord.wordEl];
    setFoundWords(nextFound);
    setActiveSpeakWord(null);
    setHuntHint(null);

    if (nextFound.length >= activeLetter.targetWords.length) {
      stageTimerRef.current = window.setTimeout(() => {
        setStage(5);
      }, 550);
    }
  };

  // Stage 5 handlers
  const currentSpotWord = activeLetter ? activeLetter.spotInWords[spotWordIdx] ?? null : null;

  const handleTapSpotTile = (char: string, tileIndex: number) => {
    if (!activeLetter || !currentSpotWord || inLowercaseStep) return;
    if (tappedSpotIndices.includes(tileIndex)) return;

    const normalized = stripGreekAccents(char).toUpperCase();
    if (normalized === activeLetter.upper) {
      playTactileSfx('sparkle');
      setSpotHint(null);
      const nextTapped = [...tappedSpotIndices, tileIndex];
      setTappedSpotIndices(nextTapped);

      // Check if every matching letter in this word has been tapped
      const chars = Array.from(currentSpotWord.wordEl);
      const allMatchingIndices = chars
        .map((c, i) => (stripGreekAccents(c).toUpperCase() === activeLetter.upper ? i : -1))
        .filter((i) => i >= 0);

      const allFound = allMatchingIndices.every((i) => nextTapped.includes(i));
      if (allFound) {
        stageTimerRef.current = window.setTimeout(() => {
          if (spotWordIdx + 1 < activeLetter.spotInWords.length) {
            setSpotWordIdx((i) => i + 1);
            setTappedSpotIndices([]);
            setSpotHint(null);
          } else {
            setInLowercaseStep(true);
            setSpotHint(null);
          }
        }, 650);
      }
    } else {
      playTactileSfx('pop');
      setWrongSpotIndex(tileIndex);
      setSpotHint(`Ψάχνουμε το ${activeLetter.upper}! • Find the letter ${activeLetter.upper}!`);
      window.setTimeout(() => {
        setWrongSpotIndex((curr) => (curr === tileIndex ? null : curr));
      }, 420);
    }
  };

  const handlePickLowercase = (choice: string) => {
    if (!activeLetter) return;
    if (choice === activeLetter.lower) {
      finishLetterHomework(activeLetter);
    } else {
      playTactileSfx('pop');
      setWrongLowercase(choice);
      window.setTimeout(() => {
        setWrongLowercase((curr) => (curr === choice ? null : curr));
      }, 420);
    }
  };

  const numericStage = stage === 'complete' ? 5 : stage;
  const childName = activeChild?.displayName || 'Μικρέ Ήρωα';

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-gradient-to-b from-[#E6F4FE] via-[#F4F9FF] to-[#FFFDF6]">
      {/* Compact single-row top header */}
      <header className="z-20 flex h-[56px] shrink-0 items-center justify-between gap-2 border-b-2 border-aegean-border/80 bg-cycladic-white/95 px-3 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              stopLetterAudio();
              stopGreekAudio();
              if (activeLetter) {
                navigate('/kid/alphabet');
              } else {
                navigate('/kid');
              }
            }}
            aria-label={activeLetter ? 'Back to Alphabet Hub' : 'Back to Village'}
            className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          {activeLetter ? (
            <div className="flex min-w-0 items-center gap-1.5 rounded-xl border-2 border-olympus-gold-border/50 bg-olympus-cream px-2.5 py-1">
              <span className="text-[17px] font-black leading-none text-aegean-navy">
                {activeLetter.upper} {activeLetter.lower}
              </span>
              <span className="hidden truncate text-[12px] font-extrabold text-aegean-navy-muted sm:inline">
                • {activeLetter.nameEl}
              </span>
            </div>
          ) : (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[15px] font-black text-aegean-navy">
                Αλφάβητο
              </div>
              <div className="truncate text-[11px] font-extrabold text-aegean-cobalt">
                Greek Alphabet
              </div>
            </div>
          )}
        </div>

        {/* Center 5-stage progress dots (only in letter homework flow) */}
        {activeLetter ? (
          <div
            className="flex items-center gap-1.5"
            aria-label={`Stage ${numericStage} of 5`}
          >
            {[1, 2, 3, 4, 5].map((s) => {
              const isCurrent = stage === s;
              const isPast = stage === 'complete' || (typeof stage === 'number' && s < stage);
              return (
                <span
                  key={s}
                  className={`h-2.5 rounded-full transition-all ${
                    isCurrent
                      ? 'w-6 bg-aegean-cobalt'
                      : isPast
                        ? 'w-2.5 bg-emerald-500'
                        : 'w-2.5 bg-aegean-border'
                  }`}
                />
              );
            })}
          </div>
        ) : null}

        {/* Right: Sound toggle + Star balance */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              toggleSoundMuted();
              if (!soundMuted) {
                stopLetterAudio();
                stopGreekAudio();
              }
            }}
            aria-label={soundMuted ? 'Unmute audio' : 'Mute audio'}
            className="myth-tactile myth-btn-white flex h-9 w-9 items-center justify-center rounded-xl"
          >
            {soundMuted ? (
              <VolumeX className="h-4 w-4 text-aegean-navy-muted" />
            ) : (
              <Volume2 className="h-4 w-4 text-aegean-cobalt" />
            )}
          </button>

          <div className="inline-flex items-center gap-1 rounded-full border-2 border-olympus-gold-border bg-olympus-cream px-2.5 py-1 text-[13px] font-black text-aegean-navy">
            <Star className="h-3.5 w-3.5 fill-olympus-gold text-olympus-gold-border" />
            <span>{activeChild?.starBalance ?? 0}</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto px-3 py-3 sm:px-5 sm:py-4">
        {!activeLetter ? (
          /* ===================== HUB VIEW (/kid/alphabet) ===================== */
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-3.5 pb-6">
            {/* Pinned "Εργασία Εβδομάδας • Due Next" card */}
            {isSchoolLinked ? (
              <section className="rounded-[24px] border-[3px] border-olympus-gold-border bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#FDE68A]/55 p-4 shadow-[0_6px_0_#D97706]">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-aegean-navy px-2.5 py-0.5 text-[11px] font-black text-olympus-gold">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Εργασία Εβδομάδας • Due Next</span>
                    </div>
                    <h1 className="mt-1.5 text-[18px] font-black text-aegean-navy sm:text-[20px]">
                      {pinnedDueLetters.length > 0
                        ? pinnedDueLetters.every((d) => d.isCompleted)
                          ? 'Μπράβο! Ολοκλήρωσες τα γράμματα της εβδομάδας!'
                          : 'Τα γράμματα που έχεις αυτή την εβδομάδα!'
                        : 'Περιμένουμε τα επόμενα γράμματα από τον δάσκαλο!'}
                    </h1>
                  </div>
                  {pinnedDueLetters[0]?.dueAt ? (
                    <MythBadge tone="cobalt" className="text-[11.5px]">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>
                        Μέχρι {formatShortDateEl(pinnedDueLetters[0].dueAt)} • Due{' '}
                        {formatShortDateEn(pinnedDueLetters[0].dueAt)}
                      </span>
                    </MythBadge>
                  ) : null}
                </div>

                {pinnedDueLetters.length > 0 ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      {pinnedDueLetters.map((item) => {
                        const curr = getGreekLetterById(item.level.id);
                        if (!curr) return null;
                        return (
                          <button
                            key={curr.id}
                            type="button"
                            onClick={() => {
                              playTactileSfx('pop');
                              navigate(`/kid/alphabet/${curr.id}`);
                            }}
                            className={`myth-tactile flex items-center gap-2 rounded-2xl border-2 px-3 py-2 text-left ${
                              item.isCompleted
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                                : 'border-aegean-cobalt bg-cycladic-white text-aegean-navy shadow-[0_3px_0_#9BC1EE]'
                            }`}
                          >
                            <span className="text-[22px] font-black leading-none">
                              {curr.upper} {curr.lower}
                            </span>
                            <span className="text-[12px] font-extrabold text-aegean-navy-muted">
                              {curr.nameEl}
                            </span>
                            {item.isCompleted ? (
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                                <Check className="h-3.5 w-3.5" />
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>

                    <MythButton
                      variant="cobalt"
                      size="portal"
                      icon={<Play className="h-4 w-4 fill-current" />}
                      onClick={() => {
                        const target =
                          pinnedDueLetters.find((d) => !d.isCompleted) ?? pinnedDueLetters[0];
                        if (target) {
                          navigate(`/kid/alphabet/${target.level.id}`);
                        }
                      }}
                    >
                      Πάμε! • Start
                    </MythButton>
                  </div>
                ) : (
                  <p className="mt-2 text-[13px] font-bold text-aegean-navy-muted">
                    Ask your teacher to release this week’s letters in the Teacher Portal.
                  </p>
                )}
              </section>
            ) : (
              /* Family Self-Paced Mode pinned card */
              <section className="rounded-[24px] border-[3px] border-olympus-gold-border bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#FDE68A]/55 p-4 shadow-[0_6px_0_#D97706]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-cycladic-white text-[26px] font-black text-aegean-navy shadow-sm">
                      {nextFamilyLetter.upper}
                      {nextFamilyLetter.lower}
                    </div>
                    <div>
                      <div className="inline-flex items-center gap-1 rounded-full bg-aegean-navy px-2.5 py-0.5 text-[11px] font-black text-olympus-gold">
                        <Sparkles className="h-3 w-3" />
                        <span>Εργασία Εβδομάδας • Due Next</span>
                      </div>
                      <h1 className="mt-1 text-[17px] font-black text-aegean-navy sm:text-[19px]">
                        {nextFamilyLetter.nameEl} • {nextFamilyLetter.nameEn}
                      </h1>
                      <p className="text-[12px] font-bold text-aegean-navy-muted">
                        {completedLevelIds.size}/24 γράμματα • Family Self-Paced Mode
                      </p>
                    </div>
                  </div>
                  <MythButton
                    variant="cobalt"
                    size="portal"
                    icon={<Play className="h-4 w-4 fill-current" />}
                    onClick={() => navigate(`/kid/alphabet/${nextFamilyLetter.id}`)}
                  >
                    Πάμε! • Start
                  </MythButton>
                </div>
              </section>
            )}

            {/* 24 Greek Letters Responsive Grid */}
            <section>
              <div className="mb-2 flex items-center justify-between px-0.5">
                <h2 className="text-[14px] font-black text-aegean-navy">
                  Όλα τα 24 Γράμματα • All 24 Letters
                </h2>
                <span className="text-[12px] font-extrabold text-aegean-navy-muted">
                  {
                    GREEK_ALPHABET_CURRICULUM.filter((l) => completedLevelIds.has(l.id)).length
                  }
                  /24 ✓
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
                {GREEK_ALPHABET_CURRICULUM.map((letter, idx) => {
                  const isCompleted = completedLevelIds.has(letter.id);
                  const release = classroom?.releases[letter.id];
                  const dueInfo = dueMap.get(letter.id);

                  let isUnlocked: boolean;
                  let isLatestDue = false;
                  let scheduledDateEl: string | null = null;

                  if (isSchoolLinked) {
                    isUnlocked = isReleaseCurrentlyActive(release);
                    isLatestDue = Boolean(dueInfo?.isLatestRelease && !isCompleted);
                    if (!isUnlocked && release?.status === 'scheduled' && release.releaseAt) {
                      scheduledDateEl = formatShortDateEl(release.releaseAt);
                    }
                  } else {
                    const prevDone =
                      idx === 0 || completedLevelIds.has(GREEK_ALPHABET_CURRICULUM[idx - 1].id);
                    isUnlocked = isCompleted || prevDone;
                    isLatestDue = !isCompleted && prevDone;
                  }

                  return (
                    <button
                      key={letter.id}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => {
                        if (!isUnlocked) {
                          playTactileSfx('lock');
                          return;
                        }
                        playTactileSfx('pop');
                        navigate(`/kid/alphabet/${letter.id}`);
                      }}
                      aria-label={`${letter.upper} ${letter.lower} ${letter.nameEn}${
                        isCompleted ? ' completed' : isUnlocked ? ' unlocked' : ' locked'
                      }`}
                      className={`relative flex min-h-[86px] flex-col items-center justify-center rounded-[18px] border-2 px-1.5 py-2 text-center transition-transform ${
                        !isUnlocked
                          ? 'cursor-not-allowed border-slate-200 bg-slate-100/80 text-slate-400'
                          : isLatestDue
                            ? 'myth-tactile border-olympus-gold-border bg-olympus-cream text-aegean-navy shadow-[0_4px_0_#D97706] ring-2 ring-olympus-gold/70'
                            : isCompleted
                              ? 'myth-tactile border-emerald-400 bg-emerald-50/90 text-aegean-navy shadow-[0_4px_0_#10B981]'
                              : 'myth-tactile border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_4px_0_#9BC1EE]'
                      }`}
                    >
                      {/* Top badge */}
                      {isCompleted ? (
                        <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-white shadow-sm">
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </span>
                      ) : isLatestDue ? (
                        <span className="absolute -top-2 rounded-full border border-olympus-gold-border bg-olympus-gold px-1.5 py-0.5 text-[9.5px] font-black leading-none text-aegean-navy shadow-sm">
                          Νέο • Due
                        </span>
                      ) : !isUnlocked ? (
                        <span className="absolute right-1.5 top-1.5 text-slate-400">
                          <Lock className="h-3.5 w-3.5" />
                        </span>
                      ) : null}

                      <span className="text-[24px] font-black leading-none tracking-tight">
                        {letter.upper} {letter.lower}
                      </span>
                      <span className="mt-1 truncate text-[11px] font-extrabold opacity-80">
                        {letter.nameEl}
                      </span>

                      {!isUnlocked && scheduledDateEl ? (
                        <span className="mt-0.5 text-[9.5px] font-extrabold text-aegean-cobalt/80">
                          Ανοίγει {scheduledDateEl}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        ) : stage === 1 ? (
          /* ===================== STAGE 1: HEAR & DISCOVER ===================== */
          <div className="mx-auto flex h-full w-full max-w-md flex-col items-center justify-between gap-3 py-1">
            <div className="text-center">
              <MythBadge tone="cobalt" className="text-[11.5px]">
                Στάδιο 1/5 • Άκου & Γνώρισε
              </MythBadge>
            </div>

            {/* Big tappable letter tile */}
            <div className="flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playLetterAudio(activeLetter.audioPath);
                  setTilePulse(true);
                  window.setTimeout(() => setTilePulse(false), 550);
                }}
                aria-label={`Hear Greek letter ${activeLetter.nameEl}`}
                className={`myth-tactile flex h-36 w-36 flex-col items-center justify-center rounded-[30px] border-[3px] border-olympus-gold-border bg-gradient-to-b from-[#FFFDF6] to-[#FEF3C7] shadow-[0_7px_0_#D97706] transition-transform sm:h-44 sm:w-44 ${
                  tilePulse ? 'scale-105 ring-4 ring-olympus-gold' : ''
                }`}
              >
                <span className="text-[58px] font-black leading-none tracking-tight text-aegean-navy sm:text-[68px]">
                  {activeLetter.upper} {activeLetter.lower}
                </span>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-aegean-cobalt px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Άκου • Hear</span>
                </span>
              </button>

              <div className="text-center">
                <h1 className="text-[22px] font-black text-aegean-navy sm:text-[26px]">
                  {activeLetter.nameEl}{' '}
                  <span className="text-aegean-cobalt">• {activeLetter.nameEn}</span>
                </h1>
                <p className="text-[13px] font-bold text-aegean-navy-muted">
                  Sound: {activeLetter.phoneticHint}
                </p>
              </div>
            </div>

            {/* Hero example word card */}
            {activeLetter.targetWords[0] ? (
              <button
                type="button"
                onClick={() => playWordAudio(activeLetter.targetWords[0], activeLetter.audioPath)}
                className="myth-tactile flex w-full items-center justify-between gap-3 rounded-[22px] border-2 border-aegean-border bg-cycladic-white px-4 py-3 text-left shadow-[0_5px_0_#9BC1EE]"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-aegean-mist text-[30px]">
                    {activeLetter.targetWords[0].emoji}
                  </span>
                  <div>
                    <div className="text-[19px] font-black leading-tight text-aegean-navy">
                      <span className="text-aegean-cobalt">
                        {Array.from(activeLetter.targetWords[0].wordEl)[0]}
                      </span>
                      {Array.from(activeLetter.targetWords[0].wordEl).slice(1).join('')}
                    </div>
                    <div className="text-[13px] font-bold text-aegean-navy-muted">
                      {activeLetter.targetWords[0].wordEn}
                    </div>
                  </div>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-aegean-sky-soft text-aegean-cobalt">
                  <Volume2 className="h-5 w-5" />
                </span>
              </button>
            ) : null}

            {/* Primary CTA */}
            <MythButton
              variant="gold"
              size="kid"
              className="w-full"
              icon={<ArrowRight className="h-5 w-5" />}
              onClick={() => setStage(2)}
            >
              Ξεκινάμε! • Start Tracing
            </MythButton>
          </div>
        ) : stage === 2 ? (
          /* ===================== STAGE 2: GUIDED TRACING (0/3 → 3/3) ===================== */
          <div className="mx-auto flex w-full max-w-md flex-col items-center gap-2.5 pb-4">
            <div className="flex w-full items-center justify-between gap-2">
              <MythBadge tone="cobalt" className="text-[11.5px]">
                Στάδιο 2/5 • Γράψε με Οδηγό
              </MythBadge>
              <button
                type="button"
                onClick={() => playLetterAudio(activeLetter.audioPath)}
                className="myth-tactile inline-flex items-center gap-1 rounded-full border-2 border-aegean-border bg-cycladic-white px-2.5 py-1 text-[11.5px] font-extrabold text-aegean-cobalt"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>{activeLetter.nameEl}</span>
              </button>
            </div>

            <LetterDrawingCanvas
              letter={activeLetter}
              mode="guided"
              completedReps={guidedReps}
              requiredReps={3}
              onRepPassed={() => setGuidedReps((prev) => Math.min(3, prev + 1))}
            />

            {guidedReps >= 3 ? (
              <MythButton
                variant="olive"
                size="kid"
                className="mt-1 w-full max-w-[340px]"
                icon={<ArrowRight className="h-5 w-5" />}
                onClick={() => setStage(3)}
              >
                Συνέχεια χωρίς Οδηγό • Draw Freehand!
              </MythButton>
            ) : null}
          </div>
        ) : stage === 3 ? (
          /* ===================== STAGE 3: FREEHAND DRAWING (0/3 → 3/3) ===================== */
          <div className="mx-auto flex w-full max-w-md flex-col items-center gap-2.5 pb-4">
            <div className="flex w-full items-center justify-between gap-2">
              <MythBadge tone="gold" className="text-[11.5px]">
                Στάδιο 3/5 • Γράψε Μόνος σου
              </MythBadge>
              <button
                type="button"
                onClick={() => playLetterAudio(activeLetter.audioPath)}
                className="myth-tactile inline-flex items-center gap-1 rounded-full border-2 border-aegean-border bg-cycladic-white px-2.5 py-1 text-[11.5px] font-extrabold text-aegean-cobalt"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>{activeLetter.upper}</span>
              </button>
            </div>

            <LetterDrawingCanvas
              letter={activeLetter}
              mode="freehand"
              completedReps={freehandReps}
              requiredReps={3}
              onRepPassed={() => setFreehandReps((prev) => Math.min(3, prev + 1))}
            />

            {freehandReps >= 3 ? (
              <MythButton
                variant="gold"
                size="kid"
                className="mt-1 w-full max-w-[340px]"
                icon={<ArrowRight className="h-5 w-5" />}
                onClick={() => setStage(4)}
              >
                Βρες τις Λέξεις • Find the Words!
              </MythButton>
            ) : null}
          </div>
        ) : stage === 4 ? (
          /* ===================== STAGE 4: SOUND & PICTURE HUNT + SAY IT ALOUD ===================== */
          <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-3 pb-4">
            <div className="flex w-full items-center justify-between gap-2">
              <MythBadge tone="cobalt" className="text-[11.5px]">
                Στάδιο 4/5 • Βρες & Πες τις Λέξεις
              </MythBadge>
              <MythBadge tone="olive" className="text-[11.5px]">
                {foundWords.length}/3 ✓
              </MythBadge>
            </div>

            <div className="text-center">
              <h2 className="text-[17px] font-black text-aegean-navy sm:text-[19px]">
                Ποιες λέξεις αρχίζουν από{' '}
                <span className="inline-block rounded-lg bg-olympus-gold px-2 py-0.5 text-aegean-navy">
                  {activeLetter.upper}
                </span>
                ;
              </h2>
              <p className="text-[12px] font-bold text-aegean-navy-muted">
                Tap the 3 pictures that start with {activeLetter.upper} ({activeLetter.nameEn})
              </p>
            </div>

            {/* Friendly hint on distractor tap */}
            <div className="min-h-[28px] text-center">
              {huntHint ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-olympus-gold-border bg-olympus-cream px-3 py-1 text-[12px] font-extrabold text-aegean-navy">
                  {huntHint.el} • {huntHint.en}
                </span>
              ) : null}
            </div>

            {/* 6 visual picture/emoji cards */}
            <div className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-3">
              {huntCards.map((card) => {
                const isFound = foundWords.includes(card.wordEl);
                const isWiggling = wiggleWord === card.wordEl;
                return (
                  <button
                    key={card.wordEl}
                    type="button"
                    onClick={() => handleTapHuntCard(card)}
                    className={`myth-tactile relative flex flex-col items-center justify-center rounded-[20px] border-2 px-3 py-3 text-center transition-transform ${
                      isFound
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-[0_4px_0_#10B981]'
                        : isWiggling
                          ? 'scale-95 border-olympus-gold-border bg-olympus-cream shadow-[0_3px_0_#D97706]'
                          : 'border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_5px_0_#9BC1EE]'
                    }`}
                  >
                    {isFound ? (
                      <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white">
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      </span>
                    ) : null}
                    <span className="text-[36px] leading-none">{card.emoji}</span>
                    <span className="mt-1.5 text-[15px] font-black leading-tight">
                      {card.wordEl}
                    </span>
                    <span className="text-[11.5px] font-bold text-aegean-navy-muted">
                      {card.wordEn}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* "Listen & Say Aloud!" prompt card overlay */}
            {activeSpeakWord ? (
              <div
                className="fixed inset-0 z-40 flex items-center justify-center bg-aegean-navy/55 p-4 backdrop-blur-sm"
                role="dialog"
                aria-modal="true"
                aria-label="Listen and say the Greek word aloud"
              >
                <div className="flex w-full max-w-sm flex-col items-center gap-3.5 rounded-[28px] border-[3px] border-olympus-gold-border bg-cycladic-white p-5 text-center shadow-2xl">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-aegean-navy px-3 py-1 text-[12px] font-black text-olympus-gold">
                    <Mic className="h-3.5 w-3.5" />
                    <span>Άκου & Πες το δυνατά! • Listen & Say Aloud!</span>
                  </div>

                  <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-aegean-mist text-[48px]">
                    {activeSpeakWord.emoji}
                  </div>

                  {/* Word with highlighted initial letter */}
                  <div className="rounded-2xl bg-aegean-navy px-5 py-2.5 text-[28px] font-black tracking-wide text-cycladic-white">
                    <span className="text-olympus-gold">
                      {Array.from(activeSpeakWord.wordEl)[0]}
                    </span>
                    {Array.from(activeSpeakWord.wordEl).slice(1).join('')}
                  </div>

                  <p className="text-[14px] font-extrabold text-aegean-navy-muted">
                    {activeSpeakWord.wordEn}
                  </p>

                  <div className="flex w-full flex-col gap-2.5">
                    <MythButton
                      variant="white"
                      size="portal"
                      className="w-full"
                      icon={<Volume2 className="h-4 w-4 text-aegean-cobalt" />}
                      onClick={() => playWordAudio(activeSpeakWord, activeLetter.audioPath)}
                    >
                      Άκου ξανά • Replay Audio
                    </MythButton>
                    <MythButton
                      variant="olive"
                      size="kid"
                      className="w-full"
                      icon={<Check className="h-5 w-5" />}
                      onClick={handleConfirmSpokenWord}
                    >
                      Το είπα! • I said it!
                    </MythButton>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : stage === 5 ? (
          /* ===================== STAGE 5: LETTER DETECTIVE ===================== */
          <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 py-1">
            <div className="flex w-full items-center justify-between gap-2">
              <MythBadge tone="cobalt" className="text-[11.5px]">
                Στάδιο 5/5 • Ντετέκτιβ Γραμμάτων
              </MythBadge>
              <MythBadge tone="gold" className="text-[11.5px]">
                {inLowercaseStep ? 'Τελικό • Final!' : `${spotWordIdx + 1}/3`}
              </MythBadge>
            </div>

            {!inLowercaseStep && currentSpotWord ? (
              <>
                <div className="text-center">
                  <h2 className="text-[18px] font-black text-aegean-navy">
                    Πάτα όλα τα{' '}
                    <span className="inline-block rounded-lg bg-olympus-gold px-2 py-0.5">
                      {activeLetter.upper}
                    </span>{' '}
                    στη λέξη!
                  </h2>
                  <p className="text-[12.5px] font-bold text-aegean-navy-muted">
                    Tap every {activeLetter.upper} hiding inside this word
                  </p>
                </div>

                {/* Word clue card */}
                <div className="flex items-center gap-3 rounded-2xl border-2 border-aegean-border bg-cycladic-white px-5 py-3 shadow-sm">
                  <span className="text-[36px] leading-none">{currentSpotWord.emoji}</span>
                  <div className="text-left">
                    <div className="text-[15px] font-black text-aegean-navy">
                      {currentSpotWord.wordEn}
                    </div>
                    <div className="text-[11.5px] font-bold text-aegean-navy-muted">
                      Λέξη {spotWordIdx + 1} από 3
                    </div>
                  </div>
                </div>

                {/* Tactile letter tiles */}
                <div className="flex flex-wrap items-center justify-center gap-2 py-2">
                  {Array.from(currentSpotWord.wordEl).map((ch, idx) => {
                    const isFound = tappedSpotIndices.includes(idx);
                    const isWrong = wrongSpotIndex === idx;
                    return (
                      <button
                        key={`${currentSpotWord.wordEl}-${idx}`}
                        type="button"
                        onClick={() => handleTapSpotTile(ch, idx)}
                        className={`myth-tactile flex h-14 w-12 items-center justify-center rounded-2xl border-[2.5px] text-[26px] font-black transition-transform sm:h-16 sm:w-14 sm:text-[30px] ${
                          isFound
                            ? 'scale-105 border-emerald-500 bg-emerald-500 text-white shadow-[0_4px_0_#047857]'
                            : isWrong
                              ? 'scale-95 border-olympus-gold-border bg-olympus-cream text-aegean-navy'
                              : 'border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_5px_0_#9BC1EE]'
                        }`}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>

                <div className="min-h-[26px] text-center">
                  {spotHint ? (
                    <span className="rounded-full bg-olympus-cream px-3 py-1 text-[12px] font-extrabold text-aegean-navy">
                      {spotHint}
                    </span>
                  ) : null}
                </div>
              </>
            ) : (
              /* Final quick uppercase -> lowercase match */
              <div className="flex w-full flex-col items-center gap-4 py-2">
                <div className="text-center">
                  <h2 className="text-[19px] font-black text-aegean-navy">
                    Βρες το μικρό γράμμα!
                  </h2>
                  <p className="text-[12.5px] font-bold text-aegean-navy-muted">
                    Match the uppercase letter to its lowercase twin
                  </p>
                </div>

                <div className="flex h-28 w-28 items-center justify-center rounded-[26px] border-[3px] border-olympus-gold-border bg-olympus-cream text-[60px] font-black text-aegean-navy shadow-[0_6px_0_#D97706]">
                  {activeLetter.upper}
                </div>

                <div className="grid w-full max-w-[300px] grid-cols-3 gap-3">
                  {lowercaseChoices.map((choice) => {
                    const isWrong = wrongLowercase === choice;
                    return (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => handlePickLowercase(choice)}
                        className={`myth-tactile flex h-20 items-center justify-center rounded-[20px] border-[2.5px] text-[40px] font-black transition-transform ${
                          isWrong
                            ? 'scale-95 border-olympus-gold-border bg-olympus-cream text-aegean-navy-muted'
                            : 'border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_5px_0_#9BC1EE]'
                        }`}
                      >
                        {choice}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ===================== COMPLETION CELEBRATION CARD ===================== */
          <div className="mx-auto flex h-full w-full max-w-md flex-col items-center justify-center gap-4 py-4 text-center">
            <div className="flex flex-col items-center gap-3 rounded-[30px] border-[3px] border-olympus-gold-border bg-cycladic-white p-6 shadow-[0_8px_0_#D97706]">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-olympus-gold px-3.5 py-1 text-[14px] font-black text-aegean-navy">
                <Sparkles className="h-4 w-4" />
                <span>+3 ★ Αστέρια! • +3 Stars!</span>
              </div>

              <div className="flex h-24 w-24 items-center justify-center rounded-[26px] border-2 border-emerald-400 bg-emerald-50 text-[46px] font-black text-aegean-navy">
                {activeLetter.upper} {activeLetter.lower}
              </div>

              <h1 className="text-[22px] font-black leading-snug text-aegean-navy">
                Μπράβο, {childName}! Έμαθες το γράμμα {activeLetter.upper} {activeLetter.lower}!
              </h1>
              <p className="text-[13.5px] font-bold text-aegean-navy-muted">
                Amazing work! You mastered {activeLetter.nameEl} ({activeLetter.nameEn})!
              </p>

              <div className="mt-2 flex w-full flex-col gap-2.5">
                {nextDueLetterAfterCurrent ? (
                  <MythButton
                    variant="gold"
                    size="kid"
                    className="w-full"
                    icon={<ArrowRight className="h-5 w-5" />}
                    onClick={() => navigate(`/kid/alphabet/${nextDueLetterAfterCurrent.id}`)}
                  >
                    Επόμενο: {nextDueLetterAfterCurrent.upper} {nextDueLetterAfterCurrent.lower} • Play Next
                  </MythButton>
                ) : null}

                <MythButton
                  variant={nextDueLetterAfterCurrent ? 'white' : 'cobalt'}
                  size="portal"
                  className="w-full"
                  onClick={() => navigate('/kid/alphabet')}
                >
                  Πίσω στο Αλφάβητο • Back to Alphabet Hub
                </MythButton>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
