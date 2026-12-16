import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FileText,
  GraduationCap,
  Layers,
  Lock,
  RotateCcw,
  Sparkles,
  Star,
  Table2,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  GCSE_ALL_LEVEL_IDS,
  GCSE_DIFFICULTY_META,
  GCSE_DIFFICULTY_ORDER,
  GCSE_EXAM_TASKS,
  GCSE_PRONOUNS,
  GCSE_THEMES,
  GCSE_VERBS,
  GCSE_VERB_TENSES,
  GCSE_VOCABULARY,
  estimateGcseBand,
  getGcseExamPackByLevelId,
  getGcseThemeByLevelId,
  getGcseVerbTenseByLevelId,
  getGcseVocabForTheme,
  type GcseDifficulty,
  type GcseExamLevelPack,
  type GcsePronoun,
  type GcseTheme,
  type GcseVerbEntry,
  type GcseVerbTenseMeta,
  type GcseVocabItem,
  type ReadingVerdict,
} from '../../core/gcseCurriculum';
import {
  getDueNextAssignments,
  isReleaseCurrentlyActive,
  type DueAssignment,
} from '../../core/levelRelease';
import type { HomeworkCategory } from '../../core/types';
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
  for (let i = arr.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function scoreToStars(pct: number): 1 | 2 | 3 {
  if (pct >= 85) return 3;
  if (pct >= 60) return 2;
  return 1;
}

interface ModuleCompletionPayload {
  levelId: string;
  correctCount: number;
  totalCount: number;
  gameMode: string;
  isHigher?: boolean;
}

// =========================================================================
// GAME 1: EDEXCEL VOCABULARY TRAINER (gcse-theme-1 .. gcse-theme-5)
// =========================================================================

interface VocabQuestion {
  item: GcseVocabItem;
  direction: 'el-to-en' | 'en-to-el';
  prompt: string;
  correctAnswer: string;
  options: string[];
}

function buildVocabQuestions(
  items: GcseVocabItem[],
  themeSeed: number,
): VocabQuestion[] {
  const ordered = deterministicShuffle(items, themeSeed + items.length * 13);
  return ordered.map((item, idx) => {
    const direction: 'el-to-en' | 'en-to-el' = idx % 2 === 0 ? 'el-to-en' : 'en-to-el';
    const pool = GCSE_VOCABULARY.filter(
      (candidate) => candidate.id !== item.id && candidate.themeId === item.themeId,
    );
    const distractors = deterministicShuffle(pool, themeSeed + idx * 31 + 7)
      .slice(0, 3)
      .map((d) => (direction === 'el-to-en' ? d.english : d.greek));

    const correctAnswer = direction === 'el-to-en' ? item.english : item.greek;
    const options = deterministicShuffle([correctAnswer, ...distractors], themeSeed + idx * 53 + 11);

    return {
      item,
      direction,
      prompt: direction === 'el-to-en' ? item.greek : item.english,
      correctAnswer,
      options,
    };
  });
}

function VocabTrainerModule({
  theme,
  onComplete,
}: {
  theme: GcseTheme;
  onComplete: (payload: ModuleCompletionPayload) => void;
}) {
  const [difficultyFilter, setDifficultyFilter] = useState<GcseDifficulty | 'all'>('all');
  const [studyMode, setStudyMode] = useState<'quiz' | 'flashcards'>('quiz');
  const [runSeed, setRunSeed] = useState<number>(() => hashString(theme.levelId));

  // Quiz state
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  // Flashcards state
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const filteredItems = useMemo(
    () => getGcseVocabForTheme(theme.levelId, difficultyFilter),
    [theme.levelId, difficultyFilter],
  );

  const questions = useMemo(
    () => buildVocabQuestions(filteredItems, runSeed),
    [filteredItems, runSeed],
  );

  const resetProgress = useCallback((nextFilter?: GcseDifficulty | 'all') => {
    if (nextFilter !== undefined) {
      setDifficultyFilter(nextFilter);
    }
    setQuestionIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setCardIndex(0);
    setFlipped(false);
    setRunSeed((prev) => prev + 17);
  }, []);

  const currentQ = questions[questionIndex];
  const currentCard = filteredItems[cardIndex] ?? filteredItems[0];

  const handleSelectOption = (opt: string) => {
    if (selectedOption !== null || !currentQ) return;
    setSelectedOption(opt);
    const isRight = opt === currentQ.correctAnswer;
    playTactileSfx(isRight ? 'sparkle' : 'owl');
    if (isRight) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNextQuestion = () => {
    if (!currentQ) return;
    const nextIdx = questionIndex + 1;
    if (nextIdx >= questions.length) {
      onComplete({
        levelId: theme.levelId,
        correctCount,
        totalCount: questions.length,
        gameMode: `vocab_quiz_${difficultyFilter}`,
        isHigher: difficultyFilter === 'advanced' || difficultyFilter === 'extra',
      });
      return;
    }
    setQuestionIndex(nextIdx);
    setSelectedOption(null);
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-8">
      {/* Header banner */}
      <div className="rounded-2xl border border-amber-300/25 bg-[#122342]/95 p-4 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-amber-200 uppercase">
              Edexcel 1GK0 • Theme {theme.themeNumber}
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-white sm:text-xl">
              {theme.titleEl}{' '}
              <span className="font-semibold text-slate-300">• {theme.titleEn}</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">{theme.subtopicsEn}</p>
          </div>

          {/* Mode Toggle: Quiz Sprint vs Study Flashcards */}
          <div className="inline-flex rounded-xl border border-slate-600/80 bg-slate-900/80 p-1">
            <button
              type="button"
              onClick={() => {
                playTactileSfx('pop');
                setStudyMode('quiz');
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                studyMode === 'quiz'
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              Quiz Sprint
            </button>
            <button
              type="button"
              onClick={() => {
                playTactileSfx('pop');
                setStudyMode('flashcards');
                setFlipped(false);
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                studyMode === 'flashcards'
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Flashcards
            </button>
          </div>
        </div>

        {/* Difficulty Tier Filter Pills */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              resetProgress('all');
            }}
            className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
              difficultyFilter === 'all'
                ? 'border-amber-300 bg-amber-400 text-slate-950'
                : 'border-slate-600 bg-slate-800/80 text-slate-200 hover:border-slate-400'
            }`}
          >
            All Levels ({getGcseVocabForTheme(theme.levelId, 'all').length})
          </button>
          {GCSE_DIFFICULTY_ORDER.map((tier) => {
            const meta = GCSE_DIFFICULTY_META[tier];
            const active = difficultyFilter === tier;
            return (
              <button
                key={tier}
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  resetProgress(tier);
                }}
                className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                  active ? meta.activeClass : `${meta.colorClass} hover:brightness-110`
                }`}
              >
                {meta.labelEn} ({meta.shortBand})
              </button>
            );
          })}
        </div>
      </div>

      {studyMode === 'quiz' && currentQ ? (
        <div className="rounded-2xl border border-slate-700/80 bg-[#10203D] p-5 shadow-xl">
          {/* Progress row */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className="text-xs font-bold text-slate-300">
              Question {questionIndex + 1} / {questions.length}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                GCSE_DIFFICULTY_META[currentQ.item.difficulty].colorClass
              }`}
            >
              {GCSE_DIFFICULTY_META[currentQ.item.difficulty].labelEl} •{' '}
              {GCSE_DIFFICULTY_META[currentQ.item.difficulty].gradeBand}
            </span>
          </div>

          <div className="mb-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-300 transition-all duration-300"
              style={{ width: `${((questionIndex + (selectedOption ? 1 : 0)) / questions.length) * 100}%` }}
            />
          </div>

          <p className="text-xs font-semibold tracking-wide text-amber-200/90 uppercase">
            {currentQ.direction === 'el-to-en'
              ? 'Translate Greek → English'
              : 'Translate English → Greek'}
          </p>
          <p className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
            {currentQ.prompt}
          </p>

          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {currentQ.options.map((opt) => {
              const isSelected = selectedOption === opt;
              const isCorrect = opt === currentQ.correctAnswer;
              let btnStyle =
                'border-slate-600/80 bg-slate-900/70 text-slate-100 hover:border-amber-300/70 hover:bg-slate-800';
              if (selectedOption !== null) {
                if (isCorrect) {
                  btnStyle = 'border-emerald-400 bg-emerald-500/20 text-emerald-100';
                } else if (isSelected && !isCorrect) {
                  btnStyle = 'border-rose-400 bg-rose-500/20 text-rose-100';
                } else {
                  btnStyle = 'border-slate-700/60 bg-slate-900/40 text-slate-400';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={selectedOption !== null}
                  onClick={() => handleSelectOption(opt)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3.5 text-left text-sm font-bold transition sm:text-base ${btnStyle}`}
                >
                  <span>{opt}</span>
                  {selectedOption !== null && isCorrect && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
                  )}
                  {selectedOption !== null && isSelected && !isCorrect && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-300" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            <div className="mt-5 rounded-xl border border-amber-300/25 bg-slate-900/85 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p
                  className={`text-sm font-extrabold ${
                    selectedOption === currentQ.correctAnswer
                      ? 'text-emerald-300'
                      : 'text-rose-300'
                  }`}
                >
                  {selectedOption === currentQ.correctAnswer
                    ? 'Σωστά! • Correct'
                    : `Σωστή απάντηση: ${currentQ.correctAnswer}`}
                </p>
                <span className="text-[11px] font-semibold text-slate-400">
                  {GCSE_DIFFICULTY_META[currentQ.item.difficulty].examTier}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-white">
                «{currentQ.item.exampleEl}»
              </p>
              <p className="mt-0.5 text-xs text-slate-300">{currentQ.item.exampleEn}</p>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow transition hover:bg-amber-300"
                >
                  {questionIndex + 1 >= questions.length ? 'Finish Module' : 'Next Question'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Study Flashcards View */
        currentCard && (
          <div className="rounded-2xl border border-slate-700/80 bg-[#10203D] p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">
                Card {cardIndex + 1} / {filteredItems.length}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                  GCSE_DIFFICULTY_META[currentCard.difficulty].colorClass
                }`}
              >
                {GCSE_DIFFICULTY_META[currentCard.difficulty].labelEl} •{' '}
                {GCSE_DIFFICULTY_META[currentCard.difficulty].gradeBand}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                playTactileSfx('pop');
                setFlipped((f) => !f);
              }}
              className="flex min-h-[210px] w-full flex-col items-center justify-center rounded-2xl border border-amber-300/30 bg-gradient-to-b from-[#172D54] to-[#0E1D38] p-6 text-center transition hover:border-amber-300/60"
            >
              {!flipped ? (
                <>
                  <span className="text-[11px] font-bold tracking-wider text-amber-200/80 uppercase">
                    Greek Term • Tap to Reveal
                  </span>
                  <p className="mt-3 text-3xl font-extrabold text-white">{currentCard.greek}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                    <Eye className="h-3.5 w-3.5" />
                    Tap card for English & exam sentence
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[11px] font-bold tracking-wider text-emerald-300 uppercase">
                    English Meaning & Exam Context
                  </span>
                  <p className="mt-2 text-2xl font-extrabold text-amber-200">
                    {currentCard.english}
                  </p>
                  <p className="mt-1 text-base font-bold text-white">{currentCard.greek}</p>
                  <div className="mt-4 w-full rounded-xl border border-slate-600/70 bg-slate-900/70 p-3 text-left">
                    <p className="text-sm font-semibold text-white">«{currentCard.exampleEl}»</p>
                    <p className="mt-1 text-xs text-slate-300">{currentCard.exampleEn}</p>
                  </div>
                </>
              )}
            </button>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playTactileSfx('pop');
                    setFlipped(false);
                    setCardIndex((i) => (i - 1 + filteredItems.length) % filteredItems.length);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:border-slate-400"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTactileSfx('pop');
                    setFlipped(false);
                    setCardIndex((i) => (i + 1) % filteredItems.length);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:border-slate-400"
                >
                  Next
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  playTactileSfx('sparkle');
                  setStudyMode('quiz');
                  resetProgress();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                Start Quiz Sprint
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
}

// =========================================================================
// GAME 2: VERB & TENSES TRAINER (gcse-verbs-present / past / future)
// =========================================================================

interface VerbDrillQuestion {
  verb: GcseVerbEntry;
  pronoun: GcsePronoun;
  correctForm: string;
  options: string[];
}

function buildVerbDrillQuestions(
  tenseMeta: GcseVerbTenseMeta,
  seed: number,
): VerbDrillQuestion[] {
  const verbs = deterministicShuffle(GCSE_VERBS, seed + 19);
  return verbs.map((verb, idx) => {
    const pronoun = GCSE_PRONOUNS[(idx * 5 + seed) % GCSE_PRONOUNS.length];
    const correctForm = verb.conjugations[tenseMeta.tense][pronoun.key];

    const distractorSet = new Set<string>();
    // Prefer other conjugations of the same verb in the same tense + same person in other tenses
    for (const p of GCSE_PRONOUNS) {
      const form = verb.conjugations[tenseMeta.tense][p.key];
      if (form !== correctForm) distractorSet.add(form);
    }
    for (const otherTense of ['present', 'past', 'future'] as const) {
      if (otherTense !== tenseMeta.tense) {
        const form = verb.conjugations[otherTense][pronoun.key];
        if (form !== correctForm) distractorSet.add(form);
      }
    }

    const distractors = deterministicShuffle(Array.from(distractorSet), seed + idx * 41).slice(
      0,
      3,
    );
    const options = deterministicShuffle([correctForm, ...distractors], seed + idx * 67 + 3);

    return { verb, pronoun, correctForm, options };
  });
}

function VerbTrainerModule({
  tenseMeta,
  onComplete,
}: {
  tenseMeta: GcseVerbTenseMeta;
  onComplete: (payload: ModuleCompletionPayload) => void;
}) {
  const [showRefTable, setShowRefTable] = useState(false);
  const [refVerbId, setRefVerbId] = useState<string>(GCSE_VERBS[0].id);
  const [seed] = useState<number>(() => hashString(tenseMeta.levelId));

  const questions = useMemo(() => buildVerbDrillQuestions(tenseMeta, seed), [tenseMeta, seed]);
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  const currentQ = questions[qIndex];
  const refVerb = useMemo(
    () => GCSE_VERBS.find((v) => v.id === refVerbId) ?? GCSE_VERBS[0],
    [refVerbId],
  );

  const handleSelect = (opt: string) => {
    if (selected !== null || !currentQ) return;
    setSelected(opt);
    const isRight = opt === currentQ.correctForm;
    playTactileSfx(isRight ? 'sparkle' : 'owl');
    if (isRight) setCorrectCount((c) => c + 1);
  };

  const handleNext = () => {
    const nextIdx = qIndex + 1;
    if (nextIdx >= questions.length) {
      onComplete({
        levelId: tenseMeta.levelId,
        correctCount,
        totalCount: questions.length,
        gameMode: `verbs_${tenseMeta.tense}`,
        isHigher: tenseMeta.tense !== 'present',
      });
      return;
    }
    setQIndex(nextIdx);
    setSelected(null);
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-8">
      {/* Header */}
      <div className="rounded-2xl border border-amber-300/25 bg-[#122342]/95 p-4 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-sky-200 uppercase">
              Grammar & Conjugation • 10 Essential Verbs
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-white sm:text-xl">
              {tenseMeta.titleEl}{' '}
              <span className="font-semibold text-slate-300">• {tenseMeta.titleEn}</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">{tenseMeta.subtitleEn}</p>
          </div>

          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              setShowRefTable((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              showRefTable
                ? 'border-amber-300 bg-amber-400 text-slate-950'
                : 'border-amber-300/40 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20'
            }`}
          >
            <Table2 className="h-4 w-4" />
            {showRefTable ? 'Hide Reference Table' : 'Quick Reference Table'}
          </button>
        </div>

        {/* Toggleable Conjugation Reference Table */}
        {showRefTable && (
          <div className="mt-4 rounded-xl border border-slate-700 bg-slate-950/75 p-3.5">
            <div className="flex flex-wrap gap-1.5">
              {GCSE_VERBS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    playTactileSfx('pop');
                    setRefVerbId(v.id);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                    refVerb.id === v.id
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
                  }`}
                >
                  {v.greek}
                </button>
              ))}
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-2">
              <p className="text-sm font-extrabold text-amber-200">
                {refVerb.greek} ({refVerb.english}) — {tenseMeta.titleEl}
              </p>
            </div>
            <p className="mt-0.5 text-xs text-slate-300">{refVerb.grammarTipEn}</p>

            <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {GCSE_PRONOUNS.map((p) => (
                <div
                  key={p.key}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs"
                >
                  <span className="text-slate-300">
                    <strong className="text-white">{p.greek}</strong>{' '}
                    <span className="text-slate-400">({p.english})</span>
                  </span>
                  <span className="font-extrabold text-amber-300">
                    {refVerb.conjugations[tenseMeta.tense][p.key]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 10-Question Conjugation Drill */}
      {currentQ && (
        <div className="rounded-2xl border border-slate-700/80 bg-[#10203D] p-5 shadow-xl">
          <div className="mb-3 flex items-center justify-between text-xs font-bold text-slate-300">
            <span>
              Drill {qIndex + 1} / {questions.length}
            </span>
            <span className="text-amber-300">Score: {correctCount}</span>
          </div>

          <div className="mb-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-300 transition-all duration-300"
              style={{ width: `${((qIndex + (selected ? 1 : 0)) / questions.length) * 100}%` }}
            />
          </div>

          <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-md bg-sky-500/20 px-2.5 py-1 text-sky-200">
                {tenseMeta.titleEl} ({tenseMeta.titleEn})
              </span>
              <span className="rounded-md bg-amber-400/20 px-2.5 py-1 text-amber-200">
                Verb: {currentQ.verb.greek} ({currentQ.verb.english})
              </span>
            </div>

            <p className="mt-3 text-lg font-extrabold text-white sm:text-2xl">
              <span className="text-amber-300">{currentQ.pronoun.greek}</span>{' '}
              <span className="text-sm font-semibold text-slate-400">
                ({currentQ.pronoun.english})
              </span>{' '}
              + <span className="underline decoration-amber-300/60 underline-offset-4">______</span>
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {currentQ.options.map((opt) => {
              const isSelected = selected === opt;
              const isCorrect = opt === currentQ.correctForm;
              let btnStyle =
                'border-slate-600/80 bg-slate-900/70 text-slate-100 hover:border-amber-300/70 hover:bg-slate-800';
              if (selected !== null) {
                if (isCorrect) {
                  btnStyle = 'border-emerald-400 bg-emerald-500/20 text-emerald-100';
                } else if (isSelected && !isCorrect) {
                  btnStyle = 'border-rose-400 bg-rose-500/20 text-rose-100';
                } else {
                  btnStyle = 'border-slate-700/60 bg-slate-900/40 text-slate-400';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={selected !== null}
                  onClick={() => handleSelect(opt)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3.5 text-left text-base font-extrabold transition ${btnStyle}`}
                >
                  <span>{opt}</span>
                  {selected !== null && isCorrect && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
                  )}
                  {selected !== null && isSelected && !isCorrect && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-300" />
                  )}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <div className="mt-5 rounded-xl border border-amber-300/25 bg-slate-900/85 p-4">
              <p
                className={`text-sm font-extrabold ${
                  selected === currentQ.correctForm ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {selected === currentQ.correctForm
                  ? `Μπράβο! ${currentQ.pronoun.greek} ${currentQ.correctForm}`
                  : `Σωστός τύπος: ${currentQ.pronoun.greek} ${currentQ.correctForm}`}
              </p>
              <p className="mt-1.5 text-xs font-medium text-slate-200">
                {currentQ.verb.grammarTipEl}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">{currentQ.verb.grammarTipEn}</p>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow transition hover:bg-amber-300"
                >
                  {qIndex + 1 >= questions.length ? 'Finish Verb Drill' : 'Next Verb'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// GAME 3: GCSE EXAM READING & TRANSLATION SPRINT (gcse-exam-foundation / higher)
// =========================================================================

const VERDICT_OPTIONS: { value: ReadingVerdict; labelEl: string; labelEn: string }[] = [
  { value: 'true', labelEl: 'Σωστό', labelEn: 'True' },
  { value: 'false', labelEl: 'Λάθος', labelEn: 'False' },
  { value: 'not_mentioned', labelEl: 'Δεν αναφέρεται', labelEn: 'Not Mentioned' },
];

interface ShuffledTile {
  uid: string;
  text: string;
}

function ExamSprintModule({
  examPack,
  onComplete,
}: {
  examPack: GcseExamLevelPack;
  onComplete: (payload: ModuleCompletionPayload) => void;
}) {
  // Flatten reading questions (passage + statement)
  const readingItems = useMemo(
    () =>
      examPack.readingPassages.flatMap((passage) =>
        passage.statements.map((statement) => ({ passage, statement })),
      ),
    [examPack],
  );

  const totalSteps = readingItems.length + examPack.translationTasks.length;

  const [stepIndex, setStepIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  // Reading state
  const [selectedVerdict, setSelectedVerdict] = useState<ReadingVerdict | null>(null);

  // Translation state
  const [placedTileIds, setPlacedTileIds] = useState<string[]>([]);
  const [translationChecked, setTranslationChecked] = useState<boolean>(false);
  const [translationCorrect, setTranslationCorrect] = useState<boolean>(false);

  const isReadingPart = stepIndex < readingItems.length;
  const currentReading = isReadingPart ? readingItems[stepIndex] : null;
  const currentTranslation = !isReadingPart
    ? examPack.translationTasks[stepIndex - readingItems.length]
    : null;

  const translationTiles = useMemo<ShuffledTile[]>(() => {
    if (!currentTranslation) return [];
    const combined = [
      ...currentTranslation.correctTokens,
      ...currentTranslation.distractorTokens,
    ].map((text, i) => ({
      uid: `${currentTranslation.id}-tile-${i}`,
      text,
    }));
    return deterministicShuffle(combined, hashString(currentTranslation.id));
  }, [currentTranslation]);

  const placedTiles = useMemo(
    () =>
      placedTileIds
        .map((id) => translationTiles.find((t) => t.uid === id))
        .filter((t): t is ShuffledTile => Boolean(t)),
    [placedTileIds, translationTiles],
  );

  const handleSelectVerdict = (verdict: ReadingVerdict) => {
    if (selectedVerdict !== null || !currentReading) return;
    setSelectedVerdict(verdict);
    const isRight = verdict === currentReading.statement.answer;
    playTactileSfx(isRight ? 'sparkle' : 'owl');
    if (isRight) setCorrectCount((c) => c + 1);
  };

  const handleTapBankTile = (uid: string) => {
    if (translationChecked || placedTileIds.includes(uid)) return;
    playTactileSfx('pop');
    setPlacedTileIds((prev) => [...prev, uid]);
  };

  const handleRemovePlacedTile = (uid: string) => {
    if (translationChecked) return;
    playTactileSfx('pop');
    setPlacedTileIds((prev) => prev.filter((id) => id !== uid));
  };

  const handleCheckTranslation = () => {
    if (!currentTranslation || translationChecked) return;
    const assembled = placedTiles.map((t) => t.text).join(' ').trim();
    const isRight = assembled === currentTranslation.expectedGreek.trim();
    setTranslationChecked(true);
    setTranslationCorrect(isRight);
    playTactileSfx(isRight ? 'sparkle' : 'owl');
    if (isRight) setCorrectCount((c) => c + 1);
  };

  const handleAdvance = () => {
    const next = stepIndex + 1;
    if (next >= totalSteps) {
      onComplete({
        levelId: examPack.levelId,
        correctCount,
        totalCount: totalSteps,
        gameMode: examPack.levelId,
        isHigher: examPack.levelId === 'gcse-exam-higher',
      });
      return;
    }
    setStepIndex(next);
    setSelectedVerdict(null);
    setPlacedTileIds([]);
    setTranslationChecked(false);
    setTranslationCorrect(false);
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-8">
      {/* Exam Header */}
      <div className="rounded-2xl border border-amber-300/25 bg-[#122342]/95 p-4 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-amber-200 uppercase">
              {examPack.paperRef} • {examPack.gradeBand}
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-white sm:text-xl">
              {examPack.tierLabelEl}{' '}
              <span className="font-semibold text-slate-300">• {examPack.tierLabelEn}</span>
            </h2>
          </div>

          <span className="rounded-xl border border-slate-600 bg-slate-900/80 px-3 py-1.5 text-xs font-bold text-amber-300">
            {isReadingPart ? 'Part A: Reading' : 'Part B: Translation'} • {stepIndex + 1}/
            {totalSteps}
          </span>
        </div>

        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
            style={{
              width: `${
                ((stepIndex + (selectedVerdict || translationChecked ? 1 : 0)) / totalSteps) * 100
              }%`,
            }}
          />
        </div>
      </div>

      {/* Part A: Reading Comprehension */}
      {isReadingPart && currentReading && (
        <div className="rounded-2xl border border-slate-700/80 bg-[#10203D] p-5 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-wide text-amber-200 uppercase">
              Reading Passage • {currentReading.passage.titleEl}
            </span>
            <span className="text-xs text-slate-400">{currentReading.passage.titleEn}</span>
          </div>

          <div className="mt-3 rounded-xl border border-slate-600/80 bg-slate-950/75 p-4 text-sm leading-relaxed font-medium text-slate-100 sm:text-base">
            {currentReading.passage.passageEl}
          </div>

          <div className="mt-4 rounded-xl border border-amber-300/20 bg-slate-900/60 p-4">
            <p className="text-xs font-bold tracking-wide text-slate-400 uppercase">
              Examiner Statement
            </p>
            <p className="mt-1 text-base font-extrabold text-white">
              {currentReading.statement.statementEn}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-300">
              {currentReading.statement.statementEl}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {VERDICT_OPTIONS.map((opt) => {
              const isSelected = selectedVerdict === opt.value;
              const isCorrect = currentReading.statement.answer === opt.value;
              let btnStyle =
                'border-slate-600/80 bg-slate-900/70 text-slate-100 hover:border-amber-300/70 hover:bg-slate-800';
              if (selectedVerdict !== null) {
                if (isCorrect) {
                  btnStyle = 'border-emerald-400 bg-emerald-500/20 text-emerald-100';
                } else if (isSelected && !isCorrect) {
                  btnStyle = 'border-rose-400 bg-rose-500/20 text-rose-100';
                } else {
                  btnStyle = 'border-slate-700/50 bg-slate-900/40 text-slate-400';
                }
              }

              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={selectedVerdict !== null}
                  onClick={() => handleSelectVerdict(opt.value)}
                  className={`flex flex-col items-center justify-center rounded-xl border px-3 py-3 text-center transition ${btnStyle}`}
                >
                  <span className="text-sm font-extrabold">{opt.labelEl}</span>
                  <span className="text-[11px] font-semibold opacity-85">{opt.labelEn}</span>
                </button>
              );
            })}
          </div>

          {selectedVerdict !== null && (
            <div className="mt-4 rounded-xl border border-amber-300/25 bg-slate-900/90 p-4">
              <p
                className={`text-sm font-extrabold ${
                  selectedVerdict === currentReading.statement.answer
                    ? 'text-emerald-300'
                    : 'text-rose-300'
                }`}
              >
                {selectedVerdict === currentReading.statement.answer
                  ? 'Σωστή κρίση! • Examiner Mark Awarded'
                  : 'Δες την εξήγηση του εξεταστή • Examiner Note'}
              </p>
              <p className="mt-1.5 text-xs font-medium text-white">
                {currentReading.statement.explanationEl}
              </p>
              <p className="mt-0.5 text-xs text-slate-300">
                {currentReading.statement.explanationEn}
              </p>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleAdvance}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow transition hover:bg-amber-300"
                >
                  {stepIndex + 1 === readingItems.length
                    ? 'Proceed to Part B: Translation'
                    : 'Next Statement'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Part B: Translation Sprint */}
      {!isReadingPart && currentTranslation && (
        <div className="rounded-2xl border border-slate-700/80 bg-[#10203D] p-5 shadow-xl">
          <p className="text-xs font-bold tracking-wide text-amber-200 uppercase">
            Translate into Greek • Watch tense & article distractors!
          </p>
          <p className="mt-2 text-lg font-extrabold text-white sm:text-xl">
            “{currentTranslation.englishPrompt}”
          </p>

          {/* Answer Assembly Tray */}
          <div className="mt-4 min-h-[76px] rounded-xl border-2 border-dashed border-amber-300/35 bg-slate-950/75 p-3">
            {placedTiles.length === 0 ? (
              <p className="py-3 text-center text-xs font-semibold text-slate-400">
                Tap Greek word tiles below to assemble your translation...
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {placedTiles.map((tile) => (
                  <button
                    key={tile.uid}
                    type="button"
                    disabled={translationChecked}
                    onClick={() => handleRemovePlacedTile(tile.uid)}
                    className="rounded-lg border border-amber-300 bg-amber-400/20 px-3 py-1.5 text-sm font-extrabold text-amber-100 transition hover:bg-amber-400/30"
                  >
                    {tile.text}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Word Bank */}
          <div className="mt-4 flex flex-wrap gap-2">
            {translationTiles.map((tile) => {
              const used = placedTileIds.includes(tile.uid);
              return (
                <button
                  key={tile.uid}
                  type="button"
                  disabled={used || translationChecked}
                  onClick={() => handleTapBankTile(tile.uid)}
                  className={`rounded-xl border px-3.5 py-2 text-sm font-bold transition ${
                    used
                      ? 'border-slate-800 bg-slate-900/40 text-slate-600'
                      : 'border-slate-600 bg-slate-800/90 text-white hover:border-amber-300 hover:bg-slate-700'
                  }`}
                >
                  {tile.text}
                </button>
              );
            })}
          </div>

          {!translationChecked ? (
            <div className="mt-5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  setPlacedTileIds([]);
                }}
                disabled={placedTileIds.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>

              <button
                type="button"
                onClick={handleCheckTranslation}
                disabled={placedTileIds.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow transition hover:bg-amber-300 disabled:opacity-40"
              >
                <Check className="h-4 w-4" />
                Check Translation
              </button>
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-amber-300/25 bg-slate-900/90 p-4">
              <p
                className={`text-sm font-extrabold ${
                  translationCorrect ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {translationCorrect
                  ? 'Άψογη μετάφραση! • Full Marks'
                  : 'Μοντέλο απάντησης • Model Translation'}
              </p>
              <p className="mt-1.5 text-base font-extrabold text-amber-200">
                {currentTranslation.expectedGreek}
              </p>
              <p className="mt-1.5 text-xs font-medium text-slate-200">
                {currentTranslation.grammarHintEl}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                {currentTranslation.grammarHintEn}
              </p>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleAdvance}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow transition hover:bg-amber-300"
                >
                  {stepIndex + 1 >= totalSteps ? 'Finish Exam Sprint' : 'Next Translation'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// MAIN GCSE HUB & ACTIVE MODULE SCREEN
// =========================================================================

export function GcseHubScreen() {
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
      category: 'gcse' as HomeworkCategory,
    });
  }, [isSchoolLinked, classroom, completedLevelIds]);

  const dueMap = useMemo(() => {
    const map = new Map<string, DueAssignment>();
    for (const item of dueAssignments) {
      map.set(item.level.id, item);
    }
    return map;
  }, [dueAssignments]);

  const isModuleUnlocked = useCallback(
    (id: string): boolean => {
      if (completedLevelIds.has(id)) return true; // Permanent replay for completed modules
      if (!isSchoolLinked || !classroom) return true; // Family Mode: open study
      return isReleaseCurrentlyActive(classroom.releases[id]);
    },
    [completedLevelIds, isSchoolLinked, classroom],
  );

  const [completionState, setCompletionState] = useState<{
    levelId: string;
    correctCount: number;
    totalCount: number;
    accuracyPct: number;
    stars: 1 | 2 | 3;
    isHigher: boolean;
  } | null>(null);
  const [replayNonce, setReplayNonce] = useState(0);

  // Clear completion screen when navigating between modules
  useEffect(() => {
    setCompletionState(null);
  }, [levelId]);

  const handleModuleComplete = useCallback(
    (payload: ModuleCompletionPayload) => {
      const accuracyPct =
        payload.totalCount > 0
          ? Math.round((payload.correctCount / payload.totalCount) * 100)
          : 100;
      const stars = scoreToStars(accuracyPct);

      playTactileSfx('sparkle');

      if (activeChild) {
        completeLevel(activeChild.id, payload.levelId, stars);
        trackChildLearningEvent({
          childId: activeChild.id,
          classroomId: activeChild.classroomId,
          eventType: 'mini_game_round',
          targetId: payload.levelId,
          metadata: {
            category: 'gcse',
            gameMode: payload.gameMode,
            correctCount: payload.correctCount,
            totalCount: payload.totalCount,
            accuracyPct,
            stars,
          },
        });
      }

      setCompletionState({
        levelId: payload.levelId,
        correctCount: payload.correctCount,
        totalCount: payload.totalCount,
        accuracyPct,
        stars,
        isHigher: Boolean(payload.isHigher),
      });
    },
    [activeChild, completeLevel],
  );

  const masteredCount = useMemo(
    () => GCSE_ALL_LEVEL_IDS.filter((id) => completedLevelIds.has(id)).length,
    [completedLevelIds],
  );

  const nextDueLevelId = useMemo(() => {
    const nextDue = dueAssignments.find(
      (a) => !a.isCompleted && a.level.id !== levelId,
    );
    if (nextDue) return nextDue.level.id;

    if (!levelId) return null;
    const currentIdx = GCSE_ALL_LEVEL_IDS.indexOf(levelId as (typeof GCSE_ALL_LEVEL_IDS)[number]);
    if (currentIdx >= 0) {
      for (let i = currentIdx + 1; i < GCSE_ALL_LEVEL_IDS.length; i += 1) {
        const candidate = GCSE_ALL_LEVEL_IDS[i];
        if (isModuleUnlocked(candidate)) return candidate;
      }
    }
    return null;
  }, [dueAssignments, levelId, isModuleUnlocked]);

  const activeTheme = levelId ? getGcseThemeByLevelId(levelId) : undefined;
  const activeVerbTense = levelId ? getGcseVerbTenseByLevelId(levelId) : undefined;
  const activeExamPack = levelId ? getGcseExamPackByLevelId(levelId) : undefined;
  const activeModuleExists = Boolean(activeTheme || activeVerbTense || activeExamPack);
  const activeModuleLocked = Boolean(levelId && activeModuleExists && !isModuleUnlocked(levelId));

  const renderLevelStatusBadge = (id: string) => {
    const done = completedLevelIds.has(id);
    const stars = activeChild?.levelStars[id] ?? 0;
    const due = dueMap.get(id);
    const unlocked = isModuleUnlocked(id);

    if (!unlocked) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900/90 px-2.5 py-0.5 text-[11px] font-bold text-slate-400">
          <Lock className="h-3 w-3" />
          Locked
        </span>
      );
    }

    if (done) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
          <CheckCircle2 className="h-3 w-3" />
          Done {stars > 0 ? `• ${'★'.repeat(stars)}` : ''}
        </span>
      );
    }

    if (due?.isOverdue) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/50 bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
          Overdue
        </span>
      );
    }

    if (due) {
      const dueStr = formatShortDateEn(due.dueAt);
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/50 bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
          <Calendar className="h-3 w-3" />
          {dueStr ? `Due ${dueStr}` : 'Assigned'}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-200">
        Open Study
      </span>
    );
  };

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#091326] via-[#0E1C38] to-[#081021] text-slate-100">
      {/* Compact Academic Top Bar */}
      <header className="shrink-0 border-b border-amber-300/20 bg-[#0A162D]/95 px-3 py-2.5 backdrop-blur sm:px-5">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playTactileSfx('pop');
                if (levelId) {
                  navigate('/kid/gcse');
                } else {
                  navigate('/kid');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600/80 bg-slate-900/80 px-3 py-1.5 text-xs font-bold text-slate-100 transition hover:border-amber-300/60 hover:text-amber-200"
              aria-label={levelId ? 'Back to GCSE Hub' : 'Back to Kid Home'}
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{levelId ? 'GCSE Hub' : 'Home'}</span>
            </button>

            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-300/40 bg-amber-400/15 text-amber-300">
                <GraduationCap className="h-4 w-4" />
              </div>
              <div className="leading-tight">
                <p className="text-xs font-extrabold tracking-wide text-amber-300 uppercase">
                  GCSE Greek • Edexcel 1GK0
                </p>
                <p className="text-[11px] font-medium text-slate-300">
                  {activeChild ? activeChild.displayName : 'Student'} • Ages 12–16
                </p>
              </div>
            </div>
          </div>

          {/* Section Switcher: Lower / Middle Y3–6 / GCSE */}
          <div className="flex items-center gap-2">
            <nav
              aria-label="Age Section Switcher"
              className="inline-flex rounded-xl border border-slate-700 bg-slate-900/90 p-0.5 text-[11px] font-bold"
            >
              <button
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  navigate('/kid');
                }}
                className="rounded-lg px-2.5 py-1 text-slate-300 transition hover:text-white"
              >
                Lower
              </button>
              <button
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  navigate('/kid/middle');
                }}
                className="rounded-lg px-2.5 py-1 text-slate-300 transition hover:text-white"
              >
                Middle Y3–6
              </button>
              <button
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  navigate('/kid/gcse');
                }}
                className="rounded-lg bg-amber-400 px-2.5 py-1 text-slate-950 shadow"
              >
                GCSE
              </button>
            </nav>

            <button
              type="button"
              onClick={() => toggleSoundMuted()}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/80 text-slate-200 hover:border-amber-300/50"
              aria-label={soundMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            >
              {soundMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-5 sm:py-6">
        {/* Completion Summary View */}
        {completionState ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-amber-300/35 bg-[#112242] p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/50 bg-amber-400/20 text-amber-300">
              <Award className="h-8 w-8" />
            </div>

            <p className="mt-3 text-xs font-extrabold tracking-wider text-amber-300 uppercase">
              Module Complete • Ολοκληρώθηκε
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-white">
              {completionState.accuracyPct}% Accuracy ({completionState.correctCount}/
              {completionState.totalCount})
            </h2>

            {/* Stars */}
            <div className="mt-3 flex items-center justify-center gap-2">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`h-7 w-7 ${
                    n <= completionState.stars
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-600'
                  }`}
                />
              ))}
            </div>

            {(() => {
              const band = estimateGcseBand(
                completionState.accuracyPct,
                completionState.isHigher,
              );
              return (
                <div className="mt-5 rounded-2xl border border-slate-700 bg-slate-950/75 p-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-0.5 text-xs font-extrabold text-amber-200">
                    <Sparkles className="h-3.5 w-3.5" />
                    Estimated Band: {band.gradeLabel}
                  </span>
                  <p className="mt-2 text-sm font-bold text-white">{band.feedbackEl}</p>
                  <p className="mt-0.5 text-xs text-slate-300">{band.feedbackEn}</p>
                </div>
              );
            })()}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  setCompletionState(null);
                  setReplayNonce((n) => n + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:border-amber-300/60"
              >
                <RotateCcw className="h-4 w-4" />
                Replay Module
              </button>

              {nextDueLevelId && (
                <button
                  type="button"
                  onClick={() => {
                    playTactileSfx('sparkle');
                    navigate(`/kid/gcse/${nextDueLevelId}`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow hover:bg-amber-300"
                >
                  Next Module
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  navigate('/kid/gcse');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-400/10 px-4 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-400/20"
              >
                GCSE Study Hub
              </button>
            </div>
          </div>
        ) : levelId ? (
          /* Active Study Module View */
          activeModuleLocked ? (
            <div className="mx-auto max-w-lg rounded-3xl border border-slate-700 bg-[#112242] p-6 text-center shadow-xl">
              <Lock className="mx-auto h-10 w-10 text-amber-300" />
              <h2 className="mt-3 text-xl font-extrabold text-white">
                Scheduled by Your Teacher
              </h2>
              <p className="mt-1.5 text-sm text-slate-300">
                This GCSE module hasn’t been released to your class yet. Check your{' '}
                <strong className="text-amber-200">Due Next</strong> assignments on the GCSE Hub!
              </p>
              <button
                type="button"
                onClick={() => navigate('/kid/gcse')}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to GCSE Hub
              </button>
            </div>
          ) : activeTheme ? (
            <VocabTrainerModule
              key={`${activeTheme.levelId}-${replayNonce}`}
              theme={activeTheme}
              onComplete={handleModuleComplete}
            />
          ) : activeVerbTense ? (
            <VerbTrainerModule
              key={`${activeVerbTense.levelId}-${replayNonce}`}
              tenseMeta={activeVerbTense}
              onComplete={handleModuleComplete}
            />
          ) : activeExamPack ? (
            <ExamSprintModule
              key={`${activeExamPack.levelId}-${replayNonce}`}
              examPack={activeExamPack}
              onComplete={handleModuleComplete}
            />
          ) : (
            <div className="mx-auto max-w-lg rounded-3xl border border-slate-700 bg-[#112242] p-6 text-center">
              <p className="text-lg font-extrabold text-white">GCSE module not found</p>
              <button
                type="button"
                onClick={() => navigate('/kid/gcse')}
                className="mt-4 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950"
              >
                Return to GCSE Hub
              </button>
            </div>
          )
        ) : (
          /* GCSE Hub Overview */
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-8">
            {/* Academic Hero Summary */}
            <section className="rounded-3xl border border-amber-300/25 bg-gradient-to-br from-[#14294F] via-[#10203F] to-[#0C1830] p-5 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-0.5 text-[11px] font-bold tracking-wider text-amber-200 uppercase">
                    Pearson Edexcel GCSE Greek (1GK0)
                  </span>
                  <h1 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                    GCSE Study Hub{' '}
                    <span className="font-semibold text-amber-200">• Κέντρο Μελέτης GCSE</span>
                  </h1>
                  <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                    {isSchoolLinked && classroom
                      ? `${classroom.schoolName} • ${classroom.className} — Teacher-guided releases with permanent replay`
                      : 'Open Study Mode — Master all 5 Edexcel themes, 3 verb tenses & Paper 3/4 exam practice.'}
                  </p>
                </div>

                <div className="min-w-[180px] rounded-2xl border border-slate-700/80 bg-slate-950/70 px-4 py-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-300">GCSE Progress</span>
                    <span className="text-amber-300">
                      {masteredCount}/{GCSE_ALL_LEVEL_IDS.length}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
                      style={{ width: `${(masteredCount / GCSE_ALL_LEVEL_IDS.length) * 100}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Foundation (G1–5) & Higher (G6–9)
                  </p>
                </div>
              </div>
            </section>

            {/* Pinned Weekly Homework (School-Linked Mode) */}
            {isSchoolLinked && dueAssignments.length > 0 && (
              <section className="rounded-3xl border border-amber-300/40 bg-[#152A4E]/95 p-4 shadow-lg sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-amber-300" />
                    <h2 className="text-base font-extrabold text-white sm:text-lg">
                      Εργασία Εβδομάδας • Due Next
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-amber-200">
                    {dueAssignments.filter((d) => !d.isCompleted).length} pending
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {dueAssignments.slice(0, 6).map((item) => {
                    const dueEl = formatShortDateEl(item.dueAt);
                    const dueEn = formatShortDateEn(item.dueAt);
                    return (
                      <button
                        key={item.level.id}
                        type="button"
                        onClick={() => {
                          playTactileSfx('pop');
                          navigate(`/kid/gcse/${item.level.id}`);
                        }}
                        className="flex flex-col justify-between rounded-2xl border border-amber-300/30 bg-slate-950/70 p-3.5 text-left transition hover:border-amber-300 hover:bg-slate-900"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-extrabold text-white">
                              {item.level.titleEl}
                            </p>
                            <p className="text-xs text-slate-300">{item.level.title}</p>
                          </div>
                          {renderLevelStatusBadge(item.level.id)}
                        </div>
                        <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-slate-400">
                          <span>
                            {dueEl && dueEn ? `Προθεσμία: ${dueEl} (${dueEn})` : 'Active assignment'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-amber-300">
                            {item.isCompleted ? 'Replay' : 'Start'}
                            <ArrowRight className="h-3 w-3" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Section 1: Edexcel Theme Vocabulary */}
            <section>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-amber-300" />
                  <h2 className="text-base font-extrabold text-white sm:text-lg">
                    1. Edexcel Theme Vocabulary{' '}
                    <span className="font-semibold text-slate-400">• Λεξιλόγιο Θεμάτων 1–5</span>
                  </h2>
                </div>
                <span className="hidden text-xs font-semibold text-slate-400 sm:inline">
                  80 terms • Basic (G1–3) to Extra (G8–9)
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {GCSE_THEMES.map((theme) => {
                  const unlocked = isModuleUnlocked(theme.levelId);
                  return (
                    <button
                      key={theme.levelId}
                      type="button"
                      onClick={() => {
                        playTactileSfx(unlocked ? 'pop' : 'lock');
                        navigate(`/kid/gcse/${theme.levelId}`);
                      }}
                      className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                        unlocked
                          ? 'border-slate-700/90 bg-[#122342]/90 hover:border-amber-300/70 hover:bg-[#172C52]'
                          : 'border-slate-800 bg-slate-950/60 opacity-70'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-lg border border-amber-300/30 bg-amber-400/10 px-2 py-0.5 text-[11px] font-extrabold text-amber-200">
                            Theme {theme.themeNumber}
                          </span>
                          {renderLevelStatusBadge(theme.levelId)}
                        </div>
                        <h3 className="mt-2.5 text-base font-extrabold text-white">
                          {theme.titleEl}
                        </h3>
                        <p className="text-xs font-semibold text-slate-300">{theme.titleEn}</p>
                        <p className="mt-1.5 text-[11px] text-slate-400">{theme.subtopicsEn}</p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-700/60 pt-2.5 text-xs font-bold">
                        <span className="text-slate-300">Quiz + Flashcards</span>
                        <span className="inline-flex items-center gap-1 text-amber-300 group-hover:translate-x-0.5 transition">
                          Study <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Section 2: Verbs & Tenses */}
            <section>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Table2 className="h-5 w-5 text-sky-300" />
                  <h2 className="text-base font-extrabold text-white sm:text-lg">
                    2. Verbs & Tenses{' '}
                    <span className="font-semibold text-slate-400">• Ρήματα & Χρόνοι</span>
                  </h2>
                </div>
                <span className="hidden text-xs font-semibold text-slate-400 sm:inline">
                  10 core verbs × 6 pronouns
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {GCSE_VERB_TENSES.map((tense) => {
                  const unlocked = isModuleUnlocked(tense.levelId);
                  return (
                    <button
                      key={tense.levelId}
                      type="button"
                      onClick={() => {
                        playTactileSfx(unlocked ? 'pop' : 'lock');
                        navigate(`/kid/gcse/${tense.levelId}`);
                      }}
                      className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                        unlocked
                          ? 'border-slate-700/90 bg-[#122342]/90 hover:border-sky-300/70 hover:bg-[#172C52]'
                          : 'border-slate-800 bg-slate-950/60 opacity-70'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-lg border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[11px] font-extrabold text-sky-200 uppercase">
                            {tense.tense}
                          </span>
                          {renderLevelStatusBadge(tense.levelId)}
                        </div>
                        <h3 className="mt-2.5 text-base font-extrabold text-white">
                          {tense.titleEl}
                        </h3>
                        <p className="text-xs font-semibold text-slate-300">{tense.titleEn}</p>
                        <p className="mt-1 text-[11px] text-slate-400">{tense.subtitleEn}</p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-700/60 pt-2.5 text-xs font-bold">
                        <span className="text-slate-300">Table + 10-Q Drill</span>
                        <span className="inline-flex items-center gap-1 text-sky-300 group-hover:translate-x-0.5 transition">
                          Practise <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Section 3: Exam Reading & Translation */}
            <section>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-emerald-300" />
                  <h2 className="text-base font-extrabold text-white sm:text-lg">
                    3. Exam Reading & Translation{' '}
                    <span className="font-semibold text-slate-400">
                      • Κατανόηση & Μετάφραση
                    </span>
                  </h2>
                </div>
                <span className="hidden text-xs font-semibold text-slate-400 sm:inline">
                  Paper 3 & Paper 4 style
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(['gcse-exam-foundation', 'gcse-exam-higher'] as const).map((examId) => {
                  const pack = GCSE_EXAM_TASKS[examId];
                  const unlocked = isModuleUnlocked(examId);
                  const isHigher = examId === 'gcse-exam-higher';
                  return (
                    <button
                      key={examId}
                      type="button"
                      onClick={() => {
                        playTactileSfx(unlocked ? 'pop' : 'lock');
                        navigate(`/kid/gcse/${examId}`);
                      }}
                      className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                        unlocked
                          ? 'border-slate-700/90 bg-[#122342]/90 hover:border-amber-300/70 hover:bg-[#172C52]'
                          : 'border-slate-800 bg-slate-950/60 opacity-70'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-extrabold ${
                              isHigher
                                ? 'border-violet-400/40 bg-violet-500/15 text-violet-200'
                                : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                            }`}
                          >
                            {pack.gradeBand}
                          </span>
                          {renderLevelStatusBadge(examId)}
                        </div>
                        <h3 className="mt-2.5 text-base font-extrabold text-white">
                          {pack.tierLabelEl}
                        </h3>
                        <p className="text-xs font-semibold text-slate-300">
                          {pack.tierLabelEn} • {pack.paperRef}
                        </p>
                        <p className="mt-1.5 text-[11px] text-slate-400">
                          3 Reading passages (Σωστό / Λάθος / Δεν αναφέρεται) + 3 Greek
                          Translation tile sprints.
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-700/60 pt-2.5 text-xs font-bold">
                        <span className="text-slate-300">9 Exam Questions</span>
                        <span className="inline-flex items-center gap-1 text-amber-300 group-hover:translate-x-0.5 transition">
                          Start Paper <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
