import { useCallback, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Layers,
  XCircle,
} from 'lucide-react';
import {
  GCSE_DIFFICULTY_META,
  GCSE_DIFFICULTY_ORDER,
  getGcseVocabForTheme,
  type GcseDifficulty,
  type GcseTheme,
} from '../../core/gcseCurriculum';
import { playTactileSfx } from '../../services/mythAudio';
import { hashString } from '../../utils/deterministicRandom';
import { buildVocabQuestions } from './gcseQuestionBuilders';
import type { ModuleCompletionPayload } from './gcseTypes';

// =========================================================================
// GAME 1: EDEXCEL VOCABULARY TRAINER (gcse-theme-1 .. gcse-theme-5)
// =========================================================================

export function VocabTrainerModule({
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

      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-700/80 bg-[#10203D] p-6 text-center text-sm font-semibold text-slate-300">
          No vocabulary items found for this filter.
        </div>
      ) : studyMode === 'quiz' && currentQ ? (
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
              style={{
                width: `${((questionIndex + (selectedOption ? 1 : 0)) / questions.length) * 100}%`,
              }}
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
