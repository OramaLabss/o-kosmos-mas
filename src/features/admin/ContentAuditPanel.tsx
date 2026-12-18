import { useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  Scale,
  Search,
  Sparkles,
} from 'lucide-react';
import { MythCard } from '../../components/ui/MythPrimitives';
import { buildContentAuditSnapshot } from '../../core/contentAuditCatalog';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import type { AesopFable, VocabularyWord } from '../../core/types';
import { playGreekAudio } from '../../services/mythAudio';
import { AlphabetAuditSection } from './audit/AlphabetAuditSection';
import { GcseAuditSection } from './audit/GcseAuditSection';
import { MiddleSchoolAuditSection } from './audit/MiddleSchoolAuditSection';
import { QuestsAuditSection } from './audit/QuestsAuditSection';
import { ScoringRulesSection } from './audit/ScoringRulesSection';
import { StoriesAuditSection } from './audit/StoriesAuditSection';
import { VocabAuditSection, type VocabFilter } from './audit/VocabAuditSection';

type AuditSubTab =
  | 'vocab'
  | 'quests'
  | 'alphabet'
  | 'stories'
  | 'middle_school'
  | 'gcse'
  | 'scoring';

interface ContentAuditPanelProps {
  cloudVocabularyWords: readonly VocabularyWord[];
  cloudFables: readonly AesopFable[];
}

