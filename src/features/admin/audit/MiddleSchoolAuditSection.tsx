import { useState } from 'react';
import { MythBadge, MythCard } from '../../../components/ui/MythPrimitives';
import type { ContentAuditSnapshot } from '../../../core/contentAuditCatalog';
import { FlagBadgeList } from './AuditMediaPreviews';

type MiddleSchoolSubTab = 'articles' | 'sentences' | 'dialogues';

interface MiddleSchoolAuditSectionProps {
  snapshot: ContentAuditSnapshot;
  searchQuery: string;
}

export function MiddleSchoolAuditSection({
  snapshot,
  searchQuery,
}: MiddleSchoolAuditSectionProps) {
  const [msTab, setMsTab] = useState<MiddleSchoolSubTab>('articles');

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'articles', label: `Articles (${snapshot.middleSchool.articles.length})` },
            { id: 'sentences', label: `Sentence Builder (${snapshot.middleSchool.sentences.length})` },
            { id: 'dialogues', label: `Dialogues (${snapshot.middleSchool.dialogues.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setMsTab(t.id)}
            className={`rounded-full border px-3 py-1 text-xs font-black ${
              msTab === t.id
                ? 'border-aegean-navy bg-aegean-navy text-cycladic-white'
                : 'border-aegean-border bg-cycladic-white text-aegean-navy-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {msTab === 'articles' ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {snapshot.middleSchool.articles
            .filter(
              (a) =>
                !searchQuery ||
                a.nounEl.toLowerCase().includes(searchQuery) ||
                a.wordEn.toLowerCase().includes(searchQuery) ||
                a.levelId.toLowerCase().includes(searchQuery),
            )
            .map((item) => (
              <MythCard key={item.id} interactive={false} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{item.emoji}</span>
                    <span className="rounded-lg bg-olive-green px-2 py-0.5 text-sm font-black text-cycladic-white">
                      {item.article}
                    </span>
                    <span className="text-base font-black text-aegean-navy">{item.nounEl}</span>
                    <span className="text-sm font-bold text-aegean-cobalt">
                      — {item.wordEn}
                    </span>
                  </div>
                  <MythBadge tone="cobalt">{item.levelId}</MythBadge>
                </div>
                <p className="mt-2 text-xs font-bold text-aegean-navy">{item.ruleHintEl}</p>
                <p className="text-xs font-semibold text-aegean-navy-muted">
                  {item.ruleHintEn}
                </p>
              </MythCard>
            ))}
        </div>
      ) : null}

      {msTab === 'sentences' ? (
        <div className="flex flex-col gap-3">
          {snapshot.middleSchool.sentences
            .filter(
              (s) =>
                !searchQuery ||
                s.english.toLowerCase().includes(searchQuery) ||
                s.tokensEl.join(' ').toLowerCase().includes(searchQuery),
            )
            .map((item) => (
              <MythCard key={item.id} interactive={false} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-black text-aegean-navy">
                    {item.emoji} {item.english}
                  </p>
                  <MythBadge tone="cobalt">{item.levelId}</MythBadge>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {item.tokensEl.map((tok, idx) => (
                    <span
                      key={idx}
                      className="rounded-lg border border-olive-green/40 bg-emerald-50 px-2.5 py-1 text-xs font-black text-aegean-navy"
                    >
                      {idx + 1}. {tok}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-xs font-semibold text-aegean-navy-muted">
                  Grammar tip: {item.grammarTipEn}
                </p>
              </MythCard>
            ))}
        </div>
      ) : null}

      {msTab === 'dialogues' ? (
        <div className="flex flex-col gap-3">
          {snapshot.middleSchool.dialogues
            .filter(
              (d) =>
                !searchQuery ||
                d.scenarioEn.toLowerCase().includes(searchQuery) ||
                d.speakerPromptEl.toLowerCase().includes(searchQuery) ||
                d.speakerPromptEn.toLowerCase().includes(searchQuery),
            )
            .map((item) => (
              <MythCard key={item.id} interactive={false} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-black uppercase tracking-wider text-aegean-cobalt">
                    {item.scenarioEl} • {item.scenarioEn}
                  </p>
                  <MythBadge tone="cobalt">{item.levelId}</MythBadge>
                </div>
                <p className="mt-1.5 text-sm font-black text-aegean-navy">
                  Prompt: {item.speakerPromptEl}
                </p>
                <p className="text-xs font-bold text-aegean-navy-muted">
                  {item.speakerPromptEn}
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {item.options.map((opt, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl border-2 p-2.5 text-xs ${
                        opt.correct
                          ? 'border-olive-green bg-emerald-50'
                          : 'border-aegean-border bg-aegean-mist/50'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-black uppercase ${
                          opt.correct ? 'text-olive-green' : 'text-aegean-navy-muted'
                        }`}
                      >
                        {opt.correct ? '✓ Correct Answer' : 'Distractor'}
                      </span>
                      <p className="mt-1 font-black text-aegean-navy">{opt.textEl}</p>
                      <p className="font-semibold text-aegean-navy-muted">{opt.textEn}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-xs font-semibold text-aegean-navy-muted">
                  Explanation: {item.explanationEn}
                </p>
                <FlagBadgeList flags={item.flags} />
              </MythCard>
            ))}
        </div>
      ) : null}
    </section>
  );
}
