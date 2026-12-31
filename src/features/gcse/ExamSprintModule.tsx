import { useMemo, useState } from 'react';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import type { GcseExamLevelPack, ReadingVerdict } from '../../core/gcseCurriculum';
import { playTactileSfx } from '../../services/mythAudio';
import { deterministicShuffle, hashString } from '../../utils/deterministicRandom';
import type { ModuleCompletionPayload, ShuffledTile } from './gcseTypes';

// =========================================================================
// GAME 3: GCSE EXAM READING & TRANSLATION SPRINT (gcse-exam-foundation / higher)
// =========================================================================

const VERDICT_OPTIONS: { value: ReadingVerdict; labelEl: string; labelEn: string }[] = [
  { value: 'true', labelEl: 'Σωστό', labelEn: 'True' },
  { value: 'false', labelEl: 'Λάθος', labelEn: 'False' },
  { value: 'not_mentioned', labelEl: 'Δεν αναφέρεται', labelEn: 'Not Mentioned' },
];

function normalizeGreekExamText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function ExamSprintModule({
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
    const assembled = placedTiles.map((t) => t.text).join(' ');
    const isRight =
      normalizeGreekExamText(assembled) ===
      normalizeGreekExamText(currentTranslation.expectedGreek);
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
            {totalSteps === 0
              ? 'No Tasks'
              : `${isReadingPart ? 'Part A: Reading' : 'Part B: Translation'} • ${stepIndex + 1}/${totalSteps}`}
          </span>
        </div>

        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
            style={{
              width: `${
                totalSteps > 0
                  ? ((stepIndex + (selectedVerdict || translationChecked ? 1 : 0)) / totalSteps) *
                    100
                  : 0
              }%`,
            }}
          />
        </div>
      </div>

      {totalSteps === 0 && (
        <div className="rounded-2xl border border-slate-700/80 bg-[#10203D] p-6 text-center">
          <p className="text-sm font-semibold text-slate-300">
            No exam questions available in this pack.
          </p>
          <button
            type="button"
            onClick={() =>
              onComplete({
                levelId: examPack.levelId,
                correctCount: 0,
                totalCount: 0,
                gameMode: examPack.levelId,
                isHigher: examPack.levelId === 'gcse-exam-higher',
              })
            }
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow transition hover:bg-amber-300"
          >
            Finish Exam Sprint
          </button>
        </div>
      )}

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
