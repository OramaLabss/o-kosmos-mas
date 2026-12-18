import { useMemo } from 'react';
import { MythBadge, MythCard } from '../../../components/ui/MythPrimitives';
import type { ContentAuditSnapshot } from '../../../core/contentAuditCatalog';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import { AudioPlayButton, FlagBadgeList, VocabImagePreview } from './AuditMediaPreviews';

export type VocabFilter = 'all' | 'has_image' | 'shared_image' | 'missing_image' | 'flagged';

interface VocabAuditSectionProps {
  snapshot: ContentAuditSnapshot;
  searchQuery: string;
  vocabFilter: VocabFilter;
  onVocabFilterChange: (filter: VocabFilter) => void;
  brokenImages: Record<string, boolean>;
  onImageError: (url: string) => void;
  activeAudioId: string | null;
  onPlayAudio: (id: GreekAudioId) => void;
}

export function VocabAuditSection({
  snapshot,
  searchQuery,
  vocabFilter,
  onVocabFilterChange,
  brokenImages,
  onImageError,
  activeAudioId,
  onPlayAudio,
}: VocabAuditSectionProps) {
  const { summary } = snapshot;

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
      if (!searchQuery) return true;
      return (
        item.id.toLowerCase().includes(searchQuery) ||
        item.wordEl.toLowerCase().includes(searchQuery) ||
        item.wordEn.toLowerCase().includes(searchQuery) ||
        item.phonetic.toLowerCase().includes(searchQuery) ||
        (item.imageUrl ?? '').toLowerCase().includes(searchQuery) ||
        item.usedIn.some((u) => u.toLowerCase().includes(searchQuery))
      );
    });
  }, [snapshot.vocab, vocabFilter, searchQuery]);

  return (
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
            onClick={() => onVocabFilterChange(f.id)}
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
              onImageError={onImageError}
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
                onPlay={onPlayAudio}
              />
            </div>

            {item.imageUrl ? (
              <p
                className="truncate rounded-lg bg-aegean-mist px-2 py-1 font-mono text-[11px] font-bold text-aegean-navy-muted"
                title={item.imageUrl}
              >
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
  );
}
