import { useMemo, useState } from 'react';
import { MythBadge, MythCard } from '../../../components/ui/MythPrimitives';
import type { ContentAuditSnapshot } from '../../../core/contentAuditCatalog';
import type { GcseDifficulty, GcseExamLevelId, GcseThemeId } from '../../../core/gcseCurriculum';
import { FlagBadgeList } from './AuditMediaPreviews';

type GcseSubTab = 'vocab' | 'verbs' | 'exams';

interface GcseAuditSectionProps {
  snapshot: ContentAuditSnapshot;
  searchQuery: string;
}

export function GcseAuditSection({ snapshot, searchQuery }: GcseAuditSectionProps) {
  const [gcseTab, setGcseTab] = useState<GcseSubTab>('vocab');
  const [gcseThemeFilter, setGcseThemeFilter] = useState<'all' | GcseThemeId>('all');
  const [gcseDiffFilter, setGcseDiffFilter] = useState<'all' | GcseDifficulty>('all');
  const [gcseExamTier, setGcseExamTier] = useState<GcseExamLevelId>('gcse-exam-foundation');

  const filteredGcseVocab = useMemo(() => {
    return snapshot.gcse.vocabulary.filter((item) => {
      if (gcseThemeFilter !== 'all' && item.themeId !== gcseThemeFilter) return false;
      if (gcseDiffFilter !== 'all' && item.difficulty !== gcseDiffFilter) return false;
      if (!searchQuery) return true;
      return (
        item.greek.toLowerCase().includes(searchQuery) ||
        item.english.toLowerCase().includes(searchQuery) ||
        item.exampleEl.toLowerCase().includes(searchQuery) ||
        item.exampleEn.toLowerCase().includes(searchQuery)
      );
    });
  }, [snapshot.gcse.vocabulary, gcseThemeFilter, gcseDiffFilter, searchQuery]);

  const examPack = snapshot.gcse.examPacks[gcseExamTier];

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'vocab', label: `Vocabulary (${snapshot.gcse.vocabulary.length})` },
            { id: 'verbs', label: `Verb Conjugations (${snapshot.gcse.verbs.length})` },
            { id: 'exams', label: 'Exam Practice (Foundation & Higher)' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setGcseTab(t.id)}
            className={`rounded-full border px-3 py-1 text-xs font-black ${
              gcseTab === t.id
                ? 'border-aegean-navy bg-aegean-navy text-cycladic-white'
                : 'border-aegean-border bg-cycladic-white text-aegean-navy-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {gcseTab === 'vocab' ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter GCSE Theme"
              value={gcseThemeFilter}
              onChange={(e) => setGcseThemeFilter(e.target.value as 'all' | GcseThemeId)}
              className="rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 py-1.5 text-xs font-bold text-aegean-navy"
            >
              <option value="all">All 5 GCSE Themes</option>
              {snapshot.gcse.themes.map((th) => (
                <option key={th.id} value={th.id}>
                  Theme {th.themeNumber}: {th.titleEn}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter GCSE Difficulty"
              value={gcseDiffFilter}
              onChange={(e) => setGcseDiffFilter(e.target.value as 'all' | GcseDifficulty)}
              className="rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 py-1.5 text-xs font-bold text-aegean-navy"
            >
              <option value="all">All Difficulty Tiers</option>
              {Object.values(snapshot.gcse.difficultyMeta).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.labelEn} ({d.gradeBand})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredGcseVocab.map((item) => (
              <MythCard key={item.id} interactive={false} className="p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-black text-aegean-navy">{item.greek}</span>
                    <span className="ml-2 text-sm font-bold text-aegean-cobalt">
                      — {item.english}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MythBadge tone="cobalt">{item.themeId}</MythBadge>
                    <MythBadge tone="gold">{item.difficulty}</MythBadge>
                  </div>
                </div>
                <p className="mt-1.5 text-xs font-bold text-aegean-navy">{item.exampleEl}</p>
                <p className="text-xs font-semibold text-aegean-navy-muted">{item.exampleEn}</p>
                <FlagBadgeList flags={item.flags} />
              </MythCard>
            ))}
          </div>
        </div>
      ) : null}

      {gcseTab === 'verbs' ? (
        <div className="flex flex-col gap-4">
          {snapshot.gcse.verbs
            .filter(
              (v) =>
                !searchQuery ||
                v.greek.toLowerCase().includes(searchQuery) ||
                v.english.toLowerCase().includes(searchQuery),
            )
            .map((verb) => (
              <MythCard key={verb.id} interactive={false} className="p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-black text-aegean-navy">
                    {verb.greek}{' '}
                    <span className="text-aegean-cobalt">— {verb.english}</span>
                  </h3>
                  <span className="text-xs font-bold text-aegean-navy-muted">
                    {verb.grammarTipEn}
                  </span>
                </div>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b-2 border-aegean-border text-aegean-navy-muted">
                        <th className="py-1.5 pr-3 font-black">Pronoun</th>
                        {snapshot.gcse.verbTenses.map((t) => (
                          <th key={t.tense} className="py-1.5 pr-3 font-black">
                            {t.titleEn} ({t.titleEl})
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {snapshot.gcse.pronouns.map((p) => (
                        <tr key={p.key} className="border-b border-aegean-border/50">
                          <td className="py-1.5 pr-3 font-bold text-aegean-navy">
                            {p.greek}{' '}
                            <span className="text-aegean-navy-muted">({p.english})</span>
                          </td>
                          {snapshot.gcse.verbTenses.map((t) => (
                            <td
                              key={t.tense}
                              className="py-1.5 pr-3 font-black text-aegean-cobalt"
                            >
                              {verb.conjugations[t.tense][p.key]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </MythCard>
            ))}
        </div>
      ) : null}

      {gcseTab === 'exams' ? (
        <div className="flex flex-col gap-4">
          <div className="flex gap-2">
            {(['gcse-exam-foundation', 'gcse-exam-higher'] as const).map((tierId) => {
              const pack = snapshot.gcse.examPacks[tierId];
              return (
                <button
                  key={tierId}
                  type="button"
                  onClick={() => setGcseExamTier(tierId)}
                  className={`rounded-xl border-2 px-3.5 py-2 text-xs font-black ${
                    gcseExamTier === tierId
                      ? 'border-aegean-cobalt bg-aegean-cobalt text-cycladic-white'
                      : 'border-aegean-border bg-cycladic-white text-aegean-navy'
                  }`}
                >
                  {pack.tierLabelEn} ({pack.gradeBand})
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-4">
            <h3 className="text-base font-black text-aegean-navy">
              Reading Comprehension ({examPack.readingPassages.length} passages)
            </h3>
            {examPack.readingPassages.map((rp) => (
              <MythCard key={rp.id} interactive={false} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-black text-aegean-navy">
                    {rp.titleEl} — {rp.titleEn}
                  </h4>
                  <MythBadge tone="cobalt">{rp.themeId}</MythBadge>
                </div>
                <p className="mt-2 rounded-xl bg-aegean-mist/70 p-3 text-sm font-bold leading-relaxed text-aegean-navy">
                  {rp.passageEl}
                </p>
                <div className="mt-3 flex flex-col gap-2">
                  {rp.statements.map((st) => (
                    <div
                      key={st.id}
                      className="rounded-xl border border-aegean-border p-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-black text-aegean-navy">{st.statementEn}</p>
                        <MythBadge
                          tone={
                            st.answer === 'true'
                              ? 'olive'
                              : st.answer === 'false'
                                ? 'gold'
                                : 'cobalt'
                          }
                        >
                          Answer: {st.answer.toUpperCase()}
                        </MythBadge>
                      </div>
                      <p className="mt-0.5 font-bold text-aegean-navy-muted">
                        {st.statementEl}
                      </p>
                      <p className="mt-1 text-[11px] font-semibold text-aegean-navy-muted">
                        Explanation: {st.explanationEn}
                      </p>
                    </div>
                  ))}
                </div>
              </MythCard>
            ))}

            <h3 className="text-base font-black text-aegean-navy">
              Translation Tasks ({examPack.translationTasks.length})
            </h3>
            {examPack.translationTasks.map((tr) => (
              <MythCard key={tr.id} interactive={false} className="p-4">
                <p className="text-sm font-black text-aegean-navy">
                  EN Prompt: {tr.englishPrompt}
                </p>
                <p className="mt-1 text-sm font-black text-olive-green">
                  Expected EL: {tr.expectedGreek}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="text-[11px] font-black text-aegean-navy-muted">
                    Accepted tokens:
                  </span>
                  {tr.correctTokens.map((t, idx) => (
                    <span
                      key={idx}
                      className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-black text-aegean-navy"
                    >
                      {idx + 1}. {t}
                    </span>
                  ))}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <span className="text-[11px] font-black text-aegean-navy-muted">
                    Distractor tokens:
                  </span>
                  {tr.distractorTokens.map((t, idx) => (
                    <span
                      key={idx}
                      className="rounded bg-aegean-mist px-2 py-0.5 text-xs font-bold text-aegean-navy-muted"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-xs font-semibold text-aegean-navy-muted">
                  Hint: {tr.grammarHintEn} ({tr.grammarHintEl})
                </p>
              </MythCard>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
