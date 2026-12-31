import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Table2, XCircle } from 'lucide-react';
import {
  GCSE_PRONOUNS,
  GCSE_VERBS,
  type GcseVerbTenseMeta,
} from '../../core/gcseCurriculum';
import { playTactileSfx } from '../../services/mythAudio';
import { hashString } from '../../utils/deterministicRandom';
import { buildVerbDrillQuestions } from './gcseQuestionBuilders';
import type { ModuleCompletionPayload } from './gcseTypes';

// =========================================================================
// GAME 2: VERB & TENSES TRAINER (gcse-verbs-present / past / future)
// =========================================================================

export function VerbTrainerModule({
  tenseMeta,
  onComplete,
}: {
  tenseMeta: GcseVerbTenseMeta;
  onComplete: (payload: ModuleCompletionPayload) => void;
}) {
  const [showRefTable, setShowRefTable] = useState(false);
  const [refVerbId, setRefVerbId] = useState<string>(GCSE_VERBS[0]?.id ?? '');
  const [seed] = useState<number>(() => hashString(tenseMeta.levelId));

  const questions = useMemo(() => buildVerbDrillQuestions(tenseMeta, seed), [tenseMeta, seed]);
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  const currentQ = questions[qIndex];
  const refVerb = useMemo(
    () => GCSE_VERBS.find((v) => v.id === refVerbId) ?? GCSE_VERBS[0] ?? null,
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
        {showRefTable && refVerb && (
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

      {questions.length === 0 && (
        <div className="rounded-2xl border border-slate-700/80 bg-[#10203D] p-6 text-center text-sm font-semibold text-slate-300">
          No verb conjugation drills available for this tense.
        </div>
      )}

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
