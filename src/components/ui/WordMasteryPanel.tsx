import { useState, type ReactNode } from 'react';
import { BookOpenCheck, Sparkles, Volume2 } from 'lucide-react';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import type { WordMasterySummary } from '../../core/wordMasteryInsights';
import { playGreekAudio } from '../../services/mythAudio';
import { MythBadge, MythCard } from './MythPrimitives';

export interface WordMasteryPanelProps {
  summary: WordMasterySummary;
  subjectName?: string;
  subtitle?: string;
  loading?: boolean;
  headerRight?: ReactNode;
  className?: string;
}

export function WordMasteryPanel({
  summary,
  subjectName,
  subtitle,
  loading = false,
  headerRight,
  className = '',
}: WordMasteryPanelProps) {
  const [activeWordId, setActiveWordId] = useState<GreekAudioId | null>(null);

  const overallPct =
    summary.totalCatalogWords > 0
      ? Math.round((summary.uniqueWordsPractised / summary.totalCatalogWords) * 100)
      : 0;

  const handlePlayWord = (wordId: GreekAudioId) => {
    playGreekAudio(wordId);
    setActiveWordId(wordId);
    window.setTimeout(() => {
      setActiveWordId((prev) => (prev === wordId ? null : prev));
    }, 650);
  };

  return (
    <MythCard interactive={false} className={`flex flex-col gap-4 p-4 sm:p-6 ${className}`}>
      {/* Header Row */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-aegean-border bg-aegean-mist text-aegean-cobalt"
            >
              <BookOpenCheck className="h-4 w-4" strokeWidth={2.6} />
            </span>
            <h2 className="text-[18px] sm:text-[21px] font-black text-aegean-navy leading-tight">
              Ελληνικό Λεξιλόγιο • Greek Word Mastery
              {subjectName ? (
                <span className="text-aegean-cobalt"> — {subjectName}</span>
              ) : null}
            </h2>
          </div>
          <p className="mt-1 text-xs sm:text-sm font-bold text-aegean-navy-muted">
            {subtitle ??
              'Πάτησε οποιαδήποτε λέξη για να ακούσεις τη φυσική ελληνική προφορά • Tap any Greek word to hear native pronunciation.'}
          </p>
        </div>

        {headerRight ? (
          <div className="flex flex-wrap items-center gap-2 shrink-0">{headerRight}</div>
        ) : null}
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3">
        <div className="myth-panel-static rounded-[16px] p-3.5 sm:p-4 tabular-nums">
          <p className="text-[11px] sm:text-xs font-black text-aegean-navy-muted leading-snug">
            Λέξεις που εξασκήθηκαν • Words Practised
          </p>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-aegean-cobalt">
              {loading ? '—' : summary.uniqueWordsPractised}
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-aegean-navy-muted">
              / {summary.totalCatalogWords} ({overallPct}%)
            </span>
          </div>
          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full border border-aegean-border bg-cycladic-white"
            role="progressbar"
            aria-valuenow={overallPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Overall Greek vocabulary progress"
          >
            <div
              className="h-full rounded-full bg-aegean-cobalt transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(overallPct > 0 ? 4 : 0, overallPct))}%` }}
            />
          </div>
        </div>

        <div className="myth-panel-static rounded-[16px] p-3.5 sm:p-4 tabular-nums">
          <p className="text-[11px] sm:text-xs font-black text-aegean-navy-muted leading-snug">
            Συνολικές Ακροάσεις • Total Listens
          </p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-olive-green">
              {loading ? '—' : summary.totalInteractions}
            </span>
            <MythBadge tone="olive" className="hidden sm:inline-flex">
              {summary.totalInteractions === 1 ? '1 listen' : `${summary.totalInteractions} listens`}
            </MythBadge>
          </div>
          <p className="mt-1.5 text-[11px] sm:text-xs font-bold text-aegean-navy-muted">
            Χωριό, Παραμύθια &amp; Παιχνίδια • Village, Stories &amp; Games
          </p>
        </div>
      </div>

      {/* Theme Progress Bars */}
      <div>
        <p className="mb-2 text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
          Θεματικές Ενότητες • Progress by Theme
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {summary.themeProgress.map((theme) => (
            <div
              key={theme.id}
              className="rounded-[14px] border-2 border-aegean-border bg-aegean-mist/55 px-3 py-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-aegean-navy">
                <span className="flex min-w-0 items-center gap-1.5 truncate">
                  <span aria-hidden="true">{theme.emoji}</span>
                  <span className="truncate">
                    {theme.labelEl}{' '}
                    <span className="font-bold text-aegean-navy-muted">• {theme.labelEn}</span>
                  </span>
                </span>
                <span className="shrink-0 tabular-nums text-aegean-cobalt font-black">
                  {theme.practisedCount}/{theme.totalCount}
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full border border-aegean-border bg-cycladic-white">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    theme.percent >= 50 ? 'bg-olive-green' : 'bg-aegean-cobalt'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.max(theme.practisedCount > 0 ? 6 : 0, theme.percent))}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Empty State vs Most Practised Words */}
      {summary.totalInteractions === 0 ? (
        <div className="rounded-[16px] border-2 border-dashed border-aegean-border bg-olympus-cream/70 p-4">
          <div className="flex items-start gap-2.5">
            <span
              aria-hidden="true"
              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-olympus-gold-border bg-olympus-gold text-aegean-navy"
            >
              <Sparkles className="h-4 w-4" strokeWidth={2.5} />
            </span>
            <div>
              <p className="text-sm font-black text-aegean-navy">
                Ξεκινήστε την ελληνική εξερεύνηση! • Ready to begin!
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-aegean-navy-muted">
                Tap objects in the 3D Village, Stories, or Mini-Games to see Greek words practised here! Try tapping a starter word below together:
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div>
          <p className="mb-2 text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Συχνότερες Λέξεις • Most Practised Words
          </p>
          <div className="flex flex-wrap gap-2">
            {summary.topPractisedWords.map((word) => {
              const isPlaying = activeWordId === word.wordId;
              return (
                <button
                  key={word.wordId}
                  type="button"
                  onClick={() => handlePlayWord(word.wordId)}
                  aria-label={`Listen to ${word.greek} (${word.english}), practised ${word.count} times`}
                  className={`myth-tactile myth-btn-white inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-left ${
                    isPlaying ? 'ring-2 ring-olympus-gold' : ''
                  }`}
                >
                  <Volume2
                    className="h-3.5 w-3.5 shrink-0 text-aegean-cobalt"
                    aria-hidden="true"
                  />
                  <span className="text-[13.5px] font-black text-aegean-navy">{word.greek}</span>
                  <span className="text-[12px] font-bold text-aegean-navy-muted">
                    • {word.english}
                  </span>
                  <span className="inline-flex min-w-[24px] items-center justify-center rounded-full border border-olympus-gold-border bg-olympus-gold px-1.5 py-0.5 text-[11px] font-black text-aegean-navy tabular-nums">
                    ×{word.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Suggested Next Words */}
      {summary.suggestedNextWords.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            {summary.totalInteractions === 0
              ? 'Πρώτες Λέξεις • Starter Words to Preview'
              : 'Δοκιμάστε Μαζί • Try Next Together'}
          </p>
          <div className="flex flex-wrap gap-2">
            {summary.suggestedNextWords.map((word) => {
              const isPlaying = activeWordId === word.wordId;
              return (
                <button
                  key={word.wordId}
                  type="button"
                  onClick={() => handlePlayWord(word.wordId)}
                  aria-label={`Listen to ${word.greek} (${word.english}) in Greek`}
                  className={`myth-tactile myth-btn-gold inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-left ${
                    isPlaying ? 'ring-2 ring-aegean-cobalt' : ''
                  }`}
                >
                  <Volume2
                    className="h-3.5 w-3.5 shrink-0 text-aegean-navy"
                    aria-hidden="true"
                  />
                  <span className="text-[13.5px] font-black text-aegean-navy">{word.greek}</span>
                  <span className="text-[12px] font-extrabold text-aegean-navy/85">
                    • {word.english}
                  </span>
                  {word.phonetic ? (
                    <span className="hidden text-[11px] font-bold italic text-aegean-navy/80 sm:inline">
                      ({word.phonetic})
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </MythCard>
  );
}