export function ContentAuditPanel({
  cloudVocabularyWords,
  cloudFables,
}: ContentAuditPanelProps) {
  const snapshot = useMemo(
    () =>
      buildContentAuditSnapshot({
        cloudVocabularyWords,
        cloudFables,
      }),
    [cloudVocabularyWords, cloudFables],
  );

  const [subTab, setSubTab] = useState<AuditSubTab>('vocab');
  const [search, setSearch] = useState('');
  const [vocabFilter, setVocabFilter] = useState<VocabFilter>('all');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);

  const handlePlayAudio = (id: GreekAudioId) => {
    setActiveAudioId(id);
    playGreekAudio(id, {
      onEnded: () => setActiveAudioId((cur) => (cur === id ? null : cur)),
    });
  };

  const handleImageError = (url: string) => {
    setBrokenImages((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const searchQuery = search.trim().toLowerCase();
  const brokenImageCount = Object.keys(brokenImages).length;
  const { summary } = snapshot;

  return (
    <div className="flex flex-col gap-5">
      {/* Audit KPI Strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <MythCard interactive={false} className="p-4">
          <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">
            Vocabulary Words
          </p>
          <p className="mt-1 text-2xl font-black text-aegean-navy tabular-nums">
            {summary.totalVocab}
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-olive-green">
            {summary.vocabWithImages} images • {summary.vocabMissingImages} emoji-only
          </p>
        </MythCard>

        <MythCard interactive={false} className="p-4">
          <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">
            Shared Images
          </p>
          <p
            className={`mt-1 text-2xl font-black tabular-nums ${
              summary.vocabSharedImages > 0 ? 'text-amber-600' : 'text-olive-green'
            }`}
          >
            {summary.vocabSharedImages}
          </p>
          <button
            type="button"
            onClick={() => {
              setSubTab('vocab');
              setVocabFilter('shared_image');
            }}
            className="mt-0.5 text-left text-[11px] font-black text-aegean-cobalt hover:underline"
          >
            Filter shared words →
          </button>
        </MythCard>

        <MythCard interactive={false} className="p-4">
          <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">
            DB vs Code Drift
          </p>
          <p
            className={`mt-1 text-2xl font-black tabular-nums ${
              summary.vocabDbDrift > 0 ? 'text-amber-600' : 'text-aegean-navy'
            }`}
          >
            {summary.vocabDbDrift}
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">
            {cloudVocabularyWords.length > 0
              ? `${cloudVocabularyWords.length} live DB rows loaded`
              : 'Code fallback active'}
          </p>
        </MythCard>

        <MythCard interactive={false} className="p-4">
          <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">
            Integrity Alerts
          </p>
          <p
            className={`mt-1 text-2xl font-black tabular-nums ${
              summary.totalErrorFlags > 0 || brokenImageCount > 0
                ? 'text-danger'
                : summary.totalWarningFlags > 0
                  ? 'text-amber-600'
                  : 'text-olive-green'
            }`}
          >
            {summary.totalErrorFlags + summary.totalWarningFlags + brokenImageCount}
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">
            {summary.totalErrorFlags} errors • {summary.totalWarningFlags} warnings
            {brokenImageCount > 0 ? ` • ${brokenImageCount} 404 imgs` : ''}
          </p>
        </MythCard>

        <MythCard interactive={false} className="p-4">
          <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">
            Curriculum Scope
          </p>
          <p className="mt-1 text-2xl font-black text-aegean-navy tabular-nums">
            {summary.totalAlphabetLetters +
              summary.totalIslandSteps +
              summary.totalMiddleSchoolItems +
              summary.totalGcseItems}
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">
            {summary.totalStories} fables • {summary.totalVillageItems} village items
          </p>
        </MythCard>
      </section>

      {/* Sub-navigation & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Content Audit Areas"
          className="inline-flex flex-wrap gap-1 rounded-2xl border-2 border-aegean-border bg-cycladic-white p-1"
        >
          {(
            [
              { id: 'vocab', label: 'Vocab & Images', icon: ImageIcon, count: summary.totalVocab },
              {
                id: 'quests',
                label: 'Quests & Village',
                icon: Compass,
                count: summary.totalIslandSteps + summary.totalVillageItems,
              },
              {
                id: 'alphabet',
                label: 'Alphabet & Tracing',
                icon: Sparkles,
                count: summary.totalAlphabetLetters,
              },
              { id: 'stories', label: 'Stories & Hotspots', icon: BookOpen, count: summary.totalStories },
              {
                id: 'middle_school',
                label: 'Middle School',
                icon: Layers,
                count: summary.totalMiddleSchoolItems,
              },
              { id: 'gcse', label: 'GCSE', icon: GraduationCap, count: summary.totalGcseItems },
              { id: 'scoring', label: 'Scoring & Rules', icon: Scale, count: snapshot.scoringRules.length },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`myth-tactile inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black transition-colors ${
                  active
                    ? 'bg-aegean-cobalt text-cycladic-white'
                    : 'text-aegean-navy-muted hover:text-aegean-navy'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active
                      ? 'bg-cycladic-white/20 text-cycladic-white'
                      : 'bg-aegean-mist text-aegean-navy'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {subTab !== 'scoring' && subTab !== 'stories' ? (
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aegean-navy-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter Greek, English, ID, image..."
              className="w-full rounded-xl border-2 border-aegean-border bg-cycladic-white py-2 pl-9 pr-3 text-sm font-bold text-aegean-navy placeholder:text-aegean-navy-muted focus:border-aegean-cobalt focus:outline-none"
            />
          </div>
        ) : null}
      </div>

      {subTab === 'vocab' ? (
        <VocabAuditSection
          snapshot={snapshot}
          searchQuery={searchQuery}
          vocabFilter={vocabFilter}
          onVocabFilterChange={setVocabFilter}
          brokenImages={brokenImages}
          onImageError={handleImageError}
          activeAudioId={activeAudioId}
          onPlayAudio={handlePlayAudio}
        />
      ) : null}

      {subTab === 'quests' ? (
        <QuestsAuditSection
          snapshot={snapshot}
          searchQuery={searchQuery}
          activeAudioId={activeAudioId}
          onPlayAudio={handlePlayAudio}
        />
      ) : null}

      {subTab === 'alphabet' ? (
        <AlphabetAuditSection
          snapshot={snapshot}
          searchQuery={searchQuery}
          activeAudioId={activeAudioId}
          onPlayAudio={handlePlayAudio}
        />
      ) : null}

      {subTab === 'stories' ? (
        <StoriesAuditSection
          snapshot={snapshot}
          activeAudioId={activeAudioId}
          onPlayAudio={handlePlayAudio}
        />
      ) : null}

      {subTab === 'middle_school' ? (
        <MiddleSchoolAuditSection snapshot={snapshot} searchQuery={searchQuery} />
      ) : null}

      {subTab === 'gcse' ? (
        <GcseAuditSection snapshot={snapshot} searchQuery={searchQuery} />
      ) : null}

      {subTab === 'scoring' ? <ScoringRulesSection snapshot={snapshot} /> : null}
    </div>
  );
}
