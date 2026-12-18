import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  Scale,
  Search,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../components/ui/MythPrimitives';
import {
  buildContentAuditSnapshot,
  type AuditFlag,
  type VocabAuditItem,
} from '../../core/contentAuditCatalog';
import type { GcseDifficulty, GcseExamLevelId, GcseThemeId } from '../../core/gcseCurriculum';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import { normalizeGreekLetters } from '../../core/miniGamesEngine';
import type { AesopFable, VocabularyWord } from '../../core/types';
import { playGreekAudio } from '../../services/mythAudio';

type AuditSubTab =
  | 'vocab'
  | 'quests'
  | 'alphabet'
  | 'stories'
  | 'middle_school'
  | 'gcse'
  | 'scoring';

type VocabFilter = 'all' | 'has_image' | 'shared_image' | 'missing_image' | 'flagged';
type MiddleSchoolSubTab = 'articles' | 'sentences' | 'dialogues';
type GcseSubTab = 'vocab' | 'verbs' | 'exams';

interface ContentAuditPanelProps {
  cloudVocabularyWords: readonly VocabularyWord[];
  cloudFables: readonly AesopFable[];
}

function FlagBadgeList({ flags }: { flags: readonly AuditFlag[] }) {
  if (flags.length === 0) return null;
  return (
    <div className="mt-2 flex flex-col gap-1">
      {flags.map((flag, idx) => (
        <div
          key={`${flag.code}-${idx}`}
          className={`flex items-start gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold ${
            flag.severity === 'error'
              ? 'border-danger/40 bg-[#FEF2F2] text-danger'
              : flag.severity === 'warning'
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-aegean-border bg-aegean-mist text-aegean-navy-muted'
          }`}
        >
          {flag.severity === 'error' ? (
            <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          <span>{flag.message}</span>
        </div>
      ))}
    </div>
  );
}

function AudioPlayButton({
  audioId,
  activeAudioId,
  onPlay,
  label = 'Play',
}: {
  audioId: GreekAudioId | null | undefined;
  activeAudioId: string | null;
  onPlay: (id: GreekAudioId) => void;
  label?: string;
}) {
  if (!audioId) return null;
  const isPlaying = activeAudioId === audioId;
  return (
    <button
      type="button"
      onClick={() => onPlay(audioId)}
      className={`myth-tactile inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-black transition-colors ${
        isPlaying
          ? 'border-aegean-cobalt bg-aegean-cobalt text-cycladic-white'
          : 'border-aegean-border bg-cycladic-white text-aegean-navy hover:bg-aegean-mist'
      }`}
      title={`Play Greek audio: ${audioId}`}
    >
      <Volume2 className="h-3 w-3" />
      <span>{label}</span>
    </button>
  );
}

function VocabImagePreview({
  item,
  brokenImages,
  onImageError,
}: {
  item: VocabAuditItem;
  brokenImages: Record<string, boolean>;
  onImageError: (url: string) => void;
}) {
  const isBroken = item.imageUrl ? Boolean(brokenImages[item.imageUrl]) : false;

  if (!item.imageUrl) {
    return (
      <div className="flex h-36 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-aegean-border bg-aegean-mist/70 p-3 text-center">
        <span className="text-5xl" aria-hidden="true">
          {item.emoji}
        </span>
        <span className="mt-2 rounded-full bg-cycladic-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-aegean-navy-muted">
          Emoji Fallback Only
        </span>
      </div>
    );
  }

  if (isBroken) {
    return (
      <div className="flex h-36 w-full flex-col items-center justify-center rounded-xl border-2 border-danger/50 bg-[#FEF2F2] p-3 text-center">
        <XCircle className="h-7 w-7 text-danger" />
        <span className="mt-1.5 text-xs font-black text-danger">Broken Image URL</span>
        <span className="mt-0.5 break-all font-mono text-[10px] text-danger/80">
          {item.imageUrl}
        </span>
      </div>
    );
  }

  return (
    <div className="relative h-36 w-full overflow-hidden rounded-xl border-2 border-aegean-border bg-aegean-mist">
      <img
        src={item.imageUrl}
        alt={`${item.wordEn} (${item.wordEl})`}
        loading="lazy"
        onError={() => onImageError(item.imageUrl!)}
        className="h-full w-full object-contain p-1.5"
      />
      <span
        className="absolute left-2 top-2 rounded-full bg-cycladic-white/90 px-2 py-0.5 text-xs shadow-sm"
        title="Emoji fallback"
      >
        {item.emoji}
      </span>
      {item.sharedImageWithIds.length > 0 ? (
        <span className="absolute right-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-aegean-navy shadow-sm">
          Shared ×{item.sharedImageWithIds.length + 1}
        </span>
      ) : null}
    </div>
  );
}

function LetterStrokePreview({
  strokes,
  upper,
}: {
  strokes: Array<Array<{ x: number; y: number }>>;
  upper: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className="h-24 w-24 shrink-0 rounded-xl border-2 border-aegean-border bg-aegean-mist"
      aria-label={`Guide strokes for ${upper}`}
    >
      <line x1="0" y1="50" x2="100" y2="50" stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1" />
      <line x1="50" y1="0" x2="50" y2="100" stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1" />
      {strokes.map((stroke, idx) => {
        if (stroke.length === 0) return null;
        const points = stroke.map((p) => `${(p.x * 100).toFixed(1)},${(p.y * 100).toFixed(1)}`).join(' ');
        const start = stroke[0];
        return (
          <g key={idx}>
            <polyline
              points={points}
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={start.x * 100} cy={start.y * 100} r="6.5" fill="#F59E0B" />
            <text
              x={start.x * 100}
              y={start.y * 100 + 3}
              textAnchor="middle"
              fontSize="8"
              fontWeight="900"
              fill="#0F172A"
            >
              {idx + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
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

  // Stories state
  const [selectedStoryId, setSelectedStoryId] = useState<string>(
    () => snapshot.stories[0]?.id ?? '',
  );

  // Middle School state
  const [msTab, setMsTab] = useState<MiddleSchoolSubTab>('articles');

  // GCSE state
  const [gcseTab, setGcseTab] = useState<GcseSubTab>('vocab');
  const [gcseThemeFilter, setGcseThemeFilter] = useState<'all' | GcseThemeId>('all');
  const [gcseDiffFilter, setGcseDiffFilter] = useState<'all' | GcseDifficulty>('all');
  const [gcseExamTier, setGcseExamTier] = useState<GcseExamLevelId>('gcse-exam-foundation');

  // Scoring tester state
  const [normalizerInput, setNormalizerInput] = useState('Καλημέρα! Γεια σου, λαγός');

  const handlePlayAudio = (id: GreekAudioId) => {
    setActiveAudioId(id);
    playGreekAudio(id, {
      onEnded: () => setActiveAudioId((cur) => (cur === id ? null : cur)),
    });
  };

  const handleImageError = (url: string) => {
    setBrokenImages((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const q = search.trim().toLowerCase();

  const filteredVocab = useMemo(() => {
    return snapshot.vocab.filter((item) => {
      if (vocabFilter === 'has_image' && !item.imageUrl) return false;
      if (vocabFilter === 'shared_image' && item.sharedImageWithIds.length === 0) return false;
      if (vocabFilter === 'missing_image' && item.imageUrl) return false;
      if (
        vocabFilter === 'flagged' &&
        !item.flags.some((f) => f.severity === 'error' || f.severity === 'warning')
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.wordEl.toLowerCase().includes(q) ||
        item.wordEn.toLowerCase().includes(q) ||
        item.phonetic.toLowerCase().includes(q) ||
        (item.imageUrl ?? '').toLowerCase().includes(q) ||
        item.usedIn.some((u) => u.toLowerCase().includes(q))
      );
    });
  }, [snapshot.vocab, vocabFilter, q]);

  const filteredQuests = useMemo(() => {
    if (!q) return snapshot.islandQuestSteps;
    return snapshot.islandQuestSteps.filter(
      (s) =>
        s.levelId.toLowerCase().includes(q) ||
        s.promptEl.toLowerCase().includes(q) ||
        s.promptEn.toLowerCase().includes(q) ||
        s.options.some(
          (o) => o.el.toLowerCase().includes(q) || o.en.toLowerCase().includes(q),
        ),
    );
  }, [snapshot.islandQuestSteps, q]);

  const filteredVillage = useMemo(() => {
    if (!q) return snapshot.villageItems;
    return snapshot.villageItems.filter(
      (v) =>
        v.wordEl.toLowerCase().includes(q) ||
        v.wordEn.toLowerCase().includes(q) ||
        v.zoneLabelEn.toLowerCase().includes(q) ||
        v.hintEn.toLowerCase().includes(q) ||
        v.hintEl.toLowerCase().includes(q),
    );
  }, [snapshot.villageItems, q]);

  const filteredAlphabet = useMemo(() => {
    if (!q) return snapshot.alphabet;
    return snapshot.alphabet.filter(
      (a) =>
        a.upper.toLowerCase().includes(q) ||
        a.nameEl.toLowerCase().includes(q) ||
        a.nameEn.toLowerCase().includes(q) ||
        a.targetWords.some(
          (w) => w.wordEl.toLowerCase().includes(q) || w.wordEn.toLowerCase().includes(q),
        ),
    );
  }, [snapshot.alphabet, q]);

  const selectedStory = useMemo(
    () => snapshot.stories.find((s) => s.id === selectedStoryId) ?? snapshot.stories[0] ?? null,
    [snapshot.stories, selectedStoryId],
  );

  const filteredGcseVocab = useMemo(() => {
    return snapshot.gcse.vocabulary.filter((item) => {
      if (gcseThemeFilter !== 'all' && item.themeId !== gcseThemeFilter) return false;
      if (gcseDiffFilter !== 'all' && item.difficulty !== gcseDiffFilter) return false;
      if (!q) return true;
      return (
        item.greek.toLowerCase().includes(q) ||
        item.english.toLowerCase().includes(q) ||
        item.exampleEl.toLowerCase().includes(q) ||
        item.exampleEn.toLowerCase().includes(q)
      );
    });
  }, [snapshot.gcse.vocabulary, gcseThemeFilter, gcseDiffFilter, q]);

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

      {/* 1. VOCABULARY & IMAGES */}
      {subTab === 'vocab' ? (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `All (${summary.totalVocab})` },
                { id: 'has_image', label: `Has Image (${summary.vocabWithImages})` },
                { id: 'shared_image', label: `Shared Image (${summary.vocabSharedImages})` },
                { id: 'missing_image', label: `Emoji Only (${summary.vocabMissingImages})` },
                { id: 'flagged', label: 'Warnings / Drift' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setVocabFilter(f.id)}
                className={`rounded-full border px-3 py-1 text-xs font-black transition-colors ${
                  vocabFilter === f.id
                    ? 'border-aegean-navy bg-aegean-navy text-cycladic-white'
                    : 'border-aegean-border bg-cycladic-white text-aegean-navy-muted hover:text-aegean-navy'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredVocab.map((item) => (
              <MythCard key={item.id} interactive={false} className="flex flex-col gap-2.5 p-4">
                <VocabImagePreview
                  item={item}
                  brokenImages={brokenImages}
                  onImageError={handleImageError}
                />

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-lg font-black text-aegean-navy">{item.wordEl}</h3>
                      <span className="text-sm font-extrabold text-aegean-cobalt">
                        — {item.wordEn}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-aegean-navy-muted">
                      /{item.phonetic}/ • <code className="font-mono text-[11px]">{item.id}</code>
                    </p>
                  </div>
                  <AudioPlayButton
                    audioId={item.audioId}
                    activeAudioId={activeAudioId}
                    onPlay={handlePlayAudio}
                  />
                </div>

                {item.imageUrl ? (
                  <p className="truncate rounded-lg bg-aegean-mist px-2 py-1 font-mono text-[11px] font-bold text-aegean-navy-muted" title={item.imageUrl}>
                    {item.imageUrl}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-black text-aegean-navy-muted">Letter tiles:</span>
                  <span className="rounded bg-aegean-mist px-1.5 py-0.5 font-mono font-black text-aegean-navy">
                    {item.normalizedTiles.join(' · ')}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1">
                  {item.themeLabels.map((t) => (
                    <MythBadge key={t} tone="cobalt">
                      {t}
                    </MythBadge>
                  ))}
                  {item.usedIn.slice(0, 4).map((u) => (
                    <span
                      key={u}
                      className="rounded-md border border-aegean-border bg-cycladic-white px-1.5 py-0.5 text-[10px] font-extrabold text-aegean-navy-muted"
                    >
                      {u}
                    </span>
                  ))}
                  {item.usedIn.length > 4 ? (
                    <span className="rounded-md bg-aegean-mist px-1.5 py-0.5 text-[10px] font-extrabold text-aegean-navy-muted">
                      +{item.usedIn.length - 4} more
                    </span>
                  ) : null}
                </div>

                <FlagBadgeList flags={item.flags} />
              </MythCard>
            ))}
          </div>

          {filteredVocab.length === 0 ? (
            <MythCard interactive={false} className="p-8 text-center text-sm font-bold text-aegean-navy-muted">
              No vocabulary entries match the current filter.
            </MythCard>
          ) : null}
        </section>
      ) : null}

      {/* 2. ISLAND QUESTS & VILLAGE */}
      {subTab === 'quests' ? (
        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-black text-aegean-navy">
              Island Quest Questions ({filteredQuests.length})
            </h2>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {filteredQuests.map((step) => (
                <MythCard key={step.stepId} interactive={false} className="flex flex-col gap-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MythBadge tone="cobalt">{step.levelId}</MythBadge>
                      <span className="font-mono text-xs font-bold text-aegean-navy-muted">
                        {step.stepId}
                      </span>
                    </div>
                    <AudioPlayButton
                      audioId={step.audioId}
                      activeAudioId={activeAudioId}
                      onPlay={handlePlayAudio}
                      label="Prompt Audio"
                    />
                  </div>
                  <p className="text-sm font-black text-aegean-navy">{step.promptEl}</p>
                  <p className="text-xs font-bold text-aegean-navy-muted">{step.promptEn}</p>
                  <div className="mt-1 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                    {step.options.map((opt, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xl border-2 p-2 text-xs ${
                          opt.isCorrect
                            ? 'border-olive-green bg-emerald-50 text-aegean-navy'
                            : 'border-aegean-border bg-aegean-mist/60 text-aegean-navy-muted'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-base">{opt.emoji}</span>
                          {opt.isCorrect ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-olive-green px-1.5 py-0.5 text-[10px] font-black text-cycladic-white">
                              <CheckCircle2 className="h-2.5 w-2.5" /> Answer
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold">Distractor</span>
                          )}
                        </div>
                        <p className="mt-1 font-black text-aegean-navy">{opt.el}</p>
                        <p className="text-[11px] font-bold">{opt.en}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-1 rounded-lg bg-aegean-mist px-2.5 py-1.5 text-[11px]">
                    <p className="font-bold text-aegean-navy">Hint (EL): {step.hintEl}</p>
                    <p className="font-semibold text-aegean-navy-muted">Hint (EN): {step.hintEn}</p>
                  </div>
                  <FlagBadgeList flags={step.flags} />
                </MythCard>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-black text-aegean-navy">
              Open-World Village Scavenger Hunt ({filteredVillage.length})
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredVillage.map((item) => (
                <MythCard key={`${item.zoneId}-${item.wordId}`} interactive={false} className="flex gap-3 p-3.5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-aegean-border bg-aegean-mist">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.wordEn}
                        loading="lazy"
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <span className="text-3xl">{item.emoji}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <MythBadge tone="gold">
                        {item.zoneLabelEn} ({item.zoneLabelEl})
                      </MythBadge>
                      <AudioPlayButton
                        audioId={item.wordId}
                        activeAudioId={activeAudioId}
                        onPlay={handlePlayAudio}
                      />
                    </div>
                    <p className="mt-1 text-sm font-black text-aegean-navy">
                      {item.wordEl}{' '}
                      <span className="font-bold text-aegean-cobalt">— {item.wordEn}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">
                      {item.hintEl}
                    </p>
                    <p className="text-[11px] font-semibold text-aegean-navy-muted/80">
                      {item.hintEn}
                    </p>
                    <FlagBadgeList flags={item.flags} />
                  </div>
                </MythCard>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 3. ALPHABET & TRACING */}
      {subTab === 'alphabet' ? (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredAlphabet.map((letter) => (
            <MythCard key={letter.id} interactive={false} className="flex flex-col gap-3 p-4">
              <div className="flex items-start gap-3.5">
                <LetterStrokePreview strokes={letter.guideStrokes} upper={letter.upper} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-2xl font-black text-aegean-navy">
                      {letter.upper} {letter.lower}
                    </span>
                    <span className="text-base font-black text-aegean-cobalt">
                      {letter.nameEl} ({letter.nameEn})
                    </span>
                    <MythBadge tone="olive">#{letter.index}</MythBadge>
                  </div>
                  <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
                    Phonetic: {letter.phoneticHint} • {letter.guideStrokes.length} guide stroke
                    {letter.guideStrokes.length === 1 ? '' : 's'}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-aegean-navy-muted">
                    {letter.audioPath}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="rounded-xl border border-olive-green/40 bg-emerald-50/70 p-2.5">
                  <p className="text-[10px] font-black uppercase tracking-wider text-olive-green">
                    Target Words (Correct)
                  </p>
                  <ul className="mt-1.5 flex flex-col gap-1.5">
                    {letter.targetWords.map((w) => (
                      <li key={w.wordEl} className="flex items-center justify-between gap-1 text-xs">
                        <span className="font-bold text-aegean-navy">
                          {w.emoji} {w.wordEl}{' '}
                          <span className="text-aegean-navy-muted">({w.wordEn})</span>
                        </span>
                        <AudioPlayButton
                          audioId={w.audioId}
                          activeAudioId={activeAudioId}
                          onPlay={handlePlayAudio}
                          label=""
                        />
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-aegean-border bg-aegean-mist/60 p-2.5">
                  <p className="text-[10px] font-black uppercase tracking-wider text-aegean-navy-muted">
                    Distractor Words
                  </p>
                  <ul className="mt-1.5 flex flex-col gap-1.5">
                    {letter.distractorWords.map((w) => (
                      <li key={w.wordEl} className="text-xs font-bold text-aegean-navy-muted">
                        {w.emoji} {w.wordEl} ({w.wordEn})
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-aegean-border bg-cycladic-white p-2.5">
                  <p className="text-[10px] font-black uppercase tracking-wider text-aegean-cobalt">
                    Spot-in-Word Drills
                  </p>
                  <ul className="mt-1.5 flex flex-col gap-1.5">
                    {letter.spotInWords.map((w) => (
                      <li key={w.wordEl} className="text-xs font-bold text-aegean-navy">
                        {w.emoji} {w.wordEl}{' '}
                        <span className="text-aegean-navy-muted">({w.wordEn})</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <FlagBadgeList flags={letter.flags} />
            </MythCard>
          ))}
        </section>
      ) : null}

      {/* 4. STORIES & HOTSPOTS */}
      {subTab === 'stories' ? (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {snapshot.stories.map((story) => (
              <button
                key={story.id}
                type="button"
                onClick={() => setSelectedStoryId(story.id)}
                className={`myth-tactile rounded-xl border-2 px-3.5 py-2 text-xs font-black transition-colors ${
                  selectedStory?.id === story.id
                    ? 'border-aegean-navy bg-aegean-navy text-cycladic-white'
                    : 'border-aegean-border bg-cycladic-white text-aegean-navy hover:bg-aegean-mist'
                }`}
              >
                {story.titleEn} ({story.titleEl})
              </button>
            ))}
          </div>

          {selectedStory ? (
            <div className="flex flex-col gap-4">
              <MythCard interactive={false} className="p-4">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {/* Cover image with visual hotspot pins */}
                  <div>
                    <p className="mb-2 text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                      Cover Image &amp; Clickable Word Hotspots ({selectedStory.hotspots.length})
                    </p>
                    <div className="relative overflow-hidden rounded-2xl border-2 border-aegean-border bg-aegean-navy">
                      <img
                        src={selectedStory.imageSrc}
                        alt={selectedStory.titleEn}
                        className="w-full object-cover"
                      />
                      {selectedStory.hotspots.map((hs) => (
                        <div
                          key={hs.id}
                          style={{ left: `${hs.xPct}%`, top: `${hs.yPct}%` }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-cycladic-white bg-amber-400 px-2 py-0.5 text-[10px] font-black text-aegean-navy shadow-md"
                          title={`${hs.wordEl} (${hs.wordEn}) at (${hs.xPct}%, ${hs.yPct}%)`}
                        >
                          {hs.wordEl} ({hs.xPct}%, {hs.yPct}%)
                        </div>
                      ))}
                    </div>
                    <p className="mt-1.5 font-mono text-[11px] text-aegean-navy-muted">
                      {selectedStory.imageSrc}
                    </p>
                  </div>

                  {/* Story metadata & moral */}
                  <div className="flex flex-col gap-2.5">
                    <div>
                      <h2 className="text-xl font-black text-aegean-navy">
                        {selectedStory.titleEl}
                      </h2>
                      <p className="text-sm font-extrabold text-aegean-cobalt">
                        {selectedStory.titleEn} • {selectedStory.durationLabel}
                      </p>
                    </div>
                    <div className="rounded-xl border border-aegean-border bg-aegean-mist/70 p-3">
                      <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">
                        Moral (EL / EN)
                      </p>
                      <p className="mt-1 text-sm font-black text-aegean-navy">
                        {selectedStory.moralEl}
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
                        {selectedStory.moralEn}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">
                        Hotspot Words
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {selectedStory.hotspots.map((hs) => (
                          <div
                            key={hs.id}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-aegean-border bg-cycladic-white px-2 py-1 text-xs font-bold"
                          >
                            <span>
                              {hs.wordEl} ({hs.wordEn})
                            </span>
                            <AudioPlayButton
                              audioId={hs.wordId}
                              activeAudioId={activeAudioId}
                              onPlay={handlePlayAudio}
                              label=""
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                    <FlagBadgeList flags={selectedStory.flags} />
                  </div>
                </div>
              </MythCard>

              {/* Story chapters */}
              <div className="flex flex-col gap-3">
                {selectedStory.nodes.map((node) => (
                  <MythCard key={node.nodeKey} interactive={false} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <MythBadge tone="cobalt">Ch. {node.chapterNumber}</MythBadge>
                        <span className="font-mono text-xs font-bold text-aegean-navy-muted">
                          {node.nodeKey}
                        </span>
                        {node.chapterTitleEl ? (
                          <span className="text-sm font-black text-aegean-navy">
                            {node.chapterTitleEl} — {node.chapterTitleEn}
                          </span>
                        ) : null}
                      </div>
                      <AudioPlayButton
                        audioId={node.audioId}
                        activeAudioId={activeAudioId}
                        onPlay={handlePlayAudio}
                        label="Play Chapter"
                      />
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div className="rounded-xl bg-aegean-mist/60 p-3">
                        <p className="text-[10px] font-black uppercase tracking-wider text-aegean-cobalt">
                          Greek Text
                        </p>
                        <p className="mt-1 text-sm font-bold leading-relaxed text-aegean-navy">
                          {node.textEl}
                        </p>
                      </div>
                      <div className="rounded-xl bg-aegean-mist/60 p-3">
                        <p className="text-[10px] font-black uppercase tracking-wider text-aegean-navy-muted">
                          English Translation
                        </p>
                        <p className="mt-1 text-sm font-semibold leading-relaxed text-aegean-navy-muted">
                          {node.textEn}
                        </p>
                      </div>
                    </div>

                    {node.imageSrc ? (
                      <div className="mt-3 flex items-center gap-3">
                        <img
                          src={node.imageSrc}
                          alt={node.nodeKey}
                          loading="lazy"
                          className="h-16 w-28 rounded-lg border border-aegean-border object-cover"
                        />
                        <span className="font-mono text-xs text-aegean-navy-muted">
                          {node.imageSrc}
                        </span>
                      </div>
                    ) : null}

                    {node.choices.length > 0 ? (
                      <div className="mt-3 rounded-xl border border-aegean-border p-2.5">
                        <p className="text-[11px] font-black text-aegean-navy">
                          Branching Choices ({node.promptEl ?? node.promptEn ?? 'Decision'})
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          {node.choices.map((c) => (
                            <span
                              key={c.id}
                              className="rounded-lg bg-aegean-mist px-2.5 py-1 text-xs font-bold text-aegean-navy"
                            >
                              {c.labelEl} ({c.labelEn}) →{' '}
                              <code className="font-mono text-aegean-cobalt">{c.nextNodeKey}</code>
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </MythCard>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* 5. MIDDLE SCHOOL */}
      {subTab === 'middle_school' ? (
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
                    !q ||
                    a.nounEl.toLowerCase().includes(q) ||
                    a.wordEn.toLowerCase().includes(q) ||
                    a.levelId.toLowerCase().includes(q),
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
                    !q ||
                    s.english.toLowerCase().includes(q) ||
                    s.tokensEl.join(' ').toLowerCase().includes(q),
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
                    !q ||
                    d.scenarioEn.toLowerCase().includes(q) ||
                    d.speakerPromptEl.toLowerCase().includes(q) ||
                    d.speakerPromptEn.toLowerCase().includes(q),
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
      ) : null}

      {/* 6. GCSE */}
      {subTab === 'gcse' ? (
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
                    !q ||
                    v.greek.toLowerCase().includes(q) ||
                    v.english.toLowerCase().includes(q),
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

              {(() => {
                const pack = snapshot.gcse.examPacks[gcseExamTier];
                return (
                  <div className="flex flex-col gap-4">
                    <h3 className="text-base font-black text-aegean-navy">
                      Reading Comprehension ({pack.readingPassages.length} passages)
                    </h3>
                    {pack.readingPassages.map((rp) => (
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
                      Translation Tasks ({pack.translationTasks.length})
                    </h3>
                    {pack.translationTasks.map((tr) => (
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
                );
              })()}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* 7. SCORING & VALIDATION RULES */}
      {subTab === 'scoring' ? (
        <section className="flex flex-col gap-4">
          <MythCard interactive={false} className="p-4">
            <h3 className="text-sm font-black text-aegean-navy">
              Interactive Greek Letter Builder Normalizer Dry-Run
            </h3>
            <p className="mt-0.5 text-xs font-semibold text-aegean-navy-muted">
              Test how <code className="font-mono">normalizeGreekLetters()</code> strips accents,
              converts final sigma (<code className="font-mono">ς → Σ</code>), and builds answer
              tiles.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                value={normalizerInput}
                onChange={(e) => setNormalizerInput(e.target.value)}
                aria-label="Test Greek word normalization"
                className="flex-1 rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-sm font-bold text-aegean-navy"
              />
              <MythButton
                variant="white"
                size="sm"
                onClick={() => setNormalizerInput('Καλημέρα! Γεια σου, λαγός')}
              >
                Reset Sample
              </MythButton>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-black text-aegean-navy-muted">Accepted tiles:</span>
              {Array.from(normalizeGreekLetters(normalizerInput)).map((ch, idx) => (
                <span
                  key={idx}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-2 border-aegean-cobalt bg-aegean-mist font-black text-aegean-navy"
                >
                  {ch}
                </span>
              ))}
            </div>
          </MythCard>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {snapshot.scoringRules.map((rule) => (
              <MythCard key={rule.id} interactive={false} className="flex flex-col gap-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-aegean-navy">{rule.gameArea}</h3>
                  <MythBadge tone="cobalt">{rule.ruleName}</MythBadge>
                </div>
                <p className="font-mono text-[11px] font-bold text-aegean-navy-muted">
                  {rule.sourceFile}
                </p>
                <div className="rounded-xl bg-aegean-mist/70 p-2.5 text-xs">
                  <p className="font-black text-aegean-navy">Validation Logic</p>
                  <p className="mt-0.5 font-semibold text-aegean-navy-muted">
                    {rule.howAnswersAreValidated}
                  </p>
                </div>
                <div className="rounded-xl border border-aegean-border p-2.5 text-xs">
                  <p className="font-black text-aegean-navy">Scoring / Stars</p>
                  <p className="mt-0.5 font-semibold text-aegean-navy-muted">
                    {rule.scoringThresholds}
                  </p>
                </div>
                <p className="text-[11px] font-bold text-amber-800">Audit note: {rule.notes}</p>
              </MythCard>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
